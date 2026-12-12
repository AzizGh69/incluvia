import { useState } from 'react';
import { useParams } from 'react-router';
import { Controller, useForm, useWatch, type Control } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Button, Card, ScoreSummary, TextField } from '@dauphine-ey/ui';
import { api, type Confirmation } from '../../api/endpoints';
import { queries } from '../../api/queries';
import type { AuditDetails, Conflict } from '../../api/schemas';
import { ErrorNotice, formatDate, Loaded, Notice, PageTitle, ReasonForm } from '../../components/common';
import { MissionLabel, StateLabel } from '../../components/labels';
import { config } from '../../config';
import { computeCoverage, publicationBlockers } from '../../domain/coverage';
import { barriers, isCorrected, parseScore, scoreLineSchema, type ScoreLine } from '../../domain/scores';
import { AREA_LABELS, AREAS, CRITERIA, CRITERION_CODES, type Area } from '../../domain/ontology';
import { canDo } from '../../domain/workflow';
import { CoverageSummary } from '../audit/CoveragePanel';
import { EvidenceText } from '../audit/EvidenceText';
import { ScoreExplanation, ScoreHeading } from '../audit/ScoreExplanation';

/** The human decision: an administrator checks the evidence, corrects the scores with a reason, then publishes. */
export function ReportReview() {
  const { id = '' } = useParams();
  const audit = useQuery(queries.audit('admin', id));
  return <Loaded query={audit}>{(data) => <Review audit={data} />}</Loaded>;
}

function Review({ audit }: { audit: AuditDetails }) {
  const client = useQueryClient();
  const refresh = () =>
    Promise.all(['audit', 'missions', 'requests', 'public'].map((key) => client.invalidateQueries({ queryKey: [key] })));
  const request = useQuery(queries.request(audit.request_id));
  const coverage = computeCoverage(audit);
  const found = barriers(audit.evidence);
  const { mission } = audit;
  const confirmed = audit.status === 'confirmed';
  const decidable = audit.status === 'awaiting_confirmation' && (!mission || canDo('confirm', mission.status, 'admin'));

  return (
    <>
      <PageTitle title={`Rapport : ${audit.establishment.name}`}>
        {mission
          ? `${mission.association.name}, rapport reçu le ${formatDate(mission.submitted_at)}.`
          : `Audit réalisé par ${audit.auditor.display_name}.`}{' '}
        Évaluation du {formatDate(audit.finished_at ?? audit.started_at)}.
      </PageTitle>
      <div className="mb-6 flex flex-col gap-3">
        {mission && <p><MissionLabel status={mission.status} /></p>}
        {mission?.reason && ['returned', 'rejected'].includes(mission.status) && (
          <Notice tone="warning" title="Motif envoyé à l’association"><p>{mission.reason}</p></Notice>
        )}
        {found.length > 0 && (
          <Notice tone="danger" title={`${found.length} obstacle(s) relevé(s), quel que soit le score global`}>
            <ul className="list-disc ps-5">
              {found.map((item) => <li key={item.criterion}>{CRITERIA[item.criterion].label} : {item.note}</li>)}
            </ul>
          </Notice>
        )}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <Card as="section" headingLevel={2} title="Avancement de l’audit"><CoverageSummary coverage={coverage} /></Card>
          <Card as="section" headingLevel={2} title="Observations">
            {audit.conflicts.filter((item) => item.status === 'open').map((item) => <OpenConflict key={item.id} conflict={item} />)}
            <ul className="flex flex-col divide-y divide-line-subtle">
              {CRITERION_CODES.map((code) => (
                <li key={code} className="flex flex-col gap-2 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-medium">{CRITERIA[code].label}</h3>
                    <StateLabel state={coverage.states[code]} />
                  </div>
                  <EvidenceText audit={audit} criterion={code} />
                </li>
              ))}
            </ul>
          </Card>
          {request.data?.establishment.visible_on_map && !confirmed && <Previous id={audit.establishment.id} />}
        </div>
        <div className="flex flex-col gap-6">
          {confirmed ? (
            <Published audit={audit} />
          ) : decidable ? (
            <>
              {mission && <ReportActions audit={audit} onDone={refresh} />}
              <ScoreForm audit={audit} onDone={refresh} />
            </>
          ) : (
            <Notice>Ce rapport n’attend pas de décision pour le moment.</Notice>
          )}
        </div>
      </div>
    </>
  );
}

/** Only the association can clarify what it saw. */
const OpenConflict = ({ conflict }: { conflict: Conflict }) => (
  <Notice tone="danger" title={`Contradiction non résolue : ${CRITERIA[conflict.criterion].label}`}>
    <ol className="list-decimal ps-5">{conflict.observations.map((item, index) => <li key={index}>« {item.text} »</li>)}</ol>
  </Notice>
);

function Previous({ id }: { id: string }) {
  const query = useQuery(queries.publicEstablishment(id));
  return (
    <Card as="section" headingLevel={2} title="Évaluation publiée aujourd’hui, pour comparer">
      <Loaded query={query}>{({ scores: { overall, ...needs } }) => <ScoreSummary overall={overall} needs={needs} />}</Loaded>
    </Card>
  );
}

function ReportActions({ audit, onDone }: { audit: AuditDetails; onDone: () => unknown }) {
  const mission = audit.mission!;
  const [asking, setAsking] = useState<'return' | 'reject' | null>(null);
  const action = useMutation({
    mutationFn: ({ name, reason }: { name: 'review' | 'return' | 'reject'; reason?: string }) =>
      api.missionAction('admin', mission.id, name, reason),
    onSuccess: () => {
      setAsking(null);
      return onDone();
    },
  });
  return (
    <Card as="section" headingLevel={2} title="Décision sur le rapport">
      <div className="flex flex-col gap-4">
        {asking ? (
          <ReasonForm
            key={asking} danger={asking === 'reject'} isPending={action.isPending}
            label={asking === 'return' ? 'Précisions attendues' : 'Motif du refus'}
            description={asking === 'return'
              ? 'L’association pourra corriger son rapport et le renvoyer.'
              : 'L’association lira ce motif. La demande de l’entreprise redeviendra disponible pour une autre évaluation.'}
            submit={asking === 'return' ? 'Renvoyer à l’association' : 'Confirmer le refus'}
            onSubmit={(reason) => action.mutate({ name: asking, reason })} onCancel={() => setAsking(null)}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {canDo('review', mission.status, 'admin') && (
              <Button variant="secondary" isDisabled={action.isPending} onPress={() => action.mutate({ name: 'review' })}>
                Commencer l’examen
              </Button>
            )}
            <Button variant="secondary" onPress={() => setAsking('return')}>Demander des précisions</Button>
            <Button variant="ghost" className="text-danger" onPress={() => setAsking('reject')}>Refuser le rapport</Button>
          </div>
        )}
        <ErrorNotice error={action.error} />
      </div>
    </Card>
  );
}

const formSchema = z.object({
  overall: scoreLineSchema, mobility: scoreLineSchema, sensory: scoreLineSchema, vision: scoreLineSchema, hearing: scoreLineSchema,
});
type ScoreFormValues = z.infer<typeof formSchema>;

const perArea = <T,>(make: (area: Area) => T) => Object.fromEntries(AREAS.map((area) => [area, make(area)])) as Record<Area, T>;

/** What is sent: the five scores, and only the texts that changed. */
export function toConfirmation(values: Record<Area, ScoreLine>, reasons: Record<Area, string>): Confirmation {
  const texts = (keep: (line: ScoreLine, area: Area) => boolean, field: 'published' | 'correction') =>
    Object.fromEntries(AREAS.filter((area) => keep(values[area], area)).map((area) => [area, values[area][field].trim()]));
  return {
    scores: perArea((area) => parseScore(values[area].value)!),
    reasons: texts((line, area) => line.published.trim() !== reasons[area].trim(), 'published'),
    correction_reasons: texts(isCorrected, 'correction'),
  };
}

function ScoreForm({ audit, onDone }: { audit: AuditDetails; onDone: () => unknown }) {
  const scoreOf = (area: Area) => audit.scores.find((item) => item.area === area);
  const reasons = perArea((area) => scoreOf(area)?.reason ?? '');
  const form = useForm<ScoreFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: perArea((area) => {
      const suggested = scoreOf(area)?.suggested_value ?? null;
      return { suggested, value: suggested === null ? '' : String(suggested).replace('.', ','), correction: '', published: reasons[area] };
    }),
  });
  const blockers = publicationBlockers(audit);
  const confirm = useMutation({
    mutationFn: (values: ScoreFormValues) => api.confirmScores(audit.id, toConfirmation(values, reasons)),
    onSuccess: onDone,
  });
  const hasErrors = Object.keys(form.formState.errors).length > 0;

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => confirm.mutate(values))}>
      <Card as="section" headingLevel={2} title="Scores">
        <p className="mb-4 text-ink-muted">
          {config.demo && 'Démonstration : ces suggestions viennent d’une moyenne illustrative, pas d’une règle du projet. '}
          Le score global est toujours publié avec les quatre autres.
        </p>
        <div className="flex flex-col gap-6">
          {AREAS.map((area) => (
            <section key={area} aria-label={AREA_LABELS[area]} className="flex flex-col gap-3 border-t border-line-subtle pt-4">
              <ScoreHeading area={area} />
              <ScoreExplanation area={area} audit={audit} score={scoreOf(area)} />
              <ScoreFields area={area} control={form.control} />
            </section>
          ))}
        </div>
      </Card>
      <div className="mt-6 flex flex-col gap-3">
        {blockers.length > 0 && (
          <Notice tone="warning" title="Publication impossible pour le moment">
            <ul className="list-disc ps-5">{blockers.map((text) => <li key={text}>{text}</li>)}</ul>
            {audit.mission && <p className="mt-2">Demandez des précisions à l’association.</p>}
          </Notice>
        )}
        {hasErrors && <Notice tone="danger" live>Corrigez les champs signalés avant de publier.</Notice>}
        <ErrorNotice error={confirm.error} />
        <Button type="submit" size="lg" isDisabled={blockers.length > 0 || confirm.isPending}>
          {confirm.isPending ? 'Publication…' : 'Confirmer et publier'}
        </Button>
        <p className="text-sm text-ink-muted">Le lieu apparaîtra sur la carte et l’entreprise recevra son rapport.</p>
      </div>
    </form>
  );
}

function ScoreFields({ area, control }: { area: Area; control: Control<ScoreFormValues> }) {
  const line = useWatch({ control, name: area });
  return (
    <>
      <Controller
        control={control} name={`${area}.value`}
        render={({ field: { ref: _, ...field }, fieldState }) => (
          <TextField
            {...field} label={`Score confirmé : ${AREA_LABELS[area]}`} description="De 0 à 10, une décimale au plus." inputMode="decimal"
            className="max-w-64" validationBehavior="aria" errorMessage={fieldState.error?.message}
          />
        )}
      />
      {isCorrected(line) && (
        <Controller
          control={control} name={`${area}.correction`}
          render={({ field: { ref: _, ...field }, fieldState }) => (
            <TextField
              {...field} multiline rows={2} isRequired label={`Motif de la correction : ${AREA_LABELS[area]}`} validationBehavior="aria"
              description={config.demo ? 'Interne, conservé avec le score suggéré.' : 'Interne. Ce serveur ne conserve pas encore ce motif.'}
              errorMessage={fieldState.error?.message}
            />
          )}
        />
      )}
      <Controller
        control={control} name={`${area}.published`}
        render={({ field: { ref: _, ...field } }) => (
          <TextField
            {...field} multiline rows={2} label={`Explication publiée : ${AREA_LABELS[area]}`}
            description="L’entreprise la lit. Ne dites pas qui a fait l’audit, ni quand."
          />
        )}
      />
    </>
  );
}

/** After the server confirmed: what the map and the business can now read. */
function Published({ audit }: { audit: AuditDetails }) {
  const query = useQuery(queries.publicEstablishment(audit.establishment.id));
  const corrected = audit.scores.filter((score) => score.correction_reason);
  return (
    <>
      <Notice tone="success" title="Évaluation publiée" live>
        Le serveur a confirmé la publication le {formatDate(audit.confirmed_at)}.
      </Notice>
      <Card as="section" headingLevel={2} title="Ce que reçoit la carte publique">
        <Loaded query={query}>
          {(place) => {
            const { overall, ...needs } = place.scores;
            return (
              <>
                <ScoreSummary overall={overall} needs={needs} />
                <details className="mt-4">
                  <summary className="cursor-pointer font-medium text-brand-700">Réponse de l’API publique</summary>
                  <pre
                    tabIndex={0} role="region" aria-label="Réponse de l’API publique"
                    className="mt-2 max-h-80 overflow-auto rounded-xl bg-canvas p-3 text-xs"
                  >
                    {JSON.stringify(place, null, 2)}
                  </pre>
                </details>
              </>
            );
          }}
        </Loaded>
      </Card>
      <Card as="section" headingLevel={2} title="Corrections de l’administration">
        {corrected.length === 0 && <p>Aucune correction enregistrée.</p>}
        <ul className="flex flex-col gap-2">
          {corrected.map((score) => (
            <li key={score.area}>
              <strong>{AREA_LABELS[score.area]}</strong> : {score.suggested_value} suggéré, {score.confirmed_value} confirmé.{' '}
              {score.correction_reason}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
