import { useParams } from 'react-router';
import type { SessionRole } from '../../api/schemas';
import { Notice, PageTitle } from '../../components/common';
import { latestCards } from '../../genui/schema';
import { AssistantPanel } from './AssistantPanel';
import { AuditForm } from './AuditForm';
import { AuditProvider } from './AuditProvider';
import { SyncBanner } from './SyncBanner';
import { useAudit } from './useAudit';

/** The screen used during the visit: the form to fill in, and the assistant next to it. */
export function AuditWorkspace({ scope }: { scope: SessionRole }) {
  const { id = '' } = useParams();
  const state = useAudit(scope, id);
  return (
    <AuditProvider scope={scope} state={state}>
      {({ audit, canEdit }) => (
        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_26rem]">
          {/* The space at the bottom keeps the last button clear of the one that opens the assistant. */}
          <div className="min-w-0 max-xl:pb-16">
            <PageTitle title={`Audit : ${audit.establishment.name}`}>
              {audit.establishment.city}. Répondez à chaque critère, ou décrivez le lieu à l’assistant : il prépare les réponses et vous confirmez.
            </PageTitle>
            <div className="flex flex-col gap-6">
              {audit.mission?.status === 'returned' && audit.mission.reason && (
                <Notice tone="warning" title="L’administration demande des précisions"><p>{audit.mission.reason}</p></Notice>
              )}
              {!canEdit && <Notice>Cet audit ne peut plus être modifié.</Notice>}
              <SyncBanner state={state} />
              <AuditForm instructions={latestCards(state.messages, audit.evidence)} />
            </div>
          </div>
          <AssistantPanel state={state} />
        </div>
      )}
    </AuditProvider>
  );
}
