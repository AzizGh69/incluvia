import { CircleCheck, CircleMinus, CircleX, ClipboardList, Contrast, type LucideIcon } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { NeedIcon, ScoreBadge, cx, levelStyles, useUi, type ScoreLevel } from '@dauphine-ey/ui';
import type { CriterionFinding, ResultCode, ScoreSet } from '../api/types';
import { NEEDS } from '../data/scores';
import { usePlaces } from '../places/PlacesContext';

/** Each result has its own icon and text as well as its colour, in the colours of the score levels. */
const RESULT_LOOK: Record<ResultCode, { icon: LucideIcon; level: ScoreLevel }> = {
  met: { icon: CircleCheck, level: 'high' },
  partly_met: { icon: Contrast, level: 'mid' },
  not_met: { icon: CircleX, level: 'low' },
  not_applicable: { icon: CircleMinus, level: 'none' },
};

/**
 * "Ce qui explique ces scores": the criteria recorded during the audit, grouped by need, with their result
 * and the note written about the place (5.3: every score traces back to the visit). A criterion that counts
 * for two needs shows under both. The chosen need comes first. A criterion without any need, such as the
 * ambiance (D-52), comes last, as general information without a score.
 *
 * Only the fields of CriterionFinding are shown: never who audited nor when (D-06, section 8).
 */
export function CriteriaSection({ scores, findings }: { scores: ScoreSet; findings: CriterionFinding[] }) {
  const { t } = useTranslation();
  const { strings } = useUi();
  const { need } = usePlaces();
  const order = need === 'overall' ? NEEDS : [need, ...NEEDS.filter((n) => n !== need)];

  const general = findings.filter((f) => f.needs.length === 0);

  return (
    <section aria-labelledby="criteria-title">
      <h2 id="criteria-title" className="mb-1 text-xl font-semibold">{t('criteriaSection.title')}</h2>
      <p className="mb-4 text-sm text-ink-muted">{t('criteriaSection.intro')}</p>
      <div className="grid gap-5">
        {order.map((n) => {
          const forNeed = findings.filter((f) => f.needs.includes(n));
          return (
            <section key={n} aria-labelledby={`criteria-${n}`} className="rounded-2xl border border-line-subtle bg-surface p-4">
              <h3 id={`criteria-${n}`} className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-lg font-semibold">
                {/* The badge reads the need's name with its score, so the visible name is hidden from screen readers. */}
                <span aria-hidden className="flex items-center gap-2">
                  <NeedIcon need={n} className="size-5 shrink-0 text-brand-700" />
                  {strings.needs[n]}
                </span>
                <ScoreBadge score={scores[n]} need={n} size="sm" />
              </h3>
              {forNeed.length === 0 ? (
                <p className="text-ink-muted">{t('criteriaSection.empty')}</p>
              ) : (
                <ul className="grid gap-3">
                  {forNeed.map((finding) => <Finding key={finding.criterion} finding={finding} />)}
                </ul>
              )}
            </section>
          );
        })}
        {general.length > 0 && (
          <section aria-labelledby="criteria-general" className="rounded-2xl border border-line-subtle bg-surface p-4">
            <h3 id="criteria-general" className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <ClipboardList aria-hidden className="size-5 shrink-0 text-brand-700" />
              {t('criteriaSection.general')}
            </h3>
            <ul className="grid gap-3">
              {general.map((finding) => <Finding key={finding.criterion} finding={finding} />)}
            </ul>
          </section>
        )}
      </div>
    </section>
  );
}

function Finding({ finding }: { finding: CriterionFinding }) {
  const { t } = useTranslation();
  const { icon: Icon, level } = RESULT_LOOK[finding.result];
  const serviceDogs = finding.details.service_dogs_accepted;
  return (
    <li className="grid gap-1 border-b border-line-subtle pb-3 last:border-b-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="font-medium">{t(`criteriaSection.criteria.${finding.criterion}`)}</span>
        <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold', levelStyles[level])}>
          <Icon aria-hidden className="size-4 shrink-0" />
          {t(`criteriaSection.results.${finding.result}`)}
        </span>
      </div>
      {finding.note && (
        <p className="text-sm">
          <span className="text-ink-muted">{t('criteriaSection.note')}</span> <bdi>{finding.note}</bdi>
        </p>
      )}
      {/* The extra fact is shown when no note already says it. */}
      {typeof serviceDogs === 'boolean' && !finding.note && (
        <p className="text-sm text-ink-muted">{serviceDogs ? t('criteriaSection.serviceDogsAccepted') : t('criteriaSection.serviceDogsRefused')}</p>
      )}
    </li>
  );
}
