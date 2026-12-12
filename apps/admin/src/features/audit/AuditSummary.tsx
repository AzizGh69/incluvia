import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { Button, Card } from '@dauphine-ey/ui';
import { ApiError } from '../../api/client';
import { api } from '../../api/endpoints';
import type { SessionRole } from '../../api/schemas';
import { ErrorNotice, linkButton, Notice, PageTitle } from '../../components/common';
import { submissionBlockers } from '../../domain/coverage';
import { AREAS } from '../../domain/ontology';
import { canDo } from '../../domain/workflow';
import { useAuditActions } from './AuditContext';
import { AuditProvider } from './AuditProvider';
import { CoverageSummary, CriteriaList } from './CoveragePanel';
import { ScoreExplanation, ScoreHeading } from './ScoreExplanation';
import { SyncBanner } from './SyncBanner';
import { useAudit, type AuditState } from './useAudit';

/** Last check before the report leaves the auditor. */
export function AuditSummary({ scope }: { scope: SessionRole }) {
  const { id = '' } = useParams();
  const state = useAudit(scope, id);
  return (
    <AuditProvider scope={scope} state={state}>
      {({ audit, coverage }) => (
        <>
          <PageTitle title={`Résumé : ${audit.establishment.name}`}>
            <Link to={`/${scope}/audits/${audit.id}`} className="underline underline-offset-4">Revenir à l’audit</Link>
          </PageTitle>
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-6">
              <Card as="section" headingLevel={2} title="Avancement"><CoverageSummary coverage={coverage} /></Card>
              <SyncBanner state={state} />
              <FinishSteps state={state} />
            </div>
            <Card as="section" headingLevel={2} title="Critères"><CriteriaList /></Card>
          </div>
        </>
      )}
    </AuditProvider>
  );
}

function FinishSteps({ state }: { state: AuditState }) {
  const { scope, audit, coverage, canEdit, online } = useAuditActions();
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);
  const blockers = submissionBlockers(coverage, state.outbox.length);
  const mission = audit.mission;

  const scores = useMutation({
    mutationFn: () => api.suggestScores(scope, audit.id),
    onSettled: state.refresh,
  });
  const submit = useMutation({
    mutationFn: () => api.missionAction('association', mission!.id, 'submit'),
    // Only once the server has the report: until then the draft stays on the device.
    onSuccess: async () => {
      await state.clear();
      await state.refresh();
      await navigate(`/association/missions/${mission!.id}`, { state: { sent: true } });
    },
  });

  if (!canEdit) return <Notice>Ce rapport n’est plus modifiable.</Notice>;
  const ended = audit.status === 'awaiting_confirmation';
  const aiDown = scores.error instanceof ApiError && scores.error.code === 'ai_unavailable';

  return (
    <>
      {blockers.length > 0 && (
        <Notice tone="warning" title="Avant de terminer">
          <ul className="list-disc ps-5">{blockers.map((text) => <li key={text}>{text}</li>)}</ul>
        </Notice>
      )}
      {coverage.unknown > 0 && (
        <Notice title={`${coverage.unknown} information(s) inconnue(s)`}>
          Elles seront envoyées comme inconnues. L’administration ne pourra pas publier le lieu tant qu’elles le restent.
        </Notice>
      )}
      <Card as="section" headingLevel={2} title="Scores suggérés">
        <p className="mb-3">
          {ended
            ? 'Les scores viennent de vos observations confirmées. Seule l’administration peut les valider.'
            : 'Demander les scores termine la visite : l’assistant ne lira plus de nouveau message.'}
        </p>
        {aiDown
          ? <Notice tone="warning" live title="L’assistant IA est indisponible">La visite est terminée. Le rapport peut partir sans score suggéré.</Notice>
          : <ErrorNotice error={scores.error} />}
        {ended && audit.scores.length > 0 && (
          <div className="flex flex-col gap-5">
            {AREAS.map((area) => (
              <section key={area} className="flex flex-col gap-2 border-t border-line-subtle pt-4">
                <ScoreHeading area={area} />
                <ScoreExplanation area={area} audit={audit} score={audit.scores.find((item) => item.area === area)} />
              </section>
            ))}
          </div>
        )}
        <Button
          className="mt-4" variant={ended ? 'secondary' : 'primary'} isDisabled={blockers.length > 0 || scores.isPending || !online}
          onPress={() => scores.mutate()}
        >
          {scores.isPending ? 'Calcul en cours…' : ended ? 'Recalculer les scores' : 'Terminer la visite et demander les scores'}
        </Button>
      </Card>
      {ended && scope === 'admin' && <Link to={`/admin/reports/${audit.id}`} className={linkButton}>Examiner et confirmer les scores</Link>}
      {ended && !mission && scope === 'association' && (
        <Notice tone="success" title="Visite terminée" live>
          <p>L’administration a reçu vos observations. Elle les relit, puis publie le lieu. Vous pouvez encore corriger un critère.</p>
          <Link to="/association" className={linkButton}>Revenir à mes visites</Link>
        </Notice>
      )}
      {ended && mission && canDo('submit', mission.status, 'association') && scope === 'association' && (
        <Card as="section" headingLevel={2} title="Envoyer le rapport">
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" className="mt-1 size-5 shrink-0 accent-brand-700" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
            <span>J’ai relu les observations. Elles décrivent ce que j’ai constaté, et les informations inconnues sont indiquées.</span>
          </label>
          <div className="mt-4 flex flex-col gap-3">
            <ErrorNotice error={submit.error} />
            <Button
              className="self-start" isDisabled={!checked || blockers.length > 0 || submit.isPending || submit.isSuccess || !online}
              onPress={() => submit.mutate()}
            >
              {submit.isPending ? 'Envoi…' : 'Envoyer à l’administration'}
            </Button>
            <p className="text-sm text-ink-muted">L’envoi ne publie rien : l’administration examine d’abord le rapport.</p>
          </div>
        </Card>
      )}
    </>
  );
}
