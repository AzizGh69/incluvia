/*
  The data the business space exchanges with the backend.
  Copied from the API contract (backend/openapi.json): keep the same names,
  so switching from the fake data to the real API changes nothing in the pages.
*/

export type Language = 'fr' | 'ar' | 'en' | 'aeb-Arab' | 'aeb-Latn';
export type Role = 'user' | 'business' | 'association' | 'admin';

export interface CurrentAccount {
  id: string;
  email: string;
  display_name: string;
  role: Role;
  language: Language;
}

export interface Session {
  access_token: string;
  token_type: 'bearer';
  account: CurrentAccount;
}

export interface LogIn {
  email: string;
  password: string;
}

export interface SignUp extends LogIn {
  display_name: string;
  role: 'user' | 'business';
  language?: Language;
}

export interface Position {
  longitude: number;
  latitude: number;
}

export type NeedCode = 'mobility' | 'sensory' | 'vision' | 'hearing';

/** The five confirmed scores, out of 10. Always show the overall score with the four others. */
export interface ScoreSet {
  overall: number;
  mobility: number;
  sensory: number;
  vision: number;
  hearing: number;
}

export interface EstablishmentName {
  id: string;
  name: string;
  /** Free text for now: the list of categories is open (Q-12). */
  category: string;
  city: string;
}

export interface BusinessEstablishment extends EstablishmentName {
  address: string;
  phone: string | null;
  description: string | null;
  position: Position;
  visible_on_map: boolean;
  /** Empty until the first scores are published. */
  scores: ScoreSet | null;
}

export interface NewEstablishment {
  name: string;
  category: string;
  description?: string | null;
  address: string;
  city: string;
  phone?: string | null;
  position: Position;
}

export interface OpeningRequest {
  establishment: NewEstablishment;
  message?: string | null;
}

export interface UpdateRequest {
  services_added: string;
}

export type RequestType = 'opening' | 'update';

/**
 * What a business sees (D-30): a request stays "pending" until it is published or rejected.
 * Showing "visit planned" would warn the business that an undercover visit is coming.
 */
export type BusinessRequestStatus = 'pending' | 'published' | 'rejected';

export interface BusinessRequest {
  id: string;
  establishment: EstablishmentName;
  type: RequestType;
  status: BusinessRequestStatus;
  message: string | null;
  rejection_reason: string | null;
  /** ISO date, for example "2026-12-01". */
  sent_on: string;
  published_on: string | null;
}

export interface Page<T> {
  items: T[];
  /** Number of items on all pages. */
  total: number;
}

export interface ReportScore {
  area: 'overall' | NeedCode;
  /** Out of 10, higher is better. */
  value: number;
  reason: string | null;
}

export type CriterionCode =
  | 'wheelchair_ramps'
  | 'table_height'
  | 'spacing'
  | 'toilet_passage'
  | 'sign_language'
  | 'written_communication'
  | 'visual_alerts'
  | 'braille_menu'
  | 'ambiance'
  | 'animal_friendly';

export type ResultCode = 'met' | 'partly_met' | 'not_met' | 'not_applicable';

export interface CriterionFinding {
  criterion: CriterionCode;
  needs: NeedCode[];
  result: ResultCode;
  note: string | null;
  /** Extra facts, such as { service_dogs_accepted: true }. */
  details: Record<string, unknown>;
}

/** The published result of a request. It never says who visited, what was written, or when. */
export interface BusinessReport {
  request_id: string;
  request_type: RequestType;
  establishment: EstablishmentName;
  /** Publication date, not the visit date. */
  published_on: string;
  scores: ReportScore[];
  criteria: CriterionFinding[];
}

export interface Review {
  id: string;
  author_name: string;
  /** 1 to 5. */
  stars: number;
  comment: string | null;
  image_url: string | null;
  created_at: string;
}

export interface NewPromoCode {
  code: string;
  description: string;
  valid_from?: string | null;
  valid_until?: string | null;
}

export interface PromoCode extends NewPromoCode {
  id: string;
}

/** Stable error codes from the contract. Test the code, never the message. */
export type ErrorCode =
  | 'not_logged_in'
  | 'invalid_credentials'
  | 'bad_words'
  | 'network'
  | 'http_error'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'invalid_input'
  | 'too_many_requests'
  | 'not_built';

export interface FieldError {
  field: string;
  message: string;
}
