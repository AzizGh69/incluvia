import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Flag } from 'lucide-react';
import { Button, Card, StarRating } from '@dauphine-ey/ui';
import { api } from '../../api/endpoints';
import { queries } from '../../api/queries';
import { REVIEW_FILTERS, type AdminReview, type ReviewFilter, type ReviewStatus } from '../../api/schemas';
import { Empty, ErrorNotice, formatDate, Loaded, Loading, Notice, PageTitle, Pill, Select } from '../../components/common';

const FILTER_LABELS: Record<ReviewFilter, string> = { reported: 'Signalés, à traiter', hidden: 'Masqués', all: 'Tous' };
const NOTHING: Record<ReviewFilter, string> = {
  reported: 'Aucun avis signalé n’attend de décision.', hidden: 'Aucun avis masqué.', all: 'Aucun avis pour le moment.',
};

/** Users report a review, an administrator hides or keeps it (D-34). */
export function Reviews() {
  const [params, setParams] = useSearchParams();
  const show = REVIEW_FILTERS.find((item) => item === params.get('show')) ?? 'reported';
  const reviews = useQuery(queries.reviews(show));
  const [done, setDone] = useState<{ text: string } | null>(null);
  const message = useRef<HTMLDivElement>(null);

  // The decided review often leaves the list with its buttons: the keyboard continues from the message.
  useEffect(() => {
    if (done) message.current?.focus();
  }, [done]);

  return (
    <>
      <PageTitle title="Avis">
        Un avis est publié tout de suite. Les utilisateurs peuvent le signaler, et vous décidez de le masquer ou de le garder.
      </PageTitle>
      <div className="mb-4 max-w-xs">
        <Select
          label="Afficher" value={show} options={REVIEW_FILTERS.map((value) => ({ value, label: FILTER_LABELS[value] }))}
          onChange={(value) => {
            setDone(null);
            setParams(value && value !== 'reported' ? { show: value } : {}, { replace: true });
          }}
        />
      </div>
      {done && (
        <div ref={message} tabIndex={-1} className="mb-4 rounded-xl">
          <Notice tone="success" live>{done.text}</Notice>
        </div>
      )}
      <Loaded query={reviews}>
        {(data) => (data.length === 0 ? <Empty>{NOTHING[show]}</Empty> : (
          <ul className="flex max-w-3xl flex-col gap-4">
            {data.map((review) => <li key={review.id}><ReviewCard review={review} onDone={(text) => setDone({ text })} /></li>)}
          </ul>
        ))}
      </Loaded>
    </>
  );
}

function ReviewCard({ review, onDone }: { review: AdminReview; onDone: (text: string) => void }) {
  const client = useQueryClient();
  const { author_name: author, establishment } = review;
  const hidden = review.status === 'hidden';
  const waiting = review.reports.some((report) => !report.handled);
  const decide = useMutation({
    mutationFn: (status: ReviewStatus) => api.moderateReview(review.id, status),
    onSuccess: async (saved) => {
      // The average of the place changes too.
      await Promise.all(['reviews', 'public'].map((key) => client.invalidateQueries({ queryKey: [key] })));
      const of = `L’avis de ${author} sur ${establishment.name}`;
      if (saved.status === 'hidden') onDone(`${of} est masqué. Vous pouvez le retrouver dans « ${FILTER_LABELS.hidden} ».`);
      else onDone(hidden ? `${of} est de nouveau visible.` : `${of} reste visible. Ses signalements sont traités.`);
    },
  });

  return (
    <Card as="section" headingLevel={2} title={establishment.name}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <StarRating value={review.stars} />
          <p className="text-ink-muted"><bdi>{author}</bdi>, le {formatDate(review.created_at)}, {establishment.city}</p>
          {hidden ? <Pill tone="stop" Icon={EyeOff}>Masqué</Pill> : <Pill tone="done" Icon={Eye}>Visible par tous</Pill>}
        </div>
        {review.comment
          // Reviews come in several languages: the direction follows the text.
          ? <blockquote dir="auto" className="border-s-4 border-line-subtle ps-3 break-words whitespace-pre-line">{review.comment}</blockquote>
          : <p className="text-ink-muted">Sans commentaire.</p>}
        {review.image_url && <ReviewImage id={review.id} author={author} />}
        {review.reports.length > 0 && (
          <div className="rounded-xl bg-canvas p-4">
            <h3 className="flex items-center gap-2 font-semibold"><Flag aria-hidden className="size-4" /> Signalements ({review.reports.length})</h3>
            <ul className="mt-2 flex flex-col gap-2">
              {review.reports.map((report, index) => (
                <li key={index}>
                  <p dir="auto" className="break-words whitespace-pre-line">{report.reason}</p>
                  <p className="text-sm text-ink-muted">{formatDate(report.created_at)}, {report.handled ? 'traité' : 'à traiter'}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        <ErrorNotice error={decide.error} />
        <div className="flex flex-wrap gap-2">
          {hidden ? (
            <Button variant="secondary" isDisabled={decide.isPending} onPress={() => decide.mutate('visible')} aria-label={`Réafficher l’avis de ${author}`}>
              Réafficher l’avis
            </Button>
          ) : (
            <>
              <Button variant="danger" isDisabled={decide.isPending} onPress={() => decide.mutate('hidden')} aria-label={`Masquer l’avis de ${author}`}>
                Masquer l’avis
              </Button>
              {waiting && (
                <Button variant="secondary" isDisabled={decide.isPending} onPress={() => decide.mutate('visible')} aria-label={`Garder l’avis de ${author}`}>
                  Garder l’avis
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

/** Opened on demand: a reported image can be unpleasant to see without warning. */
function ReviewImage({ id, author }: { id: string; author: string }) {
  const [open, setOpen] = useState(false);
  const image = useQuery({ ...queries.reviewImage(id), enabled: open });
  const [address, setAddress] = useState<string>();

  // The route needs the login token, so the browser cannot load it from an address alone.
  useEffect(() => {
    if (!open || !image.data) return;
    const url = URL.createObjectURL(image.data);
    setAddress(url);
    return () => {
      URL.revokeObjectURL(url);
      setAddress(undefined);
    };
  }, [open, image.data]);

  return (
    <div className="flex flex-col items-start gap-3">
      <Button variant="ghost" aria-expanded={open} aria-label={`${open ? 'Cacher l’image jointe' : 'Voir l’image jointe'} à l’avis de ${author}`} onPress={() => setOpen(!open)}>
        {open ? 'Cacher l’image jointe' : 'Voir l’image jointe'}
      </Button>
      {open && (image.error
        ? <ErrorNotice error={image.error} onRetry={() => void image.refetch()} />
        : address
          ? <img src={address} alt={`Jointe à l’avis de ${author}, sans description`} className="max-h-96 max-w-full rounded-xl border border-line-subtle" />
          : <Loading label="Chargement de l’image…" />)}
    </div>
  );
}
