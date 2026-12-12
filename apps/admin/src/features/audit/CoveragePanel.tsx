import { useState } from 'react';
import { Button, NeedIcon } from '@dauphine-ey/ui';
import { StateLabel } from '../../components/labels';
import { AREA_LABELS, CRITERIA, CRITERION_CODES, describeDetail, NEED_CODES, SOURCE_LABELS, type CriterionCode } from '../../domain/ontology';
import type { Coverage } from '../../domain/coverage';
import type { AuditDetails } from '../../api/schemas';
import { ManualEvidence } from '../../genui/cards';
import { useAuditActions } from './AuditContext';

/** How complete the audit is, in words and numbers. Kept apart from the scores on purpose. */
export function CoverageSummary({ coverage }: { coverage: Coverage }) {
  const settled = coverage.confirmed + coverage.notApplicable;
  const counts: [string, number][] = [
    ['Confirmés', coverage.confirmed], ['Non applicables', coverage.notApplicable], ['À confirmer', coverage.awaiting],
    ['Contradictoires', coverage.conflicting], ['Inconnus', coverage.unknown], ['Sans réponse', coverage.remaining.length],
  ];
  return (
    <div className="flex flex-col gap-3">
      <p className="text-lg font-semibold">
        {settled} critère{settled > 1 ? 's' : ''} vérifié{settled > 1 ? 's' : ''} sur {coverage.required}
      </p>
      <div aria-hidden className="flex h-3 overflow-hidden rounded-full border border-line bg-surface">
        <span className="bg-brand-700" style={{ width: `${(settled / coverage.required) * 100}%` }} />
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-1">
        {counts.map(([label, count]) => (
          <div key={label} className="flex justify-between gap-2 border-b border-line-subtle py-1">
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="font-semibold tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
      <ul className="grid gap-1 sm:grid-cols-2">
        {NEED_CODES.map((need) => (
          <li key={need} className="flex items-center gap-2 text-sm">
            <NeedIcon need={need} className="size-4 shrink-0 text-brand-700" />
            {AREA_LABELS[need]} : {coverage.byNeed[need].settled} sur {coverage.byNeed[need].required}
          </li>
        ))}
      </ul>
      <p className="text-sm text-ink-muted">L’avancement ne dit pas si le lieu est accessible : un critère « non adapté » est aussi vérifié.</p>
    </div>
  );
}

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

export function CriteriaList() {
  const { audit, coverage, canEdit } = useAuditActions();
  const [editing, setEditing] = useState<CriterionCode | null>(null);
  // Saving can end after the auditor opened the next criterion: only its own form closes.
  const close = (code: CriterionCode) => setEditing((current) => (current === code ? null : current));
  return (
    <ul className="flex flex-col divide-y divide-line-subtle">
      {CRITERION_CODES.map((code) => {
        const state = coverage.states[code];
        const action = state === 'not_assessed' ? 'Évaluer' : 'Modifier';
        return (
          <li key={code} className="flex flex-col gap-2 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-medium">{CRITERIA[code].label}</h3>
              <StateLabel state={state} />
            </div>
            <EvidenceText audit={audit} criterion={code} />
            {editing === code ? (
              <ManualEvidence criterion={code} onDone={() => close(code)} />
            ) : (
              canEdit && state !== 'conflicting' && (
                <Button
                  variant="ghost" className="self-start" aria-label={`${action} : ${CRITERIA[code].label}`}
                  onPress={() => setEditing(code)}
                >
                  {action}
                </Button>
              )
            )}
          </li>
        );
      })}
    </ul>
  );
}
