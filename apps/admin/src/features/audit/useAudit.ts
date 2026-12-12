import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';
import { api } from '../../api/endpoints';
import { queries } from '../../api/queries';
import type { AuditDetails, AuditMessage, EvidenceChange, SessionRole } from '../../api/schemas';
import { computeCoverage } from '../../domain/coverage';
import type { CriterionCode } from '../../domain/ontology';
import { isOnline, useOnline } from '../../offline/connectivity';
import { clearDraft, db, draftKey, enqueue, outboxOf, updateDraft } from '../../offline/db';
import { flushOutbox, withOutbox } from '../../offline/outbox';
import { useAccount } from '../../session/session';

/**
 * One audit, from three sources: the server, the last state kept on the device, and what waits to be sent.
 * Every message and confirmation goes through the device first, so a lost connection loses nothing.
 */
export function useAudit(scope: SessionRole, auditId: string) {
  const account = useAccount();
  const client = useQueryClient();
  const online = useOnline();
  const key = draftKey(account.id, auditId);
  const details = useQuery(queries.audit(scope, auditId));
  const messages = useQuery(queries.messages(scope, auditId));
  const draft = useLiveQuery(async () => (await db.drafts.get(key)) ?? null, [key]);
  const outbox = useLiveQuery(() => outboxOf(key), [key]);
  const [sending, setSending] = useState(false);
  const [aiUnavailable, setAiUnavailable] = useState(false);

  useEffect(() => {
    const mission = details.data?.mission;
    // Nothing is kept for a report that was already sent.
    const unfinished = details.data?.status !== 'confirmed' && (!mission || ['in_progress', 'returned'].includes(mission.status));
    if (details.data && messages.data && unfinished) {
      void updateDraft(account.id, auditId, {
        snapshot: { audit: details.data, messages: messages.data }, lastSyncedAt: new Date().toISOString(),
      });
    }
  }, [account.id, auditId, details.data, messages.data]);

  const serverAudit = details.data ?? draft?.snapshot?.audit;
  const confirmations = draft?.confirmations;
  const audit = useMemo(() => serverAudit && withOutbox(serverAudit, outbox ?? []), [serverAudit, outbox]);
  const coverage = useMemo(() => audit && computeCoverage(audit, confirmations), [audit, confirmations]);

  const refresh = useCallback(
    () => Promise.all(['audit', 'missions', 'requests'].map((first) => client.invalidateQueries({ queryKey: [first] }))),
    [client],
  );

  const flush = useCallback(async () => {
    if (!isOnline()) return;
    setSending(true);
    setAiUnavailable(false);
    try {
      const result = await flushOutbox(key, scope, auditId, {
        onReply: (reply) => {
          // The evidence first: a card must not start again when it arrives, after the auditor began to correct it.
          const recorded = reply.recorded_evidence.map((item) => ({ ...item, source_message_id: reply.auditor_message.id }));
          const codes = recorded.map((item) => item.criterion);
          client.setQueryData<AuditDetails>(queries.audit(scope, auditId).queryKey, (current) => current && {
            ...current, evidence: [...current.evidence.filter((item) => !codes.includes(item.criterion)), ...recorded],
            missing_criteria: reply.missing_criteria,
          });
          client.setQueryData<AuditMessage[]>(queries.messages(scope, auditId).queryKey, (current = []) => [
            ...current, reply.auditor_message, reply.chatbot_message,
          ]);
        },
        onEvidence: async (saved) => {
          client.setQueryData<AuditDetails>(queries.audit(scope, auditId).queryKey, (current) => current && {
            ...current, evidence: [...current.evidence.filter((item) => item.criterion !== saved.criterion), saved],
          });
          // The current backend cannot store that a person agreed with the AI: it is remembered here.
          if (!saved.confirmation && saved.source_message_id) {
            const known = (await db.drafts.get(key))?.confirmations;
            await updateDraft(account.id, auditId, { confirmations: { ...known, [saved.criterion]: saved.updated_at } });
          }
        },
      });
      setAiUnavailable(result.aiUnavailable);
      if (result.sent > 0) await refresh();
    } finally {
      setSending(false);
    }
  }, [account.id, auditId, client, key, refresh, scope]);

  return {
    audit,
    coverage,
    messages: messages.data ?? draft?.snapshot?.messages ?? [],
    /** The state shown comes from the device, because the server did not answer. */
    isStale: !details.data && !!serverAudit,
    error: details.error ?? messages.error,
    isLoading: !serverAudit && (details.isPending || draft === undefined),
    retry: () => void Promise.all([details.refetch(), messages.refetch()]),
    draft,
    outbox: outbox ?? [],
    online,
    sending,
    aiUnavailable,
    flush,
    refresh,
    saveText: (text: string) => updateDraft(account.id, auditId, { text }),
    sendMessage: async (text: string) => {
      await enqueue(key, { kind: 'message', text });
      await updateDraft(account.id, auditId, { text: '' });
      await flush();
    },
    saveEvidence: async (criterion: CriterionCode, change: EvidenceChange) => {
      await enqueue(key, { kind: 'evidence', criterion, change });
      await flush();
    },
    markUnknown: async (criterion: CriterionCode, reason: string) => {
      await api.markUnknown(scope, auditId, criterion, reason);
      await refresh();
    },
    resolveConflict: async (conflictId: string, option: number, note: string) => {
      await api.resolveConflict(scope, auditId, conflictId, option, note);
      await refresh();
    },
    discard: (seq: number) => db.outbox.delete(seq),
    clear: () => clearDraft(key),
  };
}
export type AuditState = ReturnType<typeof useAudit>;
