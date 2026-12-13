import type { AuditDetails } from '../../api/schemas';
import { describeDetail, SOURCE_LABELS, type CriterionCode } from '../../domain/ontology';

/** What was recorded for one criterion, with where it comes from. */
export function EvidenceText({ audit, criterion }: { audit: AuditDetails; criterion: CriterionCode }) {
  const evidence = audit.evidence.find((item) => item.criterion === criterion);
  const unknown = audit.unverified.find((item) => item.criterion === criterion);
  const resolved = audit.conflicts.filter((item) => item.criterion === criterion && item.status === 'resolved');
  return (
    <div className="flex flex-col gap-1 text-sm">
      {evidence && (
        <>
          {evidence.note && <p>{evidence.note}</p>}
          <p className="text-ink-muted">
            {[
              evidence.source && `Source : ${SOURCE_LABELS[evidence.source].toLowerCase()}`,
              ...Object.entries(evidence.details).map(([name, value]) => describeDetail(name, value)),
              evidence.confirmation === 'corrected' && 'corrigé par l’auditeur',
            ].filter(Boolean).join(' · ')}
          </p>
        </>
      )}
      {unknown && <p>Non vérifié : {unknown.reason}</p>}
      {resolved.map((item) => (
        <p key={item.id} className="text-ink-muted">
          Contradiction clarifiée ({item.observations.map((observation) => `« ${observation.text} »`).join(' puis ')}) : {item.resolution}
        </p>
      ))}
    </div>
  );
}
