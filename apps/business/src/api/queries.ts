/*
  What pages use to read data. TanStack Query calls the functions of client.ts,
  remembers the answers, and gives each page its state: loading, error or data.
  Example in a page:  const report = useReport(establishmentId);  then report.isPending, report.error, report.data.
*/
import { QueryClient, useQuery } from '@tanstack/react-query';
import * as api from './client';
import { ApiError } from './client';

/** Names under which answers are remembered. Changing data later clears the matching names. */
export const queryKeys = {
  account: ['account'] as const,
  establishments: ['establishments'] as const,
  requests: (establishmentId?: string) => ['requests', establishmentId ?? 'all'] as const,
  report: (establishmentId: string) => ['report', establishmentId] as const,
  reviews: (establishmentId: string) => ['reviews', establishmentId] as const,
  promoCodes: (establishmentId: string) => ['promo-codes', establishmentId] as const,
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry network and server failures twice, but not answers such as 404 "no report yet".
      retry: (failureCount, error) => !(error instanceof ApiError && error.status < 500) && failureCount < 2,
      staleTime: 30_000,
    },
  },
});

export function useEstablishments() {
  return useQuery({ queryKey: queryKeys.establishments, queryFn: api.listEstablishments });
}

export function useRequests(establishmentId?: string) {
  return useQuery({ queryKey: queryKeys.requests(establishmentId), queryFn: () => api.listRequests(establishmentId) });
}

export function useReport(establishmentId: string) {
  return useQuery({ queryKey: queryKeys.report(establishmentId), queryFn: () => api.getReport(establishmentId) });
}

export function useReviews(establishmentId: string) {
  return useQuery({ queryKey: queryKeys.reviews(establishmentId), queryFn: () => api.listReviews(establishmentId) });
}

export function usePromoCodes(establishmentId: string) {
  return useQuery({ queryKey: queryKeys.promoCodes(establishmentId), queryFn: () => api.listPromoCodes(establishmentId) });
}
