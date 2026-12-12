import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Card, TextField } from '@dauphine-ey/ui';
import { queries } from '../../api/queries';
import type { AccountStatus, AdminRequest } from '../../api/schemas';
import { Empty, formatDate, Loaded, PageTitle, Pill, Select, simplify, textLink } from '../../components/common';
import { AccountStatusLabel, RequestStatusLabel } from '../../components/labels';
import { Table } from '../../components/Table';
import { config } from '../../config';
import { categoryLabel } from '../../domain/ontology';

export function Businesses() {
  const accounts = useQuery(queries.accounts());
  const requests = useQuery(queries.requests());
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<AccountStatus | ''>('');
  const [city, setCity] = useState('');

  // The account list of the backend has no place, city or number of requests: they come from the requests.
  const requestsOf = (id: string): AdminRequest[] => requests.data?.filter((item) => item.business.id === id) ?? [];
  const placesOf = (id: string) => [...new Map(requestsOf(id).map((item) => [item.establishment.id, item.establishment])).values()];
  const cities = [...new Set(requests.data?.map((item) => item.establishment.city))].sort();

  return (
    <>
      <PageTitle title="Entreprises">Les comptes des établissements et leurs demandes.</PageTitle>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <TextField label="Rechercher" type="search" value={search} onChange={setSearch} className="min-w-64 flex-1" />
        <Select label="Ville" value={city} onChange={setCity} empty="Toutes" options={cities.map((value) => ({ value, label: value }))} />
        {config.demo && (
          <Select
            label="Compte" value={status} onChange={setStatus} empty="Tous"
            options={[{ value: 'pending', label: 'À approuver' }, { value: 'active', label: 'Actif' }, { value: 'suspended', label: 'Suspendu' }]}
          />
        )}
      </div>
      <Loaded query={accounts}>
        {(data) => {
          const rows = data.filter((item) => {
            const places = placesOf(item.id);
            const text = simplify([item.display_name, item.email, ...places.map((place) => place.name)].join(' '));
            return text.includes(simplify(search)) && (!status || item.status === status) && (!city || places.some((place) => place.city === city));
          });
          if (!rows.length) return <Empty>Aucune entreprise ne correspond.</Empty>;
          return (
            <Table
              caption="Comptes des entreprises" rows={rows} rowKey={(row) => row.id}
              columns={[
                { title: 'Entreprise', cell: (row) => <Link to={`/admin/businesses/${row.id}`} className={textLink}>{row.display_name}</Link> },
                { title: 'Catégorie', cell: (row) => [...new Set(placesOf(row.id).map((place) => categoryLabel(place.category)))].join(', ') || '—' },
                { title: 'Ville', cell: (row) => [...new Set(placesOf(row.id).map((place) => place.city))].join(', ') || '—' },
                { title: 'Contact', cell: (row) => <span className="break-all">{row.email}</span> },
                { title: 'Compte', cell: (row) => <AccountStatusLabel status={row.status} /> },
                { title: 'Demandes', cell: (row) => requestsOf(row.id).length },
                {
                  title: 'Sur la carte',
                  cell: (row) => (requestsOf(row.id).some((item) => item.status === 'published') ? <Pill tone="done">Publiée</Pill> : 'Non'),
                },
                {
                  title: 'Dernier audit publié',
                  cell: (row) => formatDate(requestsOf(row.id).filter((item) => item.status === 'published').map((item) => item.updated_at).sort().at(-1)),
                },
              ]}
            />
          );
        }}
      </Loaded>
    </>
  );
}

export function BusinessDetails() {
  const { id = '' } = useParams();
  const account = useQuery(queries.account(id));
  const requests = useQuery(queries.requests());
  return (
    <Loaded query={account}>
      {(data) => (
        <>
          <PageTitle title={data.display_name}>{data.email}, inscrite le {formatDate(data.created_at)}</PageTitle>
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Card as="section" headingLevel={2} title="Établissements">
              <p className="mb-3">Compte : <AccountStatusLabel status={data.status} /></p>
              <ul className="flex flex-col divide-y divide-line-subtle">
                {data.establishments.map((place) => (
                  <li key={place.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <span>{place.name}, {place.city}</span>
                    <span>{place.visible_on_map ? 'Visible sur la carte' : 'Pas sur la carte'}</span>
                  </li>
                ))}
              </ul>
              {data.establishments.length === 0 && <Empty>Aucun établissement.</Empty>}
            </Card>
            <Card as="section" headingLevel={2} title="Demandes">
              <Loaded query={requests}>
                {(items) => (
                  <ul className="flex flex-col divide-y divide-line-subtle">
                    {items.filter((item) => item.business.id === id).map((item) => (
                      <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <Link to={`/admin/requests/${item.id}`} className={textLink}>{item.establishment.name}, {formatDate(item.created_at)}</Link>
                        <RequestStatusLabel status={item.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </Loaded>
            </Card>
          </div>
        </>
      )}
    </Loaded>
  );
}
