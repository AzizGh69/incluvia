import { TriangleAlert, Users } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { useUi } from '@dauphine-ey/ui';
import type { PlaceDetails } from '../data/places';

/**
 * The accessibility score that visitors give, for each need, and the problems that several of them report. It is kept
 * apart from the score of the visit and from the stars, and says how many people it comes from. Never one average.
 */
export function VisitorFeedback({ feedback }: { feedback: PlaceDetails['accessibility_feedback'] }) {
  const { t } = useTranslation();
  const { strings, formatNumber } = useUi();
  const scored = feedback.scores.filter((s) => s.score !== null);
  const people = (count: number) => t('feedback.people', { count, n: formatNumber(count) });
  return (
    <section className="grid gap-2.5 rounded-2xl bg-visitors-soft p-3.5 text-visitors-ink">
      <h4 className="flex items-center gap-2 font-bold"><Users aria-hidden className="size-5 shrink-0" />{t('feedback.title')}</h4>
      {scored.length === 0 ? <p className="text-sm">{t('feedback.notEnough')}</p> : (
        <dl className="grid gap-2">
          {scored.map(({ need, score, people: count }) => (
            <div key={need} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3">
              <dt className="text-sm font-semibold">{strings.needs[need]}</dt>
              <dd className="text-sm"><bdi className="text-base font-bold">{formatNumber(score!)}/10</bdi> · {people(count)}</dd>
              <div aria-hidden className="col-span-2 mt-1 h-2 overflow-hidden rounded-full bg-surface"><div className="h-full rounded-full bg-current" style={{ width: `${score! * 10}%` }} /></div>
            </div>
          ))}
        </dl>
      )}
      {feedback.problems.length > 0 && (
        <div className="grid gap-1 border-t border-current/25 pt-2.5 text-sm">
          <p className="flex items-center gap-2 font-bold"><TriangleAlert aria-hidden className="size-4 shrink-0" />{t('feedback.problems')}</p>
          <ul className="ms-6 list-disc">
            {feedback.problems.map(({ issue, people: count }) => <li key={issue}>{t(`feedback.issues.${issue}` as 'feedback.issues.toilets')} ({people(count)})</li>)}
          </ul>
        </div>
      )}
      <p className="text-xs">{t('feedback.note')}</p>
    </section>
  );
}
