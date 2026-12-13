import { lazy, Suspense, type ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation, type RouteObject } from 'react-router';
import type { SessionRole } from '../api/schemas';
import { config } from '../config';
import { linkButton, Loading, Notice, PageTitle } from '../components/common';
import { homeOf, canUseApp, useSession } from '../session/session';
import { LogIn } from '../session/LogIn';
import { AppShell } from './AppShell';

// One file per space: an auditor on a phone does not download the administration.
const admin = () => import('../features/admin');
const association = () => import('../features/association/Missions');
const audit = () => import('../features/audit');

const Dashboard = lazy(() => admin().then((m) => ({ default: m.Dashboard })));
const Businesses = lazy(() => admin().then((m) => ({ default: m.Businesses })));
const BusinessDetails = lazy(() => admin().then((m) => ({ default: m.BusinessDetails })));
const Requests = lazy(() => admin().then((m) => ({ default: m.Requests })));
const RequestDetails = lazy(() => admin().then((m) => ({ default: m.RequestDetails })));
// The real backend has member accounts, the demo server has the proposed missions.
const Associations = lazy(() => admin().then((m) => ({ default: config.associationApi ? m.Associations : m.Members })));
const Reports = lazy(() => admin().then((m) => ({ default: m.Reports })));
const ReportReview = lazy(() => admin().then((m) => ({ default: m.ReportReview })));
const Alerts = lazy(() => admin().then((m) => ({ default: m.Alerts })));
const Chats = lazy(() => admin().then((m) => ({ default: m.Chats })));
const Reviews = lazy(() => admin().then((m) => ({ default: m.Reviews })));
const AssociationDashboard = lazy(() =>
  config.associationApi
    ? association().then((m) => ({ default: m.AssociationDashboard }))
    : import('../features/association/Visits').then((m) => ({ default: m.Visits })));
const MissionDetails = lazy(() => association().then((m) => ({ default: m.MissionDetails })));
const AuditWorkspace = lazy(() => audit().then((m) => ({ default: m.AuditWorkspace })));
const AuditSummary = lazy(() => audit().then((m) => ({ default: m.AuditSummary })));

/** Comfort for the person, not security: the server checks the role of every request. */
function RequireRole({ role }: { role: SessionRole }) {
  const { account } = useSession();
  const { pathname, search } = useLocation();
  if (!account || !canUseApp(account.role)) return <Navigate to="/login" replace state={{ from: pathname + search }} />;
  if (account.role !== role) {
    return (
      <main className="mx-auto max-w-lg p-6">
        <PageTitle title="Accès refusé" />
        <Notice tone="danger">Votre compte n’a pas accès à cet espace.</Notice>
        <Link to={homeOf(account.role)} className={`${linkButton} mt-4`}>Revenir à mon espace</Link>
      </main>
    );
  }
  return <AppShell role={role} />;
}

const Page = ({ children }: { children: ReactNode }) => <Suspense fallback={<Loading />}>{children}</Suspense>;
const Waiting = () => <Page><Outlet /></Page>;

function Home() {
  const { account } = useSession();
  return <Navigate to={account && canUseApp(account.role) ? homeOf(account.role) : '/login'} replace />;
}

const NotFound = () => (
  <main className="mx-auto max-w-lg p-6">
    <PageTitle title="Page introuvable" />
    <Link to="/" className={linkButton}>Revenir à l’accueil</Link>
  </main>
);

export const routes: RouteObject[] = [
  { path: '/', element: <Home /> },
  { path: '/login', element: <LogIn /> },
  {
    path: '/admin', element: <RequireRole role="admin" />,
    children: [{
      element: <Waiting />,
      children: [
        { index: true, element: <Dashboard /> },
        { path: 'dashboard', element: <Navigate to="/admin" replace /> },
        { path: 'businesses', element: <Businesses /> },
        { path: 'businesses/:id', element: <BusinessDetails /> },
        { path: 'requests', element: <Requests /> },
        { path: 'requests/:id', element: <RequestDetails /> },
        { path: 'associations', element: <Associations /> },
        { path: 'reports', element: <Reports /> },
        { path: 'reports/:id', element: <ReportReview /> },
        { path: 'reviews', element: <Reviews /> },
        { path: 'alerts', element: <Alerts /> },
        { path: 'chats', element: <Chats /> },
        { path: 'audits/:id', element: <AuditWorkspace scope="admin" /> },
        { path: 'audits/:id/resume', element: <AuditSummary scope="admin" /> },
      ],
    }],
  },
  {
    path: '/association', element: <RequireRole role="association" />,
    children: [{
      element: <Waiting />,
      children: [
        { index: true, element: <AssociationDashboard /> },
        { path: 'dashboard', element: <Navigate to="/association" replace /> },
        { path: 'missions', element: <Navigate to="/association" replace /> },
        { path: 'missions/:id', element: <MissionDetails /> },
        { path: 'audits/:id', element: <AuditWorkspace scope="association" /> },
        { path: 'audits/:id/resume', element: <AuditSummary scope="association" /> },
      ],
    }],
  },
  { path: '*', element: <NotFound /> },
];
