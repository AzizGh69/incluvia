import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { I18nProvider } from 'react-aria-components';
import type { TextSize } from './comfort';

/** Interface languages. Derja waits for Q-07 (interface or chat only, and which script). */
export type UiLocale = 'fr' | 'ar' | 'en';
export type NeedKey = 'mobility' | 'sensory' | 'vision' | 'hearing';
export type ScoreLevel = 'high' | 'mid' | 'low' | 'none';
/** Request statuses from CONTEXT.md section 6 (still proposed, Q-06). */
export type RequestStatus = 'pending' | 'visitPlanned' | 'visited' | 'published' | 'rejected';

export const NEEDS: readonly NeedKey[] = ['mobility', 'sensory', 'vision', 'hearing'];

/** Full locale tags: Tunisian formats for French and Arabic (Arabic keeps the digits 0-9). */
export const LOCALE_TAGS: Record<UiLocale, string> = { fr: 'fr-TN', ar: 'ar-TN', en: 'en-GB' };

export function directionOf(locale: UiLocale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

/** The few texts the shared components display themselves. */
export interface UiStrings {
  overall: string;
  needs: Record<NeedKey, string>;
  levels: Record<ScoreLevel, string>;
  outOf10: string;
  /** Sentence read by screen readers for a score, for example "Mobilité : 8,5 sur 10 (Très accessible)". */
  scoreSentence: (subject: string, score: string | null, level: string) => string;
  /** Sentence read by screen readers for a star rating, for example "4,5 étoiles sur 5". */
  starsSentence: (value: string) => string;
  /** Name of one option in the star input, for example "3 étoiles". */
  starOption: (count: number) => string;
  statuses: Record<RequestStatus, string>;
  chatAuthors: { me: string; assistant: string };
  required: string;
  comfort: {
    title: string;
    calm: string;
    calmHelp: string;
    textSize: string;
    sizes: Record<TextSize, string>;
    spacing: string;
    spacingHelp: string;
  };
}

export const uiStrings: Record<UiLocale, UiStrings> = {
  fr: {
    overall: 'Score global',
    needs: { mobility: 'Mobilité', sensory: 'Autisme et sensoriel', vision: 'Vue', hearing: 'Audition' },
    levels: { high: 'Très accessible', mid: 'Partiellement accessible', low: 'Peu accessible', none: 'Non évalué' },
    outOf10: 'sur 10',
    scoreSentence: (subject, score, level) =>
      score === null ? `${subject} : ${level}` : `${subject} : ${score} sur 10 (${level})`,
    starsSentence: (value) => `${value} ${parseFloat(value.replace(',', '.')) < 2 ? 'étoile' : 'étoiles'} sur 5`,
    starOption: (count) => (count === 1 ? '1 étoile' : `${count} étoiles`),
    statuses: {
      pending: 'En attente',
      visitPlanned: 'Visite planifiée',
      visited: 'Visitée, à confirmer',
      published: 'Publiée',
      rejected: 'Refusée',
    },
    chatAuthors: { me: 'Vous', assistant: 'Assistant' },
    required: 'obligatoire',
    comfort: {
      title: 'Confort de lecture',
      calm: 'Mode calme',
      calmHelp: 'Pour les yeux fatigués ou la basse vision : textes et bords plus nets, sans éblouissement ni mouvement.',
      textSize: 'Taille du texte',
      sizes: { normal: 'Normale', large: 'Grande', larger: 'Très grande' },
      spacing: 'Texte plus espacé',
      spacingHelp: 'Plus d’espace entre les lignes, les mots et les lettres.',
    },
  },
  ar: {
    overall: 'التقييم العام',
    needs: { mobility: 'الحركة', sensory: 'التوحد والحواس', vision: 'البصر', hearing: 'السمع' },
    levels: { high: 'وصول سهل', mid: 'وصول جزئي', low: 'وصول صعب', none: 'غير مقيّم' },
    outOf10: 'من 10',
    scoreSentence: (subject, score, level) =>
      score === null ? `${subject}: ${level}` : `${subject}: ${score} من 10 (${level})`,
    starsSentence: (value) => `${value} من 5 نجوم`,
    starOption: (count) => (count === 1 ? 'نجمة واحدة' : count === 2 ? 'نجمتان' : `${count} نجوم`),
    statuses: {
      pending: 'قيد الانتظار',
      visitPlanned: 'زيارة مبرمجة',
      visited: 'تمت الزيارة، بانتظار التأكيد',
      published: 'منشور',
      rejected: 'مرفوض',
    },
    chatAuthors: { me: 'أنت', assistant: 'المساعد' },
    required: 'إلزامي',
    comfort: {
      title: 'راحة القراءة',
      calm: 'الوضع الهادئ',
      calmHelp: 'للعيون المتعبة أو ضعف البصر: نصوص وحدود أوضح، دون وهج ولا حركة.',
      textSize: 'حجم النص',
      sizes: { normal: 'عادي', large: 'كبير', larger: 'كبير جدًا' },
      spacing: 'نص أكثر تباعدًا',
      spacingHelp: 'مسافة أكبر بين الأسطر والكلمات.',
    },
  },
  en: {
    overall: 'Overall score',
    needs: { mobility: 'Mobility', sensory: 'Autism and sensory', vision: 'Vision', hearing: 'Hearing' },
    levels: { high: 'Very accessible', mid: 'Partly accessible', low: 'Hard to access', none: 'Not rated' },
    outOf10: 'out of 10',
    scoreSentence: (subject, score, level) =>
      score === null ? `${subject}: ${level}` : `${subject}: ${score} out of 10 (${level})`,
    starsSentence: (value) => `${value} ${value === '1' ? 'star' : 'stars'} out of 5`,
    starOption: (count) => (count === 1 ? '1 star' : `${count} stars`),
    statuses: {
      pending: 'Pending',
      visitPlanned: 'Visit planned',
      visited: 'Visited, awaiting confirmation',
      published: 'Published',
      rejected: 'Rejected',
    },
    chatAuthors: { me: 'You', assistant: 'Assistant' },
    required: 'required',
    comfort: {
      title: 'Reading comfort',
      calm: 'Calm mode',
      calmHelp: 'For tired eyes or low vision: clearer text and edges, no glare and no movement.',
      textSize: 'Text size',
      sizes: { normal: 'Normal', large: 'Large', larger: 'Extra large' },
      spacing: 'Wider text spacing',
      spacingHelp: 'More space between lines, words and letters.',
    },
  },
};

interface UiContextValue {
  locale: UiLocale;
  strings: UiStrings;
  formatNumber: (value: number) => string;
  formatTime: (value: Date) => string;
}

function makeContext(locale: UiLocale, strings?: UiStrings): UiContextValue {
  const numbers = new Intl.NumberFormat(LOCALE_TAGS[locale], { maximumFractionDigits: 1 });
  const times = new Intl.DateTimeFormat(LOCALE_TAGS[locale], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return {
    locale,
    strings: strings ?? uiStrings[locale],
    formatNumber: (value) => numbers.format(value),
    formatTime: (value) => times.format(value),
  };
}

const UiContext = createContext<UiContextValue>(makeContext('fr'));

export interface UiProviderProps {
  locale?: UiLocale;
  /** Replace the built-in texts, for example with ones coming from react-i18next. */
  strings?: UiStrings;
  children: ReactNode;
}

/**
 * Gives the components their language. Put it once around the app, and set
 * lang and dir on <html> to match (see directionOf).
 */
export function UiProvider({ locale = 'fr', strings, children }: UiProviderProps) {
  const value = useMemo(() => makeContext(locale, strings), [locale, strings]);
  return (
    <UiContext value={value}>
      <I18nProvider locale={LOCALE_TAGS[locale]}>{children}</I18nProvider>
    </UiContext>
  );
}

export function useUi(): UiContextValue {
  return useContext(UiContext);
}
