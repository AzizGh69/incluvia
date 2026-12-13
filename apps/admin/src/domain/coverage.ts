import type { AuditDetails, Evidence } from '../api/schemas';
import { CRITERIA, CRITERION_CODES, NEED_CODES, type CriterionCode, type NeedCode } from './ontology';

export type CriterionState =
  | 'not_assessed'
  | 'awaiting_confirmation'
  | 'conflicting'
  | 'unknown'
  | 'confirmed_met'
  | 'confirmed_partly_met'
  | 'confirmed_not_met'
  | 'not_applicable';

export const STATE_LABELS: Record<CriterionState, string> = {
  not_assessed: 'Pas encore évalué',
  awaiting_confirmation: 'À confirmer',
  conflicting: 'Contradictoire',
  unknown: 'Inconnu',
  confirmed_met: 'Confirmé : adapté',
  confirmed_partly_met: 'Confirmé : partiellement adapté',
  confirmed_not_met: 'Confirmé : non adapté',
  not_applicable: 'Non applicable',
};

/** Criteria confirmed on this device only: criterion → `updated_at` of the evidence that was confirmed. */
export type LocalConfirmations = Partial<Record<CriterionCode, string>>;

export type CoverageInput = Pick<AuditDetails, 'evidence' | 'unverified' | 'conflicts' | 'status'>;

/**
 * Whether a person has confirmed the evidence. Without the proposed `confirmation` field, evidence that
 * still points to a chat message was written by the AI and waits for a person.
 */
export function isConfirmed(evidence: Evidence, auditStatus: AuditDetails['status'], local: LocalConfirmations = {}): boolean {
  if (auditStatus === 'confirmed') return true;
  if (evidence.confirmation) return evidence.confirmation !== 'pending';
  return evidence.source_message_id === null || local[evidence.criterion] === evidence.updated_at;
}

export function criterionState(code: CriterionCode, audit: CoverageInput, local?: LocalConfirmations): CriterionState {
  if (audit.conflicts.some((conflict) => conflict.criterion === code && conflict.status === 'open')) return 'conflicting';
  if (audit.unverified.some((item) => item.criterion === code)) return 'unknown';
  const evidence = audit.evidence.find((item) => item.criterion === code);
  if (!evidence) return 'not_assessed';
  if (!isConfirmed(evidence, audit.status, local)) return 'awaiting_confirmation';
  return evidence.result === 'not_applicable' ? 'not_applicable' : `confirmed_${evidence.result}`;
}

export interface Coverage {
  states: Record<CriterionCode, CriterionState>;
  required: number;
  /** Something was said about it, confirmed or not. */
  assessed: number;
  /** Checked by a person, whatever the result. "Not applicable" is counted apart. */
  confirmed: number;
  notApplicable: number;
  unknown: number;
  conflicting: number;
  awaiting: number;
  remaining: CriterionCode[];
  /** Settled criteria (confirmed or not applicable) for each need. */
  byNeed: Record<NeedCode, { settled: number; required: number }>;
  /** The same for the criteria that count towards no need (D-52). */
  general: { settled: number; required: number };
}

const settledStates: readonly CriterionState[] = [
  'confirmed_met', 'confirmed_partly_met', 'confirmed_not_met', 'not_applicable',
];

/** How complete the audit is. It says nothing about how accessible the place is. Always worked out from the evidence. */
export function computeCoverage(audit: CoverageInput, local?: LocalConfirmations): Coverage {
  const states = Object.fromEntries(
    CRITERION_CODES.map((code) => [code, criterionState(code, audit, local)]),
  ) as Record<CriterionCode, CriterionState>;
  const count = (...wanted: CriterionState[]) => CRITERION_CODES.filter((code) => wanted.includes(states[code])).length;
  const remaining = CRITERION_CODES.filter((code) => states[code] === 'not_assessed');
  const progress = (codes: CriterionCode[]) =>
    ({ required: codes.length, settled: codes.filter((code) => settledStates.includes(states[code])).length });
  const byNeed = Object.fromEntries(
    NEED_CODES.map((need) => [need, progress(CRITERION_CODES.filter((code) => CRITERIA[code].needs.includes(need)))]),
  ) as Coverage['byNeed'];
  return {
    states,
    required: CRITERION_CODES.length,
    assessed: CRITERION_CODES.length - remaining.length,
    confirmed: count('confirmed_met', 'confirmed_partly_met', 'confirmed_not_met'),
    notApplicable: count('not_applicable'),
    unknown: count('unknown'),
    conflicting: count('conflicting'),
    awaiting: count('awaiting_confirmation'),
    remaining,
    byNeed,
    general: progress(CRITERION_CODES.filter((code) => CRITERIA[code].needs.length === 0)),
  };
}

/** What stops an association from sending its report. Unknown criteria are allowed: they are sent as unknown. */
export function submissionBlockers(coverage: Coverage, unsent = 0): string[] {
  const blockers: string[] = [];
  if (unsent > 0) blockers.push(`${unsent} élément(s) pas encore envoyé(s) au serveur.`);
  if (coverage.conflicting > 0) blockers.push(`${coverage.conflicting} contradiction(s) à clarifier.`);
  if (coverage.awaiting > 0) blockers.push(`${coverage.awaiting} observation(s) à confirmer ou corriger.`);
  if (coverage.remaining.length > 0) {
    blockers.push(`${coverage.remaining.length} critère(s) sans réponse : évaluez-les ou marquez-les comme inconnus.`);
  }
  return blockers;
}

/** What stops an administrator from publishing. The backend refuses to publish with a missing criterion. */
export function publicationBlockers(audit: CoverageInput): string[] {
  const coverage = computeCoverage(audit);
  const blockers: string[] = [];
  const names = (state: CriterionState) =>
    CRITERION_CODES.filter((code) => coverage.states[code] === state).map((code) => CRITERIA[code].label).join(', ');
  if (coverage.conflicting) blockers.push(`Contradiction non résolue : ${names('conflicting')}.`);
  if (coverage.unknown) blockers.push(`Information inconnue : ${names('unknown')}.`);
  if (coverage.remaining.length) blockers.push(`Critère non évalué : ${names('not_assessed')}.`);
  if (audit.evidence.some((item) => item.confirmation === 'pending')) {
    blockers.push('Une observation de l’assistant n’a pas été confirmée par l’auditeur.');
  }
  return blockers;
}
