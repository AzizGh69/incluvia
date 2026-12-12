import type {
  AssistantQuestion, AssistantReply, EstablishmentDetails, Language, MapAction, NeedCode, Position, RecommendedPlace,
} from './types.ts';

/*
 * FAKE ASSISTANT, for the demo and the tests. The real one is Aziz's (Gemini, D-24), behind
 * POST /api/assistant/messages, which answers 501 on main. This one only knows a few scripted requests,
 * found with key words, and answers them from the sample places: every name, score, reason and barrier
 * below comes from the sample data, never from a guess (CONTEXT.md 8.9). Scores are quoted as they are,
 * with no formula or weighting (D-31). Anything else gets an honest "I don't know".
 *
 * It answers in the language and the script of the message (D-35): Tunisian in Arabic letters gets
 * Tunisian in Arabic letters, Arabizi gets Arabizi. The Tunisian sentences are listed in
 * packages/i18n/REVIEW.md, for a native speaker to check.
 */

/** Words of the interface for one reply language, taken from packages/i18n (the criteria and their results). */
export interface ReplyLabels {
  criteria: Record<string, string>;
  results: Record<string, string>;
}

export interface FakeAssistantOptions {
  places: EstablishmentDetails[];
  /** Labels for a reply language. Tunisian uses the Arabic or French ones, by script. */
  labels: (language: 'fr' | 'ar' | 'en') => ReplyLabels;
  /** The language when the message gives no clue (a city name alone): the interface language. */
  fallbackLanguage?: () => Language;
  now?: () => number;
}

// ---------------------------------------------------------------------------------------------------
// Language and script (D-35)
// ---------------------------------------------------------------------------------------------------

const words = (text: string) => text.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}']+/gu) ?? [];

/** Tunisian words in Arabic letters that standard Arabic does not use this way (docs/TUNISIAN.md). */
const DERJA_ARABIC = new Set([
  'نحب', 'نحبّ', 'نلقى', 'شنوة', 'شنية', 'شنيا', 'وين', 'برشا', 'فما', 'فمّا', 'باهي', 'توا', 'تو', 'عسلامة',
  'يعيشك', 'بلاصة', 'بلايص', 'كيفاش', 'نجم', 'هاذي', 'هاذا', 'متاع', 'متاعي', 'ياسر', 'زادة', 'برك', 'علاش',
  'هادية', 'قهوة', 'امسح', 'فسخ', 'ورّيني', 'وريني', 'موش', 'مش', 'ماهوش', 'لوطيل', 'كرهبة', 'حكاية',
]);
/** Tunisian words in Latin letters (Arabizi). Numbers inside words (3, 5, 7, 9) are the other clue. */
const DERJA_LATIN = new Set([
  'n7eb', 'nheb', 'nhib', 'n7ib', 'chnowa', 'chnoua', 'chneya', 'chniya', 'win', 'wein', 'barcha', 'famma', 'fama',
  'behi', 'tawa', 'taw', '3aslema', 'aslema', 'ya3tik', 'yaatik', 'blasa', 'blayes', 'kifech', 'kifeh', 'najem',
  'mte3', 'mta3', 'mte3i', 'barra', 'hedya', 'hedia', 'hadya', '9ahwa', 'kahwa', 'gahwa', 'fasa5', 'fassa5',
  'fasakh', 'warrini', 'mech', 'mouch', 'fi', 'el', 'w', 'tounes', 'soussa', 'sfa9es', 'mat3am', 'korsi',
]);
const FRENCH = new Set([
  'je', 'un', 'une', 'le', 'la', 'les', 'des', 'du', 'à', 'au', 'et', 'est', 'cherche', 'calme', 'où', 'pour',
  'avec', 'bonjour', 'merci', 'efface', 'effacer', 'montre', 'montrez', 'moi', 'lieu', 'lieux', 'pas', 'en', 'sur',
]);
const ENGLISH = new Set([
  'i', 'the', 'a', 'an', 'is', 'looking', 'for', 'quiet', 'where', 'with', 'show', 'me', 'hello', 'hi', 'thanks',
  'clear', 'in', 'near', 'place', 'places', 'wheelchair', 'please', 'want', 'find',
]);

/** Arabizi writes some Arabic sounds with digits: 3 (ع), 5 (خ), 7 (ح), 9 (ق). */
const ARABIZI_DIGIT = /\p{L}[2357]|[2357]\p{L}|\p{L}9|9\p{L}/u;

/** The language and script of a message, or null when it gives no clue (a city or place name alone). */
export function detectLanguage(text: string): Language | null {
  const list = words(text);
  const arabic = (text.match(/\p{Script=Arabic}/gu) ?? []).length;
  const latin = (text.match(/\p{Script=Latin}/gu) ?? []).length;
  if (arabic > 0 && arabic >= latin) return list.some((w) => DERJA_ARABIC.has(w)) ? 'aeb-Arab' : 'ar';
  if (latin === 0) return null;
  const derja = list.filter((w) => DERJA_LATIN.has(w) || ARABIZI_DIGIT.test(w)).length;
  const french = list.filter((w) => FRENCH.has(w)).length;
  const english = list.filter((w) => ENGLISH.has(w)).length;
  // Short words such as "fi" or "el" are clues only next to others.
  if (derja >= 2 || (derja === 1 && list.some((w) => ARABIZI_DIGIT.test(w)))) return 'aeb-Latn';
  if (french === 0 && english === 0) return null;
  return english > french ? 'en' : 'fr';
}

// ---------------------------------------------------------------------------------------------------
// What the message asks
// ---------------------------------------------------------------------------------------------------

/** Lower case, without accents or Arabic short vowels, so "Café" and "cafe" match. */
const fold = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ْـ]/g, '');
const hasAny = (text: string, keys: readonly string[]) => keys.some((key) => text.includes(key));

const CLEAR = ['efface', 'reinitialis', 'reset', 'clear', 'امسح', 'إمسح', 'مسح', 'fasa5', 'fassa5', 'fasakh', 'fasa5'];
const GREETING = ['bonjour', 'salut', 'hello', 'hi ', 'مرحبا', 'السلام', 'عسلامة', '3aslema', 'aslema', 'salem'];

interface City { name: string; center: Position; keys: string[] }
const CITIES: City[] = [
  { name: 'Tunis', center: { longitude: 10.1815, latitude: 36.8065 }, keys: ['tunis', 'tounes', 'tunes', 'تونس'] },
  { name: 'Sousse', center: { longitude: 10.6369, latitude: 35.8256 }, keys: ['sousse', 'soussa', 'susa', 'سوسة', 'سوسه'] },
  { name: 'Sfax', center: { longitude: 10.7603, latitude: 34.7406 }, keys: ['sfax', 'sfa9es', 'صفاقس'] },
];

/** Categories as written in the sample data, with the words people use for them. */
const CATEGORIES: Record<string, string[]> = {
  café: ['cafe', 'coffee', 'قهوة', 'مقهى', '9ahwa', 'kahwa', 'gahwa', '9hawi'],
  restaurant: ['restaurant', 'resto', 'مطعم', 'mat3am', 'ma6a3em'],
  pharmacie: ['pharmac', 'صيدلية', 'farmasi'],
  musée: ['musee', 'museum', 'متحف', 'mat7af'],
  hôtel: ['hotel', 'نزل', 'فندق', 'otel', 'lotel', 'لوطيل'],
  bibliothèque: ['bibliotheque', 'library', 'مكتبة', 'maktba'],
  supermarché: ['supermarche', 'supermarket', 'مغازة', 'magaza', 'grande surface'],
  clinique: ['clinique', 'clinic', 'مصحة', 'klinik'],
  boulangerie: ['boulangerie', 'bakery', 'مخبزة', 'koucha', 'كوشة'],
  boutique: ['boutique', 'magasin', 'shop', 'store', 'حانوت', '7anout'],
};

/** The codes the API uses for these categories (D-32), so the demo answers from the backend's places too. */
const CATEGORY_CODES: Record<string, string> = { café: 'cafe', musée: 'museum', boutique: 'shop' };
const sameCategory = (place: string, category: string) =>
  fold(place) === fold(category) || place === CATEGORY_CODES[category];

const NEED_WORDS: Record<NeedCode, string[]> = {
  sensory: ['calme', 'calm', 'quiet', 'autis', 'sensori', 'bruit', 'noise', 'هادئ', 'هادي', 'هادية', 'توحد', 'التوحد', 'hedya', 'hedia', 'hadya', 'hedi'],
  mobility: ['fauteuil', 'wheelchair', 'rampe', 'ramp', 'mobilit', 'كرسي', 'متحرك', 'korsi', 'kórsi'],
  vision: ['aveugle', 'malvoyant', 'blind', 'braille', 'vision', 'كفيف', 'بصر', 'مكفوف', 'ma3ma', 'aveugl'],
  hearing: ['sourd', 'deaf', 'signes', 'sign language', 'malentendant', 'أصم', 'صم', 'سمع', 'loughat el ichara'],
};

// ---------------------------------------------------------------------------------------------------
// Reply sentences, per language. The Tunisian ones are in packages/i18n/REVIEW.md.
// ---------------------------------------------------------------------------------------------------

interface Phrases {
  locale: string;
  needs: Record<NeedCode, string>;
  overall: string;
  cities: Record<string, string>;
  in: (city: string) => string;
  found: (where: string, names: string) => string;
  sortedBy: (need: string) => string;
  barriers: string;
  none: (where: string) => string;
  unknown: string;
  greeting: string;
  moved: (city: string) => string;
  cleared: string;
  focus: (name: string, city: string, score: string) => string;
  near: (city: string) => string;
  score: (label: string, score: string) => string;
  finding: (criterion: string, result: string, note: string) => string;
}

const PHRASES: Record<Language, Phrases> = {
  fr: {
    locale: 'fr-TN',
    needs: { mobility: 'mobilité', sensory: 'autisme et sensoriel', vision: 'vue', hearing: 'audition' },
    overall: 'global',
    cities: { Tunis: 'Tunis', Sousse: 'Sousse', Sfax: 'Sfax' },
    in: (city) => ` à ${city}`,
    found: (where, names) => `Voici les lieux audités que j'ai trouvés${where} : ${names}. Je les montre sur la carte.`,
    sortedBy: (need) => `Ils sont classés selon leur score ${need}.`,
    barriers: 'Attention : les obstacles relevés pendant l\'audit sont indiqués sous chaque lieu.',
    none: (where) => `Je n'ai trouvé aucun lieu audité qui corresponde${where}. Je préfère ne rien inventer.`,
    unknown: "Je ne sais pas répondre à cette demande, et je préfère ne pas deviner. Dites-moi la ville, le type de lieu et votre besoin, par exemple : « Je cherche un café calme à Tunis ».",
    greeting: 'Bonjour ! Dites-moi la ville, le type de lieu et votre besoin, par exemple : « Je cherche un café calme à Tunis ».',
    moved: (city) => `Je déplace la carte vers ${city}.`,
    cleared: 'La carte est revenue à la normale.',
    focus: (name, city, score) => `${name}, à ${city} : score global de ${score} sur 10. J'ouvre sa page.`,
    near: (city) => ` près de votre position (${city})`,
    score: (label, score) => `Score ${label} : ${score} sur 10`,
    finding: (criterion, result, note) => `${criterion} (${result}) : ${note}`,
  },
  en: {
    locale: 'en',
    needs: { mobility: 'mobility', sensory: 'autism and sensory', vision: 'vision', hearing: 'hearing' },
    overall: 'overall',
    cities: { Tunis: 'Tunis', Sousse: 'Sousse', Sfax: 'Sfax' },
    in: (city) => ` in ${city}`,
    found: (where, names) => `Here are the audited places I found${where}: ${names}. I am showing them on the map.`,
    sortedBy: (need) => `They are sorted by their ${need} score.`,
    barriers: 'Please note: the barriers found during the audit are listed under each place.',
    none: (where) => `I found no audited place that matches${where}. I would rather not make anything up.`,
    unknown: "I can't answer this request, and I would rather not guess. Tell me the city, the type of place and your need, for example: \"I'm looking for a quiet café in Tunis\".",
    greeting: "Hello! Tell me the city, the type of place and your need, for example: \"I'm looking for a quiet café in Tunis\".",
    moved: (city) => `Moving the map to ${city}.`,
    cleared: 'The map is back to normal.',
    focus: (name, city, score) => `${name}, in ${city}: overall score ${score} out of 10. Opening its page.`,
    near: (city) => ` near your position (${city})`,
    score: (label, score) => `${label[0]!.toUpperCase()}${label.slice(1)} score: ${score} out of 10`,
    finding: (criterion, result, note) => `${criterion} (${result}): ${note}`,
  },
  ar: {
    locale: 'ar-TN',
    needs: { mobility: 'الحركة', sensory: 'التوحد والحواس', vision: 'البصر', hearing: 'السمع' },
    overall: 'العام',
    cities: { Tunis: 'تونس', Sousse: 'سوسة', Sfax: 'صفاقس' },
    in: (city) => ` في ${city}`,
    found: (where, names) => `هذه الأماكن المُدقَّقة التي وجدتها${where}: ${names}. أعرضها على الخريطة.`,
    sortedBy: (need) => `رتّبتها حسب تقييم ${need}.`,
    barriers: 'انتبه: العوائق التي سُجّلت أثناء التدقيق مذكورة تحت كل مكان.',
    none: (where) => `لم أجد أي مكان مُدقَّق يطابق طلبك${where}، ولا أريد أن أخترع شيئًا.`,
    unknown: 'لا أعرف كيف أجيب عن هذا الطلب، ولا أريد أن أخمّن. اذكر المدينة ونوع المكان واحتياجك، مثلًا: «أبحث عن مقهى هادئ في تونس».',
    greeting: 'مرحبًا! اذكر المدينة ونوع المكان واحتياجك، مثلًا: «أبحث عن مقهى هادئ في تونس».',
    moved: (city) => `أنقل الخريطة إلى ${city}.`,
    cleared: 'عادت الخريطة إلى وضعها العادي.',
    focus: (name, city, score) => `${name} في ${city}: التقييم العام ${score} من 10. أفتح صفحته.`,
    near: (city) => ` قرب موقعك (${city})`,
    score: (label, score) => `تقييم ${label}: ${score} من 10`,
    finding: (criterion, result, note) => `${criterion} (${result}): ${note}`,
  },
  'aeb-Arab': {
    locale: 'ar-TN',
    needs: { mobility: 'الحركة', sensory: 'التوحد والحواس', vision: 'البصر', hearing: 'السمع' },
    overall: 'العام',
    cities: { Tunis: 'تونس', Sousse: 'سوسة', Sfax: 'صفاقس' },
    in: (city) => ` في ${city}`,
    found: (where, names) => `هاذوما البلايص المدققة اللي لقيتهم${where}: ${names}. ورّيتهملك على الخريطة.`,
    sortedBy: (need) => `رتّبتهم حسب التقييم متاع ${need}.`,
    barriers: 'رد بالك: المشاكل اللي تلقاو وقت التدقيق مكتوبة تحت كل بلاصة.',
    none: (where) => `ما لقيت حتى بلاصة مدققة كيما تحب${where}، وما نحبش نخترع.`,
    unknown: 'سامحني، ما نعرفش نجاوبك على هاذي، وما نحبش نقلك حاجة موش متأكد منها. قلي المدينة ونوع البلاصة وشنوة تحتاج، مثلا: «نحب قهوة هادية في تونس».',
    greeting: 'عسلامة! قلي المدينة ونوع البلاصة وشنوة تحتاج، مثلا: «نحب قهوة هادية في تونس».',
    moved: (city) => `هاني نحرك الخريطة لـ${city}.`,
    cleared: 'رجعت الخريطة كيما كانت.',
    focus: (name, city, score) => `هاذي ${name} في ${city}: التقييم العام ${score} على 10. هاني نحللك الصفحة متاعها.`,
    near: (city) => ` قريب منك (${city})`,
    score: (label, score) => `تقييم ${label}: ${score} على 10`,
    finding: (criterion, result, note) => `${criterion} (${result}): ${note}`,
  },
  'aeb-Latn': {
    locale: 'fr-TN',
    needs: { mobility: 'el 7araka', sensory: 'el autisme w el 7awas', vision: 'el nadhar', hearing: 'el sma3' },
    overall: 'el 3am',
    cities: { Tunis: 'Tounes', Sousse: 'Soussa', Sfax: 'Sfax' },
    in: (city) => ` fi ${city}`,
    found: (where, names) => `Hethom el blayes el mfa9dine elli l9ithom${where}: ${names}. Warrithomlek 3al carta.`,
    sortedBy: (need) => `Rattebthom 7asb el note mta3 ${need}.`,
    barriers: 'Rod belek: el machekel elli tal9aw wa9t el audit mektouba ta7t kol blasa.',
    none: (where) => `Ma l9it 7atta blasa mfa9da kima t7eb${where}, w ma n7ebch nekhtera3.`,
    unknown: 'Sama7ni, ma na3rafch njeweb 3la hethi, w ma n7ebch n9ollek 7aja mech mt2akked menha. 9olli el mdina, no3 el blasa w chnowa te7taj, mathalan: « n7eb 9ahwa hedya fi tounes ».',
    greeting: '3aslema! 9olli el mdina, no3 el blasa w chnowa te7taj, mathalan: « n7eb 9ahwa hedya fi tounes ».',
    moved: (city) => `Hani n7arrek el carta l ${city}.`,
    cleared: 'Rajja3t el carta kima kenet.',
    focus: (name, city, score) => `Hethi ${name} fi ${city}: el note el 3amma ${score} 3la 10. Hani n7allek el page mte3ha.`,
    near: (city) => ` 9rib menek (${city})`,
    score: (label, score) => `Note ${label}: ${score} 3la 10`,
    finding: (criterion, result, note) => `${criterion} (${result}): ${note}`,
  },
};

/** The interface labels a reply language uses: Tunisian in Arabic letters reads Arabic, Arabizi reads French. */
const labelLanguage = (language: Language): 'fr' | 'ar' | 'en' =>
  language === 'aeb-Arab' ? 'ar' : language === 'aeb-Latn' ? 'fr' : language;

// ---------------------------------------------------------------------------------------------------
// The assistant
// ---------------------------------------------------------------------------------------------------

/** Answers a question like POST /api/assistant/messages would, from the sample places only. */
export function createFakeAssistant({ places, labels, fallbackLanguage = () => 'fr', now = Date.now }: FakeAssistantOptions) {
  const mapPlace = ({ id, name, category, city, position, scores, is_sample, distance_m }: EstablishmentDetails) => ({
    id, name, category, city, position, scores, is_sample, distance_m,
  });

  /** The language of the reply: the one asked for, the message's own, the conversation's, the interface's. */
  const replyLanguage = ({ text, language, history = [] }: AssistantQuestion): Language => {
    if (language) return language;
    const own = detectLanguage(text);
    if (own) return own;
    for (const message of [...history].reverse()) {
      const earlier = message.author === 'user' ? detectLanguage(message.text) : null;
      if (earlier) return earlier;
    }
    return fallbackLanguage();
  };

  /** Reasons and barriers, from the place's scores and the criteria recorded during its audit. */
  const recommend = (place: EstablishmentDetails, need: NeedCode | null, language: Language): RecommendedPlace => {
    const say = PHRASES[language];
    const words = labels(labelLanguage(language));
    const number = new Intl.NumberFormat(say.locale, { maximumFractionDigits: 1 });
    const finding = (c: EstablishmentDetails['criteria'][number]) =>
      say.finding(words.criteria[c.criterion] ?? c.criterion, words.results[c.result] ?? c.result, c.note ?? '');
    const relevant = place.criteria.filter((c) => need === null || c.needs.includes(need));
    const reasons = [
      say.score(need ? say.needs[need] : say.overall, number.format(need ? place.scores[need] : place.scores.overall)),
      ...relevant.filter((c) => c.result === 'met' && c.note).map(finding),
    ];
    // Every criterion found not adapted for the need is a serious barrier, and is always given (8.9).
    const barriers = relevant.filter((c) => c.result === 'not_met').map(finding);
    return { establishment: mapPlace(place), reasons, barriers };
  };

  const reply = (language: Language, text: string, actions: MapAction[] = [], recommended: RecommendedPlace[] = []): AssistantReply => ({
    message: { id: crypto.randomUUID(), author: 'assistant', text, language, created_at: new Date(now()).toISOString() },
    actions,
    places: recommended,
  });

  const nearestCity = (position: Position) => CITIES.reduce((best, city) => {
    const d = (c: City) => (c.center.longitude - position.longitude) ** 2 + (c.center.latitude - position.latitude) ** 2;
    return d(city) < d(best) ? city : best;
  });

  return function answer(question: AssistantQuestion): AssistantReply {
    const language = replyLanguage(question);
    const say = PHRASES[language];
    const text = ` ${fold(question.text)} `;

    if (hasAny(text, CLEAR)) return reply(language, say.cleared, [{ type: 'clear' }]);

    // A place named in full: the longest names first, so "Café Exemple 10" is not read as "Café Exemple 1".
    const named = [...places]
      .sort((a, b) => b.name.length - a.name.length)
      .find((p) => new RegExp(`(^|[^\\p{L}\\p{N}])${fold(p.name)}($|[^\\p{L}\\p{N}])`, 'u').test(text));
    if (named) {
      const score = new Intl.NumberFormat(say.locale, { maximumFractionDigits: 1 }).format(named.scores.overall);
      return reply(language, say.focus(named.name, say.cities[named.city] ?? named.city, score),
        [{ type: 'focus_place', establishment_id: named.id }], [recommend(named, null, language)]);
    }

    let city = CITIES.find((c) => hasAny(text, c.keys)) ?? null;
    const category = Object.keys(CATEGORIES).find((c) => hasAny(text, CATEGORIES[c]!)) ?? null;
    const need = (Object.keys(NEED_WORDS) as NeedCode[]).find((n) => hasAny(text, NEED_WORDS[n])) ?? null;

    if (!category && !need) {
      if (city) {
        const label = say.cities[city.name] ?? city.name;
        return reply(language, say.moved(label), [{ type: 'move_map', label, center: city.center, zoom: 12 }]);
      }
      return reply(language, hasAny(text, GREETING) ? say.greeting : say.unknown);
    }

    // A search. The position, when the person shared it, stands in for a city they did not name.
    let near = false;
    if (!city && question.position) {
      city = nearestCity(question.position);
      near = true;
    }
    const cityLabel = city ? (say.cities[city.name] ?? city.name) : null;
    const where = cityLabel ? (near ? say.near(cityLabel) : say.in(cityLabel)) : '';
    const found = places
      .filter((p) => (!city || p.city === city.name) && (!category || sameCategory(p.category, category)))
      // Sorted by the score of the need, as audited: no other ranking (D-31).
      .sort((a, b) => (need ? b.scores[need] - a.scores[need] : b.scores.overall - a.scores.overall))
      .slice(0, 3);
    if (found.length === 0) return reply(language, say.none(where));

    const recommended = found.map((p) => recommend(p, need, language));
    const sentences = [say.found(where, found.map((p) => p.name).join(', '))];
    if (need) sentences.push(say.sortedBy(say.needs[need]));
    if (recommended.some((r) => r.barriers.length > 0)) sentences.push(say.barriers);
    const actions: MapAction[] = [
      { type: 'set_filters', needs: need ? [need] : [], criteria: [], min_score: null },
      { type: 'show_places', establishment_ids: found.map((p) => p.id) },
    ];
    return reply(language, sentences.join(' '), actions, recommended);
  };
}

/** What the fake microphone "hears": the contract's example (TRANSCRIPTION), in the language asked for. */
export const FAKE_TRANSCRIPTIONS: Record<Language, string> = {
  fr: 'Je cherche un café calme à Tunis',
  en: "I'm looking for a quiet café in Tunis",
  ar: 'أبحث عن مقهى هادئ في تونس',
  'aeb-Arab': 'نحب قهوة هادية في تونس',
  'aeb-Latn': 'n7eb 9ahwa hedya fi tounes',
};
