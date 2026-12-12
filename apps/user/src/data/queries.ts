import { infiniteQueryOptions, QueryClient, queryOptions } from '@tanstack/react-query';
import { isNotFound } from '../api/types';
import { getEstablishment, getEstablishments, getReviews } from './establishments';

/** Reviews loaded at a time on the establishment page ("Voir plus" loads the next ones). */
export const REVIEWS_PAGE_SIZE = 5;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry a failed call twice, but not a place that does not exist.
      retry: (failures, error) => !isNotFound(error) && failures < 2,
      staleTime: 5 * 60 * 1000,
      // Offline, try once anyway instead of waiting: the sample places are in the app, and a call to the
      // API fails at once with a page that says so. Retries wait for the connection to come back.
      networkMode: 'offlineFirst',
    },
  },
});

export const establishmentsQuery = () =>
  queryOptions({ queryKey: ['establishments'], queryFn: getEstablishments });

export const establishmentQuery = (id: string) =>
  queryOptions({ queryKey: ['establishments', id], queryFn: () => getEstablishment(id) });

export const reviewsQuery = (id: string) =>
  infiniteQueryOptions({
    queryKey: ['establishments', id, 'reviews'],
    queryFn: ({ pageParam }) => getReviews(id, { limit: REVIEWS_PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((count, page) => count + page.items.length, 0);
      return loaded < last.total ? loaded : undefined;
    },
  });
