import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card } from '@dauphine-ey/ui';
import { api } from '../../api/endpoints';
import { queries } from '../../api/queries';
import type { AccountStatus, Association } from '../../api/schemas';
import { Empty, ErrorNotice, Loaded, PageTitle, Pill } from '../../components/common';
import { AccountStatusLabel } from '../../components/labels';
import { AREA_LABELS } from '../../domain/ontology';

export function Associations() {
  const associations = useQuery(queries.associations());
  return (
    <>
      <PageTitle title="Associations">
        Les organisations qui réalisent les audits. Une association évalue, seule l’administration publie.
      </PageTitle>
      <Loaded query={associations}>
        {(data) =>
          data.length ? (
            <ul className="grid gap-4 lg:grid-cols-2">
              {data.map((item) => <li key={item.id}><AssociationCard association={item} /></li>)}
            </ul>
          ) : (
            <Empty>Aucune association inscrite.</Empty>
          )
        }
      </Loaded>
    </>
  );
}

function AssociationCard({ association }: { association: Association }) {
  const client = useQueryClient();
  const change = useMutation({
    mutationFn: (status: AccountStatus) => api.changeAssociation(association.id, status),
    onSuccess: () => client.invalidateQueries({ queryKey: ['associations'] }),
  });
  const active = association.status === 'active';
  return (
    <Card
      headingLevel={2} title={association.name} className="h-full"
      footer={
        <Button
          variant={active ? 'ghost' : 'primary'} isDisabled={change.isPending}
          aria-label={`${active ? 'Suspendre' : 'Approuver'} ${association.name}`}
          onPress={() => change.mutate(active ? 'suspended' : 'active')}
        >
          {active ? 'Suspendre' : 'Approuver'}
        </Button>
      }
    >
      <p className="mb-3 flex flex-wrap gap-2">
        <AccountStatusLabel status={association.status} />
        {association.is_sample && <Pill>Association fictive</Pill>}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-ink-muted">Contact</dt><dd className="break-all">{association.email}</dd>
        <dt className="text-ink-muted">Région</dt><dd>{association.region}</dd>
        <dt className="text-ink-muted">Expertise</dt><dd>{association.expertise.map((need) => AREA_LABELS[need]).join(', ')}</dd>
        <dt className="text-ink-muted">Missions en cours</dt><dd>{association.active_missions}</dd>
        <dt className="text-ink-muted">Rapports envoyés</dt><dd>{association.submitted_reports}</dd>
      </dl>
      <ErrorNotice error={change.error} />
    </Card>
  );
}
