import type { CriterionCode, CriterionFinding } from '../api/types.ts';
import { scoreLevel } from '../../../../packages/ui/src/score.ts';
import type { ScoreLevel } from '@dauphine-ey/ui';
import type { Place } from './places.ts';
import type { Need } from './scores.ts';

/** One thing to know about a place. `criterion`: what our visits record about it. Without one, visits do not look at it yet. */
export interface DimensionItem { id: string; criterion?: CriterionCode }

export const DIMENSIONS: Record<Need, readonly DimensionItem[]> = {
  mobility: [
    { id: 'entrance', criterion: 'wheelchair_ramps' }, { id: 'circulation', criterion: 'spacing' },
    { id: 'seating', criterion: 'table_height' }, { id: 'restrooms', criterion: 'toilet_passage' }, { id: 'parking' },
  ],
  vision: [
    { id: 'braille', criterion: 'braille_menu' }, { id: 'assistanceDogs', criterion: 'animal_friendly' },
    { id: 'tactile' }, { id: 'screenReader' },
  ],
  hearing: [
    { id: 'written', criterion: 'written_communication' }, { id: 'visualAlerts', criterion: 'visual_alerts' },
    { id: 'signLanguage', criterion: 'sign_language' }, { id: 'captions' },
  ],
};

/** Met, partly met or not met during the visit; `none`: there is nothing of the kind there; `unknown`: nobody checked. */
export type ItemStatus = 'yes' | 'partly' | 'no' | 'none' | 'unknown';
export const STATUS: Record<CriterionFinding['result'], ItemStatus> = { met: 'yes', partly_met: 'partly', not_met: 'no', not_applicable: 'none' };

export interface ItemFinding extends DimensionItem { status: ItemStatus; note: string | null }

export function itemFindings(need: Need, criteria: CriterionFinding[]): ItemFinding[] {
  return DIMENSIONS[need].map((item) => {
    const found = criteria.find((c) => c.criterion === item.criterion);
    return { ...item, status: found ? STATUS[found.result] : 'unknown', note: found?.note ?? null };
  });
}

/** The level of a place for one need. `none` when nobody assessed it, which says nothing for or against the place. */
export const needLevel = (place: Pick<Place, 'scores'>, need: Need): ScoreLevel => scoreLevel(place.scores?.[need]);
