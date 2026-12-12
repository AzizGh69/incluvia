import type { SessionRole } from '../api/schemas';

/**
 * Life of a mission, from its assignment to the decision of an administrator. PROPOSED: the backend has no
 * mission yet. Three things stay separate: the account status, the request status and this one.
 */
export const MISSION_STATUSES = [
  'assigned', 'accepted', 'declined', 'in_progress', 'submitted', 'under_review', 'returned', 'confirmed', 'rejected',
] as const;
export type MissionStatus = (typeof MISSION_STATUSES)[number];

export const MISSION_LABELS: Record<MissionStatus, string> = {
  assigned: 'À accepter',
  accepted: 'Acceptée',
  declined: 'Déclinée',
  in_progress: 'Audit en cours',
  submitted: 'Rapport envoyé',
  under_review: 'En cours d’examen',
  returned: 'Précisions demandées',
  confirmed: 'Confirmé',
  rejected: 'Rapport refusé',
};

export type MissionAction = 'accept' | 'decline' | 'start' | 'submit' | 'review' | 'return' | 'reject' | 'confirm';

interface Transition {
  from: readonly MissionStatus[];
  to: MissionStatus;
  by: SessionRole;
  needsReason?: boolean;
}

/** The only allowed changes. An association can never confirm, and an administrator can never submit. */
export const TRANSITIONS: Record<MissionAction, Transition> = {
  accept: { from: ['assigned'], to: 'accepted', by: 'association' },
  decline: { from: ['assigned'], to: 'declined', by: 'association', needsReason: true },
  start: { from: ['accepted'], to: 'in_progress', by: 'association' },
  submit: { from: ['in_progress', 'returned'], to: 'submitted', by: 'association' },
  review: { from: ['submitted'], to: 'under_review', by: 'admin' },
  return: { from: ['submitted', 'under_review'], to: 'returned', by: 'admin', needsReason: true },
  reject: { from: ['submitted', 'under_review'], to: 'rejected', by: 'admin', needsReason: true },
  confirm: { from: ['submitted', 'under_review'], to: 'confirmed', by: 'admin' },
};

export function canDo(action: MissionAction, status: MissionStatus, role: SessionRole): boolean {
  const transition = TRANSITIONS[action];
  return transition.by === role && transition.from.includes(status);
}

export type TransitionResult =
  | { ok: true; status: MissionStatus }
  | { ok: false; error: 'forbidden' | 'invalid' | 'reason_required' };

export function nextStatus(action: MissionAction, status: MissionStatus, role: SessionRole, reason?: string): TransitionResult {
  const transition = TRANSITIONS[action];
  if (transition.by !== role) return { ok: false, error: 'forbidden' };
  if (!transition.from.includes(status)) return { ok: false, error: 'invalid' };
  if (transition.needsReason && !reason?.trim()) return { ok: false, error: 'reason_required' };
  return { ok: true, status: transition.to };
}
