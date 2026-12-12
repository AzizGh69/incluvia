/** A plain check before sending; the API checks the address again. */
export const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/** Emails are always written left to right, in Arabic too (for Hiba's TextField, which has no `dir` prop). */
export const ltrInput = '[&_input]:[direction:ltr]';
