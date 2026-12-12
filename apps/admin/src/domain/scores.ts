import { z } from 'zod';
import type { AuditDetails, Evidence } from '../api/schemas';
import { CRITERIA, type Area } from './ontology';

/** A score typed by a person: 0 to 10, one decimal at most, comma or point. A wrong value is refused, never adjusted. */
export function parseScore(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (!/^\d{1,2}(\.\d)?$/.test(normalized)) return null;
  const value = Number(normalized);
  return value <= 10 ? value : null;
}

export const scoreLineSchema = z
  .object({
    suggested: z.number().nullable(),
    value: z.string().refine((text) => parseScore(text) !== null, 'Entrez un nombre de 0 à 10, avec une décimale au plus.'),
    correction: z.string(),
    published: z.string(),
  })
  .refine((line) => !isCorrected(line) || line.correction.trim() !== '', {
    path: ['correction'],
    message: 'Expliquez pourquoi vous changez le score suggéré.',
  });
export type ScoreLine = z.infer<typeof scoreLineSchema>;

/** A valid value that differs from the suggestion. Scoring a need the AI left empty is not a correction. */
export function isCorrected(line: { suggested: number | null; value: string }): boolean {
  const value = parseScore(line.value);
  return line.suggested !== null && value !== null && value !== line.suggested;
}

export interface ScoreBasis {
  positive: Evidence[];
  mixed: Evidence[];
  negative: Evidence[];
  notApplicable: Evidence[];
  /** Criteria of this need without usable information. */
  unknown: string[];
}

/** The recorded evidence behind one score, so that a person can check it. */
export function scoreBasis(
  area: Area,
  audit: Pick<AuditDetails, 'evidence' | 'unverified' | 'missing_criteria'>,
): ScoreBasis {
  const concerns = (code: Evidence['criterion']) => area === 'overall' || CRITERIA[code].needs.includes(area);
  const evidence = audit.evidence.filter((item) => concerns(item.criterion));
  const unknown = new Set([...audit.unverified.map((item) => item.criterion), ...audit.missing_criteria].filter(concerns));
  return {
    positive: evidence.filter((item) => item.result === 'met'),
    mixed: evidence.filter((item) => item.result === 'partly_met'),
    negative: evidence.filter((item) => item.result === 'not_met'),
    notApplicable: evidence.filter((item) => item.result === 'not_applicable'),
    unknown: [...unknown].map((code) => CRITERIA[code].label),
  };
}

/** Shown next to any score, because a good average can hide one. The team has not defined "critical" yet. */
export function barriers(evidence: Evidence[]): Evidence[] {
  return evidence.filter((item) => item.result === 'not_met');
}
