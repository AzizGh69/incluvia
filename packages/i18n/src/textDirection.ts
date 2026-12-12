/**
 * The direction to show a text in: "rtl" when it is mostly written in Arabic letters, otherwise "ltr".
 *
 * Made for the chat (D-25, D-26), whose messages can be in any language whatever the interface shows:
 * Tunisian Derja in Arabic letters is shown right to left, and Derja in Arabizi, which uses Latin
 * letters and digits for some sounds ("3aslema", "7aja"), left to right.
 *
 * Only letters count: digits, punctuation, spaces and emoji are ignored. This is more reliable than
 * dir="auto", which looks at the first letter only, so "Café Zitouna وين؟" would show left to right.
 * A text with no letters at all gets `fallback`.
 */
export function textDirection(text: string, fallback: 'ltr' | 'rtl' = 'ltr'): 'ltr' | 'rtl' {
  const arabic = text.match(/\p{Script=Arabic}/gu)?.length ?? 0;
  // Every other letter (Latin, and any other script) reads left to right here.
  const other = (text.match(/\p{L}/gu)?.length ?? 0) - arabic;
  if (arabic === 0 && other === 0) return fallback;
  return arabic > other ? 'rtl' : 'ltr';
}
