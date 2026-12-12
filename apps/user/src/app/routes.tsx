import { lazy, Suspense } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { LoadingScreen } from '../components/LoadingScreen';
import { PlacePage } from '../places/PlacePage';
import { PlacesPage } from '../places/PlacesPage';
import { WriteReviewPage } from '../reviews/WriteReviewPage';

// The map library is large: the pages do not wait for it.
const MapPage = lazy(() => import('../map/MapPage').then((m) => ({ default: m.MapPage })));

export const routes: RouteObject[] = [
  { path: '/', element: <Suspense fallback={<LoadingScreen />}><MapPage /></Suspense> },
  { path: '/places', element: <PlacesPage /> },
  { path: '/place/:id', element: <PlacePage /> },
  { path: '/place/:id/review', element: <WriteReviewPage /> },
  { path: '*', element: <Navigate to="/" replace /> },
];
