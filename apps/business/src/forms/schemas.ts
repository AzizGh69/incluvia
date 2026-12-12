/*
  The rules of each form, written once with Zod. Limits come from the API contract (backend/openapi.json).
  Each message is the name of a translated text, so errors follow the language chosen.
*/
import { z } from 'zod';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Digits, spaces, dots, dashes and brackets, with an optional "+" at the start. */
const PHONE_PATTERN = /^\+?[\d\s().-]{6,25}$/;

/** Box around Tunisia: a marker outside it is almost always a mistake. */
export const TUNISIA_BOX = { west: 7.5, south: 30.2, east: 11.6, north: 37.6 };

const requiredText = (max: number) =>
  z
    .string()
    .trim()
    .min(1, { error: 'errors.required', abort: true })
    .max(max, { error: 'errors.tooLong' });

/** An optional text: empty becomes null, which is what the API expects. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: 'errors.tooLong' })
    .transform((value) => value || null);

const email = z
  .string()
  .trim()
  .min(1, { error: 'errors.required', abort: true })
  .regex(EMAIL_PATTERN, { error: 'errors.email' });

export const signUpSchema = z.object({
  display_name: requiredText(120),
  email,
  password: z
    .string()
    .min(1, { error: 'errors.required', abort: true })
    .min(8, { error: 'errors.passwordShort' })
    .max(128, { error: 'errors.tooLong' }),
});

export type SignUpInput = z.input<typeof signUpSchema>;

export const CATEGORIES = [
  'cafe',
  'restaurant',
  'hotel',
  'shop',
  'museum',
  'pharmacy',
  'health',
  'culture',
  'administration',
  'other',
] as const;

const position = z
  .object({ longitude: z.number(), latitude: z.number() })
  .nullable()
  .transform((value, ctx) => {
    if (!value) {
      ctx.addIssue({ code: 'custom', message: 'errors.positionRequired' });
      return z.NEVER;
    }
    return value;
  })
  .refine(
    ({ longitude, latitude }) =>
      longitude >= TUNISIA_BOX.west &&
      longitude <= TUNISIA_BOX.east &&
      latitude >= TUNISIA_BOX.south &&
      latitude <= TUNISIA_BOX.north,
    { error: 'errors.positionOutside' },
  );

export const openingSchema = z.object({
  name: requiredText(200),
  // The category stays a code (cafe, hotel…): each app shows it in its own language (Q-12).
  // Starts empty (""), so "nothing chosen" shows the "required" message.
  category: z.string().refine((value) => (CATEGORIES as readonly string[]).includes(value), { error: 'errors.required' }),
  description: optionalText(2000),
  address: requiredText(300),
  city: requiredText(100),
  phone: optionalText(30).refine((value) => value === null || PHONE_PATTERN.test(value), { error: 'errors.phone' }),
  position,
  message: optionalText(2000),
});

export type OpeningInput = z.input<typeof openingSchema>;
export type OpeningOutput = z.output<typeof openingSchema>;

export const updateSchema = z.object({
  services_added: requiredText(2000),
});

export type UpdateInput = z.input<typeof updateSchema>;

/** An optional date from a date field ("2026-12-31", or "" when nothing is chosen, which becomes null). */
const optionalDate = z.string().transform((value) => value || null);

export const promoCodeSchema = z
  .object({
    // Letters of any alphabet, digits, "-" and "_": easy to type and to read aloud at the counter.
    code: requiredText(40)
      .regex(/^[\p{L}\p{N}_-]+$/u, { error: 'errors.codeFormat' })
      .transform((value) => value.toUpperCase()),
    description: requiredText(500),
    valid_from: optionalDate,
    valid_until: optionalDate,
  })
  .refine(({ valid_from, valid_until }) => !valid_from || !valid_until || valid_from <= valid_until, {
    error: 'errors.dateOrder',
    path: ['valid_until'],
  });

export type PromoCodeInput = z.input<typeof promoCodeSchema>;
export type PromoCodeOutput = z.output<typeof promoCodeSchema>;
