import { CircleCheck, CircleDashed, Contrast, TriangleAlert, type LucideIcon } from 'lucide-react';
import { cx } from '../cx';
import { useUi, type NeedKey, type ScoreLevel } from '../i18n';
import { scoreLevel } from '../score';

/** Colours per level. Shared with ScoreMarker so the map and the pages match. */
export const levelStyles: Record<ScoreLevel, string> = {
  high: 'bg-score-high text-score-high-ink',
  mid: 'bg-score-mid text-score-mid-ink ring-1 ring-inset ring-score-mid-line',
  low: 'bg-score-low text-score-low-ink',
  // Dashed edge, like its icon: "not rated" never relies on its grey alone.
  none: 'bg-score-none text-score-none-ink outline-1 -outline-offset-1 outline-dashed outline-score-none-ink',
};

/** A different shape per level, so the level never depends on colour alone. */
export const levelIcons: Record<ScoreLevel, LucideIcon> = {
  high: CircleCheck,
  mid: Contrast,
  low: TriangleAlert,
  none: CircleDashed,
};

// The large badge may wrap onto two lines (big text on a phone): softer corners keep the words off the curve.
const sizes = {
  sm: { box: 'gap-1 rounded-full px-2 py-0.5 text-sm', icon: 'size-4' },
  md: { box: 'gap-1.5 rounded-full px-3 py-1 text-base', icon: 'size-5' },
  lg: { box: 'gap-2 rounded-2xl px-4 py-2 text-xl', icon: 'size-6' },
} as const;

export interface ScoreBadgeProps {
  /** Score out of 10, or null when the need was not rated. */
  score: number | null;
  /** What the score is about. Read by screen readers; defaults to the overall score. */
  need?: NeedKey | 'overall';
  size?: keyof typeof sizes;
  /** Show the level in words ("Très accessible"). Screen readers always get it. */
  showLabel?: boolean;
  className?: string;
}

/** Accessibility score: icon, number out of 10 and level, with a full sentence for screen readers. */
export function ScoreBadge({ score, need = 'overall', size = 'md', showLabel = size !== 'sm', className }: ScoreBadgeProps) {
  const { strings, formatNumber } = useUi();
  const level = scoreLevel(score);
  const Icon = levelIcons[level];
  const subject = need === 'overall' ? strings.overall : strings.needs[need];
  const formatted = score === null ? null : formatNumber(score);
  const label = showLabel || formatted === null;

  return (
    <span className={cx('inline-flex items-center font-semibold', sizes[size].box, levelStyles[level], className)}>
      <span className="sr-only">{strings.scoreSentence(subject, formatted, strings.levels[level])}</span>
      {/* With words: on a narrow screen with large text, the level goes under the number instead of overflowing. */}
      <span aria-hidden className={cx('inline-flex items-center gap-[inherit]', label && 'flex-wrap')}>
        <Icon className={cx(sizes[size].icon, 'shrink-0')} />
        {formatted !== null && (
          <span dir="ltr" className="tabular-nums">
            {formatted}
            <span className="font-normal">/10</span>
          </span>
        )}
        {label && <span className="font-medium">{strings.levels[level]}</span>}
      </span>
    </span>
  );
}
