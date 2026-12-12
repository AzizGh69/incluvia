import { TriangleAlert } from 'lucide-react';
import { ScoreBadge, ScoreSummary, scoreLevel, useUi } from '@dauphine-ey/ui';
import type { ScoreSet } from '../api/types';
import { NEEDS } from '../data/scores';
import { usePlaces } from '../places/PlacesContext';
import { TEXTS } from '../texts';

/**
 * The five scores together (CONTEXT.md 5.3). The need chosen in "Mon besoin" is put first, and a need that
 * scores low is spelled out, because the overall score can hide it.
 */
export function ScoresSection({ scores }: { scores: ScoreSet }) {
  const { need } = usePlaces();
  const { formatNumber } = useUi();
  const weak = NEEDS.filter((n) => scoreLevel(scores[n]) === 'low');
  const overallHidesIt = scoreLevel(scores.overall) !== 'low';

  return (
    <section aria-labelledby="scores-title">
      <h2 id="scores-title" className="mb-1 text-xl font-semibold">{TEXTS.scoresSection.title}</h2>
      <p className="mb-4 text-sm text-ink-muted">{TEXTS.scoresSection.intro}</p>

      {need !== 'overall' && (
        <div className="mb-4 rounded-2xl border-2 border-brand-700 bg-surface p-4">
          <p className="font-semibold">{TEXTS.scoresSection.myNeed(TEXTS.scores.needs[need])}</p>
          <ScoreBadge score={scores[need]} need={need} size="lg" className="mt-2" />
          <p className="mt-2 text-sm text-ink-muted">{TEXTS.scoresSection.myNeedHelp}</p>
        </div>
      )}

      {weak.length > 0 && (
        <p className="mb-4 flex items-start gap-2 rounded-2xl border-2 border-score-low bg-surface p-4 font-semibold">
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-score-low" />
          <span>
            {TEXTS.scoresSection.weakPoints(
              weak.map((n) => TEXTS.scoresSection.weakPoint(TEXTS.scores.needs[n], formatNumber(scores[n]))).join(', '),
            )}
            {overallHidesIt && <> {TEXTS.scoresSection.hiddenByOverall}</>}
          </span>
        </p>
      )}

      <ScoreSummary overall={scores.overall} needs={{ mobility: scores.mobility, sensory: scores.sensory, vision: scores.vision, hearing: scores.hearing }} />
    </section>
  );
}
