import { useEffect, useRef, useState } from 'react';
import type { CriterionCode } from '../../domain/ontology';
import { ContradictionCard, CriterionCard, EditingContext, ManualEvidence } from '../../genui/cards';
import { GeneratedCard } from '../../genui/GeneratedCard';
import type { UiInstruction } from '../../genui/schema';
import { useAuditActions } from './AuditContext';

const criterionId = (criterion: CriterionCode) => `criterion-${criterion}`;

/** Brings a criterion of the form into view, for example from the conversation. */
export function showCriterion(criterion: CriterionCode) {
  const element = document.getElementById(criterionId(criterion));
  element?.focus({ preventScroll: true });
  element?.scrollIntoView?.({ block: 'start' });
  element?.animate?.([{ backgroundColor: 'var(--color-brand-100)' }, { backgroundColor: 'transparent' }], 1500);
}

/** The place of one criterion in the form, filled by the latest card that the assistant chose for it, if any. */
export function CriterionSlot({ criterion, instruction }: { criterion: CriterionCode; instruction?: UiInstruction }) {
  const { audit, coverage } = useAuditActions();
  const place = useRef<HTMLLIElement>(null);
  // While the auditor is typing, a new answer of the assistant must not replace the form.
  const [held, setHeld] = useState<{ instruction?: UiInstruction } | null>(null);
  const state = coverage.states[criterion];
  const shown = held ? held.instruction : instruction;
  const conflict = state === 'conflicting' && audit.conflicts.find((item) => item.criterion === criterion && item.status === 'open');

  // The button that was just used is gone: without this, the keyboard would start again at the top of the page.
  const focusInside = useRef(false);
  useEffect(() => {
    if (focusInside.current && document.activeElement === document.body) place.current?.focus({ preventScroll: true });
  }, [state, held]);

  return (
    <li
      ref={place} id={criterionId(criterion)} tabIndex={-1} className="scroll-mt-4 px-5 py-4"
      onFocus={() => { focusInside.current = true; }}
      onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) focusInside.current = false; }}
    >
      <EditingContext value={{ editing: held !== null, setEditing: (editing) => setHeld(editing ? { instruction } : null) }}>
        {conflict ? <ContradictionCard conflictId={conflict.id} />
          : shown && shown.type !== 'contradiction' ? <GeneratedCard instruction={shown} />
          : <ManualCard criterion={criterion} />}
      </EditingContext>
    </li>
  );
}

const ManualCard = ({ criterion }: { criterion: CriterionCode }) => (
  <CriterionCard criterion={criterion}>
    {(close) => <ManualEvidence criterion={criterion} onDone={close} />}
  </CriterionCard>
);
