import type { CriterionFinding } from '../api/types.ts';
import type { PlaceDetails } from '../data/places.ts';
import type { Need } from '../data/scores.ts';

/** What can be asked about the open place without the AI: its fit for one need, or what visitors say. */
export type ProfileTopic = Need | 'visitors';

export interface NeedFacts {
  /** Null when nobody assessed the place. */
  score: number | null;
  barriers: CriterionFinding[];
  partly: CriterionFinding[];
  suitable: CriterionFinding[];
  /** Looked at during the visit, but with no object there, such as tables in a shop: it says nothing for or against. */
  notApplicable: CriterionFinding[];
}

/**
 * The facts of a place for one need, read from its profile and nowhere else. No conclusion is added: the score and the
 * findings are those of the visit, and what was not recorded is not guessed (CONTEXT.md 8.9).
 */
export function needFacts(place: PlaceDetails, need: Need): NeedFacts {
  const findings = place.criteria.filter((c) => c.needs.includes(need));
  const of = (result: CriterionFinding['result']) => findings.filter((c) => c.result === result);
  return {
    score: place.scores?.[need] ?? null, barriers: of('not_met'), partly: of('partly_met'), suitable: of('met'), notApplicable: of('not_applicable'),
  };
}
