import { createContext, useContext, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Button, Card, TextField } from '@dauphine-ey/ui';
import { Choices, ErrorNotice, linkButton } from '../components/common';
import { StateLabel } from '../components/labels';
import { CRITERIA, RESULT_LABELS, SOURCE_LABELS, type CriterionCode } from '../domain/ontology';
import { useAuditActions } from '../features/audit/AuditContext';
import { EvidenceText } from '../features/audit/EvidenceText';
import { EvidenceForm } from './EvidenceForm';
import { factsFor, measurable } from './facts';
import { cardFor, type AssessmentInstruction, type UiInstruction, type UiType } from './schema';

type CardProps<T extends UiType> = { instruction: Extract<UiInstruction, { type: T }> };

/** Whether the auditor opened this criterion. Kept outside the card, which changes when the assistant answers. */
export const EditingContext = createContext<{ editing: boolean; setEditing: (editing: boolean) => void }>({ editing: false, setEditing: () => {} });

interface CriterionCardProps {
  criterion: CriterionCode;
  /** Shown while there is no answer. */
  question?: string;
  /** The assistant has an answer to check, even if the server recorded nothing yet. */
  suggested?: boolean;
  children: (close?: () => void) => ReactNode;
}

/** One criterion of the form. It is open while an answer waits for the auditor, and folded once it is settled. */
export function CriterionCard({ criterion, question = CRITERIA[criterion].question, suggested, children }: CriterionCardProps) {
  const { audit, coverage, canEdit } = useAuditActions();
  const { editing, setEditing } = useContext(EditingContext);
  const state = coverage.states[criterion];
  const { label } = CRITERIA[criterion];
  const open = canEdit && (editing || state === 'awaiting_confirmation' || (suggested === true && state === 'not_assessed'));
  const action = state === 'not_assessed' ? 'Évaluer' : 'Modifier';
  return (
    <section aria-label={label} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-64">
          <h3 className="text-lg font-semibold">{label}</h3>
          {(open || state === 'not_assessed') && <p className="text-ink-muted">{question}</p>}
        </div>
        <StateLabel state={state} />
      </div>
      {open ? children(editing ? () => setEditing(false) : undefined) : (
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1 basis-64"><EvidenceText audit={audit} criterion={criterion} /></div>
          {canEdit && (
            <Button variant={state === 'not_assessed' ? 'secondary' : 'ghost'} aria-label={`${action} : ${label}`} onPress={() => setEditing(true)}>
              {action}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

function AssessmentCard({ instruction }: { instruction: AssessmentInstruction }) {
  const { type, criterionId, props } = instruction;
  const { audit, coverage } = useAuditActions();
  // What is recorded now wins over what the AI said at the time.
  const recorded = audit.evidence.find((item) => item.criterion === criterionId);
  const now = recorded ?? { result: props.suggestedResult, note: props.note, details: props.details, source: props.source };
  const toReview = ['not_assessed', 'awaiting_confirmation'].includes(coverage.states[criterionId]);
  return (
    <CriterionCard criterion={criterionId} suggested>
      {(close) => (
        <>
          {toReview && <p className="text-sm text-ink-muted">
            L’assistant a compris{' '}
            <strong className="text-ink">
              {props.suggestedResult ? RESULT_LABELS[props.suggestedResult] : 'sans résultat'}
              {props.source ? `, ${SOURCE_LABELS[props.source].toLowerCase()}` : ''}
            </strong>
            . Confirmez ou corrigez.
          </p>}
          <EvidenceForm
            key={recorded?.updated_at} onDone={close} criterion={criterionId} facts={factsFor(type, criterionId)}
            initial={{ result: now.result, note: now.note, details: now.details, source: now.source }}
            measurement={now.source === 'measurement' ? measurementOf(criterionId) : undefined}
          />
        </>
      )}
    </CriterionCard>
  );
}

const measurementOf = (criterion: CriterionCode) => {
  const unit = measurable[criterion];
  return unit && { label: unit === '%' ? 'Pente mesurée' : 'Largeur ou hauteur mesurée', unit };
};

/** The same form, opened by the auditor without the AI. */
export function ManualEvidence({ criterion, onDone }: { criterion: CriterionCode; onDone?: () => void }) {
  const { audit } = useAuditActions();
  const recorded = audit.evidence.find((item) => item.criterion === criterion);
  return (
    <EvidenceForm
      criterion={criterion} facts={factsFor(cardFor(criterion), criterion)} measurement={measurementOf(criterion)} onDone={onDone}
      initial={{
        result: recorded?.result ?? null, note: recorded?.note ?? null, details: recorded?.details ?? {}, source: recorded?.source,
      }}
    />
  );
}

function MeasurementCard({ instruction: { criterionId, props } }: CardProps<'measurement'>) {
  return (
    <CriterionCard criterion={criterionId}>
      {(close) => (
        <EvidenceForm
          onDone={close} criterion={criterionId} facts={[]} measurement={props}
          initial={{ result: null, note: null, details: {}, source: 'measurement' }}
        />
      )}
    </CriterionCard>
  );
}

/** The question of the assistant replaces the usual one. */
const MissingInformationCard = ({ instruction: { criterionId, props } }: CardProps<'missing_information'>) => (
  <CriterionCard criterion={criterionId} question={props.question}>
    {(close) => <ManualEvidence criterion={criterionId} onDone={close} />}
  </CriterionCard>
);

/** Both observations stay visible: the auditor says what is true, nothing is deleted. */
export function ContradictionCard({ conflictId }: { conflictId: string }) {
  const { audit, resolveConflict, canEdit, online } = useAuditActions();
  const conflict = audit.conflicts.find((item) => item.id === conflictId);
  const [option, setOption] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  if (!conflict) return null;

  async function resolve() {
    if (option === null) return;
    setBusy(true);
    setError(null);
    try {
      await resolveConflict(conflictId, option, note);
    } catch (reason) {
      setError(reason);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      as="section" aria-label={`Contradiction : ${CRITERIA[conflict.criterion].label}`}
      title={`Contradiction : ${CRITERIA[conflict.criterion].label}`}
      className={conflict.status === 'open' ? 'border-s-4 border-s-danger' : undefined}
    >
      <ol className="mb-3 flex flex-col gap-2">
        {conflict.observations.map((observation, index) => (
          <li key={index} className="rounded-lg bg-canvas px-3 py-2">
            <span className="text-sm text-ink-muted">Observation {index + 1}</span>
            <br />« {observation.text} »
          </li>
        ))}
      </ol>
      {conflict.status === 'resolved' ? (
        <p><strong>Clarifiée :</strong> {conflict.resolution}</p>
      ) : canEdit ? (
        <div className="flex flex-col gap-4">
          <Choices
            label={conflict.question} value={option} onChange={setOption}
            options={conflict.options.map((item, index) => ({ value: index, label: item.label }))}
          />
          <TextField label="Précision" description="Facultatif. Peut être publiée avec le résultat." value={note} onChange={setNote} />
          <ErrorNotice error={error} />
          <Button className="self-start" isDisabled={option === null || busy || !online} onPress={() => void resolve()}>
            {busy ? 'Enregistrement…' : 'Clarifier'}
          </Button>
          {!online && <p className="text-sm text-ink-muted">Une contradiction se clarifie avec une connexion.</p>}
        </div>
      ) : (
        <p className="font-medium text-danger">Non résolue.</p>
      )}
    </Card>
  );
}

function AuditSummaryCard() {
  const { coverage, summaryPath } = useAuditActions();
  return (
    <Card as="section" title="Résumé de l’audit">
      <p className="mb-3">
        {coverage.confirmed + coverage.notApplicable} critère(s) confirmé(s) sur {coverage.required}, {coverage.unknown} inconnu(s).
      </p>
      <Link to={summaryPath} className={linkButton}>Voir le résumé</Link>
    </Card>
  );
}

const TextCard = ({ instruction }: CardProps<'text'>) => <p className="px-1">{instruction.props.text}</p>;

/** The only components the AI can ask for. TypeScript refuses a card type without its component. */
export const componentRegistry: { [T in UiType]: (props: CardProps<T>) => ReactNode } = {
  text: TextCard,
  confirmation: AssessmentCard,
  mobility_assessment: AssessmentCard,
  ambiance_assessment: AssessmentCard,
  communication_assessment: AssessmentCard,
  vision_assessment: AssessmentCard,
  measurement: MeasurementCard,
  contradiction: ({ instruction }) => <ContradictionCard conflictId={instruction.props.conflictId} />,
  missing_information: MissingInformationCard,
  audit_summary: AuditSummaryCard,
};
