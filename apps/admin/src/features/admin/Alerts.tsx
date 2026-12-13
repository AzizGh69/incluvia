import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Mail, OctagonAlert, ScanSearch, TriangleAlert, type LucideIcon } from 'lucide-react';
import { Button, Card, StarRating, TextField } from '@dauphine-ey/ui';
import { api } from '../../api/endpoints';
import { queries } from '../../api/queries';
import { ALERT_FILTERS, type Alert, type AlertFilter, type AlertPriority, type AlertStatus } from '../../api/schemas';
import { Empty, ErrorNotice, formatDate, linkButton, Loaded, Notice, PageTitle, Pill, Select, textLink, type PillTone } from '../../components/common';
import { ALERT_STATUS_LABELS, alertReasons, alertTitle, PRIORITY_LABELS } from '../../domain/alerts';

const FILTER_LABELS: Record<AlertFilter, string> = { active: 'À traiter', closed: 'Terminées', all: 'Toutes' };
const NOTHING: Record<AlertFilter, string> = {
  active: 'Aucune alerte. Les avis récents ne montrent rien d’inhabituel.', closed: 'Aucune alerte terminée.', all: 'Aucune alerte pour le moment.',
};
const PRIORITY_LOOK: Record<AlertPriority, { tone: PillTone; Icon: LucideIcon }> = {
  critical: { tone: 'stop', Icon: OctagonAlert }, high: { tone: 'wait', Icon: TriangleAlert }, medium: { tone: 'active', Icon: Eye },
};
const SHOWN = 3;

export function AlertPriorityPill({ priority }: { priority: AlertPriority }) {
  return <Pill {...PRIORITY_LOOK[priority]}>{PRIORITY_LABELS[priority]}</Pill>;
}

/** What the analysis of the reviews found. A person decides: nothing here changes a score or a review by itself. */
export function Alerts() {
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const show = ALERT_FILTERS.find((item) => item === params.get('show')) ?? 'active';
  const alerts = useQuery(queries.alerts(show));
  const [done, setDone] = useState<{ text: string } | null>(null);
  const message = useRef<HTMLDivElement>(null);

  // The closed alert leaves the list with its buttons: the keyboard continues from the message.
  useEffect(() => {
    if (done) message.current?.focus();
  }, [done]);

  const analyse = useMutation({
    mutationFn: api.analyseReviews,
    onSuccess: async ({ places, new_alerts: found }) => {
      await client.invalidateQueries({ queryKey: ['alerts'] });
      setDone({ text: `Avis de ${places} lieu(x) analysés : ${found === 0 ? 'aucune nouvelle alerte' : `${found} nouvelle(s) alerte(s)`}.` });
    },
  });

  return (
    <>
      <PageTitle title="Alertes qualité">
        Chaque nouvel avis est analysé en français, arabe, anglais et tunisien : problèmes répétés, incidents graves et baisses de notes. Vérifiez les avis avant d’agir.
      </PageTitle>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Select
          label="Afficher" value={show} options={ALERT_FILTERS.map((value) => ({ value, label: FILTER_LABELS[value] }))}
          onChange={(value) => {
            setDone(null);
            setParams(value && value !== 'active' ? { show: value } : {}, { replace: true });
          }}
        />
        <Button variant="secondary" isDisabled={analyse.isPending} onPress={() => analyse.mutate()}>
          <ScanSearch aria-hidden /> {analyse.isPending ? 'Analyse…' : 'Analyser tous les avis'}
        </Button>
      </div>
      <ErrorNotice error={analyse.error} />
      {done && <div ref={message} tabIndex={-1} className="mb-4 rounded-xl"><Notice tone="success" live>{done.text}</Notice></div>}
      <Loaded query={alerts}>
        {(data) => (data.length === 0 ? <Empty>{NOTHING[show]}</Empty> : (
          <ul className="flex max-w-4xl flex-col gap-4">
            {data.map((alert) => <li key={alert.id}><AlertCard alert={alert} onDone={(text) => setDone({ text })} /></li>)}
          </ul>
        ))}
      </Loaded>
    </>
  );
}

function AlertCard({ alert, onDone }: { alert: Alert; onDone: (text: string) => void }) {
  const client = useQueryClient();
  const [all, setAll] = useState(false);
  const [note, setNote] = useState(alert.note ?? '');
  const { establishment, business } = alert;
  const title = alertTitle(alert);
  const saved = async (next: Alert) => {
    await Promise.all(['alerts', 'requests'].map((key) => client.invalidateQueries({ queryKey: [key] })));
    onDone(`${establishment.name} : ${ALERT_STATUS_LABELS[next.status].toLowerCase()}.`);
  };
  const change = useMutation({ mutationFn: (status: AlertStatus) => api.changeAlert(alert.id, status, note.trim()), onSuccess: saved });
  const visit = useMutation({ mutationFn: () => api.requestVisitForAlert(alert.id), onSuccess: saved });
  const busy = change.isPending || visit.isPending;
  const reviews = all ? alert.reviews : alert.reviews.slice(0, SHOWN);

  return (
    <Card as="section" headingLevel={2} title={establishment.name}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <AlertPriorityPill priority={alert.priority} />
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-ink-muted">{establishment.city}, dernier avis le {formatDate(alert.latest_review_at)}. {ALERT_STATUS_LABELS[alert.status]}.</p>
        </div>

        <div>
          <h3 className="font-semibold">Pourquoi cette alerte</h3>
          <ul className="mt-1 list-disc ps-5">{alertReasons(alert).map((reason) => <li key={reason}>{reason}</li>)}</ul>
        </div>

        <div>
          <h3 className="font-semibold">Avis concernés ({alert.reviews.length})</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {reviews.map((review) => (
              <li key={review.id} className="rounded-xl bg-canvas p-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <StarRating value={review.stars} />
                  <span className="text-sm text-ink-muted"><bdi>{review.author_name}</bdi>, le {formatDate(review.created_at)}{review.status === 'hidden' && ', masqué'}</span>
                </div>
                {review.comment
                  ? <blockquote dir="auto" className="mt-1 break-words whitespace-pre-line"><Quoted text={review.comment} excerpt={review.excerpt} /></blockquote>
                  : <p className="mt-1 text-ink-muted">Sans commentaire.</p>}
              </li>
            ))}
          </ul>
          {alert.reviews.length > SHOWN && (
            <Button variant="ghost" aria-expanded={all} onPress={() => setAll(!all)}>{all ? 'Voir moins d’avis' : `Voir les ${alert.reviews.length} avis`}</Button>
          )}
        </div>

        {alert.closed_at ? alert.note && <p className="whitespace-pre-line"><strong>Note :</strong> {alert.note}</p> : (
          <>
            <TextField label="Note interne" description="Visible par les administrateurs seulement. Enregistrée avec l’action choisie." multiline rows={2} maxLength={2000} value={note} onChange={setNote} />
            <ErrorNotice error={change.error ?? visit.error} />
            <div className="flex flex-wrap gap-2" role="group" aria-label={`Actions : ${title}, ${establishment.name}`}>
              {alert.status === 'new' && <Button isDisabled={busy} onPress={() => change.mutate('investigating')}>Commencer l’examen</Button>}
              <a href={`mailto:${business.email}?subject=${encodeURIComponent(`Incluvia : ${establishment.name}`)}`} className={linkButton}>
                <Mail aria-hidden className="size-5" /> Écrire à l’établissement
              </a>
              {alert.status !== 'business_contacted' && alert.status !== 'visit_requested' && (
                <Button variant="secondary" isDisabled={busy} onPress={() => change.mutate('business_contacted')}>Marquer comme contacté</Button>
              )}
              {alert.request_id
                ? <Link to={`/admin/requests/${alert.request_id}`} className={linkButton}>Planifier la visite</Link>
                : <Button variant="secondary" isDisabled={busy} onPress={() => visit.mutate()}>Demander une nouvelle visite</Button>}
              <Button variant="ghost" isDisabled={busy} onPress={() => change.mutate('resolved')}>Marquer comme réglée</Button>
              <Button variant="ghost" isDisabled={busy} onPress={() => change.mutate('dismissed')}>Écarter</Button>
            </div>
            <p className="text-sm text-ink-muted">
              L’établissement ne voit ni cette alerte ni la demande de visite : ne lui annoncez pas la visite. Fiche de <Link to={`/admin/businesses/${business.id}`} className={textLink}>{business.display_name}</Link>.
            </p>
          </>
        )}
      </div>
    </Card>
  );
}

/** The review, with the sentence that raised the alert marked. */
function Quoted({ text, excerpt }: { text: string; excerpt: string | null }) {
  const at = excerpt ? text.indexOf(excerpt) : -1;
  if (!excerpt || at < 0) return text;
  return <>{text.slice(0, at)}<mark className="rounded bg-amber-100 px-0.5 font-medium text-amber-950">{excerpt}</mark>{text.slice(at + excerpt.length)}</>;
}
