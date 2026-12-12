import { useId } from 'react';
import { SCORE_KEYS, type ScoreKey } from '../data/scores';
import { useTranslation } from '@dauphine-ey/i18n';
import { useUi } from '@dauphine-ey/ui';
import { useMyNeed } from './useMyNeed';

/** "Mon besoin" selector (proposed in issue #2). See useMyNeed for why the choice stays on the device. */
export function MyNeedSelect() {
  const { t } = useTranslation();
  const { strings } = useUi();
  const [need, choose] = useMyNeed();
  // The names of the scores come from packages/ui, so the selector says the same as the markers and badges.
  const optionLabel = (key: ScoreKey) => (key === 'overall' ? strings.overall : strings.needs[key]);
  const id = useId();
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label htmlFor={id} className="shrink-0 text-sm font-semibold">{t('myNeed.label')}</label>
      <select
        id={id} value={need} aria-describedby={`${id}-help`}
        onChange={(e) => choose(SCORE_KEYS.find((key) => key === e.target.value) ?? 'overall')}
        className="h-11 min-w-0 cursor-pointer rounded-lg bg-surface ps-3 pe-8 text-base text-ink"
      >
        {SCORE_KEYS.map((key) => <option key={key} value={key}>{optionLabel(key)}</option>)}
      </select>
      <span id={`${id}-help`} className="sr-only">{t('myNeed.help')}</span>
    </div>
  );
}
