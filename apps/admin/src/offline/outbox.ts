import { ApiError, errorText } from '../api/client';
import { api } from '../api/endpoints';
import type { AuditDetails, AuditMessage, AuditReply, Evidence, SessionRole } from '../api/schemas';
import { db, outboxOf, type OutboxItem } from './db';

export interface FlushResult {
  sent: number;
  /** "network": the rest waits for a connection. "failed": an item was refused and needs a person. */
  stopped: 'network' | 'failed' | null;
  /** The message reached the server, but the AI did not answer (503). */
  aiUnavailable: boolean;
}

/** Called before an item leaves the device, so that the screen never goes back to the older state. */
export interface FlushListeners {
  onReply?: (reply: AuditReply) => void;
  onEvidence?: (evidence: Evidence) => void | Promise<void>;
}

const running = new Set<string>();

/**
 * Sends what waits on this device, oldest first, one at a time. Nothing is removed before the server has
 * accepted it. A message that was already tried is first looked for on the server, so it is not sent twice.
 */
export async function flushOutbox(
  key: string,
  scope: SessionRole,
  auditId: string,
  { onReply, onEvidence }: FlushListeners = {},
): Promise<FlushResult> {
  const result: FlushResult = { sent: 0, stopped: null, aiUnavailable: false };
  if (running.has(key)) return result;
  running.add(key);
  try {
    for (;;) {
      const [item] = await outboxOf(key);
      if (!item) return result;
      try {
        if (item.kind === 'evidence') {
          const saved = await api.saveEvidence(scope, auditId, item.criterion, item.change);
          await onEvidence?.(saved);
        } else if (!(await alreadyReceived(item, scope, auditId))) {
          const reply = await api.sendMessage(scope, auditId, item.text, item.id);
          onReply?.(reply);
        }
      } catch (error) {
        if (error instanceof ApiError && error.code === 'ai_unavailable') {
          result.aiUnavailable = true; // The server kept the message: the auditor can ask for the answer later.
        } else if (error instanceof ApiError && error.kind === 'network') {
          await db.outbox.update(item.seq, { state: 'pending', error: null });
          return { ...result, stopped: 'network' };
        } else {
          await db.outbox.update(item.seq, { state: 'failed', error: errorText(error) });
          return { ...result, stopped: 'failed' };
        }
      }
      await db.outbox.delete(item.seq);
      result.sent += 1;
    }
  } finally {
    running.delete(key);
  }
}

async function alreadyReceived(item: OutboxItem & { kind: 'message' }, scope: SessionRole, auditId: string): Promise<boolean> {
  const messages = await api.messages(scope, auditId);
  if (!item.attempted) {
    await db.outbox.update(item.seq, { attempted: true, knownIds: messages.map((message) => message.id) });
    return false;
  }
  return messages.some((message) => isSameMessage(item, message));
}

/** `client_id` is proposed. Without it: the same words, in a message that was not there before the first attempt. */
export function isSameMessage(item: OutboxItem & { kind: 'message' }, message: AuditMessage): boolean {
  if (message.client_id) return message.client_id === item.id;
  return message.author === 'auditor' && message.text === item.text && !item.knownIds.includes(message.id);
}

/** The audit as the auditor left it, including what has not been sent yet. */
export function withOutbox(audit: AuditDetails, items: OutboxItem[]): AuditDetails {
  return items.reduce((current, item) => {
    if (item.kind !== 'evidence') return current;
    const before = current.evidence.find((evidence) => evidence.criterion === item.criterion);
    const local: Evidence = {
      id: item.id,
      criterion: item.criterion,
      needs: before?.needs ?? [],
      result: item.change.result,
      note: item.change.note,
      details: item.change.details,
      source: item.change.source,
      source_message_id: null,
      updated_at: item.createdAt,
      confirmation: 'confirmed',
    };
    return {
      ...current,
      evidence: [...current.evidence.filter((evidence) => evidence.criterion !== item.criterion), local],
      missing_criteria: current.missing_criteria.filter((code) => code !== item.criterion),
      unverified: current.unverified.filter((entry) => entry.criterion !== item.criterion),
    };
  }, audit);
}
