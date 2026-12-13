/**
 * Codes shared with the backend (backend/app/enums.py). src/test/contract.test.ts compares them with
 * backend/openapi.json, so a change on one side is noticed.
 */
export const NEED_CODES = ['mobility', 'vision', 'hearing'] as const;
export type NeedCode = (typeof NEED_CODES)[number];

export const AREAS = ['overall', ...NEED_CODES] as const;
export type Area = (typeof AREAS)[number];

export const CRITERION_CODES = [
  'wheelchair_ramps', 'table_height', 'spacing', 'toilet_passage', 'sign_language',
  'written_communication', 'visual_alerts', 'braille_menu', 'ambiance', 'animal_friendly',
] as const;
export type CriterionCode = (typeof CRITERION_CODES)[number];

export const RESULT_CODES = ['met', 'partly_met', 'not_met', 'not_applicable'] as const;
export type ResultCode = (typeof RESULT_CODES)[number];

export const SOURCES = ['direct_observation', 'staff_statement', 'measurement', 'other'] as const;
export type Source = (typeof SOURCES)[number];

export interface Criterion {
  label: string;
  /** Empty for general information, which counts only towards the overall score (D-52). */
  needs: readonly NeedCode[];
  /** Asked when the criterion is missing. */
  question: string;
}

/** The ten criteria every audit records (CONTEXT.md D-14 and D-15), with the needs of section 5.1. */
export const CRITERIA: Record<CriterionCode, Criterion> = {
  wheelchair_ramps: {
    label: 'Rampes pour fauteuil roulant', needs: ['mobility'],
    question: 'Y a-t-il une rampe partout où il y a des marches, et peut-on vraiment l’utiliser ?',
  },
  table_height: {
    label: 'Hauteur des tables', needs: ['mobility'],
    question: 'Les tables conviennent-elles à une personne en fauteuil roulant ?',
  },
  spacing: {
    label: 'Espace de circulation', needs: ['mobility', 'vision'],
    question: 'Peut-on circuler entre les tables et les meubles sans obstacle ?',
  },
  toilet_passage: {
    label: 'Accès aux toilettes', needs: ['mobility'],
    question: 'Le passage et la porte des toilettes sont-ils assez larges et dégagés ?',
  },
  sign_language: {
    label: 'Langue des signes', needs: ['hearing'],
    question: 'Quelqu’un de l’équipe communique-t-il en langue des signes, et à quels moments ?',
  },
  written_communication: {
    label: 'Communication écrite', needs: ['hearing'],
    question: 'L’équipe peut-elle communiquer par écrit ?',
  },
  visual_alerts: {
    label: 'Alertes visuelles', needs: ['hearing'],
    question: 'Les alertes sonores ont-elles aussi un signal visuel ?',
  },
  braille_menu: {
    label: 'Menu en braille', needs: ['vision'],
    question: 'Y a-t-il un menu en braille ?',
  },
  ambiance: {
    label: 'Ambiance', needs: [],
    question: 'Comment sont le bruit, la lumière et l’affluence ?',
  },
  animal_friendly: {
    label: 'Animaux et chiens d’assistance', needs: ['vision'],
    question: 'Les animaux sont-ils acceptés ? Et les chiens d’assistance ?',
  },
};

export const AREA_LABELS: Record<Area, string> = {
  overall: 'Score global', mobility: 'Mobilité', vision: 'Vue', hearing: 'Audition',
};

/** Title of the criteria that count towards no need. */
export const GENERAL_LABEL = 'Informations générales';

/** The categories that a business can choose. The final list is open (Q-12): another one is shown as it was typed. */
const CATEGORY_LABELS: Record<string, string> = {
  cafe: 'Café', restaurant: 'Restaurant', hotel: 'Hôtel', shop: 'Boutique', museum: 'Musée', pharmacy: 'Pharmacie',
  health: 'Santé', culture: 'Culture et loisirs', administration: 'Administration', other: 'Autre',
};
export const categoryLabel = (category: string) =>
  (Object.hasOwn(CATEGORY_LABELS, category) ? CATEGORY_LABELS[category] : category);

export const RESULT_LABELS: Record<ResultCode, string> = {
  met: 'Adapté', partly_met: 'Partiellement adapté', not_met: 'Non adapté', not_applicable: 'Non applicable',
};

export const SOURCE_LABELS: Record<Source, string> = {
  direct_observation: 'Vu sur place',
  staff_statement: 'Dit par l’équipe, non vérifié',
  measurement: 'Mesuré',
  other: 'Autre',
};

/** Names of the extra facts (`details`) the cards can record. Only service_dogs_accepted is used by the backend today. */
export const DETAIL_LABELS: Record<string, string> = {
  service_dogs_accepted: 'Chiens d’assistance acceptés',
  ramp_present: 'Rampe présente',
  ramp_blocked: 'Rampe encombrée',
  assistance_needed: 'Aide nécessaire',
  measured_value: 'Mesure',
  to_verify: 'À vérifier de nouveau',
  quiet: 'Niveau sonore calme',
  soft_light: 'Lumière douce',
  crowded: 'Lieu très fréquenté',
  limited_hours: 'Seulement à certains moments',
  reading_help: 'L’équipe aide à lire le menu',
};

export function describeDetail(key: string, value: boolean | number | string): string {
  const label = DETAIL_LABELS[key] ?? key;
  return `${label} : ${typeof value === 'boolean' ? (value ? 'oui' : 'non') : value}`;
}
