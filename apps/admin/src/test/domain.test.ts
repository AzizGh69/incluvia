import { describe, expect, it } from 'vitest';
import { auditDetailsSchema, missionSchema, scoreSchema, type AuditDetails } from '../api/schemas';
import { computeCoverage, publicationBlockers, submissionBlockers } from '../domain/coverage';
import { byUrgency, dashboardStats } from '../domain/dashboard';
import { isCorrected, parseScore, scoreBasis, scoreLineSchema } from '../domain/scores';
import { MISSION_STATUSES, nextStatus, TRANSITIONS, type MissionAction } from '../domain/workflow';
import { CRITERION_CODES } from '../domain/ontology';
import { toConfirmation } from '../features/admin/ReportReview';

const at = '2026-12-12T09:00:00Z';
const uuid = (n: number) => `70000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const evidence = (criterion: AuditDetails['evidence'][number]['criterion'], change: Partial<AuditDetails['evidence'][number]> = {}) => ({
  id: uuid(1), criterion, needs: [], result: 'met' as const, note: null, details: {}, source_message_id: null, updated_at: at, ...change,
});
const audit = (change: Partial<AuditDetails> = {}): AuditDetails =>
  ({ status: 'in_progress', evidence: [], unverified: [], conflicts: [], missing_criteria: [], ...change }) as AuditDetails;

describe('coverage', () => {
  it('starts with nothing assessed', () => {
    const coverage = computeCoverage(audit());
    expect(coverage).toMatchObject({ required: 10, assessed: 0, confirmed: 0 });
    expect(coverage.remaining).toHaveLength(10);
  });

  it('separates what the AI wrote from what a person confirmed', () => {
    const fromAi = evidence('spacing', { source_message_id: uuid(2) });
    expect(computeCoverage(audit({ evidence: [fromAi] })).states.spacing).toBe('awaiting_confirmation');
    expect(computeCoverage(audit({ evidence: [evidence('spacing')] })).states.spacing).toBe('confirmed_met');
    // Confirmed on this device, for the current backend which cannot store it.
    expect(computeCoverage(audit({ evidence: [fromAi] }), { spacing: at }).states.spacing).toBe('confirmed_met');
    // Changed since then: to confirm again.
    expect(computeCoverage(audit({ evidence: [fromAi] }), { spacing: '2026-12-12T08:00:00Z' }).awaiting).toBe(1);
  });

  it('counts a confirmed negative result as assessed, not as missing', () => {
    const coverage = computeCoverage(audit({ evidence: CRITERION_CODES.map((code) => evidence(code, { result: 'not_met' })) }));
    expect(coverage).toMatchObject({ confirmed: 10, unknown: 0, remaining: [] });
    expect(coverage.states.braille_menu).toBe('confirmed_not_met');
  });

  it('keeps unknown, not applicable and conflicting apart', () => {
    const coverage = computeCoverage(audit({
      evidence: [evidence('table_height', { result: 'not_applicable' }), evidence('wheelchair_ramps')],
      unverified: [{ criterion: 'ambiance', reason: 'x' }],
      conflicts: [{ id: uuid(3), criterion: 'wheelchair_ramps', question: 'x', observations: [{ text: 'a' }, { text: 'b' }], options: [], status: 'open', resolution: null }],
    }));
    expect(coverage).toMatchObject({ confirmed: 0, notApplicable: 1, unknown: 1, conflicting: 1 });
    expect(coverage.byNeed.mobility).toEqual({ settled: 1, required: 4 });
    expect(submissionBlockers(coverage, 2)).toHaveLength(3); // unsent, contradiction, missing: not the unknown one
  });

  it('refuses to publish an unknown criterion, but lets it be submitted', () => {
    const almost = audit({
      evidence: CRITERION_CODES.filter((code) => code !== 'ambiance').map((code) => evidence(code)),
      unverified: [{ criterion: 'ambiance', reason: 'x' }],
    });
    expect(submissionBlockers(computeCoverage(almost))).toEqual([]);
    expect(publicationBlockers(almost)).toEqual(['Information inconnue : Ambiance.']);
  });
});

describe('workflow', () => {
  it('follows the normal path', () => {
    const path: [MissionAction, 'admin' | 'association'][] = [
      ['accept', 'association'], ['start', 'association'], ['submit', 'association'], ['review', 'admin'], ['confirm', 'admin'],
    ];
    let status = 'assigned' as (typeof MISSION_STATUSES)[number];
    for (const [action, role] of path) {
      const result = nextStatus(action, status, role);
      if (!result.ok) throw new Error(`${action} refused`);
      status = result.status;
    }
    expect(status).toBe('confirmed');
  });

  it('never lets an association decide about its own report', () => {
    for (const action of ['review', 'return', 'reject', 'confirm'] as const) {
      expect(nextStatus(action, 'submitted', 'association', 'reason')).toEqual({ ok: false, error: 'forbidden' });
    }
  });

  it('never confirms an audit that was not submitted', () => {
    for (const status of MISSION_STATUSES.filter((item) => !['submitted', 'under_review'].includes(item))) {
      expect(nextStatus('confirm', status, 'admin')).toEqual({ ok: false, error: 'invalid' });
    }
  });

  it('asks for a reason to decline, return or reject', () => {
    for (const [action, transition] of Object.entries(TRANSITIONS).filter(([, item]) => item.needsReason)) {
      expect(nextStatus(action as MissionAction, transition.from[0], transition.by, '  ')).toEqual({ ok: false, error: 'reason_required' });
    }
  });
});

describe('scores', () => {
  it.each([['0', 0], ['10', 10], ['7,5', 7.5], [' 6.5 ', 6.5]])('accepts %s', (text, value) => expect(parseScore(text)).toBe(value));
  it.each(['', '11', '10,1', '-1', '7,55', 'abc', '1e1', 'NaN'])('refuses "%s" instead of adjusting it', (text) => expect(parseScore(text)).toBeNull());

  it('needs a reason only when a suggestion is changed', () => {
    const line = { suggested: 7.5, value: '7,5', correction: '', published: '' };
    expect(isCorrected(line)).toBe(false);
    expect(scoreLineSchema.safeParse(line).success).toBe(true);
    expect(scoreLineSchema.safeParse({ ...line, value: '5' }).success).toBe(false);
    expect(scoreLineSchema.safeParse({ ...line, value: '5', correction: 'Rampe bloquée' }).success).toBe(true);
    expect(scoreLineSchema.safeParse({ ...line, suggested: null, value: '5' }).success).toBe(true);
  });

  it('marks a score outside 0 to 10 as invalid without giving it a value', () => {
    const score = { area: 'mobility', suggested_value: 14, confirmed_value: null, reason: 'x', criteria: [] };
    expect(scoreSchema.parse(score)).toMatchObject({ area: 'mobility', suggested_value: null, invalid: true });
    expect(scoreSchema.safeParse({ area: 'unknown' }).success).toBe(false);
  });

  it('links a score to the evidence of its need', () => {
    const basis = scoreBasis('mobility', audit({
      evidence: [evidence('wheelchair_ramps', { result: 'not_met' }), evidence('ambiance'), evidence('spacing')],
      missing_criteria: ['toilet_passage', 'braille_menu'],
    }));
    expect(basis.negative.map((item) => item.criterion)).toEqual(['wheelchair_ramps']);
    expect(basis.positive.map((item) => item.criterion)).toEqual(['spacing']);
    expect(basis.unknown).toEqual(['Accès aux toilettes']);
  });

  it('sends the corrections and only the texts that changed', () => {
    const same = { suggested: 7, value: '7', correction: '', published: 'Texte' };
    const body = toConfirmation(
      { overall: same, mobility: { ...same, value: '4,5', correction: ' Rampe bloquée ' }, sensory: same, vision: { ...same, published: 'Nouveau' }, hearing: same },
      { overall: 'Texte', mobility: 'Texte', sensory: 'Texte', vision: 'Texte', hearing: 'Texte' },
    );
    expect(body).toEqual({
      scores: { overall: 7, mobility: 4.5, sensory: 7, vision: 7, hearing: 7 },
      reasons: { vision: 'Nouveau' }, correction_reasons: { mobility: 'Rampe bloquée' },
    });
  });
});

describe('dashboard', () => {
  const mission = (status: string, summary = {}) =>
    ({ status, submitted_at: at, summary: { barriers: 0, conflicts: 0, unknown: 0, missing: 0, ...summary } }) as ReturnType<typeof missionSchema.parse>;

  it('counts from the lists, and leaves out what the server does not have', () => {
    const request = (id: string, status: string) => ({ status, establishment: { id } }) as never;
    const stats = dashboardStats([], [request('a', 'pending'), request('b', 'published'), request('b', 'published')]);
    expect(stats).toMatchObject({ pendingRequests: 1, published: 1, toReview: undefined });
    expect(dashboardStats([], [], [], [mission('submitted'), mission('returned')])).toMatchObject({ toReview: 1, returned: 1 });
  });

  it('puts contradictions first', () => {
    const [calm, barrier, conflict] = [mission('submitted'), mission('submitted', { barriers: 3 }), mission('submitted', { conflicts: 1 })];
    expect([calm, barrier, conflict].sort(byUrgency)).toEqual([conflict, barrier, calm]);
  });
});

it('refuses an audit with an unknown criterion', () => {
  expect(auditDetailsSchema.safeParse({ evidence: [evidence('spacing'), { ...evidence('spacing'), criterion: 'lift' }] }).success).toBe(false);
});
