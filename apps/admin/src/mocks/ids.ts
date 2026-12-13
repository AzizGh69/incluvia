const make = (kind: number | string) => (n: number) => `${kind}0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export const accountId = make(1);
export const establishmentId = make(2);
export const requestId = make(3);
export const auditId = make(4);
export const missionId = make(5);
export const associationId = make(6);
export const evidenceId = make(7);
export const messageId = make(8);
export const conflictId = make(9);
export const reviewId = make('a');
export const alertId = make('b');

/** Demo logins. */
export const DEMO = {
  admin: accountId(1),
  associationTunis: accountId(2),
  associationAriana: accountId(3),
};
