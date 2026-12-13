import type { ReactNode } from 'react';
import { Check, CircleMinus, Contrast, X, type LucideIcon } from 'lucide-react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useTranslation } from '@dauphine-ey/i18n';
import { ScoreBadge, StarRating, cx, useUi } from '@dauphine-ey/ui';
import type { CriterionFinding } from '../api/types';
import { DIMENSIONS } from '../data/dimensions';
import type { PlaceDetails } from '../data/places';
import { reviewsQuery } from '../data/queries';
import { SourceTag } from '../place-page/SourceTag';
import { needFacts, type ProfileTopic } from './profileFacts';

/**
 * An answer about the open place, written from its profile and not by the AI. Each part says where it comes from:
 * our visit, the business, or the visitors. It ends with what the profile does not say.
 */
export function ProfileAnswer({ place, topic }: { place: PlaceDetails; topic: ProfileTopic }) {
  return topic === 'visitors' ? <Visitors place={place} /> : <NeedAnswer place={place} need={topic} />;
}

function NeedAnswer({ place, need }: { place: PlaceDetails; need: Exclude<ProfileTopic, 'visitors'> }) {
  const { t } = useTranslation();
  const { strings, formatNumber } = useUi();
  const { score, barriers, partly, suitable, notApplicable } = needFacts(place, need);
  return (
    <div className="grid gap-3 whitespace-normal">
      <p>{t('assistant.profile.lead', { name: place.name, need: strings.needs[need] })}</p>
      {score === null ? (
        <Part source="business">
          <p className="text-sm">{t('status.listedNote')}</p>
          {DIMENSIONS[need].filter((item) => place.declared[item.id]).map((item) => <p key={item.id} dir="auto" className="text-sm font-medium">{place.declared[item.id]}</p>)}
        </Part>
      ) : (
      <Part source="verified">
        <ScoreBadge score={score} need={need} size="sm" />
        <Findings icon={X} style="text-danger" title={t('glance.barriers')} findings={barriers} />
        <Findings icon={Contrast} style="text-partly" title={t('glance.partly')} findings={partly} />
        <Findings icon={Check} style="text-good" title={t('glance.good')} findings={suitable} />
        <Findings icon={CircleMinus} style="text-ink-muted" title={t('assistant.profile.notApplicable')} findings={notApplicable} />
        {barriers.length + partly.length + suitable.length + notApplicable.length === 0 && <p className="text-sm">{t('criteriaSection.empty')}</p>}
      </Part>
      )}
      {place.description && <Part source="business"><p dir="auto" className="text-sm">{place.description}</p></Part>}
      {place.average_stars !== null && (
        <Part source="visitors">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <StarRating value={place.average_stars} />
            {t('reviewsSection.count', { count: place.review_count, n: formatNumber(place.review_count) })}
          </p>
        </Part>
      )}
      <p className="text-sm">{t('assistant.profile.limits')}</p>
    </div>
  );
}

function Visitors({ place }: { place: PlaceDetails }) {
  const { t } = useTranslation();
  const { data, isError } = useInfiniteQuery(reviewsQuery(place.id));
  const comments = (data?.pages ?? []).flatMap((page) => page.items).filter((review) => review.comment).slice(0, 3);
  return (
    <div className="grid gap-3 whitespace-normal">
      <p>{t(place.review_count === 0 ? 'assistant.profile.noVisitors' : 'assistant.profile.visitors', { name: place.name })}</p>
      {isError && <p className="text-sm">{t('reviewsSection.error')}</p>}
      {comments.length > 0 && (
        <Part source="visitors">
          <ul className="grid gap-2">
            {comments.map((review) => (
              <li key={review.id} className="text-sm">
                <p className="flex flex-wrap items-center gap-2"><bdi className="font-semibold">{review.author_name}</bdi><StarRating value={review.stars} showValue={false} /></p>
                <p dir="auto" className="line-clamp-4">{review.comment}</p>
              </li>
            ))}
          </ul>
        </Part>
      )}
    </div>
  );
}

function Part({ source, children }: { source: 'verified' | 'business' | 'visitors'; children: ReactNode }) {
  return (
    <section className="grid justify-items-start gap-2 rounded-2xl border border-line-subtle bg-surface p-3 text-ink">
      <SourceTag source={source} />
      {children}
    </section>
  );
}

function Findings({ icon: Icon, style, title, findings }: { icon: LucideIcon; style: string; title: string; findings: CriterionFinding[] }) {
  const { t } = useTranslation();
  if (findings.length === 0) return null;
  return (
    <div className="text-sm">
        <p className="sr-only">{title}</p>
        <ul className="grid gap-1">
          {findings.map((f) => (
            <li key={f.criterion} className="flex gap-2"><Icon aria-hidden className={cx('mt-0.5 size-4.5 shrink-0', style)} strokeWidth={2.75} /><span>{t(`criteriaSection.criteria.${f.criterion}`)}{f.note && <> : <bdi className="text-ink-muted">{f.note}</bdi></>}</span></li>
          ))}
        </ul>
    </div>
  );
}
