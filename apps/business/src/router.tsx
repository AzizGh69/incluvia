import { createBrowserRouter } from 'react-router';
import { RequireAuth } from './auth/RequireAuth';
import { AppLayout } from './layout/AppLayout';
import { PublicLayout } from './layout/PublicLayout';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PromoCodesPage } from './pages/PromoCodesPage';
import { ReportPage } from './pages/ReportPage';
import { RequestsPage } from './pages/RequestsPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { SignUpPage } from './pages/SignUpPage';

/** Every page of the business space and its address. */
export const router = createBrowserRouter([
  // Open to everyone.
  {
    Component: PublicLayout,
    children: [
      { path: '/connexion', Component: LoginPage },
      { path: '/inscription', Component: SignUpPage },
    ],
  },
  // Behind the login "door".
  {
    path: '/',
    Component: RequireAuth,
    children: [
      {
        Component: AppLayout,
        children: [
          { index: true, Component: DashboardPage },
          { path: 'demandes', Component: RequestsPage },
          {
            path: 'demandes/nouvelle',
            // Loaded only when opened: the map library is most of the app's weight.
            lazy: () => import('./pages/NewOpeningRequestPage').then((page) => ({ Component: page.NewOpeningRequestPage })),
          },
          { path: 'rapport', Component: ReportPage },
          { path: 'avis', Component: ReviewsPage },
          { path: 'codes-promo', Component: PromoCodesPage },
        ],
      },
    ],
  },
  { Component: PublicLayout, children: [{ path: '*', Component: NotFoundPage }] },
]);
