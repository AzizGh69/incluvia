import { z } from 'zod';
import type { Area, CriterionCode } from '../domain/ontology';
import type { MissionAction } from '../domain/workflow';
import { request, requestImage, type RequestOptions } from './client';
import {
  accountWithPasswordSchema, adminAccountDetailsSchema, adminAccountSchema, adminRequestDetailsSchema, adminRequestSchema, adminReviewSchema,
  alertSchema, analysisSchema, chatInsightsSchema, chatRecordSchema,
  associationSchema, auditDetailsSchema, auditReplySchema, evidenceSchema, messageSchema, missionSchema, ownVisitSchema, pageOf,
  publicEstablishmentSchema, scoreSchema, sessionSchema,
  type AccountStatus, type AlertFilter, type AlertStatus, type EvidenceChange, type ReviewFilter, type ReviewStatus, type ScoreSet, type SessionRole,
} from './schemas';

const post = (body?: unknown): RequestOptions => ({ method: 'POST', body });
const proposed = (options: RequestOptions = {}): RequestOptions => ({ ...options, proposed: true });

/** Reads every page. The lists are small, and the counts of the dashboard need all the items. */
async function all<T extends z.ZodType>(path: string, item: T, query: RequestOptions['query'] = {}): Promise<z.output<T>[]> {
  const items: z.output<T>[] = [];
  for (;;) {
    const page = await request(path, pageOf(item), { query: { ...query, limit: 100, offset: items.length } });
    items.push(...(page.items as z.output<T>[]));
    if (page.items.length === 0 || items.length >= page.total) return items;
  }
}

/** Both roles use the same audit routes, under their own prefix. */
const audit = (scope: SessionRole, id: string, rest = '') => `/${scope}/audits/${id}${rest}`;

export interface Confirmation {
  scores: ScoreSet;
  /** Replaces the texts of the AI in the published report. */
  reasons?: Partial<Record<Area, string>>;
  /** PROPOSED, internal: why a suggested score was changed. The backend ignores it today. */
  correction_reasons?: Partial<Record<Area, string>>;
}

export const api = {
  // In backend/openapi.json
  logIn: (email: string, password: string) => request('/auth/login', sessionSchema, post({ email, password })),
  accounts: () => all('/admin/accounts', adminAccountSchema, { role: 'business' }),
  account: (id: string) => request(`/admin/accounts/${id}`, adminAccountDetailsSchema),
  requests: () => all('/admin/requests', adminRequestSchema),
  request: (id: string) => request(`/admin/requests/${id}`, adminRequestDetailsSchema),
  /** `plannedFor` is an ISO date with its time zone. Without `auditorId`, the visit is for the admin who plans it. */
  planVisit: (id: string, plannedFor?: string, auditorId?: string) =>
    request(`/admin/requests/${id}/status`, adminRequestDetailsSchema, post({ status: 'visit_planned', planned_for: plannedFor, auditor_id: auditorId })),
  members: () => all('/admin/accounts', adminAccountSchema, { role: 'association' }),
  createMember: (body: { email: string; display_name: string }) => request('/admin/accounts', accountWithPasswordSchema, post(body)),
  renewPassword: (id: string) => request(`/admin/accounts/${id}/password`, accountWithPasswordSchema, post()),
  ownVisits: () => request('/association/audits', z.array(ownVisitSchema)),
  startOwnVisit: (id: string) => request(`/association/audits/${id}/start`, auditDetailsSchema, post()),
  rejectRequest: (id: string, reason: string) =>
    request(`/admin/requests/${id}/status`, adminRequestDetailsSchema, post({ status: 'rejected', rejection_reason: reason })),
  startAdminAudit: (requestId: string) => request('/admin/audits', auditDetailsSchema, post({ request_id: requestId })),
  confirmScores: (id: string, body: Confirmation) =>
    request(audit('admin', id, '/confirm'), auditDetailsSchema, post(body)),
  reviews: (show: ReviewFilter) => all('/admin/reviews', adminReviewSchema, { show }),
  moderateReview: (id: string, status: ReviewStatus) => request(`/admin/reviews/${id}/status`, adminReviewSchema, post({ status })),
  reviewImage: (id: string) => requestImage(`/admin/reviews/${id}/image`),
  alerts: (show: AlertFilter) => all('/admin/alerts', alertSchema, { show }),
  chatInsights: (days: number) => request('/admin/chats/insights', chatInsightsSchema, { query: { days } }),
  /** The newest only: the totals are in the insights. */
  chats: (days: number, need?: string) => request('/admin/chats', pageOf(chatRecordSchema), { query: { days, need, limit: 50 } }),
  analyseReviews: () => request('/admin/alerts/analyse', analysisSchema, post()),
  changeAlert: (id: string, status: AlertStatus, note: string) => request(`/admin/alerts/${id}/status`, alertSchema, post({ status, note })),
  requestVisitForAlert: (id: string) => request(`/admin/alerts/${id}/visit`, alertSchema, post()),
  publicEstablishment: (id: string) => request(`/establishments/${id}`, publicEstablishmentSchema),

  // For both roles
  audit: (scope: SessionRole, id: string) => request(audit(scope, id), auditDetailsSchema),
  messages: (scope: SessionRole, id: string) =>
    request(audit(scope, id, '/messages'), z.array(messageSchema)),
  sendMessage: (scope: SessionRole, id: string, text: string, clientId: string) =>
    request(audit(scope, id, '/messages'), auditReplySchema, post({ text, client_id: clientId })),
  saveEvidence: (scope: SessionRole, id: string, criterion: CriterionCode, body: EvidenceChange) =>
    request(audit(scope, id, `/evidence/${criterion}`), evidenceSchema, { method: 'PUT', body }),
  suggestScores: (scope: SessionRole, id: string) =>
    request(audit(scope, id, '/suggested-scores'), z.array(scoreSchema), post()),

  // Proposed
  associations: () => request('/admin/associations', z.array(associationSchema), proposed()),
  changeAssociation: (id: string, status: AccountStatus) =>
    request(`/admin/associations/${id}/status`, associationSchema, proposed(post({ status }))),
  assign: (requestId: string, associationId: string) =>
    request(`/admin/requests/${requestId}/assign`, missionSchema, proposed(post({ association_id: associationId }))),
  missions: (scope: SessionRole) => request(`/${scope}/missions`, z.array(missionSchema), proposed()),
  mission: (id: string) => request(`/association/missions/${id}`, missionSchema, proposed()),
  missionAction: (scope: SessionRole, id: string, action: Exclude<MissionAction, 'confirm'>, reason?: string) =>
    request(`/${scope}/missions/${id}/${action}`, missionSchema, proposed(post({ reason }))),
  markUnknown: (scope: SessionRole, id: string, criterion: CriterionCode, reason: string) =>
    request(audit(scope, id, `/unverified/${criterion}`), auditDetailsSchema, proposed({ method: 'PUT', body: { reason } })),
  resolveConflict: (scope: SessionRole, id: string, conflictId: string, option: number, note: string) =>
    request(audit(scope, id, `/conflicts/${conflictId}/resolve`), auditDetailsSchema, proposed(post({ option, note }))),

  /** Demo only: logs in without a password. The real backend has no such route. */
  demoLogIn: (accountId: string) => request('/demo/session', sessionSchema, post({ account_id: accountId })),
};
