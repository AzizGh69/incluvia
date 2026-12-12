import { Button as AriaButton } from 'react-aria-components';
import { cx } from '../cx';
import { useUi, type NeedKey } from '../i18n';
import { scoreLevel } from '../score';
import { levelIcons, levelStyles } from './ScoreBadge';

export interface ScoreMarkerProps {
  /** Score out of 10, or null if not rated. The overall score unless `need` says otherwise. */
  score: number | null;
  /** What the score is about, read by screen readers, as in ScoreBadge. Defaults to the overall score. */
  need?: NeedKey | 'overall';
  /** Name of the establishment, read by screen readers. */
  name: string;
  onPress?: () => void;
  className?: string;
}

/**
 * Map marker for an establishment. The white ring and shadow keep it visible on
 * satellite imagery, and the level has its own icon as well as its colour.
 */
export function ScoreMarker({ score, need = 'overall', name, onPress, className }: ScoreMarkerProps) {
  const { strings, formatNumber } = useUi();
  const level = scoreLevel(score);
  const Icon = levelIcons[level];
  const formatted = score === null ? null : formatNumber(score);
  const subject = need === 'overall' ? strings.overall : strings.needs[need];

  return (
    <AriaButton
      onPress={onPress}
      aria-label={`${name}, ${strings.scoreSentence(subject, formatted, strings.levels[level])}`}
      className={cx(
        'inline-flex h-9 cursor-pointer items-center gap-1 rounded-full ps-1.5 pe-2.5 text-sm font-bold',
        'shadow-[0_2px_8px_rgb(0_0_0/0.5)] ring-[3px] ring-white transition-transform data-hovered:scale-110',
        'data-focus-visible:scale-110 data-focus-visible:outline-4 data-focus-visible:outline-offset-2 data-focus-visible:outline-ink',
        'calm:data-hovered:scale-100 calm:data-focus-visible:scale-100',
        levelStyles[level],
        className,
      )}
    >
      <Icon aria-hidden className="size-5 shrink-0" />
      <span dir="ltr" className="tabular-nums">
        {formatted ?? '–'}
      </span>
    </AriaButton>
  );
}
