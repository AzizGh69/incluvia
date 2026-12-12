import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';
import { Button, Card } from '@dauphine-ey/ui';
import { api } from '../../api/endpoints';
import { queries } from '../../api/queries';
import type { Mission } from '../../api/schemas';
import { Empty, ErrorNotice, formatDate, formatDateTime, linkButton, Loaded, Notice, PageTitle, ReasonForm, textLink } from '../../components/common';
import { MissionLabel, REQUEST_TYPE_LABELS } from '../../components/labels';
import { AREA_LABELS, NEED_CODES } from '../../domain/ontology';
import { canDo, type MissionStatus } from '../../domain/workflow';
import { db } from '../../offline/db';
import { useAccount } from '../../session/session';
import { History } from '../../components/History';

const groups: { title: string; statuses: MissionStatus[] }[] = [
  { title: 'Précisions demandées', statuses: ['returned'] },
  { title: 'Missions à accepter', statuses: ['assigned'] },
  { title: 'Audits en cours', statuses: ['in_progress', 'accepted'] },
  { title: 'Rapports envoyés', statuses: ['submitted', 'under_review'] },
  { title: 'Terminées', statuses: ['confirmed', 'rejected', 'declined'] },
];

export function AssociationDashboard() {
  const missions = useQuery(queries.missions('association'));
  return (
    <>
      <PageTitle title="Mes missions">Les évaluations confiées à votre association.</PageTitle>
      <Drafts />
      <Loaded query={missions}>
        {(data) => data.length === 0 ? <Empty>Aucune mission pour le moment.</Empty> : (
          <div className="flex flex-col gap-8">
            {groups.map(({ title, statuses }) => {
              const items = data.filter((item) => statuses.includes(item.status));
              if (!items.length) return null;
              return (
                <section key={title} aria-label={title}>
                  <h2 className="mb-3 text-lg font-semibold">{title} ({items.length})</h2>
                  <ul className="grid gap-3 md:grid-cols-2">
                    {items.map((item) => (
                      <li key={item.id} className="flex flex-col gap-2 rounded-2xl border border-line-subtle bg-surface p-4 shadow-sm">
                        <Link to={`/association/missions/${item.id}`} className={`${textLink} text-lg`}>{item.establishment.name}</Link>
                        <p className="text-ink-muted">{item.establishment.city}, {REQUEST_TYPE_LABELS[item.request_type].toLowerCase()}, confiée le {formatDate(item.assigned_at)}</p>
                        <p><MissionLabel status={item.status} /></p>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </Loaded>
    </>
  );
}

/** Unfinished audits kept on this device. Readable even when the server does not answer. */
function Drafts() {
  const account = useAccount();
  const drafts = useLiveQuery(async () => {
    const mine = await db.drafts.where('accountId').equals(account.id).toArray();
    return Promise.all(mine.map(async (draft) => ({ ...draft, waiting: await db.outbox.where('draftKey').equals(draft.key).count() })));
  }, [account.id]);
  const unfinished = drafts?.filter((draft) => draft.snapshot && (draft.waiting > 0 || draft.text.trim()));
  if (!unfinished?.length) return null;
  return (
    <div className="mb-8">
      <Notice tone="warning" title="Brouillons sur cet appareil">
        <ul>
          {unfinished.map((draft) => (
            <li key={draft.key}>
              <Link to={`/association/audits/${draft.auditId}`} className={textLink}>{draft.snapshot!.audit.establishment.name}</Link>
              {' '}: {draft.waiting} élément(s) à envoyer, modifié le {formatDateTime(draft.updatedAt)}
            </li>
          ))}
        </ul>
      </Notice>
    </div>
  );
}

export function MissionDetails() {
  const { id = '' } = useParams();
  const { state } = useLocation();
  const mission = useQuery(queries.mission(id));
  return (
    <Loaded query={mission}>
      {(data) => (
        <>
          <PageTitle title={data.establishment.name}>{REQUEST_TYPE_LABELS[data.request_type]}, mission confiée le {formatDate(data.assigned_at)}</PageTitle>
          {state?.sent && data.submitted_at && (
            <div className="mb-6"><Notice tone="success" title="Rapport envoyé" live>L’administration va l’examiner. Rien n’est publié pour le moment.</Notice></div>
          )}
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-6">
              <MissionActions mission={data} />
              <Card as="section" headingLevel={2} title="Établissement">
                <p>{data.establishment.address}, {data.establishment.city}</p>
                {data.establishment.phone && <p>{data.establishment.phone}</p>}
                <h3 className="mt-4 font-medium">Déclaration de l’entreprise, à vérifier</h3>
                <blockquote className="border-s-4 border-line-subtle ps-3">{data.business_message ?? 'Aucune.'}</blockquote>
                <h3 className="mt-4 font-medium">Besoins à évaluer</h3>
                <p>{NEED_CODES.map((need) => AREA_LABELS[need]).join(', ')}</p>
              </Card>
            </div>
            <History missions={[data]} />
          </div>
        </>
      )}
    </Loaded>
  );
}

function MissionActions({ mission }: { mission: Mission }) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const [declining, setDeclining] = useState(false);
  const action = useMutation({
    mutationFn: ({ name, reason }: { name: 'accept' | 'decline' | 'start'; reason?: string }) => api.missionAction('association', mission.id, name, reason),
    onSuccess: async (next, { name }) => {
      setDeclining(false);
      await client.invalidateQueries({ queryKey: ['missions'] });
      if (name === 'start') await navigate(`/association/audits/${next.audit_id}`);
    },
  });
  const can = (name: 'accept' | 'decline' | 'start') => canDo(name, mission.status, 'association');
  return (
    <Card as="section" headingLevel={2} title="Mission">
      <div className="flex flex-col gap-4">
        <p><MissionLabel status={mission.status} /></p>
        {mission.reason && <Notice tone={mission.status === 'returned' ? 'warning' : 'info'} title="Motif"><p>{mission.reason}</p></Notice>}
        {declining ? (
          <ReasonForm
            label="Pourquoi déclinez-vous cette mission ?" submit="Décliner la mission" isPending={action.isPending}
            onSubmit={(reason) => action.mutate({ name: 'decline', reason })} onCancel={() => setDeclining(false)}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {can('accept') && <Button isDisabled={action.isPending} onPress={() => action.mutate({ name: 'accept' })}>Accepter la mission</Button>}
            {can('decline') && <Button variant="ghost" onPress={() => setDeclining(true)}>Décliner</Button>}
            {can('start') && <Button isDisabled={action.isPending} onPress={() => action.mutate({ name: 'start' })}>Commencer l’audit</Button>}
            {mission.audit_id && (
              <Link to={`/association/audits/${mission.audit_id}`} className={linkButton}>
                {['in_progress', 'returned'].includes(mission.status) ? 'Reprendre l’audit' : 'Voir le rapport envoyé'}
              </Link>
            )}
          </div>
        )}
        <ErrorNotice error={action.error} />
      </div>
    </Card>
  );
}
