import { http, HttpResponse, type JsonBodyType } from 'msw';
import type { EvidenceChange, Mission, SessionRole } from '../api/schemas';
import { AREAS, CRITERIA, CRITERION_CODES, type CriterionCode } from '../domain/ontology';
import { computeCoverage, publicationBlockers, submissionBlockers } from '../domain/coverage';
import { MISSION_LABELS, nextStatus, type MissionAction } from '../domain/workflow';
import { reviewImage } from './reviewImage';
import { answer } from './scriptedAi';
import { demoScores } from './scores';
import { readState, writeState, type State, type StoredAccount, type StoredAlert, type StoredAudit, type StoredMission, type StoredRequest, type StoredReview } from './store';

/*
 * The fictional server of the demo and of the tests. Same routes, shapes and refusals as backend/app. The routes
 * marked PROPOSED do not exist there yet (docs/API_INTEGRATION.md).
 */

class Refusal extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string = code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const notFound = () => new Refusal(404, 'not_found');
const conflict = (message: string) => new Refusal(409, 'conflict', message);

interface Context {
  state: State;
  account: StoredAccount;
  params: Record<string, string>;
  query: URLSearchParams;
  // Sent by our own client, and only read by this fictional server.
  body: any;
}

/** The role is checked here, as a server must do. Nothing is saved when the request is refused. */
function route(method: 'get' | 'post' | 'put', path: string, role: SessionRole | 'anyone', respond: (context: Context) => unknown) {
  return http[method](`*/api${path}`, async ({ request, params }) => {
    const body = method === 'get' ? null : await request.json().catch(() => ({}));
    const state = readState();
    const id = request.headers.get('Authorization')?.replace('Bearer demo.', '');
    const account = state.accounts.find((item) => item.id === id);
    try {
      if (role !== 'anyone') {
        if (!account) throw new Refusal(401, 'not_logged_in');
        if (account.role !== role || account.status !== 'active') throw new Refusal(403, 'forbidden');
      }
      const query = new URL(request.url).searchParams;
      const result = respond({ state, account: account!, params: params as Record<string, string>, query, body });
      if (method !== 'get') writeState(state);
      return result instanceof Response ? result : HttpResponse.json(result as JsonBodyType);
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      return HttpResponse.json({ code: error.code, message: error.message, fields: [] }, { status: error.status });
    }
  });
}

const now = () => new Date().toISOString();

function find<T extends { id: string }>(items: T[], id: string): T {
  const item = items.find((entry) => entry.id === id);
  if (!item) throw notFound();
  return item;
}

function page<T>(items: T[], query: URLSearchParams) {
  const offset = Number(query.get('offset') ?? 0);
  return { items: items.slice(offset, offset + Number(query.get('limit') ?? 20)), total: items.length };
}

const newest = <T extends { created_at: string }>(items: T[]) =>
  [...items].sort((a, b) => b.created_at.localeCompare(a.created_at));
const chat = (n: number, question: string, needs: string[], category: string | null, city: string | null, topic: string, answer: string | null) => ({
  id: `72000000-0000-4000-8000-00000000000${n}`, conversation_id: `73000000-0000-4000-8000-00000000000${n > 2 ? 2 : 1}`, question, answer,
  language: n === 2 ? 'en' : 'fr', needs, category, city, topic, created_at: `2026-12-12T1${n}:00:00Z`,
});
const DEMO_CHATS = [
  chat(3, 'Les toilettes sont-elles ouvertes ?', ['mobility'], null, null, 'practical', null),
  chat(2, 'Hotel for a deaf person in Sousse', ['hearing'], 'hotel', 'Sousse', 'search', 'Hôtel Exemple shows its alerts on a screen.'),
  chat(1, 'Un café accessible en fauteuil à Sfax ?', ['mobility'], 'cafe', 'Sfax', 'search', 'Le Café Exemple a une entrée de plain-pied.'),
];
const alertOut = (state: State, { establishment_id, ...alert }: StoredAlert) => {
  const place = find(state.establishments, establishment_id);
  const { id, display_name, email } = find(state.accounts, place.owner_id);
  return { ...alert, establishment: nameOf(place), business: { id, display_name, email } };
};
const openAlert = (state: State, id: string) => {
  const alert = find(state.alerts, id);
  if (alert.closed_at) throw conflict('closed');
  return alert;
};
const reviewOut = (state: State, { establishment_id, has_image, ...review }: StoredReview) => ({
  ...review, establishment: nameOf(find(state.establishments, establishment_id)),
  image_url: has_image ? `/api/admin/reviews/${review.id}/image` : null,
});
const nameOf = ({ id, name, category, city }: State['establishments'][number]) => ({ id, name, category, city });

function accountOut(state: State, account: StoredAccount) {
  const places = state.establishments.filter((place) => place.owner_id === account.id);
  const open = state.requests.filter(
    (item) => places.some((place) => place.id === item.establishment_id) && !['published', 'rejected'].includes(item.status),
  );
  const { association_id: _, ...rest } = account;
  return { ...rest, establishment_count: places.length, pending_request_count: open.length };
}

function requestOut(state: State, item: StoredRequest) {
  const place = find(state.establishments, item.establishment_id);
  const owner = find(state.accounts, place.owner_id);
  return {
    id: item.id, establishment: nameOf(place),
    business: { id: owner.id, display_name: owner.display_name, email: owner.email },
    type: item.type, status: item.status, created_at: item.created_at, updated_at: item.updated_at,
  };
}

function summaryOut(state: State, audit: StoredAudit) {
  const { id, display_name } = find(state.accounts, audit.auditor_id);
  return {
    id: audit.id, request_id: audit.request_id, status: audit.status, auditor: { id, display_name },
    planned_for: audit.planned_for, started_at: audit.started_at, finished_at: audit.finished_at, confirmed_at: audit.confirmed_at,
  };
}

/** The audit that counts for a request. The audit of a refused report stays in the history only. */
function currentAudit(state: State, requestId: string) {
  const refused = state.missions.filter((item) => item.status === 'rejected').map((item) => item.audit_id);
  return state.audits.find((audit) => audit.request_id === requestId && !refused.includes(audit.id));
}

function requestDetailsOut(state: State, item: StoredRequest) {
  const { published: _, ...place } = find(state.establishments, item.establishment_id);
  const audit = currentAudit(state, item.id);
  return {
    ...requestOut(state, item), establishment: place, message: item.message, rejection_reason: item.rejection_reason,
    published_at: item.published_at, audit: audit ? summaryOut(state, audit) : null,
  };
}

const missing = (audit: StoredAudit) =>
  CRITERION_CODES.filter((code) => !audit.evidence.some((item) => item.criterion === code));

function missionOut(state: State, mission: StoredMission): Mission {
  const request = find(state.requests, mission.request_id);
  const place = find(state.establishments, request.establishment_id);
  const association = find(state.associations, mission.association_id);
  const audit = state.audits.find((item) => item.id === mission.audit_id);
  const coverage = audit && computeCoverage(audit);
  const { association_id: _, ...rest } = mission;
  return {
    ...rest, request_type: request.type, business_message: request.message,
    establishment: { ...nameOf(place), address: place.address, phone: place.phone },
    association: { id: association.id, name: association.name },
    summary: {
      barriers: audit?.evidence.filter((item) => item.result === 'not_met').length ?? 0,
      conflicts: coverage?.conflicting ?? 0,
      unknown: coverage?.unknown ?? 0,
      missing: coverage?.remaining.length ?? CRITERION_CODES.length,
    },
  };
}

function auditOut(state: State, audit: StoredAudit) {
  const request = find(state.requests, audit.request_id);
  const mission = state.missions.find((item) => item.audit_id === audit.id);
  return {
    ...summaryOut(state, audit), establishment: nameOf(find(state.establishments, request.establishment_id)),
    evidence: audit.evidence, missing_criteria: missing(audit), scores: audit.scores,
    mission: mission ? missionOut(state, mission) : null, unverified: audit.unverified, conflicts: audit.conflicts,
  };
}

function associationOut(state: State, association: State['associations'][number]) {
  const missions = state.missions.filter((item) => item.association_id === association.id);
  return {
    ...association,
    active_missions: missions.filter((item) => ['assigned', 'accepted', 'in_progress', 'returned'].includes(item.status)).length,
    submitted_reports: missions.filter((item) => item.submitted_at).length,
  };
}

/** A mission of another association answers 404, so that nothing says it exists. */
function ownMission(state: State, account: StoredAccount, id: string) {
  const mission = find(state.missions, id);
  if (mission.association_id !== account.association_id) throw notFound();
  return mission;
}

/** The audit, if this account may read it. With `allowed`, also if it may still be changed. */
function auditFor(scope: SessionRole, { state, account, params }: Context, ...allowed: StoredAudit['status'][]) {
  const audit = find(state.audits, params.id);
  const mission = state.missions.find((item) => item.audit_id === audit.id);
  if (scope === 'association') {
    if (!mission || mission.association_id !== account.association_id) throw notFound();
    if (allowed.length && !['in_progress', 'returned'].includes(mission.status)) throw conflict('The report was already sent.');
  }
  // An administrator decides about the report of an association, but never rewrites its observations.
  if (scope === 'admin' && allowed.length && mission) throw new Refusal(403, 'forbidden');
  if (allowed.length && !allowed.includes(audit.status)) throw conflict(`This is not possible while the audit is ${audit.status}.`);
  return audit;
}

function act(state: State, mission: StoredMission, action: MissionAction, account: StoredAccount, reason?: string) {
  const result = nextStatus(action, mission.status, account.role as SessionRole, reason);
  if (!result.ok) {
    if (result.error === 'forbidden') throw new Refusal(403, 'forbidden');
    if (result.error === 'reason_required') throw new Refusal(422, 'invalid_input');
    throw conflict(`${action} is not possible while the mission is ${mission.status}.`);
  }
  mission.status = result.status;
  mission.reason = reason?.trim() || null;
  mission.updated_at = now();
  mission.history.push({
    at: mission.updated_at, by: account.display_name, action: MISSION_LABELS[result.status], reason: mission.reason,
  });
  find(state.requests, mission.request_id).updated_at = mission.updated_at;
}

const newAudit = (request: StoredRequest, auditorId: string): StoredAudit => ({
  id: crypto.randomUUID(), request_id: request.id, auditor_id: auditorId, status: 'planned', planned_for: null,
  started_at: null, finished_at: null, confirmed_at: null, evidence: [], unverified: [], conflicts: [], scores: [], messages: [],
});

/** Changing the evidence after the suggestions removes the reasons it makes wrong, like the backend. */
function forgetReasons(audit: StoredAudit, criterion: CriterionCode) {
  for (const score of audit.scores) {
    if (score.area === 'overall' || CRITERIA[criterion].needs.includes(score.area)) score.reason = null;
  }
}

function record(audit: StoredAudit, criterion: CriterionCode, change: EvidenceChange) {
  const before = audit.evidence.find((item) => item.criterion === criterion);
  const original = before?.ai_original ?? null;
  const corrected = original !== null && (original.result !== change.result || original.note !== change.note);
  const row: StoredAudit['evidence'][number] = {
    id: before?.id ?? crypto.randomUUID(), criterion, needs: [...CRITERIA[criterion].needs],
    result: change.result, note: change.note, details: change.details ?? {}, source: change.source,
    source_message_id: before?.source_message_id ?? null, updated_at: now(),
    confirmation: corrected ? 'corrected' : 'confirmed', ai_original: original,
  };
  audit.evidence = [...audit.evidence.filter((item) => item.criterion !== criterion), row];
  audit.unverified = audit.unverified.filter((item) => item.criterion !== criterion);
  forgetReasons(audit, criterion);
  return row;
}

function markUnknown(audit: StoredAudit, criterion: CriterionCode, reason: string) {
  audit.evidence = audit.evidence.filter((item) => item.criterion !== criterion);
  audit.unverified = [...audit.unverified.filter((item) => item.criterion !== criterion), { criterion, reason }];
  forgetReasons(audit, criterion);
}

/** The same audit routes for an administrator (in the contract) and for an association (PROPOSED). */
const auditRoutes = (scope: SessionRole) => [
  route('get', `/${scope}/audits/:id`, scope, (context) => auditOut(context.state, auditFor(scope, context))),
  route('get', `/${scope}/audits/:id/messages`, scope, (context) => auditFor(scope, context).messages),
  route('post', `/${scope}/audits/:id/messages`, scope, (context) => {
    const audit = auditFor(scope, context, 'in_progress');
    const { text, client_id } = context.body;
    if (!text?.trim()) throw new Refusal(422, 'invalid_input');
    const settled = [...audit.evidence, ...audit.unverified].map((item) => item.criterion);
    const reply = answer(text, audit.evidence, settled);
    const at = Date.now();
    const question = {
      id: crypto.randomUUID(), author: 'auditor' as const, text, language: 'fr',
      created_at: new Date(at).toISOString(), client_id: client_id ?? null,
    };
    const chatbot = {
      id: crypto.randomUUID(), author: 'chatbot' as const, text: reply.text, language: 'fr',
      created_at: new Date(at + 1).toISOString(), ui: reply.ui,
    };
    const recorded = reply.found.map((item) =>
      Object.assign(record(audit, item.criterion, item), {
        source_message_id: question.id, confirmation: 'pending', ai_original: { result: item.result, note: item.note },
      }),
    );
    audit.conflicts.push(...reply.conflicts);
    audit.messages.push(question, chatbot);
    return {
      auditor_message: question, chatbot_message: chatbot, recorded_evidence: recorded,
      missing_criteria: missing(audit), suggested_questions: reply.questions,
    };
  }),
  route('put', `/${scope}/audits/:id/evidence/:criterion`, scope, (context) =>
    record(auditFor(scope, context, 'in_progress', 'awaiting_confirmation'), context.params.criterion as CriterionCode, context.body)),
  route('post', `/${scope}/audits/:id/suggested-scores`, scope, (context) => {
    const audit = auditFor(scope, context, 'in_progress', 'awaiting_confirmation');
    if (audit.status === 'in_progress') {
      audit.status = 'awaiting_confirmation';
      audit.finished_at = now();
      find(context.state.requests, audit.request_id).status = 'visited';
    }
    audit.scores = demoScores(audit.evidence);
    return audit.scores;
  }),
  // PROPOSED for both roles
  route('put', `/${scope}/audits/:id/unverified/:criterion`, scope, (context) => {
    const audit = auditFor(scope, context, 'in_progress', 'awaiting_confirmation');
    if (!context.body.reason?.trim()) throw new Refusal(422, 'invalid_input');
    markUnknown(audit, context.params.criterion as CriterionCode, context.body.reason);
    return auditOut(context.state, audit);
  }),
  route('post', `/${scope}/audits/:id/conflicts/:conflictId/resolve`, scope, (context) => {
    const audit = auditFor(scope, context, 'in_progress', 'awaiting_confirmation');
    const item = find(audit.conflicts, context.params.conflictId);
    const option = item.options[context.body.option];
    if (!option) throw new Refusal(422, 'invalid_input');
    // Both observations stay in the conflict: nothing the auditor said is deleted.
    item.status = 'resolved';
    item.resolution = option.label;
    const note = context.body.note?.trim() || `${option.label}.`;
    if (option.result === null) {
      markUnknown(audit, item.criterion, note);
    } else {
      const before = audit.evidence.find((entry) => entry.criterion === item.criterion);
      record(audit, item.criterion, { result: option.result, note, details: before?.details ?? {}, source: before?.source });
    }
    return auditOut(context.state, audit);
  }),
];

export const handlers = [
  // Demo only
  route('post', '/demo/session', 'anyone', ({ state, body }) => {
    const { id, email, display_name, role, language } = find(state.accounts, body.account_id);
    return { access_token: `demo.${id}`, token_type: 'bearer', account: { id, email, display_name, role, language } };
  }),
  // The demo has no password: the login form is for the real backend.
  route('post', '/auth/login', 'anyone', () => {
    throw new Refusal(401, 'invalid_credentials');
  }),

  // In backend/openapi.json
  route('get', '/admin/accounts', 'admin', ({ state, query }) => {
    const role = query.get('role');
    return page(newest(state.accounts).filter((item) => !role || item.role === role).map((item) => accountOut(state, item)), query);
  }),
  route('get', '/admin/accounts/:id', 'admin', ({ state, params }) => {
    const account = find(state.accounts, params.id);
    const establishments = state.establishments.filter((place) => place.owner_id === account.id).map((place) => ({
      ...nameOf(place), visible_on_map: place.visible_on_map,
      latest_request_status: newest(state.requests.filter((item) => item.establishment_id === place.id))[0].status,
    }));
    return { ...accountOut(state, account), establishments };
  }),
  route('get', '/admin/requests', 'admin', ({ state, query }) => {
    const [status, type] = [query.get('status'), query.get('type')];
    const wanted = newest(state.requests).filter((item) => (!status || item.status === status) && (!type || item.type === type));
    return page(wanted.map((item) => requestOut(state, item)), query);
  }),
  route('get', '/admin/requests/:id', 'admin', ({ state, params }) => requestDetailsOut(state, find(state.requests, params.id))),
  route('post', '/admin/requests/:id/status', 'admin', ({ state, params, body, account }) => {
    const request = find(state.requests, params.id);
    if (body.status === 'rejected') {
      if (!body.rejection_reason?.trim()) throw new Refusal(422, 'invalid_input');
      if (['published', 'rejected'].includes(request.status)) throw conflict('This request is finished.');
      request.rejection_reason = body.rejection_reason;
    } else {
      if (request.status !== 'pending') throw conflict('Only a pending request can be planned.');
      state.audits.push({ ...newAudit(request, account.id), planned_for: body.planned_for ?? null });
    }
    request.status = body.status;
    request.updated_at = now();
    return requestDetailsOut(state, request);
  }),
  route('post', '/admin/audits', 'admin', ({ state, body, account }) => {
    const audit = currentAudit(state, find(state.requests, body.request_id).id);
    if (!audit) throw conflict('Plan the visit before starting it.');
    if (audit.status === 'planned') Object.assign(audit, { status: 'in_progress', started_at: now(), auditor_id: account.id });
    return auditOut(state, audit);
  }),
  route('post', '/admin/audits/:id/confirm', 'admin', (context) => {
    const { state, body, account } = context;
    const audit = auditFor('admin', context);
    if (audit.status !== 'awaiting_confirmation') throw conflict(`This is not possible while the audit is ${audit.status}.`);
    const valid = AREAS.every((area) => {
      const value = body.scores?.[area];
      return typeof value === 'number' && value >= 0 && value <= 10;
    });
    if (!valid) throw new Refusal(422, 'invalid_input');
    if (publicationBlockers(audit).length) throw conflict('Record every criterion before confirming.');
    const mission = state.missions.find((item) => item.audit_id === audit.id);
    if (mission) act(state, mission, 'confirm', account);
    audit.scores = AREAS.map((area) => {
      const before = audit.scores.find((item) => item.area === area);
      return {
        area, suggested_value: before?.suggested_value ?? null, confirmed_value: body.scores[area],
        reason: body.reasons?.[area] ?? before?.reason ?? null, criteria: before?.criteria ?? [],
        correction_reason: body.correction_reasons?.[area] ?? null,
      };
    });
    const at = now();
    Object.assign(audit, { status: 'confirmed', confirmed_at: at });
    const request = find(state.requests, audit.request_id);
    Object.assign(request, { status: 'published', published_at: at, updated_at: at });
    const criteria = audit.evidence.map(({ criterion, needs, result, note, details }) => ({ criterion, needs, result, note, details }));
    Object.assign(find(state.establishments, request.establishment_id), {
      visible_on_map: true, published: { scores: body.scores, criteria },
    });
    return auditOut(state, audit);
  }),
  route('get', '/establishments/:id', 'anyone', ({ state, params }) => {
    const { owner_id: _, published, visible_on_map, ...place } = find(state.establishments, params.id);
    if (!visible_on_map || !published) throw notFound();
    const stars = state.reviews.filter((item) => item.establishment_id === place.id && item.status === 'visible').map((item) => item.stars);
    const average = stars.length ? Math.round((stars.reduce((sum, value) => sum + value, 0) / stars.length) * 10) / 10 : null;
    return {
      ...place, ...published, is_sample: true, distance_m: null, review_count: stars.length, average_stars: average, promo_codes: [],
    };
  }),
  route('get', '/admin/reviews', 'admin', ({ state, query }) => {
    const show = query.get('show') ?? 'reported';
    const wanted = newest(state.reviews).filter((item) => {
      if (show === 'hidden') return item.status === 'hidden';
      return show === 'all' || (item.status === 'visible' && item.reports.some((report) => !report.handled));
    });
    return page(wanted.map((item) => reviewOut(state, item)), query);
  }),
  route('post', '/admin/reviews/:id/status', 'admin', ({ state, params, body }) => {
    const review = find(state.reviews, params.id);
    if (!['visible', 'hidden'].includes(body.status)) throw new Refusal(422, 'invalid_input');
    review.status = body.status;
    for (const report of review.reports) report.handled = true;
    return reviewOut(state, review);
  }),
  route('get', '/admin/reviews/:id/image', 'admin', ({ state, params }) => {
    if (!find(state.reviews, params.id).has_image) throw notFound();
    return new HttpResponse(reviewImage(), { headers: { 'Content-Type': 'image/jpeg' } });
  }),

  route('get', '/admin/alerts', 'admin', ({ state, query }) => {
    const show = query.get('show') ?? 'active';
    const order = ['critical', 'high', 'medium'];
    const wanted = state.alerts.filter((item) => show === 'all' || (show === 'closed') === (item.closed_at !== null))
      .sort((a, b) => order.indexOf(a.priority) - order.indexOf(b.priority) || b.latest_review_at.localeCompare(a.latest_review_at));
    return page(wanted.map((item) => alertOut(state, item)), query);
  }),
  // Fictional totals: the demo has no visitors. The real ones are in backend/app/insights.
  route('get', '/admin/chats/insights', 'admin', ({ query }) => ({
    days: Number(query.get('days') ?? 30), messages: DEMO_CHATS.length, conversations: 2, unanswered: 1,
    needs: [{ name: 'mobility', count: 2 }, { name: 'hearing', count: 1 }], topics: [{ name: 'search', count: 2 }, { name: 'practical', count: 1 }],
    categories: [{ name: 'cafe', count: 1 }, { name: 'hotel', count: 1 }], cities: [{ name: 'Sfax', count: 1 }, { name: 'Sousse', count: 1 }],
    languages: [{ name: 'fr', count: 2 }, { name: 'en', count: 1 }], per_day: [{ day: '2026-12-12', count: 3 }],
  })),
  route('get', '/admin/chats', 'admin', ({ query }) => page(DEMO_CHATS.filter((item) => !query.get('need') || item.needs.includes(query.get('need')!)), query)),
  // The real analysis is in backend/app/monitoring.
  route('post', '/admin/alerts/analyse', 'admin', ({ state }) => ({ places: new Set(state.reviews.map((item) => item.establishment_id)).size, new_alerts: 0 })),
  route('post', '/admin/alerts/:id/status', 'admin', ({ state, params, body }) => {
    const alert = openAlert(state, params.id);
    alert.status = body.status;
    alert.note = body.note?.trim() || null;
    if (['resolved', 'dismissed'].includes(body.status)) alert.closed_at = now();
    return alertOut(state, alert);
  }),
  route('post', '/admin/alerts/:id/visit', 'admin', ({ state, params }) => {
    const alert = openAlert(state, params.id);
    if (alert.request_id) throw conflict('requested');
    const request: StoredRequest = {
      id: crypto.randomUUID(), establishment_id: alert.establishment_id, type: 'update', status: 'pending',
      message: null, rejection_reason: null, published_at: null, created_at: now(), updated_at: now(),
    };
    state.requests.push(request);
    alert.request_id = request.id;
    alert.status = 'visit_requested';
    return alertOut(state, alert);
  }),

  // PROPOSED
  route('get', '/admin/associations', 'admin', ({ state }) => state.associations.map((item) => associationOut(state, item))),
  route('post', '/admin/associations/:id/status', 'admin', ({ state, params, body }) => {
    const association = find(state.associations, params.id);
    association.status = body.status;
    for (const account of state.accounts) if (account.association_id === association.id) account.status = body.status;
    return associationOut(state, association);
  }),
  route('post', '/admin/requests/:id/assign', 'admin', ({ state, params, body, account }) => {
    const request = find(state.requests, params.id);
    const association = find(state.associations, body.association_id);
    if (request.status !== 'pending') throw conflict('Only a pending request can be assigned.');
    if (association.status !== 'active') throw conflict('The association is not approved.');
    const at = now();
    const mission: StoredMission = {
      id: crypto.randomUUID(), request_id: request.id, association_id: association.id, audit_id: null, status: 'assigned',
      assigned_at: at, updated_at: at, submitted_at: null, reason: null,
      history: [{ at, by: account.display_name, action: 'Mission confiée', reason: null }],
    };
    state.missions.push(mission);
    Object.assign(request, { status: 'visit_planned', updated_at: at });
    return missionOut(state, mission);
  }),
  route('get', '/admin/missions', 'admin', ({ state }) => state.missions.map((item) => missionOut(state, item))),
  route('post', '/admin/missions/:id/:action', 'admin', ({ state, params, body, account }) => {
    if (!['review', 'return', 'reject'].includes(params.action)) throw notFound();
    const mission = find(state.missions, params.id);
    act(state, mission, params.action as MissionAction, account, body.reason);
    // The report is refused, not the business: its request can be given to another association.
    if (params.action === 'reject') find(state.requests, mission.request_id).status = 'pending';
    return missionOut(state, mission);
  }),
  route('get', '/association/missions', 'association', ({ state, account }) =>
    state.missions.filter((item) => item.association_id === account.association_id).map((item) => missionOut(state, item))),
  route('get', '/association/missions/:id', 'association', ({ state, account, params }) =>
    missionOut(state, ownMission(state, account, params.id))),
  route('post', '/association/missions/:id/:action', 'association', ({ state, account, params, body }) => {
    if (!['accept', 'decline', 'start', 'submit'].includes(params.action)) throw notFound();
    const mission = ownMission(state, account, params.id);
    const request = find(state.requests, mission.request_id);
    if (params.action === 'submit') {
      const audit = state.audits.find((item) => item.id === mission.audit_id);
      if (audit?.status !== 'awaiting_confirmation') throw conflict('End the visit first.');
      if (submissionBlockers(computeCoverage(audit)).length) throw conflict('The report is not complete.');
    }
    act(state, mission, params.action as MissionAction, account, body.reason);
    if (params.action === 'decline') request.status = 'pending';
    if (params.action === 'submit') mission.submitted_at = now();
    if (params.action === 'start') {
      const audit: StoredAudit = { ...newAudit(request, account.id), status: 'in_progress', started_at: now() };
      state.audits.push(audit);
      mission.audit_id = audit.id;
    }
    return missionOut(state, mission);
  }),
  ...auditRoutes('admin'),
  ...auditRoutes('association'),
];
