import { cx } from '../cx';
import { NEEDS, useUi, type NeedKey } from '../i18n';
import { NeedIcon } from './NeedIcon';
import { ScoreBadge } from './ScoreBadge';

export interface ScoreSummaryProps {
  overall: number | null;
  needs: Record<NeedKey, number | null>;
  className?: string;
}

/**
 * The overall score always shown with the three need scores (CONTEXT.md 5.3),
 * because an average can hide a serious barrier for one group.
 */
export function ScoreSummary({ overall, needs, className }: ScoreSummaryProps) {
  const { strings } = useUi();
  return (
    <div className={cx('flex flex-col gap-3', className)}>
      <ScoreBadge score={overall} need="overall" size="lg" className="self-start" />
      <ul className="grid gap-2 sm:grid-cols-2">
        {NEEDS.map((need) => (
          <li key={need} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-canvas px-3 py-2">
            {/* The badge already reads the need's name to screen readers. */}
            <span aria-hidden className="flex items-center gap-2 font-medium text-ink">
              <NeedIcon need={need} className="size-5 shrink-0 text-brand-700" />
              {strings.needs[need]}
            </span>
            <ScoreBadge score={needs[need]} need={need} size="sm" />
          </li>
        ))}
      </ul>
    </div>
  );
}
