import { useState } from 'react';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { UiProvider } from '@dauphine-ey/ui';
import { createQueryClient } from '../api/queries';
import { SessionProvider } from '../session/session';

type Router = Parameters<typeof RouterProvider>[0]['router'];

export function App({ router, client }: { router: Router; client?: QueryClient }) {
  const [queryClient] = useState(() => client ?? createQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <UiProvider locale="fr">
        <SessionProvider><RouterProvider router={router} /></SessionProvider>
      </UiProvider>
    </QueryClientProvider>
  );
}
