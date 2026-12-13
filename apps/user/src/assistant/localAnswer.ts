import type { CriterionCode, Position } from '../api/types.ts';
import { GOVERNORATES, governorateOf } from '../data/governorates.ts';
import { needLevel } from '../data/dimensions.ts';
import type { Place, PlaceDetails } from '../data/places.ts';
import type { Need } from '../data/scores.ts';
import { topMatches, type Preferences } from '../places/matching.ts';
import { asksAboutApp, asksFact, asksFirst, FACTS, isCount, plain, type Fact, type Said } from './smallTalk.ts';

/*
 * Answers made on the device from the places themselves, without the AI: for the prepared questions, and when the AI
 * service does not answer. It recognises a few words (kind of place, need, feature, town) and never guesses the rest.
 */
export interface LocalQuery {
  category: string | null;
  needs: Need[];
  /** Features that must have been seen during the visit, such as a step-free entrance. */
  criteria: CriterionCode[];
  governorate: string | null;
  city: string | null;
  compare: boolean;
  /** Places named in the question. */
  named: string[];
}

export interface LocalResult {
  /** `say`: a sentence (smallTalk.ts). `profile`: what the profile of `ids[0]` says for one need, or what visitors say. */
  kind: 'places' | 'compare' | 'say' | 'profile';
  ids: string[];
  query: LocalQuery;
  said?: Said;
  topic?: Need | 'visitors';
  /** Nothing matched in the area asked for: these are the nearest ones elsewhere. */
  elsewhere?: boolean;
  /** How many match in all: only the first ones are shown. */
  total?: number;
}

const CATEGORIES: [string, RegExp][] = [
  ['restaurant', /restaurant|\bresto|manger|dejeuner|diner|\beat\b|lunch|dinner|مطعم|مطاعم|ماكلة|mat3am/], ['cafe', /\bcafes?\b|coffee|\bun the\b|مقه[ىيا]|مقاه|قهوة|قهاوي|[9qk]ah[wo]u?a/],
  ['hotel', /hotel|dormir|hebergement|\bstay\b|\bsleep|\boutil\b|فندق|فنادق|نزل|اوتيل/], ['shop', /boutique|magasin|\bshops?\b|shopping|\bstores?\b|7anout|متجر|متاجر|محل|حانوت/],
  ['museum', /musee|museum|متحف|متاحف/], ['pharmacy', /pharmac|صيدلية|فرمسيان/], ['culture', /centre culturel|cultural cent|مركز ثقافي/],
];
const NEED_WORDS: [Need, RegExp][] = [
  ['mobility', /fauteuil|wheelchair|mobilit|handicap moteur|bequilles?|deambulateur|poussette|walker|crutches|stroller|korsi|كرسي|الحركة|متنقل/],
  ['vision', /aveugle|malvoyant|chien guide|\bblind|guide dog|low vision|visuel|\bvue\b|\ba3ma\b|كفيف|مكفوف|البصر|اعمى/],
  ['hearing', /\bsourd|malentendant|\bdeaf|hearing|audit(?:if|ion)|\ba?trach\b|اصم|الصم|السمع|اطرش/],
];
const FEATURES: [CriterionCode, RegExp][] = [
  ['wheelchair_ramps', /step.?free|sans marche|plain.?pied|\brampes?\b|\bramps?\b|بلا درج|دون درج|منحدر/],
  ['toilet_passage', /toilet|restroom|\bwc\b|مرحاض|حمام/], ['braille_menu', /braille|برايل/],
  ['sign_language', /langue des signes|sign language|لغة الاشارة/], ['visual_alerts', /alertes? visuel|visual alert/],
];

export function readQuestion(question: string, places: Place[]): LocalQuery {
  const text = plain(question);
  const find = <T,>(words: [T, RegExp][]) => words.filter(([, pattern]) => pattern.test(text)).map(([item]) => item);
  const said = (name: string) => new RegExp(`\\b${plain(name)}\\b`).test(text);
  const governorate = GOVERNORATES.find((g) => said(g.name) || text.includes(plain(g.ar)))?.name ?? null;
  return {
    category: find(CATEGORIES)[0] ?? null, needs: find(NEED_WORDS), criteria: find(FEATURES), governorate,
    city: governorate ? null : places.find((p) => said(p.city))?.city ?? null,
    compare: /compar|\bvs\b|versus|difference|قارن|مقارنة/.test(text),
    named: places.filter((p) => text.includes(plain(p.name))).map((p) => p.id),
  };
}

/** What an answer is about when the question is not a search: the app, a fact about a place, or nothing that is known. */
function readTalk(question: string, query: LocalQuery, selectedId: string | null): Omit<LocalResult, 'query'> | null {
  const say = (said: Said, ids: string[] = []) => ({ kind: 'say' as const, said, ids });
  const topic = asksFirst(question);
  if (topic) return say(topic);
  if (query.compare) return null;
  const searching = query.category !== null || query.governorate !== null || query.city !== null;
  // The place that the question is about: the one it names, or the open one unless it looks for others.
  const subject = query.named.length === 1 ? query.named[0]! : searching ? null : selectedId;
  const fact = asksFact(question);
  if (subject && fact) return fact === 'visitors' ? { kind: 'profile', ids: [subject], topic: 'visitors' } : say(fact, [subject]);
  const need = query.needs[0] ?? (query.criteria[0] && NEED_OF[query.criteria[0]]);
  if (subject && need) return { kind: 'profile', ids: [subject], topic: need };
  if (understood(query)) return null;
  const about = asksAboutApp(question);
  if (about) return say(about);
  return say(fact ? 'openPlace' : 'unknown');
}

/** The need behind each feature, to answer "are there toilets?" about a place. */
const NEED_OF: Partial<Record<CriterionCode, Need>> = {
  wheelchair_ramps: 'mobility', toilet_passage: 'mobility', braille_menu: 'vision', sign_language: 'hearing', visual_alerts: 'hearing',
};
export const isPlaceFact = (said: Said | undefined): said is Fact => (FACTS as readonly (Said | undefined)[]).includes(said);

/** The whole answer to a typed question. There is always one, even if it is "I did not understand". */
export async function answerQuestion(question: string, around: Around): Promise<LocalResult> {
  const query = readQuestion(question, around.places);
  const talk = readTalk(question, query, around.selectedId);
  if (talk) return { ...talk, query };
  const answer = await answerLocally(query, around);
  return isCount(question) && answer.kind === 'places' && !answer.elsewhere ? { ...answer, said: 'count' } : answer;
}

/** Whether anything in the question was understood. Otherwise it is better to say so than to show random places. */
export const understood = (q: LocalQuery) =>
  q.category !== null || q.needs.length > 0 || q.criteria.length > 0 || q.governorate !== null || q.city !== null || q.compare || q.named.length > 0;

const distance = (a: Position, b: Position) => Math.hypot((a.longitude - b.longitude) * Math.cos((a.latitude * Math.PI) / 180), a.latitude - b.latitude);

interface Around {
  places: Place[];
  preferences: Preferences;
  selectedId: string | null;
  position: Position | null;
  details: (id: string) => Promise<PlaceDetails>;
}

/** The places for a question, best first: what it asks is required, the preferences only fill in what it does not say. */
export async function answerLocally(query: LocalQuery, { places, preferences, selectedId, position, details }: Around): Promise<LocalResult> {
  const needs = query.needs.length > 0 ? query.needs : query.criteria.length > 0 ? [] : preferences.needs;
  // With a position, "nearby" means around it, whatever the usual governorate is.
  const governorate = query.governorate ?? (query.city || position ? null : preferences.governorate);
  const near = (p: Place) => (position ? distance(p.position, position) : 0);
  const weakest = (p: Place) => (needs.length > 0 ? Math.min(...needs.map((need) => p.scores?.[need] ?? 0)) : 0);

  let found = places.filter((p) => (query.category === null || p.category === query.category)
    && needs.every((need) => ['high', 'mid'].includes(needLevel(p, need))));
  if (query.criteria.length > 0) {
    const all = await Promise.all(found.filter((p) => p.verified).map((p) => details(p.id)));
    const suitable = new Set(all.filter((d) => query.criteria.every((code) => d.criteria.some((c) => c.criterion === code && c.result === 'met'))).map((d) => d.id));
    found = found.filter((p) => suitable.has(p.id));
  }
  const here = found.filter((p) => (query.city === null || p.city === query.city) && (governorate === null || governorateOf(p) === governorate));
  // Nothing in that area: the nearest places elsewhere are more useful than an empty answer, as long as it is said.
  const elsewhere = here.length === 0 && found.length > 0;
  if (elsewhere) {
    const centre = GOVERNORATES.find((g) => g.name === governorate)?.center ?? places.find((p) => p.city === query.city)!.position;
    const nearest = [...found].sort((a, b) => distance(a.position, centre) - distance(b.position, centre)).slice(0, 3);
    if (!query.compare) return { kind: 'places', ids: nearest.map((p) => p.id), query: { ...query, needs, governorate }, elsewhere };
  }
  found = here;
  found.sort((a, b) => near(a) - near(b) || Number(b.verified) - Number(a.verified) || weakest(b) - weakest(a) || a.name.localeCompare(b.name));

  if (query.compare) {
    const chosen = [...query.named, ...(query.named.length < 2 && selectedId ? [selectedId] : [])];
    const subject = places.find((p) => p.id === chosen[0]);
    // Places are compared with others of their own kind.
    const alike = (list: Place[]) => list.filter((p) => !subject || p.category === subject.category).map((p) => p.id);
    const ids = [...new Set([...chosen, ...alike(topMatches(places, preferences, 4)), ...alike(found), ...alike(places)])];
    return { kind: 'compare', ids: ids.slice(0, 3), query };
  }
  return { kind: 'places', ids: query.named.length > 0 ? query.named : found.slice(0, 5).map((p) => p.id), query: { ...query, needs, governorate }, total: query.named.length || found.length };
}
