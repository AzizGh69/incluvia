import { Button } from '@dauphine-ey/ui';
import { Notice, formatDateTime } from '../../components/common';
import { CRITERIA } from '../../domain/ontology';
import type { AuditState } from './useAudit';

/** Says what is on the server, what is only on this device, and what does not work without a connection. */
export function SyncBanner({ state }: { state: AuditState }) {
  const { online, outbox, sending, draft, isStale, discard, flush } = state;
  const failed = outbox.find((item) => item.state === 'failed');
  const waiting = outbox.length;
  const send = (
    <Button variant="secondary" className="mt-3" isDisabled={sending} onPress={() => void flush()}>
      {sending ? 'Envoi…' : 'Envoyer maintenant'}
    </Button>
  );

  if (!online) {
    return (
      <Notice tone="warning" title="Hors connexion" live>
        <p>
          Vos notes sont gardées sur cet appareil{waiting > 0 && ` (${waiting} à envoyer)`}. L’assistant ne peut pas les lire tant que la
          connexion n’est pas revenue.
        </p>
      </Notice>
    );
  }
  if (failed && !sending) {
    return (
      <Notice tone="danger" title="Un élément n’a pas pu être envoyé" live>
        <p>{failed.kind === 'message' ? `« ${failed.text} »` : CRITERIA[failed.criterion].label} : {failed.error}</p>
        <div className="flex flex-wrap gap-2">
          {send}
          <Button variant="ghost" className="mt-3" onPress={() => void discard(failed.seq)}>Retirer cet élément</Button>
        </div>
      </Notice>
    );
  }
  if (waiting > 0 && !sending) {
    return (
      <Notice tone="warning" title={`${waiting} élément(s) à envoyer`} live>
        <p>Ils sont gardés sur cet appareil. L’assistant ne les a pas encore lus.</p>
        {send}
      </Notice>
    );
  }
  if (isStale) {
    return (
      <Notice tone="warning" title="Dernière version gardée sur cet appareil" live>
        {draft?.lastSyncedAt && <p>Reçue du serveur : {formatDateTime(draft.lastSyncedAt)}.</p>}
      </Notice>
    );
  }
  return null;
}
