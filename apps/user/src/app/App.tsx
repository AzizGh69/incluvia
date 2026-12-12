import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, type RouterProviderProps } from 'react-router';
import { UiProvider } from '@dauphine-ey/ui';
import { SessionProvider } from '../session/session';

const createQueryClient = () => new QueryClient({
  defaultOptions: {
    // A lost connection is said at once, instead of waiting in silence.
    queries: { networkMode: 'always', retry: false, staleTime: 10_000 },
    mutations: { networkMode: 'always' },
  },
});

export function App({ router }: { router: RouterProviderProps['router'] }) {
  const [client] = useState(createQueryClient);
  return (
    <QueryClientProvider client={client}>
      <UiProvider locale="fr">
        <SessionProvider><RouterProvider router={router} /></SessionProvider>
      </UiProvider>
    </QueryClientProvider>
  );
}
