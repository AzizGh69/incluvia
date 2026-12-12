import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, ScoreSummary, TextField } from '@dauphine-ey/ui';
import { api } from '../../api/endpoints';
import { queries } from '../../api/queries';
import { REQUEST_STATUSES, type AdminRequestDetails, type Mission, type RequestStatus, type RequestType } from '../../api/schemas';
import {
  Choices, Empty, ErrorNotice, formatDate, formatDateTime, linkButton, Loaded, Notice, PageTitle, ReasonForm, Select, simplify, textLink,
} from '../../components/common';
import { History } from '../../components/History';
import { MissionLabel, REQUEST_STATUS_LABELS, REQUEST_TYPE_LABELS, RequestStatusLabel } from '../../components/labels';
import { Table } from '../../components/Table';
import { config } from '../../config';
import { useAccount } from '../../session/session';
import { missionByRequest } from '../../domain/dashboard';
import { AREA_LABELS, categoryLabel } from '../../domain/ontology';

export function Requests() {
  const requests = useQuery(queries.requests());
  const missions = useQuery({ ...queries.missions('admin'), enabled: config.associationApi });
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  // The filters are in the address, so that a filtered list can be linked to.
  const status = REQUEST_STATUSES.find((item) => item === params.get('status')) ?? '';
  const type = (['opening', 'update'] as const).find((item) => item === params.get('type')) ?? '';
  const setFilter = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };
  const missionOf = missionByRequest(missions.data);

  return (
    <>
      <PageTitle title="Demandes">Demandes d’ouverture et de mise à jour envoyées par les entreprises.</PageTitle>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <TextField label="Rechercher" type="search" value={search} onChange={setSearch} className="min-w-64 flex-1" />
        <Select<RequestStatus>
          label="Statut" value={status} onChange={(value) => setFilter('status', value)} empty="Tous"
          options={REQUEST_STATUSES.map((value) => ({ value, label: REQUEST_STATUS_LABELS[value] }))}
        />
        <Select<RequestType>
          label="Type" value={type} onChange={(value) => setFilter('type', value)} empty="Tous"
          options={[{ value: 'opening', label: 'Ouverture' }, { value: 'update', label: 'Mise à jour' }]}
        />
      </div>
      <Loaded query={requests}>
        {(data) => {
          const rows = data.filter((item) =>
            (!status || item.status === status) && (!type || item.type === type) &&
            simplify(`${item.establishment.name} ${item.establishment.city} ${item.id}`).includes(simplify(search)));
          if (!rows.length) return <Empty>Aucune demande ne correspond à ces filtres.</Empty>;
          return (
            <Table
              caption="Demandes des entreprises" rows={rows} rowKey={(row) => row.id}
              columns={[
                // The end of the id is enough to tell two requests apart.
                { title: 'Référence', cell: (row) => <span title={row.id}>…{row.id.slice(-6)}</span> },
                { title: 'Établissement', cell: (row) => <Link to={`/admin/requests/${row.id}`} className={textLink}>{row.establishment.name}</Link> },
                { title: 'Type', cell: (row) => REQUEST_TYPE_LABELS[row.type] },
                { title: 'Envoyée le', cell: (row) => formatDate(row.created_at) },
                { title: 'Statut', cell: (row) => <RequestStatusLabel status={row.status} /> },
                ...(config.associationApi
                  ? [
                      { title: 'Association', cell: (row: { id: string }) => missionOf.get(row.id)?.association.name ?? '—' },
                      {
                        title: 'Dernière action',
                        cell: (row: { id: string; status: RequestStatus; updated_at: string }) => {
                          const step = missionOf.get(row.id)?.history.at(-1);
                          return `${step?.action ?? REQUEST_STATUS_LABELS[row.status]}, ${formatDate(step?.at ?? row.updated_at)}`;
                        },
                      },
                    ]
                  : []),
              ]}
            />
          );
        }}
      </Loaded>
    </>
  );
}

export function RequestDetails() {
  const { id = '' } = useParams();
  const request = useQuery(queries.request(id));
  const missions = useQuery({ ...queries.missions('admin'), enabled: config.associationApi });
  const history = (missions.data ?? []).filter((item) => item.request_id === id);
  return (
    <Loaded query={request}>
      {(data) => (
        <>
          <PageTitle title={data.establishment.name}>
            {REQUEST_TYPE_LABELS[data.type]}, demande envoyée le {formatDate(data.created_at)}
          </PageTitle>
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-6">
              <Card as="section" headingLevel={2} title="Établissement">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
                  <dt className="text-ink-muted">Statut</dt>
                  <dd><RequestStatusLabel status={data.status} /></dd>
                  <dt className="text-ink-muted">Catégorie</dt>
                  <dd>{categoryLabel(data.establishment.category)}</dd>
                  <dt className="text-ink-muted">Adresse</dt>
                  <dd>{data.establishment.address}, {data.establishment.city}</dd>
                  <dt className="text-ink-muted">Position</dt>
                  <dd>{data.establishment.position.latitude}, {data.establishment.position.longitude}</dd>
                  <dt className="text-ink-muted">Contact</dt>
                  <dd className="break-all">{data.business.email}{data.establishment.phone && `, ${data.establishment.phone}`}</dd>
                </dl>
                {data.rejection_reason && <p className="mt-3"><strong>Motif du refus :</strong> {data.rejection_reason}</p>}
              </Card>
              <Card as="section" headingLevel={2} title="Déclaration de l’entreprise">
                <blockquote className="border-s-4 border-line-subtle ps-3">{data.message ?? 'Aucun message.'}</blockquote>
                <p className="mt-3 text-sm text-ink-muted">Déclaration non vérifiée : elle n’est jamais utilisée comme preuve.</p>
              </Card>
              <PreviousEvaluation request={data} />
            </div>
            <div className="flex flex-col gap-6">
              <Decision request={data} mission={missionByRequest(history).get(id)} />
              {history.length > 0 && <History missions={history} />}
            </div>
          </div>
        </>
      )}
    </Loaded>
  );
}

function PreviousEvaluation({ request }: { request: AdminRequestDetails }) {
  const visible = request.establishment.visible_on_map;
  const published = useQuery({ ...queries.publicEstablishment(request.establishment.id), enabled: visible });
  return (
    <Card as="section" headingLevel={2} title="Dernière évaluation publiée">
      {visible ? (
        <Loaded query={published}>
          {({ scores: { overall, ...needs } }) => (
            <>
              <ScoreSummary overall={overall} needs={needs} />
              <p className="mt-3 text-sm text-ink-muted">Elle reste visible jusqu’à la confirmation de la suivante.</p>
            </>
          )}
        </Loaded>
      ) : (
        <p>Ce lieu n’a pas encore été publié.</p>
      )}
    </Card>
  );
}

function Decision({ request, mission }: { request: AdminRequestDetails; mission: Mission | undefined }) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const account = useAccount();
  const [rejecting, setRejecting] = useState(false);
  const refresh = () =>
    Promise.all(['requests', 'missions', 'associations', 'accounts'].map((key) => client.invalidateQueries({ queryKey: [key] })));
  const reject = useMutation({
    mutationFn: (reason: string) => api.rejectRequest(request.id, reason),
    onSuccess: () => {
      setRejecting(false);
      return refresh();
    },
  });
  // Without associations on the server, an administrator carries out the audit, as the backend allows today.
  const visit = useMutation({
    mutationFn: () => api.startAdminAudit(request.id),
    onSuccess: async (audit) => {
      await refresh();
      await navigate(`/admin/audits/${audit.id}`);
    },
  });
  const open = !['published', 'rejected'].includes(request.status);
  const active = mission?.status === 'rejected' ? undefined : mission;

  return (
    <Card as="section" headingLevel={2} title="Évaluation">
      <div className="flex flex-col gap-4">
        {active && (
          <div className="flex flex-col gap-2">
            <p>Confiée à <strong>{active.association.name}</strong></p>
            <p><MissionLabel status={active.status} /></p>
            {active.submitted_at && <Link to={`/admin/reports/${active.audit_id}`} className={linkButton}>Voir le rapport</Link>}
          </div>
        )}
        {mission?.status === 'rejected' && request.status === 'pending' && (
          <Notice tone="warning" title="Le rapport précédent a été refusé"><p>{mission.reason}</p></Notice>
        )}
        {request.status === 'pending' && config.associationApi && <Assignment request={request} onAssigned={refresh} />}
        {!config.associationApi && request.status === 'pending' && !rejecting && (
          <>
            <PlanVisit requestId={request.id} onPlanned={refresh} />
          </>
        )}
        {!config.associationApi && request.status === 'visit_planned' && (
          <>
            <p>
              {request.audit?.planned_for
                ? <>Visite prévue le <strong>{formatDateTime(request.audit.planned_for)}</strong></>
                : 'Visite prévue, sans date.'}
              {request.audit && `, par ${request.audit.auditor.display_name}`}
            </p>
            {request.audit?.auditor.id === account.id ? (
              <Button className="self-start" isDisabled={visit.isPending} onPress={() => visit.mutate()}>
                {visit.isPending ? 'Ouverture…' : 'Ouvrir l’audit'}
              </Button>
            ) : request.audit && request.audit.status !== 'planned' ? (
              <Link to={`/admin/audits/${request.audit.id}`} className={linkButton}>Suivre la visite en cours</Link>
            ) : (
              <p className="text-ink-muted">Cette personne voit la visite dans son espace et la commence sur place.</p>
            )}
            <ErrorNotice error={visit.error} />
          </>
        )}
        {!config.associationApi && request.audit && request.status === 'visited' && (
          <Link to={`/admin/reports/${request.audit.id}`} className={linkButton}>Examiner les scores</Link>
        )}
        {!open && !mission && <p className="text-ink-muted">Cette demande est terminée.</p>}
        {/* A request given to an association is decided through its report. */}
        {open && !active && (rejecting ? (
          <ReasonForm
            danger label="Motif du refus" description="L’entreprise lira ce motif. Ne parlez jamais d’une visite, prévue ou faite : ni date, ni auditeur." submit="Confirmer le refus"
            isPending={reject.isPending} onSubmit={(reason) => reject.mutate(reason)} onCancel={() => setRejecting(false)}
          />
        ) : (
          <Button variant="ghost" className="self-start text-danger" onPress={() => setRejecting(true)}>Refuser la demande</Button>
        ))}
        <ErrorNotice error={reject.error} />
      </div>
    </Card>
  );
}

/** Planning starts nothing: the visit is opened later, on site. */
function PlanVisit({ requestId, onPlanned }: { requestId: string; onPlanned: () => unknown }) {
  const [when, setWhen] = useState('');
  const [auditor, setAuditor] = useState('');
  const members = useQuery(queries.members());
  const plan = useMutation({
    // The field gives the local time of the device.
    mutationFn: () => api.planVisit(requestId, when ? new Date(when).toISOString() : undefined, auditor || undefined),
    onSuccess: onPlanned,
  });
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!plan.isPending) plan.mutate();
      }}
    >
      <Select
        label="Qui fait la visite ?" value={auditor} onChange={setAuditor} empty="Moi"
        options={(members.data ?? []).map((item) => ({ value: item.id, label: item.display_name }))}
      />
      {members.data?.length === 0 && (
        <p className="text-sm text-ink-muted">
          Pour confier la visite à une association, <Link to="/admin/associations" className={textLink}>créez d’abord un compte</Link>.
        </p>
      )}
      <TextField
        label="Date et heure de la visite (facultatif)" type="datetime-local" value={when} onChange={setWhen} className="max-w-72"
        description="L’entreprise ne voit ni cette date, ni qu’une visite est prévue."
      />
      <ErrorNotice error={plan.error} />
      <Button type="submit" className="self-start" isDisabled={plan.isPending}>{plan.isPending ? 'Envoi…' : 'Planifier la visite'}</Button>
    </form>
  );
}

function Assignment({ request, onAssigned }: { request: AdminRequestDetails; onAssigned: () => unknown }) {
  const associations = useQuery(queries.associations());
  const [chosen, setChosen] = useState<string | null>(null);
  const assign = useMutation({ mutationFn: (id: string) => api.assign(request.id, id), onSuccess: onAssigned });
  return (
    <Loaded query={associations}>
      {(data) => {
        const near = (region: string) => Number(region === request.establishment.city);
        const active = data.filter((item) => item.status === 'active').sort((a, b) => near(b.region) - near(a.region));
        if (!active.length) return <Empty>Aucune association approuvée.</Empty>;
        return (
          <div className="flex flex-col gap-4">
            <Choices
              label="Confier l’évaluation à" value={chosen} onChange={setChosen}
              options={active.map((item) => ({
                value: item.id,
                label: (
                  <>
                    <span className="block font-medium">{item.name}</span>
                    <span className="block text-sm text-ink-muted">
                      {item.region}{near(item.region) ? ' (même ville)' : ''}, {item.active_missions} mission(s) en cours
                    </span>
                    <span className="block text-sm text-ink-muted">
                      Expertise : {item.expertise.map((need) => AREA_LABELS[need].toLowerCase()).join(', ')}
                    </span>
                  </>
                ),
              }))}
            />
            <p className="text-sm text-ink-muted">Un audit couvre les quatre besoins. Vérifiez que l’expertise convient à ce lieu.</p>
            <ErrorNotice error={assign.error} />
            <Button className="self-start" isDisabled={!chosen || assign.isPending} onPress={() => chosen && assign.mutate(chosen)}>
              {assign.isPending ? 'Envoi…' : 'Confier la mission'}
            </Button>
          </div>
        );
      }}
    </Loaded>
  );
}
