import { createBrowserRouter } from 'react-router';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';

/** Every page of the business space and its address. */
export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '*', Component: NotFoundPage },
]);
