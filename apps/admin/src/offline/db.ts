import Dexie, { type EntityTable } from 'dexie';
import type { AuditDetails, AuditMessage, EvidenceChange } from '../api/schemas';
import type { LocalConfirmations } from '../domain/coverage';
import type { CriterionCode } from '../domain/ontology';

/** What an auditor has not finished, for one account and one audit. The server stays the reference. */
export interface Draft {
  /** `accountId/auditId`: another account on the same device never reads it through the app. */
  key: string;
  accountId: string;
  auditId: string;
  /** Text being typed. */
  text: string;
  /** Last state received from the server, to show the audit without a connection. */
  snapshot: { audit: AuditDetails; messages: AuditMessage[] } | null;
  /** Used only while the server cannot store confirmations itself. */
  confirmations: LocalConfirmations;
  updatedAt: string;
  lastSyncedAt: string | null;
}

interface OutboxBase {
  /** Order of sending. */
  seq: number;
  /** Made here, and sent as `client_id`, so that the same item can be recognised. */
  id: string;
  draftKey: string;
  createdAt: string;
  state: 'pending' | 'failed';
  error: string | null;
  /** It may have reached the server even though no answer came back. */
  attempted: boolean;
  /** Server messages known before the first attempt: a same text with another id is this item. */
  knownIds: string[];
}
export type OutboxItem = OutboxBase &
  ({ kind: 'message'; text: string } | { kind: 'evidence'; criterion: CriterionCode; change: EvidenceChange });

export const db = new Dexie('dauphine-admin') as Dexie & {
  drafts: EntityTable<Draft, 'key'>;
  outbox: EntityTable<OutboxItem, 'seq'>;
};
db.version(1).stores({ drafts: 'key, accountId', outbox: '++seq, &id, draftKey' });

export const draftKey = (accountId: string, auditId: string) => `${accountId}/${auditId}`;

export async function updateDraft(
  accountId: string,
  auditId: string,
  change: Partial<Pick<Draft, 'text' | 'snapshot' | 'confirmations' | 'lastSyncedAt'>>,
) {
  const key = draftKey(accountId, auditId);
  await db.transaction('rw', db.drafts, async () => {
    const current = await db.drafts.get(key);
    const empty = { key, accountId, auditId, text: '', snapshot: null, confirmations: {}, lastSyncedAt: null };
    await db.drafts.put({ ...empty, ...current, ...change, updatedAt: new Date().toISOString() });
  });
}

type NewItem = { kind: 'message'; text: string } | { kind: 'evidence'; criterion: CriterionCode; change: EvidenceChange };

export async function enqueue(key: string, item: NewItem): Promise<void> {
  await db.outbox.add({
    ...item,
    id: crypto.randomUUID(),
    draftKey: key,
    createdAt: new Date().toISOString(),
    state: 'pending',
    error: null,
    attempted: false,
    knownIds: [],
  } as Omit<OutboxItem, 'seq'> as OutboxItem);
}

export const outboxOf = (key: string) => db.outbox.where('draftKey').equals(key).sortBy('seq');

/** After the report was received by the server, nothing of the audit stays on the device. */
export async function clearDraft(key: string) {
  await db.transaction('rw', db.drafts, db.outbox, async () => {
    await db.drafts.delete(key);
    await db.outbox.where('draftKey').equals(key).delete();
  });
}
