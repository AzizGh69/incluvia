import type { CriterionCode } from '../domain/ontology';
import type { AssessmentInstruction } from './schema';

type Facts = readonly string[];

/** Yes / no / unknown facts that each card asks for. The names are in DETAIL_LABELS. */
const byCriterion: Partial<Record<CriterionCode, Facts>> = {
  wheelchair_ramps: ['ramp_present', 'ramp_blocked', 'assistance_needed', 'to_verify'],
  toilet_passage: ['assistance_needed', 'to_verify'],
  ambiance: ['quiet', 'soft_light', 'crowded'],
  animal_friendly: ['service_dogs_accepted'],
  sign_language: ['limited_hours'],
  written_communication: ['limited_hours'],
  braille_menu: ['reading_help'],
};

const byType: Record<AssessmentInstruction['type'], Facts> = {
  confirmation: [],
  mobility_assessment: ['assistance_needed', 'to_verify'],
  ambiance_assessment: ['quiet', 'soft_light', 'crowded'],
  communication_assessment: ['limited_hours'],
  vision_assessment: [],
};

export function factsFor(type: AssessmentInstruction['type'], criterion: CriterionCode): Facts {
  return type === 'confirmation' ? [] : (byCriterion[criterion] ?? byType[type]);
}

/** Criteria where a measurement helps, with its unit. */
export const measurable: Partial<Record<CriterionCode, 'cm' | '%'>> = {
  wheelchair_ramps: '%',
  table_height: 'cm',
  spacing: 'cm',
  toilet_passage: 'cm',
};
