import { Link } from 'react-router';
import { TriangleAlert } from 'lucide-react';
import { useListFormat, useTranslation } from '@dauphine-ey/i18n';
import { ScoreBadge, ScoreSummary, scoreLevel, useUi } from '@dauphine-ey/ui';
import type { ScoreSet } from '../api/types';
import { NEEDS } from '../data/scores';
import { usePlaces } from '../places/PlacesContext';

/**
 * The five scores together (CONTEXT.md 5.3). The need chosen in "Mon besoin" is put first, and a need that
 * scores low is spelled out, because the overall score can hide it.
 */
export function ScoresSection({ scores }: { scores: ScoreSet }) {
  const { need } = usePlaces();
  const { t } = useTranslation();
  const { strings, formatNumber } = useUi();
  const formatList = useListFormat();
  const weak = NEEDS.filter((n) => scoreLevel(scores[n]) === 'low');
  const overallHidesIt = scoreLevel(scores.overall) !== 'low';

  return (
    <section aria-labelledby="scores-title">
      <h2 id="scores-title" className="mb-1 text-xl font-semibold">{t('scoresSection.title')}</h2>
      <div className="mb-4 text-sm text-ink-muted">
        <p>{t('scoresSection.intro')}</p>
        <Link to="/trust" className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-4 focus-visible:focus-ring">
          {t('trust.link')}
        </Link>
      </div>

      {need !== 'overall' && (
        <div className="mb-4 rounded-2xl border-2 border-brand-700 bg-surface p-4">
          <p className="font-semibold">{t('scoresSection.myNeed', { need: strings.needs[need] })}</p>
          <ScoreBadge score={scores[need]} need={need} size="lg" className="mt-2" />
          <p className="mt-2 text-sm text-ink-muted">{t('scoresSection.myNeedHelp')}</p>
        </div>
      )}

      {weak.length > 0 && (
        <p className="mb-4 flex items-start gap-2 rounded-2xl border-2 border-score-low bg-surface p-4 font-semibold">
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-score-low" />
          <span>
            {t('scoresSection.weakPoints', {
              count: weak.length,
              list: formatList(weak.map((n) => t('scoresSection.weakPoint', { need: strings.needs[n], score: formatNumber(scores[n]), outOf10: strings.outOf10 }))),
            })}
            {overallHidesIt && <> {t('scoresSection.hiddenByOverall')}</>}
          </span>
        </p>
      )}

      <ScoreSummary overall={scores.overall} needs={{ mobility: scores.mobility, sensory: scores.sensory, vision: scores.vision, hearing: scores.hearing }} />
    </section>
  );
}
