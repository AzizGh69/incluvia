import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@dauphine-ey/ui';
import { queries } from '../../api/queries';
import { Empty, ErrorNotice, formatDate, formatDateTime, Loading, PageTitle, textLink } from '../../components/common';
import { MissionLabel, REQUEST_TYPE_LABELS } from '../../components/labels';
import { config } from '../../config';
import { alertTitle } from '../../domain/alerts';
import { byUrgency, dashboardStats } from '../../domain/dashboard';
import { AlertPriorityPill } from './Alerts';

export function Dashboard() {
  const accounts = useQuery(queries.accounts());
  const requests = useQuery(queries.requests());
  const reviews = useQuery(queries.reviews('reported'));
  const alerts = useQuery(queries.alerts('active'));
  const associations = useQuery({ ...queries.associations(), enabled: config.associationApi });
  const missions = useQuery({ ...queries.missions('admin'), enabled: config.associationApi });
  const all = [accounts, requests, reviews, alerts, associations, missions];
  const error = all.find((query) => query.error)?.error;
  const retry = () => all.forEach((query) => query.error && void query.refetch());

  const title = <PageTitle title="Tableau de bord">Les demandes, les rapports et les avis qui attendent une décision.</PageTitle>;
  if (error) return <>{title}<ErrorNotice error={error} onRetry={retry} /></>;
  if (!accounts.data || !requests.data || !reviews.data || !alerts.data || (config.associationApi && (!associations.data || !missions.data))) {
    return <>{title}<Loading /></>;
  }

  const stats = dashboardStats(accounts.data, requests.data, associations.data, missions.data);
  // Without missions on the server, a finished visit is the report to examine.
  const visited = config.associationApi ? [] : requests.data.filter((item) => item.status === 'visited');
  const tiles: [string, number | undefined, string][] = [
    ['Alertes qualité', alerts.data.length, '/admin/alerts'],
    ['Demandes en attente', stats.pendingRequests, '/admin/requests?status=pending'],
    // With associations, the missions say more.
    ['Visites prévues', config.associationApi ? undefined : requests.data.filter((item) => item.status === 'visit_planned').length, '/admin/requests?status=visit_planned'],
    ['Rapports à examiner', config.associationApi ? stats.toReview : visited.length, config.associationApi ? '/admin/reports?status=submitted' : '/admin/reports'],
    ['Précisions demandées', stats.returned, '/admin/reports?status=returned'],
    ['Audits en cours', stats.inProgress, '/admin/requests?status=visit_planned'],
    ['Missions confiées, pas commencées', stats.assigned, '/admin/requests?status=visit_planned'],
    ['Avis signalés', reviews.data.length, '/admin/reviews'],
    ['Lieux publiés', stats.published, '/admin/requests?status=published'],
    ['Entreprises inscrites', stats.businesses, '/admin/businesses'],
    ['Associations approuvées', stats.associations, '/admin/associations'],
  ];
  const waitingRequests = requests.data.filter((item) => item.status === 'pending');
  const waitingReports = (missions.data ?? []).filter((item) => ['submitted', 'under_review'].includes(item.status)).sort(byUrgency);
  const activity = (missions.data ?? [])
    .flatMap((mission) => mission.history.map((step) => ({ ...step, mission })))
    .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);

  return (
    <>
      {title}
      <ul className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.filter(([, value]) => value !== undefined).map(([label, value, to]) => (
          <li key={label}>
            <Link to={to} className="flex h-full min-h-24 flex-col justify-between gap-2 rounded-2xl border border-line-subtle bg-surface p-4 shadow-sm hover:border-brand-700">
              <span>{label}</span>
              <span className="text-3xl font-semibold tabular-nums text-brand-700">{value}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card as="section" headingLevel={2} title="À traiter">
          {waitingRequests.length + waitingReports.length + visited.length + reviews.data.length + alerts.data.length === 0 && <Empty>Rien n’attend de décision.</Empty>}
          <ul className="flex flex-col divide-y divide-line-subtle">
            {alerts.data.slice(0, 5).map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span><Link to="/admin/alerts" className={textLink}>{item.establishment.name}</Link> : {alertTitle(item)}</span>
                <AlertPriorityPill priority={item.priority} />
              </li>
            ))}
            {visited.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link to={`/admin/requests/${item.id}`} className={textLink}>Rapport : {item.establishment.name}</Link>
                <span className="text-ink-muted">Visite terminée</span>
              </li>
            ))}
            {waitingReports.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link to={`/admin/reports/${item.audit_id}`} className={textLink}>Rapport : {item.establishment.name}</Link>
                <MissionLabel status={item.status} />
              </li>
            ))}
            {reviews.data.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link to="/admin/reviews" className={textLink}>Avis signalé : {item.establishment.name}</Link>
                <span className="text-ink-muted">{formatDate(item.created_at)}</span>
              </li>
            ))}
            {waitingRequests.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link to={`/admin/requests/${item.id}`} className={textLink}>Demande : {item.establishment.name}</Link>
                <span className="text-ink-muted">{REQUEST_TYPE_LABELS[item.type]}</span>
              </li>
            ))}
          </ul>
        </Card>
        {config.associationApi && (
          <Card as="section" headingLevel={2} title="Activité récente">
            <ol className="flex flex-col divide-y divide-line-subtle">
              {activity.map((step, index) => (
                <li key={index} className="py-3">
                  <p className="font-medium">{step.action} : {step.mission.establishment.name}</p>
                  <p className="text-sm text-ink-muted">{step.by}, <time dateTime={step.at}>{formatDateTime(step.at)}</time></p>
                </li>
              ))}
            </ol>
          </Card>
        )}
      </div>
    </>
  );
}
