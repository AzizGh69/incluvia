/*
  Dates, numbers and categories written the way each language expects
  (for example "8 décembre 2026", "8 December 2026" or "8 ديسمبر 2026").
*/
import { useTranslation } from 'react-i18next';
import type { ParseKeys } from 'i18next';
import { LOCALE_TAGS } from '@dauphine-ey/ui';
import { isLanguage } from './i18n';

export function useFormat() {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  const tag = LOCALE_TAGS[isLanguage(language) ? language : 'fr'];

  return {
    /** "2026-12-08" → "8 décembre 2026". Read as a local day, so it never shifts by a time zone. */
    date(iso: string) {
      const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
      return new Intl.DateTimeFormat(tag, { dateStyle: 'long' }).format(new Date(year, month - 1, day));
    },
    /** ["Mobilité", "Vue"] → "Mobilité et Vue" (or "الحركة والبصر"). */
    list(items: string[]) {
      return new Intl.ListFormat(tag, { type: 'conjunction' }).format(items);
    },
    number(value: number, maximumFractionDigits = 1) {
      return new Intl.NumberFormat(tag, { maximumFractionDigits }).format(value);
    },
    /** Category codes (cafe, hotel…) in words. An unknown category is shown as it was written (Q-12). */
    category(code: string) {
      return t(`newOpening.categories.${code}` as ParseKeys, { defaultValue: code });
    },
  };
}

/** Average of the stars, to one decimal. */
export function averageStars(stars: number[]) {
  return Math.round((stars.reduce((sum, value) => sum + value, 0) / stars.length) * 10) / 10;
}
