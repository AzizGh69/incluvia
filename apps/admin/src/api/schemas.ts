import { z } from 'zod';
import { AREAS, CRITERION_CODES, NEED_CODES, RESULT_CODES, SOURCES } from '../domain/ontology';
import { MISSION_STATUSES } from '../domain/workflow';

/*
 * Everything received from the API is checked here. Fields marked PROPOSED do not exist in backend/openapi.json:
 * they are optional or have a default, so the real answers pass too.
 */

const id = z.uuid();
const date = z.iso.datetime({ offset: true });
const criterion = z.enum(CRITERION_CODES);
const need = z.enum(NEED_CODES);
const result = z.enum(RESULT_CODES);
const scoreValue = z.number().min(0).max(10);

export const accountSchema = z.object({
  id,
  email: z.string(),
  display_name: z.string(),
  role: z.enum(['user', 'business', 'admin', 'association']),
  language: z.string(),
});
export type Account = z.infer<typeof accountSchema>;
/** The two roles that can use this app. */
export type SessionRole = 'admin' | 'association';

export const sessionSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.literal('bearer'),
  account: accountSchema,
});
export type Session = z.infer<typeof sessionSchema>;

export const pageOf = <T extends z.ZodType>(item: T) => z.object({ items: z.array(item), total: z.number().int() });

const establishmentNameSchema = z.object({ id, name: z.string(), category: z.string(), city: z.string() });

export const REQUEST_STATUSES = ['pending', 'visit_planned', 'visited', 'published', 'rejected'] as const;
const requestStatus = z.enum(REQUEST_STATUSES);
export type RequestStatus = z.infer<typeof requestStatus>;
const requestType = z.enum(['opening', 'update']);
export type RequestType = z.infer<typeof requestType>;

/** PROPOSED: the backend has no account status. */
const accountStatus = z.enum(['pending', 'active', 'suspended']);
export type AccountStatus = z.infer<typeof accountStatus>;

const accountEstablishmentSchema = establishmentNameSchema.extend({
  visible_on_map: z.boolean(),
  latest_request_status: requestStatus,
});

export const adminAccountSchema = accountSchema.extend({
  created_at: date,
  establishment_count: z.number().int(),
  pending_request_count: z.number().int(),
  status: accountStatus.optional(), // PROPOSED
});
export type AdminAccount = z.infer<typeof adminAccountSchema>;
export const adminAccountDetailsSchema = adminAccountSchema.extend({ establishments: z.array(accountEstablishmentSchema) });

const auditSummarySchema = z.object({
  id,
  request_id: id,
  status: z.enum(['planned', 'in_progress', 'awaiting_confirmation', 'confirmed']),
  auditor: z.object({ id, display_name: z.string() }),
  planned_for: date.nullable(),
  started_at: date.nullable(),
  finished_at: date.nullable(),
  confirmed_at: date.nullable(),
});

export const adminRequestSchema = z.object({
  id,
  establishment: establishmentNameSchema,
  business: z.object({ id, display_name: z.string(), email: z.string() }),
  type: requestType,
  status: requestStatus,
  created_at: date,
  updated_at: date,
});
export type AdminRequest = z.infer<typeof adminRequestSchema>;

export const adminRequestDetailsSchema = adminRequestSchema.extend({
  establishment: establishmentNameSchema.extend({
    position: z.object({ longitude: z.number(), latitude: z.number() }),
    address: z.string(),
    phone: z.string().nullable(),
    description: z.string().nullable(),
    visible_on_map: z.boolean(),
    owner_id: id,
  }),
  message: z.string().nullable(),
  rejection_reason: z.string().nullable(),
  published_at: date.nullable(),
  audit: auditSummarySchema.nullable(),
});
export type AdminRequestDetails = z.infer<typeof adminRequestDetailsSchema>;

// Reviews

export const REVIEW_STATUSES = ['visible', 'hidden'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
export const REVIEW_FILTERS = ['reported', 'hidden', 'all'] as const;
export type ReviewFilter = (typeof REVIEW_FILTERS)[number];

export const adminReviewSchema = z.object({
  id,
  establishment: establishmentNameSchema,
  author_name: z.string(),
  stars: z.number().int().min(1).max(5),
  comment: z.string().nullable(),
  image_url: z.string().nullable(),
  created_at: date,
  status: z.enum(REVIEW_STATUSES),
  reports: z.array(z.object({ reason: z.string(), created_at: date, handled: z.boolean() })),
});
export type AdminReview = z.infer<typeof adminReviewSchema>;

// Monitoring of the reviews

export const ALERT_KINDS = ['incident', 'recurring_issue', 'rating_drop'] as const;
export const ALERT_PRIORITIES = ['critical', 'high', 'medium'] as const;
export type AlertPriority = (typeof ALERT_PRIORITIES)[number];
export const ALERT_STATUSES = ['new', 'investigating', 'business_contacted', 'visit_requested', 'resolved', 'dismissed'] as const;
export type AlertStatus = (typeof ALERT_STATUSES)[number];
export const ALERT_FILTERS = ['active', 'closed', 'all'] as const;
export type AlertFilter = (typeof ALERT_FILTERS)[number];
export const ISSUE_CODES = [
  'entrance', 'circulation', 'toilets', 'equipment', 'communication', 'information', 'staff', 'injury', 'refused_entry', 'trapped',
  'discrimination', 'unsafe',
] as const;
export type IssueCode = (typeof ISSUE_CODES)[number];

export const alertSchema = z.object({
  id,
  establishment: establishmentNameSchema,
  business: z.object({ id, display_name: z.string(), email: z.string() }),
  kind: z.enum(ALERT_KINDS),
  issue: z.enum(ISSUE_CODES).nullable(),
  priority: z.enum(ALERT_PRIORITIES),
  status: z.enum(ALERT_STATUSES),
  facts: z.object({
    people: z.number(), days: z.number(), contradicts: z.array(criterion), recent_average: z.number().nullable(),
    previous_average: z.number().nullable(), previous_count: z.number().nullable(), chance: z.number().nullable(),
  }),
  reviews: z.array(z.object({
    id, author_name: z.string(), stars: z.number(), comment: z.string().nullable(), excerpt: z.string().nullable(), created_at: date,
    status: z.enum(REVIEW_STATUSES),
  })),
  note: z.string().nullable(),
  created_at: date,
  latest_review_at: date,
  closed_at: date.nullable(),
  request_id: id.nullable(),
});
export type Alert = z.infer<typeof alertSchema>;
export const CHAT_TOPICS = ['search', 'compare', 'practical', 'review', 'app', 'greeting', 'other'] as const;
export type ChatTopic = (typeof CHAT_TOPICS)[number];
export const VISITOR_NEEDS = ['mobility', 'vision', 'hearing'] as const;
export type VisitorNeed = (typeof VISITOR_NEEDS)[number];
const countSchema = z.object({ name: z.string(), count: z.number() });
export type Count = z.infer<typeof countSchema>;
export const chatInsightsSchema = z.object({
  days: z.number(), messages: z.number(), conversations: z.number(), unanswered: z.number(),
  needs: z.array(countSchema), topics: z.array(countSchema), categories: z.array(countSchema), cities: z.array(countSchema), languages: z.array(countSchema),
  per_day: z.array(z.object({ day: z.string(), count: z.number() })),
});
export const chatRecordSchema = z.object({
  id: z.string(), conversation_id: z.string(), question: z.string(), answer: z.string().nullable(), language: z.string().nullable(),
  needs: z.array(z.enum(VISITOR_NEEDS)), category: z.string().nullable(), city: z.string().nullable(), topic: z.enum(CHAT_TOPICS), created_at: z.string(),
});
export type ChatRecord = z.infer<typeof chatRecordSchema>;
export const analysisSchema = z.object({ places: z.number(), new_alerts: z.number() });

// Audit

const findingSchema = z.object({
  criterion,
  needs: z.array(need),
  result,
  note: z.string().nullable(),
  details: z.record(z.string(), z.union([z.boolean(), z.number(), z.string()])),
});
export type Finding = z.infer<typeof findingSchema>;

export const evidenceSchema = findingSchema.extend({
  id,
  source_message_id: id.nullable(),
  updated_at: date,
  // PROPOSED
  source: z.enum(SOURCES).optional(),
  confirmation: z.enum(['pending', 'confirmed', 'corrected']).optional(),
  ai_original: z.object({ result, note: z.string().nullable() }).nullable().optional(),
});
export type Evidence = z.infer<typeof evidenceSchema>;

/** PROPOSED */
const conflictSchema = z.object({
  id,
  criterion,
  question: z.string(),
  observations: z.array(z.object({ text: z.string() })).min(2),
  /** A null result means "not enough information": the criterion becomes unknown. */
  options: z.array(z.object({ label: z.string(), result: result.nullable() })).min(1),
  status: z.enum(['open', 'resolved']),
  resolution: z.string().nullable(),
});
export type Conflict = z.infer<typeof conflictSchema>;

const validScore = z.object({
  area: z.enum(AREAS),
  suggested_value: scoreValue.nullable(),
  confirmed_value: scoreValue.nullable(),
  reason: z.string().nullable(),
  criteria: z.array(criterion),
  correction_reason: z.string().nullable().optional(), // PROPOSED
});
export type Score = z.infer<typeof validScore> & { invalid: boolean };

/**
 * One wrong score must not hide the whole audit, and must not be corrected in silence: it is kept as
 * `invalid`, without any value, and the interface says so.
 */
export const scoreSchema = z.unknown().transform((raw, context): Score => {
  const score = validScore.safeParse(raw);
  if (score.success) return { ...score.data, invalid: false };
  const area = z.object({ area: z.enum(AREAS) }).safeParse(raw);
  if (!area.success) {
    context.addIssue({ code: 'custom', message: 'Score without a known area' });
    return z.NEVER;
  }
  return { area: area.data.area, suggested_value: null, confirmed_value: null, reason: null, criteria: [], invalid: true };
});

/** PROPOSED: one evaluation given to one association. */
export const missionSchema = z.object({
  id,
  request_id: id,
  audit_id: id.nullable(),
  request_type: requestType,
  establishment: establishmentNameSchema.extend({ address: z.string(), phone: z.string().nullable() }),
  association: z.object({ id, name: z.string() }),
  status: z.enum(MISSION_STATUSES),
  /** Written by the business: a declaration, not evidence. */
  business_message: z.string().nullable(),
  assigned_at: date,
  updated_at: date,
  submitted_at: date.nullable(),
  /** Why it was declined, returned or rejected. */
  reason: z.string().nullable(),
  summary: z.object({ barriers: z.number(), conflicts: z.number(), unknown: z.number(), missing: z.number() }),
  history: z.array(z.object({ at: date, by: z.string(), action: z.string(), reason: z.string().nullable() })),
});
export type Mission = z.infer<typeof missionSchema>;

export const auditDetailsSchema = auditSummarySchema.extend({
  establishment: establishmentNameSchema,
  evidence: z.array(evidenceSchema),
  missing_criteria: z.array(criterion),
  scores: z.array(scoreSchema),
  // PROPOSED
  mission: missionSchema.nullable().default(null),
  unverified: z.array(z.object({ criterion, reason: z.string() })).default([]),
  conflicts: z.array(conflictSchema).default([]),
});
export type AuditDetails = z.infer<typeof auditDetailsSchema>;

export const messageSchema = z.object({
  id,
  author: z.enum(['auditor', 'chatbot']),
  text: z.string(),
  language: z.string().nullable(),
  created_at: date,
  // PROPOSED. `ui` is checked one instruction at a time in src/genui/schema.ts.
  client_id: z.string().nullable().optional(),
  ui: z.array(z.unknown()).optional(),
});
export type AuditMessage = z.infer<typeof messageSchema>;

export const auditReplySchema = z.object({
  auditor_message: messageSchema,
  chatbot_message: messageSchema,
  recorded_evidence: z.array(evidenceSchema),
  missing_criteria: z.array(criterion),
  suggested_questions: z.array(z.string()),
});
export type AuditReply = z.infer<typeof auditReplySchema>;

export interface EvidenceChange {
  result: Finding['result'];
  note: string | null;
  details: Finding['details'];
  source?: (typeof SOURCES)[number]; // PROPOSED
}

/** The account of one association member. The password is in this answer only. */
export const accountWithPasswordSchema = z.object({ account: accountSchema, password: z.string().min(1) });
export type AccountWithPassword = z.infer<typeof accountWithPasswordSchema>;

/** A visit given to an association member. */
export const ownVisitSchema = z.object({
  id,
  status: z.enum(['planned', 'in_progress', 'awaiting_confirmation', 'confirmed']),
  planned_for: date.nullable(),
  finished_at: date.nullable(),
  request_type: requestType,
  /** Written by the business: a declaration, not evidence. */
  business_message: z.string().nullable(),
  address: z.string(),
  establishment: establishmentNameSchema,
});
export type OwnVisit = z.infer<typeof ownVisitSchema>;

/** PROPOSED */
export const associationSchema = z.object({
  id,
  name: z.string(),
  email: z.string(),
  region: z.string(),
  expertise: z.array(need),
  status: accountStatus,
  is_sample: z.boolean(),
  active_missions: z.number().int(),
  submitted_reports: z.number().int(),
});
export type Association = z.infer<typeof associationSchema>;

const scoreSetSchema = z.object({
  overall: scoreValue, mobility: scoreValue, sensory: scoreValue, vision: scoreValue, hearing: scoreValue,
});
export type ScoreSet = z.infer<typeof scoreSetSchema>;

/** What the public map receives. */
export const publicEstablishmentSchema = establishmentNameSchema.extend({
  scores: scoreSetSchema,
  is_sample: z.boolean(),
  criteria: z.array(findingSchema),
});
export type PublicEstablishment = z.infer<typeof publicEstablishmentSchema>;
