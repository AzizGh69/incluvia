import { useState, type ReactNode } from 'react';
import { LocateFixed } from 'lucide-react';
import { useLanguage, useTranslation } from '@dauphine-ey/i18n';
import { NeedIcon, cx, useUi } from '@dauphine-ey/ui';
import { categoryLabel } from '../data/category';
import { MAIN_CATEGORIES, categoryLook } from '../data/categoryLook';
import { GOVERNORATES, governorateLabel, nearestGovernorate } from '../data/governorates';
import { NEEDS } from '../data/scores';
import { usePreferences } from '../places/preferences';

/** A large choice with its icon: a real checkbox, so the keyboard and screen readers know it. */
function Choice({ icon, label, help, checked, onChange }: { icon: ReactNode; label: string; help?: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className={cx('flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 p-2.5 has-focus-visible:focus-ring', checked ? 'border-accent bg-accent-soft' : 'border-line-subtle hover:bg-canvas')}>
      <span aria-hidden className={cx('grid size-10 shrink-0 place-items-center rounded-xl', checked ? 'bg-fill text-on-fill' : 'bg-canvas text-accent')}>{icon}</span>
      <span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span>{help && <span className="block text-sm text-ink-muted">{help}</span>}</span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-5 shrink-0 accent-accent outline-none" />
    </label>
  );
}

const toggle = <T,>(list: T[], item: T, on: boolean) => (on ? [...list, item] : list.filter((i) => i !== item));

export function NeedFields() {
  const { t } = useTranslation();
  const { strings } = useUi();
  const { preferences, change } = usePreferences();
  return (
    <div className="grid gap-2">
      {NEEDS.map((need) => (
        <Choice
          key={need} icon={<NeedIcon need={need} className="size-5.5" />} label={strings.needs[need]} help={t(`preferences.needs.${need}`)}
          checked={preferences.needs.includes(need)}
          onChange={(on) => change({ needs: NEEDS.filter((n) => toggle(preferences.needs, need, on).includes(n)) })}
        />
      ))}
    </div>
  );
}

export function CategoryFields() {
  const { t } = useTranslation();
  const { preferences, change } = usePreferences();
  return (
    <div className="grid grid-cols-2 gap-2 max-[27rem]:grid-cols-1">
      {MAIN_CATEGORIES.map((category) => {
        const { icon: Icon } = categoryLook(category);
        return (
          <Choice
            key={category} icon={<Icon className="size-5.5" />} label={categoryLabel(t, category)} checked={preferences.categories.includes(category)}
            onChange={(on) => change({ categories: toggle(preferences.categories, category, on) })}
          />
        );
      })}
    </div>
  );
}

/** The governorate, chosen or found from the position. The position itself is used once, here, and kept nowhere. */
export function GovernorateField() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { preferences, change } = usePreferences();
  const [state, setState] = useState<'idle' | 'locating' | 'failed'>('idle');
  const locate = () => {
    if (!navigator.geolocation) return setState('failed');
    setState('locating');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setState('idle'); change({ governorate: nearestGovernorate(coords) }); },
      () => setState('failed'),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  };
  const sorted = GOVERNORATES.map(({ name }) => ({ name, label: governorateLabel(name, language) })).sort((a, b) => a.label.localeCompare(b.label, language));
  return (
    <div className="grid gap-2">
      <label className="grid gap-1.5">
        <span className="font-semibold">{t('preferences.governorate')}</span>
        <select
          value={preferences.governorate ?? ''} onChange={(event) => change({ governorate: event.target.value || null })}
          className="h-12 cursor-pointer rounded-2xl border border-line bg-surface ps-3 pe-8 text-base"
        >
          <option value="">{t('preferences.anywhere')}</option>
          {sorted.map(({ name, label }) => <option key={name} value={name}>{label}</option>)}
        </select>
      </label>
      <button type="button" onClick={locate} disabled={state === 'locating'} className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-2xl px-2 font-semibold text-accent underline underline-offset-4 hover:bg-canvas">
        <LocateFixed aria-hidden className="size-5" />{t('assistant.position.use')}
      </button>
      <p role="status" className="text-sm text-ink-muted empty:hidden">
        {state === 'locating' ? t('assistant.position.locating') : state === 'failed' ? t('preferences.notFound') : null}
      </p>
    </div>
  );
}
