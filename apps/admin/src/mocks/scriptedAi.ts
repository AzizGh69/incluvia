import type { Conflict, Evidence } from '../api/schemas';
import { CRITERIA, CRITERION_CODES, type CriterionCode, type ResultCode, type Source } from '../domain/ontology';
import { cardFor } from '../genui/schema';

/*
 * A SCRIPT, not an AI: a few key words in French and English, so that the demo works without the backend.
 * The real assistant is backend/app/ai/audit.py.
 */

interface Found {
  criterion: CriterionCode;
  result: ResultCode;
  note: string;
  details: Evidence['details'];
  source: Source;
}

const has = (text: string, pattern: RegExp) => pattern.test(text);
const negative = /\b(pas|aucun|aucune|sans|personne ne|no|not|none|without|nobody)\b/;
const limited = /\b(seulement|uniquement|certain|parfois|only|sometimes|some)\b/;
const bad = /(bloqu|encombr|obstru|etroit|raide|difficile|blocked|narrow|steep|cluttered)/;

const rules: { criterion: CriterionCode; match: RegExp; read?: (text: string) => Partial<Found> }[] = [
  {
    criterion: 'wheelchair_ramps',
    match: /(rampe|\bramp)/,
    read: (text): Partial<Found> => {
      if (has(text, /(pas de|aucune|sans|no|without a) ramp/)) {
        return { result: 'not_met', note: 'Pas de rampe à l’entrée.', details: { ramp_present: false } };
      }
      const blocked = has(text, /(bloqu|encombr|obstru|blocked|cluttered)/);
      const steep = has(text, /(raide|steep)/);
      if (!blocked && !steep) return { note: 'Une rampe est présente à l’entrée.', details: { ramp_present: true } };
      const what = [steep && 'raide', blocked && 'en partie encombrée'].filter(Boolean).join(' et ');
      return {
        result: 'partly_met',
        note: `Une rampe est présente, mais elle est ${what}. La présence d’une rampe ne prouve pas qu’elle est utilisable.`,
        details: { ramp_present: true, ramp_blocked: blocked, to_verify: true },
      };
    },
  },
  { criterion: 'toilet_passage', match: /(toilette|sanitaire|toilet|restroom)/ },
  { criterion: 'table_height', match: /(\btables?\b.*(haut|bass|adapt|high|low|suitable)|(haut|bass|high|low)\w* tables?)/ },
  { criterion: 'spacing', match: /(circul|espace|passage entre|allee|spacing|aisle|room to move)/ },
  { criterion: 'sign_language', match: /(langue des signes|\bsigne\b|sign language)/ },
  {
    criterion: 'written_communication',
    match: /(par ecrit|ecrit|written|writing)/,
    read: () => ({ note: 'L’équipe accepte de communiquer par écrit.' }),
  },
  { criterion: 'visual_alerts', match: /(alerte|alarme|signal visuel|lumineu|visual alert|screen)/ },
  {
    criterion: 'braille_menu',
    match: /braille/,
    read: (text) => (has(text, negative) ? { result: 'not_met', note: 'Pas de menu en braille.', details: { reading_help: has(text, /(aide|lit|lire|help|read)/) } } : {}),
  },
  {
    criterion: 'ambiance',
    match: /(calme|bruit|bruyant|musique|lumiere|ambiance|calm|quiet|noisy|loud|crowd)/,
    read: (text) =>
      has(text, /(bruyant|forte|loud|noisy|crowded)/) && !has(text, negative)
        ? { result: 'not_met', note: 'Lieu bruyant ou très fréquenté.', details: { quiet: false } }
        : { note: 'Ambiance calme pendant l’évaluation. Les autres moments de la journée n’ont pas été observés.', details: { quiet: true } },
  },
  {
    criterion: 'animal_friendly',
    match: /(chien|animal|animaux|dog)/,
    read: (text) => ({ details: { service_dogs_accepted: !has(text, /(refus|interdit|pas accept|not allowed|refuse)/) } }),
  },
];

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/’/g, "'");

export function readObservations(message: string): Found[] {
  const found: Found[] = [];
  // A ramp and its problem often come in two parts of one sentence, so sentences are kept whole.
  for (const sentence of message.split(/[.!?;\n]+/).map((part) => part.trim()).filter(Boolean)) {
    const text = plain(sentence);
    for (const rule of rules) {
      if (!rule.match.test(text) || found.some((item) => item.criterion === rule.criterion)) continue;
      const result: ResultCode =
        has(text, limited) || has(text, bad) ? 'partly_met' : has(text, negative) || has(text, /(refus|interdit)/) ? 'not_met' : 'met';
      found.push({
        criterion: rule.criterion,
        result,
        note: `${sentence}.`,
        details: {},
        source: has(text, /(dit|affirme|selon|says|said|told)/) ? 'staff_statement' : 'direct_observation',
        ...rule.read?.(text),
      });
    }
  }
  return found;
}

const rampOptions: Conflict['options'] = [
  { label: 'Rampe présente et utilisable', result: 'met' },
  { label: 'Rampe utilisable seulement avec de l’aide', result: 'partly_met' },
  { label: 'Rampe présente, mais bloquée', result: 'not_met' },
  { label: 'Informations insuffisantes', result: null },
];
const otherOptions: Conflict['options'] = [
  { label: 'Adapté', result: 'met' },
  { label: 'Partiellement adapté', result: 'partly_met' },
  { label: 'Non adapté', result: 'not_met' },
  { label: 'Informations insuffisantes', result: null },
];

export function makeConflict(id: string, criterion: CriterionCode, before: string, after: string): Conflict {
  const ramp = criterion === 'wheelchair_ramps';
  return {
    id,
    criterion,
    question: ramp
      ? 'La rampe existe, mais peut-on vraiment l’utiliser ?'
      : `Deux observations se contredisent : ${CRITERIA[criterion].label.toLowerCase()}. Laquelle est juste ?`,
    observations: [{ text: before }, { text: after }],
    options: ramp ? rampOptions : otherOptions,
    status: 'open',
    resolution: null,
  };
}

export interface ScriptedAnswer {
  text: string;
  found: Found[];
  conflicts: Conflict[];
  ui: unknown[];
  questions: string[];
}

export function answer(message: string, evidence: Evidence[], settled: CriterionCode[]): ScriptedAnswer {
  const found: Found[] = [];
  const conflicts: Conflict[] = [];
  for (const item of readObservations(message)) {
    const before = evidence.find((entry) => entry.criterion === item.criterion);
    // Something a person confirmed is never replaced by a new message: both versions are shown.
    if (before && before.confirmation !== 'pending' && before.result !== item.result) {
      conflicts.push(makeConflict(crypto.randomUUID(), item.criterion, before.note ?? '', item.note));
    } else if (!before || before.confirmation === 'pending') {
      found.push(item);
    }
  }
  const done = new Set<CriterionCode>([...settled, ...found.map((item) => item.criterion)]);
  const next = CRITERION_CODES.find((code) => !done.has(code));
  const ui: unknown[] = [
    ...conflicts.map((conflict) => ({ type: 'contradiction', criterionId: conflict.criterion, props: { conflictId: conflict.id } })),
    ...found.map((item) => ({
      type: cardFor(item.criterion),
      criterionId: item.criterion,
      props: { suggestedResult: item.result, note: item.note, details: item.details, source: item.source },
    })),
  ];
  if (!ui.length && next) ui.push({ type: 'missing_information', criterionId: next, props: { question: CRITERIA[next].question } });
  if (!next && !conflicts.length) ui.push({ type: 'audit_summary', props: {} });

  const heard = found.length + conflicts.length;
  const text = [
    heard ? `J’ai relevé ${heard} point(s). Vérifiez chaque carte avant de confirmer.` : 'Je n’ai reconnu aucun critère dans ce message.',
    conflicts.length ? 'Une observation contredit ce que vous aviez confirmé.' : '',
    heard && next ? `Ensuite : ${CRITERIA[next].question}` : '',
    next ? '' : 'Tous les critères ont une réponse. Vous pouvez passer au résumé.',
  ];
  return { text: text.filter(Boolean).join(' '), found, conflicts, ui, questions: next ? [CRITERIA[next].question] : [] };
}
