import { useId } from 'react';
import { SCORE_KEYS, type ScoreKey } from '../data/scores';
import { TEXTS } from '../texts';
import { useMyNeed } from './useMyNeed';

const optionLabel = (key: ScoreKey) => (key === 'overall' ? TEXTS.myNeed.overall : TEXTS.scores.needs[key]);

/** "Mon besoin" selector (proposed in issue #2). See useMyNeed for why the choice stays on the device. */
export function MyNeedSelect() {
  const [need, choose] = useMyNeed();
  const id = useId();
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label htmlFor={id} className="shrink-0 text-sm font-semibold">{TEXTS.myNeed.label}</label>
      <select
        id={id} value={need} aria-describedby={`${id}-help`}
        onChange={(e) => choose(SCORE_KEYS.find((key) => key === e.target.value) ?? 'overall')}
        className="h-11 min-w-0 cursor-pointer rounded-lg bg-surface ps-3 pe-8 text-base text-ink"
      >
        {SCORE_KEYS.map((key) => <option key={key} value={key}>{optionLabel(key)}</option>)}
      </select>
      <span id={`${id}-help`} className="sr-only">{TEXTS.myNeed.help}</span>
    </div>
  );
}
