/*
 * The everyday questions that need no AI: "hello", "what does verified mean?", "how do I write a review?", "where is it?".
 * The answers are fixed texts of the interface (`local.say`), or facts read from the profile. Nothing is made up: a
 * question that is not recognised gets "I did not understand", with what can be asked.
 */

/** About the app. Each one has its text in `local.say`. */
export const TOPICS = ['greeting', 'thanks', 'help', 'verified', 'levels', 'review', 'business', 'account', 'preferences', 'privacy', 'languages'] as const;
/** About one place, read from its profile. */
export const FACTS = ['address', 'phone', 'hours', 'price', 'visitors'] as const;
export type Topic = (typeof TOPICS)[number];
export type Fact = (typeof FACTS)[number];
/** What the answer says. `openPlace`: the question is about a place, and none is open. */
export type Said = Topic | Fact | 'count' | 'unknown' | 'openPlace';

/** Lower case, without accents, Arabic vowels or hamza, and with one kind of apostrophe. */
export const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ٟ]/g, '').replace(/[’'-]/g, ' ');

/** Questions about using the app, read before looking for places: "add my restaurant" does not look for a restaurant. */
const FIRST: [Topic, RegExp][] = [
  ['business', /(ajouter|inscrire|enregistrer|referencer|proposer)\b.*\b(lieu|etablissement|commerce|restaurant|cafe|hotel|boutique|entreprise)|(gerant|proprietaire|patron)\b|\b(add|register|list)\b.*\b(place|business|restaurant|cafe|hotel|shop)\b|business owner|(اضافة|اضيف|تسجيل|نسجل|نزيد).*(مكان|محل|مطعم|مقهى|مؤسسة)|صاحب (محل|مطعم|مقهى)/],
  ['review', /(ecrire|laisser|donner|publier|poster|mettre|noter)\b.*\b(avis|commentaire|note|lieu)\b|\b(write|leave|post|give|add)\b.*\b(review|comment|rating)|(اكتب|نكتب|اضافة|نحط|كتابة).*(راي|تقييم|تعليق|افي)/],
  ['preferences', /\b(changer|modifier|regler|definir|choisir)\b.*\b(preferences?|besoins?)|\b(change|edit|set)\b.*\b(preferences?|needs?)|(تغيير|تعديل|نبدل).*(تفضيلات|احتياجات)/],
];

const THEN: [Topic, RegExp][] = [
  ['verified', /verifi|certifi|controle par|qui (controle|evalue|visite)|fiable|\bverified|\bverif|reliable|who checks|موثق|موثوق|تحقق|متحقق/],
  ['levels', /\bscores?\b|\bniveaux?\b|symbole|icone|pictogramme|couleurs?\b|\bicons?\b|symbols?|colou?rs?\b|رموز|الوان|درجات/],
  ['account', /\bcompte\b|connexion|me connecter|m inscrire|mot de passe|\baccount|log ?in|sign ?(in|up)|password|حساب|تسجيل الدخول|كلمة (السر|المرور)/],
  ['preferences', /preference|تفضيلات/],
  ['privacy', /confidentialite|vie privee|mes donnees|donnees personnelles|privacy|my data|personal data|خصوصية|بياناتي|معطياتي/],
  ['languages', /quelles? langues?|parles? (francais|arabe|anglais|tunisien)|which languages?|speak (french|arabic|english)|تحكي (بال)?(عربي|تونسي|فرنسي)|تتكلم/],
  ['help', /\baide\b|\baider\b|que (peux|sais) tu|tu (peux|sais) faire|qu est ce que tu|qui es tu|c est quoi|comment (ca|tu|utiliser|chercher|faire)|\bhelp\b|what (can|do) you|who are you|how (do|does|to|can)|what is (this|incluvia)|incluvia|مساعدة|ساعدني|عاوني|شنو[ةا]? (تنجم|تعمل)|ماذا يمكنك|من انت|شكون انت|كيفاش|كيف (استعمل|استخدم|ابحث)/],
  ['thanks', /\bmerci|\bthanks?\b|thank you|شكرا|يعيشك|بارك الله|3ay?chek|\bchokran/],
  ['greeting', /^\s*(salut|bonjour|bonsoir|coucou|hello|hi|hey|good (morning|evening)|sa?lem|aslema|3aslema|ahla)\b|^\s*(السلام|سلام|مرحبا|عسلامة|اهلا|صباح|مساء)/],
];

const FACT_WORDS: [Fact, RegExp][] = [
  ['hours', /horaires?|\bouvert|\bouvre|\bferme\b|\bfermeture|opening|\bhours?\b|\bopen\b|\bcloses?\b|اوقات|توقيت|يحل|يسكر|يفتح|مفتوح/],
  ['price', /\bprix\b|\bcher\b|\btarifs?\b|\bcoute|\bprices?\b|expensive|\bcost|how much|سعر|اسعار|غالي|قداش سومو|بقداش/],
  ['phone', /telephone|\btel\b|numero|appeler|\bphone|\bcall\b|هاتف|تليفون|نومرو|رقم/],
  ['address', /adresse|\bou (est|se trouve|ca se trouve|c est)|\baddress|\bwhere\b|itineraire|directions|عنوان|اين|وين/],
  ['visitors', /\bavis\b|commentaires?|\breviews?\b|opinions?|que (disent|pensent)|what do (people|visitors)|اراء|تقييمات|تعليقات/],
];

const first = <T>(words: [T, RegExp][], text: string): T | null => words.find(([, pattern]) => pattern.test(text))?.[0] ?? null;

export const isCount = (question: string) => /\bcombien (de|d|y a)\b|\bhow many\b|\bnombre de\b|كم (عدد|يوجد|من)|قداش (من|فما)|9ad?dech/.test(plain(question));
export const asksFirst = (question: string): Topic | null => first(FIRST, plain(question));
export const asksAboutApp = (question: string): Topic | null => first(THEN, plain(question));
export const asksFact = (question: string): Fact | null => first(FACT_WORDS, plain(question));
