import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@dauphine-ey/ui';
import { api } from '../../api/endpoints';
import { queries } from '../../api/queries';
import type { OwnVisit } from '../../api/schemas';
import { Empty, ErrorNotice, formatDateTime, Loaded, PageTitle } from '../../components/common';
import { REQUEST_TYPE_LABELS } from '../../components/labels';
import { categoryLabel } from '../../domain/ontology';

const groups: { title: string; statuses: OwnVisit['status'][] }[] = [
  { title: 'À continuer', statuses: ['in_progress'] },
  { title: 'À faire', statuses: ['planned'] },
  { title: 'Envoyées à l’administration', statuses: ['awaiting_confirmation'] },
  { title: 'Publiées', statuses: ['confirmed'] },
];

/** The visits that an administrator gave to this member (the real backend, without the proposed missions). */
export function Visits() {
  const visits = useQuery(queries.ownVisits());
  return (
    <>
      <PageTitle title="Mes visites">
        Les lieux à évaluer. Restez discret : l’établissement ne sait pas que vous venez.
      </PageTitle>
      <Loaded query={visits}>
        {(data) => data.length === 0 ? <Empty>Aucune visite pour le moment. L’administration vous en confiera.</Empty> : (
          <div className="flex flex-col gap-8">
            {groups.map(({ title, statuses }) => {
              const items = data.filter((item) => statuses.includes(item.status));
              if (!items.length) return null;
              return (
                <section key={title} aria-label={title}>
                  <h2 className="mb-3 text-lg font-semibold">{title} ({items.length})</h2>
                  <ul className="grid gap-3 md:grid-cols-2">
                    {items.map((item) => <li key={item.id}><VisitCard visit={item} /></li>)}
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

function VisitCard({ visit }: { visit: OwnVisit }) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const name = visit.establishment.name;
  const open = useMutation({
    mutationFn: async () => {
      if (visit.status === 'planned') await api.startOwnVisit(visit.id);
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['own-visits'] });
      await navigate(`/association/audits/${visit.id}`);
    },
  });
  const action = { planned: 'Commencer la visite', in_progress: 'Reprendre', awaiting_confirmation: 'Relire', confirmed: 'Relire' }[visit.status];
  return (
    <article className="flex h-full flex-col gap-2 rounded-2xl border border-line-subtle bg-surface p-4 shadow-sm">
      <h3 className="text-lg font-semibold">{name}</h3>
      <p className="text-ink-muted">{categoryLabel(visit.establishment.category)}, {REQUEST_TYPE_LABELS[visit.request_type].toLowerCase()}</p>
      <p>{visit.address}, {visit.establishment.city}</p>
      {visit.status === 'planned' && <p>{visit.planned_for ? <>Prévue le <strong>{formatDateTime(visit.planned_for)}</strong></> : 'Sans date : choisissez le moment.'}</p>}
      {visit.business_message && (
        <details>
          <summary className="cursor-pointer font-medium text-brand-700">Ce que l’établissement déclare</summary>
          <p className="mt-1">{visit.business_message}</p>
          <p className="text-sm text-ink-muted">À vérifier sur place : ce n’est pas une preuve.</p>
        </details>
      )}
      <ErrorNotice error={open.error} />
      <Button
        className="mt-auto self-start" variant={['planned', 'in_progress'].includes(visit.status) ? 'primary' : 'secondary'}
        aria-label={`${action} : ${name}`} isDisabled={open.isPending} onPress={() => open.mutate()}
      >
        {action}
      </Button>
    </article>
  );
}
