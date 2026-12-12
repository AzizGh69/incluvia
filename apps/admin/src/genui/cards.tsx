import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Button, Card, NeedIcon, TextField } from '@dauphine-ey/ui';
import { Choices, ErrorNotice, linkButton } from '../components/common';
import { StateLabel } from '../components/labels';
import { CRITERIA, RESULT_LABELS, SOURCE_LABELS, type CriterionCode } from '../domain/ontology';
import { useAuditActions } from '../features/audit/AuditContext';
import { EvidenceForm } from './EvidenceForm';
import { factsFor, measurable } from './facts';
import { cardFor, type AssessmentInstruction, type UiInstruction, type UiType } from './schema';

type CardProps<T extends UiType> = { instruction: Extract<UiInstruction, { type: T }> };

const mustReview = ['not_assessed', 'awaiting_confirmation'];

/** A criterion with its state. Once it is settled, the card folds and can be opened again to correct it. */
function CriterionCard({ criterion, children }: { criterion: CriterionCode; children: (close?: () => void) => ReactNode }) {
  const { coverage, canEdit } = useAuditActions();
  const state = coverage.states[criterion];
  const [editing, setEditing] = useState(false);
  const open = canEdit && state !== 'conflicting' && (editing || mustReview.includes(state));
  return (
    <Card
      as="section" aria-label={CRITERIA[criterion].label}
      title={
        <span className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <NeedIcon need={CRITERIA[criterion].needs[0]} className="size-5 shrink-0 text-brand-700" />
            {CRITERIA[criterion].label}
          </span>
          <StateLabel state={state} />
        </span>
      }
    >
      {open
        ? children(editing ? () => setEditing(false) : undefined)
        : canEdit && state !== 'conflicting' && <Button variant="ghost" onPress={() => setEditing(true)}>Modifier</Button>}
    </Card>
  );
}

function AssessmentCard({ instruction }: { instruction: AssessmentInstruction }) {
  const { type, criterionId, props } = instruction;
  const { audit } = useAuditActions();
  // What is recorded now wins over what the AI said at the time.
  const recorded = audit.evidence.find((item) => item.criterion === criterionId);
  const now = recorded ?? { result: props.suggestedResult, note: props.note, details: props.details, source: props.source };
  return (
    <CriterionCard criterion={criterionId}>
      {(close) => (
        <>
          <p className="mb-4 text-sm text-ink-muted">
            L’assistant a compris{' '}
            <strong className="text-ink">
              {props.suggestedResult ? RESULT_LABELS[props.suggestedResult] : 'sans résultat'}
              {props.source ? `, ${SOURCE_LABELS[props.source].toLowerCase()}` : ''}
            </strong>
            . Confirmez ou corrigez.
          </p>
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
export function ManualEvidence({ criterion, onDone }: { criterion: CriterionCode; onDone: () => void }) {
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

function MissingInformationCard({ instruction: { criterionId, props } }: CardProps<'missing_information'>) {
  const [answering, setAnswering] = useState(false);
  return (
    <CriterionCard criterion={criterionId}>
      {() => (
        <>
          <p>{props.question}</p>
          {answering
            ? <div className="mt-3"><ManualEvidence criterion={criterionId} onDone={() => setAnswering(false)} /></div>
            : <Button variant="secondary" className="mt-3" onPress={() => setAnswering(true)}>Répondre avec un formulaire</Button>}
        </>
      )}
    </CriterionCard>
  );
}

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
  sensory_assessment: AssessmentCard,
  communication_assessment: AssessmentCard,
  vision_assessment: AssessmentCard,
  measurement: MeasurementCard,
  contradiction: ({ instruction }) => <ContradictionCard conflictId={instruction.props.conflictId} />,
  missing_information: MissingInformationCard,
  audit_summary: AuditSummaryCard,
};
