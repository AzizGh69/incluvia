import type { useTranslation } from '@dauphine-ey/i18n';

type Translate = ReturnType<typeof useTranslation>['t'];

const KNOWN = [
  'cafe', 'restaurant', 'hotel', 'shop', 'museum', 'pharmacy', 'health', 'culture', 'administration', 'other',
] as const;

/** The API sends a code for the categories that a business can choose. The final list is open: another one is shown as written. */
export function categoryLabel(t: Translate, category: string): string {
  const code = KNOWN.find((item) => item === category);
  return code ? t(`categories.${code}`) : category;
}
