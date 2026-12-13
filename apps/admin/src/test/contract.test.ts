import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import openapi from '../../../../backend/openapi.json';
import {
  accountSchema, adminAccountDetailsSchema, adminAccountSchema, adminRequestDetailsSchema, adminRequestSchema, adminReviewSchema, auditDetailsSchema,
  auditReplySchema, evidenceSchema, messageSchema, pageOf, publicEstablishmentSchema, REQUEST_STATUSES, REVIEW_FILTERS, REVIEW_STATUSES, scoreSchema, sessionSchema,
} from '../api/schemas';
import { ALERT_FILTERS, ALERT_KINDS, ALERT_PRIORITIES, ALERT_STATUSES, alertSchema, analysisSchema, CHAT_TOPICS, chatInsightsSchema, chatRecordSchema, ISSUE_CODES, VISITOR_NEEDS } from '../api/schemas';
import { CRITERION_CODES, NEED_CODES, RESULT_CODES } from '../domain/ontology';
import { cardsFor } from '../genui/schema';

/* These tests read the contract of the backend itself: they fail when one side changes without the other. */

const paths = openapi.paths as Record<string, Record<string, any>>;
const example = (method: string, path: string) => {
  const responses = paths[path]?.[method]?.responses;
  return (responses?.['200'] ?? responses?.['201'])?.content['application/json'].example;
};

describe('backend/openapi.json', () => {
  it.each([
    ['CriterionCode', CRITERION_CODES], ['NeedCode', NEED_CODES], ['ResultCode', RESULT_CODES], ['RequestStatus', REQUEST_STATUSES],
    ['ReviewStatus', REVIEW_STATUSES], ['ReviewFilter', REVIEW_FILTERS],
    ['ChatTopic', CHAT_TOPICS], ['VisitorNeed', VISITOR_NEEDS], ['AlertFilter', ALERT_FILTERS], ['AlertKind', ALERT_KINDS], ['AlertPriority', ALERT_PRIORITIES], ['AlertStatus', ALERT_STATUSES], ['IssueCode', ISSUE_CODES],
  ])('has the same %s', (name, codes) => {
    expect((openapi.components.schemas as Record<string, any>)[name].enum).toEqual([...codes]);
  });

  it.each<[string, string, z.ZodType]>([
    ['post', '/api/auth/login', sessionSchema],
    ['get', '/api/auth/me', accountSchema],
    ['get', '/api/admin/accounts', pageOf(adminAccountSchema)],
    ['get', '/api/admin/accounts/{account_id}', adminAccountDetailsSchema],
    ['get', '/api/admin/requests', pageOf(adminRequestSchema)],
    ['get', '/api/admin/requests/{request_id}', adminRequestDetailsSchema],
    ['post', '/api/admin/requests/{request_id}/status', adminRequestDetailsSchema],
    ['post', '/api/admin/audits', auditDetailsSchema],
    ['get', '/api/admin/audits/{audit_id}', auditDetailsSchema],
    ['get', '/api/admin/audits/{audit_id}/messages', z.array(messageSchema)],
    ['post', '/api/admin/audits/{audit_id}/messages', auditReplySchema],
    ['put', '/api/admin/audits/{audit_id}/evidence/{criterion}', evidenceSchema],
    ['post', '/api/admin/audits/{audit_id}/suggested-scores', z.array(scoreSchema)],
    ['post', '/api/admin/audits/{audit_id}/confirm', auditDetailsSchema],
    ['get', '/api/admin/reviews', pageOf(adminReviewSchema)],
    ['post', '/api/admin/reviews/{review_id}/status', adminReviewSchema],
    ['get', '/api/admin/chats', pageOf(chatRecordSchema)],
    ['get', '/api/admin/chats/insights', chatInsightsSchema],
    ['get', '/api/admin/alerts', pageOf(alertSchema)],
    ['post', '/api/admin/alerts/analyse', analysisSchema],
    ['post', '/api/admin/alerts/{alert_id}/status', alertSchema],
    ['post', '/api/admin/alerts/{alert_id}/visit', alertSchema],
    ['get', '/api/establishments/{establishment_id}', publicEstablishmentSchema],
  ])('%s %s: our schema accepts its example', (method, path, schema) => {
    const value = example(method, path);
    expect(value).toBeDefined();
    const parsed = schema.safeParse(value);
    expect(parsed.error?.issues ?? []).toEqual([]);
  });

  it('does not mark any example score as invalid', () => {
    const scores = z.array(scoreSchema).parse(example('post', '/api/admin/audits/{audit_id}/suggested-scores'));
    expect(scores.every((score) => !score.invalid)).toBe(true);
  });

  it('gives enough to show cards, although it has no ui field', () => {
    const reply = auditReplySchema.parse(example('post', '/api/admin/audits/{audit_id}/messages'));
    const recorded = reply.recorded_evidence.map((item) => ({ ...item, source_message_id: reply.auditor_message.id }));
    const cards = cardsFor(reply.chatbot_message, reply.auditor_message, recorded);
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.every((card) => card.type.endsWith('_assessment'))).toBe(true);
  });
});
