import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { UiProvider } from '@dauphine-ey/ui';
import './index.css';
import { setAccessToken } from './api/client';
import { SAMPLE_ACCOUNT } from './api/fakeData';
import { queryClient } from './api/queries';
import { router } from './router';

// TEMPORARY: logs in as the sample account until the login page exists (step 3 of the plan).
setAccessToken(`fake-token:${SAMPLE_ACCOUNT.id}`);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <UiProvider locale="fr">
        <RouterProvider router={router} />
      </UiProvider>
    </QueryClientProvider>
  </StrictMode>,
);
