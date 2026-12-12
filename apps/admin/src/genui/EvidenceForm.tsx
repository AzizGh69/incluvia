import { useState } from 'react';
import { Button, TextField } from '@dauphine-ey/ui';
import type { EvidenceChange } from '../api/schemas';
import { Choices, ErrorNotice, Select } from '../components/common';
import { config } from '../config';
import { DETAIL_LABELS, RESULT_CODES, RESULT_LABELS, SOURCE_LABELS, SOURCES, type CriterionCode, type ResultCode, type Source } from '../domain/ontology';
import { useAuditActions } from '../features/audit/AuditContext';

interface EvidenceFormProps {
  criterion: CriterionCode;
  /** What the AI understood, or what is recorded. The person can change all of it. */
  initial: { result: ResultCode | null; note: string | null; details: EvidenceChange['details']; source?: Source };
  facts: readonly string[];
  measurement?: { label: string; unit: string };
  onDone?: () => void;
}

const yesNo = [{ value: 'yes', label: 'Oui' }, { value: 'no', label: 'Non' }] as const;

/** Confirms or corrects one criterion. The AI's version is only a starting point. */
export function EvidenceForm({ criterion, initial, facts, measurement, onDone }: EvidenceFormProps) {
  const { saveEvidence, markUnknown, online } = useAuditActions();
  const [result, setResult] = useState(initial.result);
  const [note, setNote] = useState(initial.note ?? '');
  const [details, setDetails] = useState(initial.details);
  const [source, setSource] = useState<Source>(initial.source ?? 'direct_observation');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  const setFact = (key: string, value: boolean | string | undefined) =>
    setDetails((current) => {
      const { [key]: _, ...rest } = current;
      return value === undefined ? rest : { ...rest, [key]: value };
    });

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setProblem(null);
    try {
      await action();
      onDone?.();
    } catch (reason) {
      setError(reason);
    } finally {
      setBusy(false);
    }
  }

  function confirm() {
    if (!result) return setProblem('Choisissez un résultat.');
    void run(() => saveEvidence(criterion, { result, note: note.trim() || null, details, source }));
  }
  function unknown() {
    if (!note.trim()) return setProblem('Expliquez dans la note ce qui n’a pas pu être vérifié.');
    void run(() => markUnknown(criterion, note.trim()));
  }

  return (
    <div className="flex flex-col gap-4">
      <Choices
        label="Résultat" value={result} onChange={setResult}
        options={RESULT_CODES.map((value) => ({ value, label: RESULT_LABELS[value] }))}
      />
      {facts.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {facts.map((key) => (
            <Select
              key={key} label={DETAIL_LABELS[key] ?? key} empty="Non précisé" options={yesNo}
              value={details[key] === undefined ? '' : details[key] ? 'yes' : 'no'}
              onChange={(value) => setFact(key, value === '' ? undefined : value === 'yes')}
            />
          ))}
        </div>
      )}
      {measurement && (
        <TextField
          label={`${measurement.label} (${measurement.unit})`} inputMode="decimal"
          value={String(details.measured_value ?? '').replace(` ${measurement.unit}`, '')}
          onChange={(value) => setFact('measured_value', value.trim() ? `${value} ${measurement.unit}` : undefined)}
        />
      )}
      <Select
        label="Comment le savez-vous ?" value={source} onChange={(value) => value && setSource(value)}
        options={SOURCES.map((value) => ({ value, label: SOURCE_LABELS[value] }))}
      />
      <TextField
        label="Note" multiline rows={2} value={note} onChange={setNote} maxLength={2000}
        description="Décrivez le lieu. La note peut être publiée : n’indiquez pas de nom ni de date de visite."
      />
      {problem && <p role="alert" className="font-medium text-danger">{problem}</p>}
      <ErrorNotice error={error} />
      <div className="flex flex-wrap gap-2">
        <Button onPress={confirm} isDisabled={busy}>{busy ? 'Enregistrement…' : 'Confirmer'}</Button>
        {config.associationApi && (
          <Button variant="secondary" onPress={unknown} isDisabled={busy || !online}>Information inconnue</Button>
        )}
        {onDone && <Button variant="ghost" onPress={onDone}>Annuler</Button>}
      </div>
      {!online && <p className="text-sm text-ink-muted">Hors connexion : la confirmation est gardée sur cet appareil.</p>}
    </div>
  );
}
