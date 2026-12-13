import { Check, CircleHelp, Contrast, X, type LucideIcon } from 'lucide-react';
import { NeedIcon, cx, useUi, type ScoreLevel } from '@dauphine-ey/ui';
import { needLevel } from '../data/dimensions';
import type { Place } from '../data/places';
import { NEEDS } from '../data/scores';
import { usePlaces } from './PlacesContext';

/** Each level has a shape and words, so the colour is never alone (WCAG 1.4.1). */
export const LEVEL_LOOK: Record<ScoreLevel, { icon: LucideIcon; style: string; chip: string }> = {
  high: { icon: Check, style: 'text-good', chip: 'bg-good-soft text-good-ink' },
  mid: { icon: Contrast, style: 'text-partly', chip: 'bg-partly-soft text-partly-ink' },
  low: { icon: X, style: 'text-danger', chip: 'bg-bad-soft text-bad-ink' },
  none: { icon: CircleHelp, style: 'text-ink-muted', chip: 'bg-canvas text-ink-muted' },
};

/** A level as one sign, with its words in a tooltip and for screen readers. */
export function LevelIcon({ level, className }: { level: ScoreLevel; className?: string }) {
  const { strings } = useUi();
  const { icon: Icon, chip } = LEVEL_LOOK[level];
  return (
    <span title={strings.levels[level]} className={cx('inline-grid size-7 shrink-0 place-items-center rounded-full', chip, className)}>
      <Icon aria-hidden className="size-4.5" strokeWidth={3} /><span className="sr-only">{strings.levels[level]}</span>
    </span>
  );
}

/** The assessment of each need, side by side and never averaged. The person's own needs come first. */
export function NeedLevels({ place, className }: { place: Pick<Place, 'scores'>; className?: string }) {
  const { strings } = useUi();
  const { needs } = usePlaces();
  const order = [...NEEDS].sort((a, b) => Number(needs.includes(b)) - Number(needs.includes(a)));
  return (
    <ul className={cx('flex flex-wrap gap-1.5', className)}>
      {order.map((need) => {
        const level = needLevel(place, need);
        const { icon: Icon, chip } = LEVEL_LOOK[level];
        return (
          <li key={need} title={`${strings.needs[need]} : ${strings.levels[level]}`} className={cx('inline-flex items-center gap-1 rounded-full py-1 ps-2 pe-1.5', chip)}>
            <span className="sr-only">{strings.needs[need]} : {strings.levels[level]}</span>
            <NeedIcon need={need} aria-hidden className="size-4.5" />
            <Icon aria-hidden className="size-3.5" strokeWidth={2.75} />
          </li>
        );
      })}
    </ul>
  );
}
