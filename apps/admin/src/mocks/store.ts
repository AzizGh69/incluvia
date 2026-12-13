import type {
  Account, AccountStatus, AdminReview, Alert, Association, AuditDetails, AuditMessage, Conflict, Evidence, Finding, Mission, RequestStatus, RequestType, Score, ScoreSet,
} from '../api/schemas';
import { seed } from './seed';

/* The fictional server of the demo. Its state is kept in localStorage, so it survives a refresh and is shared by tabs. */

export interface StoredAccount extends Account {
  created_at: string;
  status: AccountStatus;
  association_id?: string;
}
export interface StoredEstablishment {
  id: string;
  name: string;
  category: string;
  city: string;
  address: string;
  phone: string | null;
  description: string | null;
  position: { longitude: number; latitude: number };
  owner_id: string;
  visible_on_map: boolean;
  published: { scores: ScoreSet; criteria: Finding[] } | null;
}
export interface StoredRequest {
  id: string;
  establishment_id: string;
  type: RequestType;
  status: RequestStatus;
  message: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}
export type StoredAssociation = Omit<Association, 'active_missions' | 'submitted_reports'>;
export type StoredMission = Pick<
  Mission, 'id' | 'request_id' | 'audit_id' | 'status' | 'assigned_at' | 'updated_at' | 'submitted_at' | 'reason' | 'history'
> & { association_id: string };
export interface StoredAudit {
  id: string;
  request_id: string;
  auditor_id: string;
  status: AuditDetails['status'];
  planned_for: string | null;
  started_at: string | null;
  finished_at: string | null;
  confirmed_at: string | null;
  evidence: Evidence[];
  unverified: AuditDetails['unverified'];
  conflicts: Conflict[];
  scores: Omit<Score, 'invalid'>[];
  messages: AuditMessage[];
}
export type StoredReview = Omit<AdminReview, 'establishment' | 'image_url'> & { establishment_id: string; has_image: boolean };
export type StoredAlert = Omit<Alert, 'establishment' | 'business'> & { establishment_id: string };
export interface State {
  accounts: StoredAccount[];
  establishments: StoredEstablishment[];
  requests: StoredRequest[];
  associations: StoredAssociation[];
  missions: StoredMission[];
  audits: StoredAudit[];
  reviews: StoredReview[];
  alerts: StoredAlert[];
}

const KEY = 'dauphine-admin:demo-v3';

export function readState(): State {
  const saved = localStorage.getItem(KEY);
  if (saved) return JSON.parse(saved) as State;
  const state = seed();
  writeState(state);
  return state;
}

export function writeState(state: State) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function resetState() {
  localStorage.removeItem(KEY);
}
