import type { AdminAccount, AdminRequest, Association, Mission } from '../api/schemas';

export interface DashboardStats {
  businesses: number;
  pendingRequests: number;
  published: number;
  associations?: number;
  assigned?: number;
  inProgress?: number;
  toReview?: number;
  returned?: number;
}

/** Every number comes from the lists themselves. Those of associations are missing when the server has none. */
export function dashboardStats(
  accounts: AdminAccount[],
  requests: AdminRequest[],
  associations?: Association[],
  missions?: Mission[],
): DashboardStats {
  const count = (...statuses: Mission['status'][]) => missions?.filter((item) => statuses.includes(item.status)).length;
  return {
    businesses: accounts.length,
    pendingRequests: requests.filter((item) => item.status === 'pending').length,
    published: new Set(requests.filter((item) => item.status === 'published').map((item) => item.establishment.id)).size,
    associations: associations?.filter((item) => item.status === 'active').length,
    assigned: count('assigned', 'accepted'),
    inProgress: count('in_progress'),
    toReview: count('submitted', 'under_review'),
    returned: count('returned'),
  };
}

/** Reports with a contradiction, a missing answer or a barrier come first, then the oldest. */
export function byUrgency(a: Mission, b: Mission): number {
  const weight = ({ summary }: Mission) => summary.conflicts * 100 + (summary.missing + summary.unknown) * 10 + summary.barriers;
  return weight(b) - weight(a) || (a.submitted_at ?? '').localeCompare(b.submitted_at ?? '');
}

/** The mission that counts for each request: the last one that was not declined. */
export function missionByRequest(missions: Mission[] = []): Map<string, Mission> {
  const sorted = [...missions].sort((a, b) => a.assigned_at.localeCompare(b.assigned_at));
  return new Map(sorted.filter((item) => item.status !== 'declined').map((item) => [item.request_id, item]));
}
