import { Check, CircleHelp } from 'lucide-react';
import { useLanguage, useTranslation } from '@dauphine-ey/i18n';
import { useUi } from '@dauphine-ey/ui';
import { categoryLabel } from '../data/category';
import { governorateLabel } from '../data/governorates';
import type { Place } from '../data/places';
import { LEVEL_LOOK } from './NeedLevels';
import { matchPlace, type Reason } from './matching';
import { usePreferences } from './preferences';

/** Why a place does, or does not, fit the person's preferences, one short line each. There is no matching score. */
export function MatchReasons({ place }: { place: Place }) {
  const { t } = useTranslation();
  const { strings } = useUi();
  const { language } = useLanguage();
  const { good, careful } = matchPlace(place, usePreferences().preferences);
  const say = (reason: Reason) => {
    if (reason.kind === 'need') return <>{strings.needs[reason.need]}<span className="sr-only"> : {strings.levels[reason.level].toLocaleLowerCase(language)}</span></>;
    if (reason.kind === 'category') return t('match.category', { category: categoryLabel(t, reason.category) });
    return t(good.includes(reason) ? 'match.here' : 'match.elsewhere', { name: governorateLabel(reason.governorate, language) });
  };
  if (good.length + careful.length === 0) return null;
  return (
    <ul aria-label={t('match.why')} className="grid gap-0.5 text-sm">
      {[...good, ...careful].map((reason) => {
        // The sign says the level: a tick, a half circle, a cross. The words are for screen readers.
        const look = reason.kind === 'need' ? LEVEL_LOOK[reason.level] : null;
        const Icon = look?.icon ?? (good.includes(reason) ? Check : CircleHelp);
        return (
          <li key={`${reason.kind}${reason.kind === 'need' ? reason.need : ''}`} className="flex items-start gap-1.5">
            <Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${look?.style ?? (good.includes(reason) ? 'text-good' : 'text-ink-muted')}`} strokeWidth={2.5} />
            {say(reason)}
          </li>
        );
      })}
    </ul>
  );
}
