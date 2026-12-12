import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { UiProvider } from '@dauphine-ey/ui';
import './index.css';
import { router } from './router';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UiProvider locale="fr">
      <RouterProvider router={router} />
    </UiProvider>
  </StrictMode>,
);
