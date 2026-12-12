/*
  What pages use to read data. TanStack Query calls the functions of client.ts,
  remembers the answers, and gives each page its state: loading, error or data.
  Example in a page:  const report = useReport(establishmentId);  then report.isPending, report.error, report.data.
*/
import { MutationCache, QueryCache, QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './client';
import { ApiError } from './client';

let onSessionExpired: (() => void) | null = null;

/** The session code registers here, to log out when the API answers "not logged in". */
export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

function handleError(error: Error) {
  if (error instanceof ApiError && error.code === 'not_logged_in') onSessionExpired?.();
}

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
  queryCache: new QueryCache({ onError: handleError }),
  mutationCache: new MutationCache({ onError: handleError }),
  defaultOptions: {
    queries: {
      // Retry network and server failures twice, but not answers such as 404 "no report yet".
      retry: (failureCount, error) => !(error instanceof ApiError && error.status < 500) && failureCount < 2,
      staleTime: 30_000,
      // Without a network, say so instead of loading forever: the installed app also opens offline.
      networkMode: 'always',
    },
    mutations: { networkMode: 'always' },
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

/** Sends an opening request, then refreshes the establishments and requests shown. */
export function useSendOpeningRequest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: api.sendOpeningRequest,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.establishments }),
        client.invalidateQueries({ queryKey: ['requests'] }),
      ]),
  });
}

/** Asks for a new visit after improvements. Refused (409) while another request is pending. */
export function useSendUpdateRequest(establishmentId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.sendUpdateRequest>[1]) => api.sendUpdateRequest(establishmentId, body),
    onSuccess: () => client.invalidateQueries({ queryKey: ['requests'] }),
  });
}

/** Creates a promo code. Refused (409) when the code already exists, whatever its case. */
export function useCreatePromoCode(establishmentId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof api.createPromoCode>[1]) => api.createPromoCode(establishmentId, body),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.promoCodes(establishmentId) }),
  });
}
