import { QueryClient, queryOptions } from '@tanstack/react-query';
import { api } from './endpoints';
import type { AlertFilter, ReviewFilter, SessionRole } from './schemas';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      // Our own client answers at once when there is no connection, so that each screen can say so.
      queries: { networkMode: 'always', retry: false, staleTime: 10_000 },
      mutations: { networkMode: 'always' },
    },
  });
}

/** Every query of the app, with its key. After a change, invalidate by the first word of the key. */
export const queries = {
  accounts: () => queryOptions({ queryKey: ['accounts'], queryFn: api.accounts }),
  account: (id: string) => queryOptions({ queryKey: ['accounts', id], queryFn: () => api.account(id) }),
  requests: () => queryOptions({ queryKey: ['requests'], queryFn: api.requests }),
  request: (id: string) => queryOptions({ queryKey: ['requests', id], queryFn: () => api.request(id) }),
  reviews: (show: ReviewFilter) => queryOptions({ queryKey: ['reviews', show], queryFn: () => api.reviews(show) }),
  chatInsights: (days: number) => queryOptions({ queryKey: ['chats', 'insights', days], queryFn: () => api.chatInsights(days) }),
  chats: (days: number, need?: string) => queryOptions({ queryKey: ['chats', days, need], queryFn: () => api.chats(days, need) }),
  alerts: (show: AlertFilter) => queryOptions({ queryKey: ['alerts', show], queryFn: () => api.alerts(show) }),
  // Not under 'reviews': an image never changes, so a decision does not load it again.
  reviewImage: (id: string) =>
    queryOptions({ queryKey: ['review-image', id], queryFn: () => api.reviewImage(id), staleTime: Infinity }),
  members: () => queryOptions({ queryKey: ['members'], queryFn: api.members }),
  ownVisits: () => queryOptions({ queryKey: ['own-visits'], queryFn: api.ownVisits }),
  associations: () => queryOptions({ queryKey: ['associations'], queryFn: api.associations }),
  missions: (scope: SessionRole) => queryOptions({ queryKey: ['missions', scope], queryFn: () => api.missions(scope) }),
  mission: (id: string) => queryOptions({ queryKey: ['missions', 'association', id], queryFn: () => api.mission(id) }),
  audit: (scope: SessionRole, id: string) =>
    queryOptions({ queryKey: ['audit', id, 'details'], queryFn: () => api.audit(scope, id) }),
  messages: (scope: SessionRole, id: string) =>
    queryOptions({ queryKey: ['audit', id, 'messages'], queryFn: () => api.messages(scope, id) }),
  publicEstablishment: (id: string) =>
    queryOptions({ queryKey: ['public', id], queryFn: () => api.publicEstablishment(id) }),
};
