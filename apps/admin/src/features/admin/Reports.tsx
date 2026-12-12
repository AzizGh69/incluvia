import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { queries } from '../../api/queries';
import type { Mission } from '../../api/schemas';
import { Empty, formatDate, Loaded, PageTitle, Select, textLink } from '../../components/common';
import { MissionLabel, REQUEST_TYPE_LABELS, RequestStatusLabel } from '../../components/labels';
import { Table } from '../../components/Table';
import { config } from '../../config';
import { byUrgency } from '../../domain/dashboard';
import { MISSION_LABELS } from '../../domain/workflow';

const statuses = ['submitted', 'under_review', 'returned', 'confirmed', 'rejected'] as const;

/** What deserves attention first, in words. */
function alerts({ summary }: Mission): string {
  const parts = [
    summary.conflicts && `${summary.conflicts} contradiction(s)`,
    summary.unknown + summary.missing && `${summary.unknown + summary.missing} information(s) manquante(s)`,
    summary.barriers && `${summary.barriers} obstacle(s)`,
  ].filter(Boolean);
  return parts.join(', ') || 'Aucun';
}

/** The real backend: the visits that are finished, whoever carried them out. */
function FinishedVisits() {
  const requests = useQuery(queries.requests());
  return (
    <Loaded query={requests}>
      {(data) => {
        const order = ['visited', 'published'];
        const rows = data.filter((item) => order.includes(item.status)).sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
        if (!rows.length) return <Empty>Aucune visite terminée.</Empty>;
        return (
          <Table
            caption="Visites terminées" rows={rows} rowKey={(row) => row.id}
            columns={[
              { title: 'Établissement', cell: (row) => <Link to={`/admin/requests/${row.id}`} className={textLink}>{row.establishment.name}</Link> },
              { title: 'Ville', cell: (row) => row.establishment.city },
              { title: 'Type', cell: (row) => REQUEST_TYPE_LABELS[row.type] },
              { title: 'Statut', cell: (row) => <RequestStatusLabel status={row.status} /> },
            ]}
          />
        );
      }}
    </Loaded>
  );
}

export function Reports() {
  const missions = useQuery({ ...queries.missions('admin'), enabled: config.associationApi });
  const [params, setParams] = useSearchParams();
  const status = statuses.find((item) => item === params.get('status')) ?? '';
  const title = (
    <PageTitle title="Rapports">
      {config.associationApi
        ? 'Les audits envoyés par les associations. Les plus urgents sont en premier.'
        : 'Les visites terminées. Celles qui attendent votre confirmation sont en premier.'}
    </PageTitle>
  );

  if (!config.associationApi) {
    return (
      <>
        {title}
        <FinishedVisits />
      </>
    );
  }
  return (
    <>
      {title}
      <div className="mb-4 max-w-xs">
        <Select
          label="Statut" value={status} empty="Tous" options={statuses.map((value) => ({ value, label: MISSION_LABELS[value] }))}
          onChange={(value) => setParams(value ? { status: value } : {}, { replace: true })}
        />
      </div>
      <Loaded query={missions}>
        {(data) => {
          const rows = data.filter((item) => item.submitted_at && (!status || item.status === status)).sort(byUrgency);
          if (!rows.length) return <Empty>Aucun rapport ne correspond.</Empty>;
          return (
            <Table
              caption="Rapports des associations" rows={rows} rowKey={(row) => row.id}
              columns={[
                {
                  title: 'Établissement',
                  cell: (row) => <Link to={`/admin/reports/${row.audit_id}`} className={textLink}>{row.establishment.name}</Link>,
                },
                { title: 'Association', cell: (row) => row.association.name },
                { title: 'Reçu le', cell: (row) => formatDate(row.submitted_at) },
                { title: 'Points d’attention', cell: alerts },
                { title: 'Statut', cell: (row) => <MissionLabel status={row.status} /> },
              ]}
            />
          );
        }}
      </Loaded>
    </>
  );
}
