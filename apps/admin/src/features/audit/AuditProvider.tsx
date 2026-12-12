import type { ReactNode } from 'react';
import type { SessionRole } from '../../api/schemas';
import { ErrorNotice, Loading } from '../../components/common';
import { AuditContext, type AuditActions } from './AuditContext';
import type { AuditState } from './useAudit';

interface AuditProviderProps {
  scope: SessionRole;
  state: AuditState;
  children: (actions: AuditActions) => ReactNode;
}

export function AuditProvider({ scope, state, children }: AuditProviderProps) {
  const { audit, coverage } = state;
  if (!audit || !coverage) return state.isLoading ? <Loading /> : <ErrorNotice error={state.error} onRetry={state.retry} />;
  // A mission belongs to its association: an administrator reads its evidence, and returns the report to have it changed.
  const locked = audit.mission !== null && (scope === 'admin' || !['in_progress', 'returned'].includes(audit.mission.status));
  const actions: AuditActions = {
    scope, audit, coverage, online: state.online,
    canEdit: !locked && (audit.status === 'in_progress' || audit.status === 'awaiting_confirmation'),
    summaryPath: scope === 'association' ? `/association/audits/${audit.id}/resume` : `/admin/audits/${audit.id}/resume`,
    saveEvidence: state.saveEvidence, markUnknown: state.markUnknown, resolveConflict: state.resolveConflict,
  };
  return <AuditContext value={actions}>{children(actions)}</AuditContext>;
}
