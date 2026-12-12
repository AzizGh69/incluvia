import { createContext, useContext } from 'react';
import type { AuditDetails, EvidenceChange, SessionRole } from '../../api/schemas';
import type { Coverage } from '../../domain/coverage';
import type { CriterionCode } from '../../domain/ontology';

/** What the cards need to show and record evidence. */
export interface AuditActions {
  scope: SessionRole;
  audit: AuditDetails;
  coverage: Coverage;
  /** False once the report was sent, or when the audit can only be read. */
  canEdit: boolean;
  online: boolean;
  /** Where the summary of the audit is. */
  summaryPath: string;
  /** Works without a connection: it is kept on the device, then sent. */
  saveEvidence: (criterion: CriterionCode, change: EvidenceChange) => Promise<void>;
  /** These two need the server. */
  markUnknown: (criterion: CriterionCode, reason: string) => Promise<void>;
  resolveConflict: (conflictId: string, option: number, note: string) => Promise<void>;
}

export const AuditContext = createContext<AuditActions | null>(null);

export function useAuditActions(): AuditActions {
  const value = useContext(AuditContext);
  if (!value) throw new Error('AuditContext is missing');
  return value;
}
