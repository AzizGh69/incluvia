import { ClipboardList } from 'lucide-react';
import { Link } from 'react-router';
import { Button, NeedIcon } from '@dauphine-ey/ui';
import { linkButton } from '../../components/common';
import type { Coverage } from '../../domain/coverage';
import { AREA_LABELS, CRITERIA, CRITERION_CODES, GENERAL_LABEL, NEED_CODES, type CriterionCode } from '../../domain/ontology';
import type { UiInstruction } from '../../genui/schema';
import { useAuditActions } from './AuditContext';
import { CriterionSlot, showCriterion } from './CriterionSlot';

/** Each criterion once, under the first need it counts towards, then those that count towards none (D-52). */
const groups = [...NEED_CODES, undefined].map((need) => ({
  need, id: need ?? 'general', label: need ? AREA_LABELS[need] : GENERAL_LABEL,
  codes: CRITERION_CODES.filter((code) => CRITERIA[code].needs[0] === need),
}));
const inOrder = groups.flatMap((group) => group.codes);

const isSettled = (coverage: Coverage, code: CriterionCode) =>
  coverage.states[code] === 'not_applicable' || coverage.states[code].startsWith('confirmed_');

/** What needs the auditor first: a contradiction, then an answer to check, then a criterion without any answer. */
function nextCriterion({ states }: Coverage): CriterionCode | undefined {
  for (const wanted of ['conflicting', 'awaiting_confirmation', 'not_assessed']) {
    const code = inOrder.find((item) => states[item] === wanted);
    if (code) return code;
  }
}

/** The main part of the visit: the ten criteria, that the auditor fills in and that the assistant can prepare. */
export function AuditForm({ instructions }: { instructions: Partial<Record<CriterionCode, UiInstruction>> }) {
  const { coverage, summaryPath } = useAuditActions();
  return (
    <section aria-label="Formulaire de visite" className="flex flex-col gap-6">
      <Progress />
      {groups.map(({ need, id, label, codes }) => (
        <section key={id} aria-labelledby={`need-${id}`} className="rounded-2xl border border-line-subtle bg-surface">
          <div className="flex items-center justify-between gap-4 border-b border-line-subtle px-5 py-3">
            <h2 id={`need-${id}`} className="flex items-center gap-2 font-semibold text-brand-700">
              {need ? <NeedIcon need={need} className="size-5 shrink-0" /> : <ClipboardList aria-hidden className="size-5 shrink-0" />} {label}
            </h2>
            <p className="text-sm text-ink-muted">{codes.filter((code) => isSettled(coverage, code)).length} sur {codes.length}</p>
          </div>
          <ul className="flex flex-col divide-y divide-line-subtle">
            {codes.map((code) => <CriterionSlot key={code} criterion={code} instruction={instructions[code]} />)}
          </ul>
        </section>
      ))}
      <Link to={summaryPath} className={linkButton}>Voir le résumé et terminer</Link>
    </section>
  );
}

function Progress() {
  const { coverage, canEdit } = useAuditActions();
  const settled = coverage.confirmed + coverage.notApplicable;
  const next = canEdit ? nextCriterion(coverage) : undefined;
  // Only what is left to do: a list of zeros would hide it.
  const left = [
    coverage.conflicting > 0 && `${coverage.conflicting} contradiction${coverage.conflicting > 1 ? 's' : ''}`,
    coverage.awaiting > 0 && `${coverage.awaiting} à confirmer`,
    coverage.unknown > 0 && `${coverage.unknown} inconnu${coverage.unknown > 1 ? 's' : ''}`,
    coverage.remaining.length > 0 && `${coverage.remaining.length} sans réponse`,
  ].filter(Boolean).join(' · ');
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 flex-1 basis-64">
        <p className="font-semibold">
          {settled} critère{settled > 1 ? 's' : ''} vérifié{settled > 1 ? 's' : ''} sur {coverage.required}
        </p>
        <div aria-hidden className="my-2 flex h-2.5 overflow-hidden rounded-full border border-line bg-surface">
          <span className="bg-brand-700" style={{ width: `${(settled / coverage.required) * 100}%` }} />
        </div>
        {left && <p className="text-sm text-ink-muted">{left}</p>}
      </div>
      {next && <Button onPress={() => showCriterion(next)}>Continuer : {CRITERIA[next].label}</Button>}
    </div>
  );
}
