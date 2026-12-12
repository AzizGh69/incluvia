import { useMap, type Mode } from '../map/MapContext';
import { useTranslation } from '@dauphine-ey/i18n';
import { Icon, type IconName } from './Icon';

// The prototype's third mode, the keyboard satellite flight, is left out on purpose: see Mode in MapContext.ts.
const MODES: { mode: Mode; icon: IconName }[] = [
  { mode: 'plan', icon: 'plan' },
  { mode: '3d', icon: 'cube' },
];

/** Plan / 3D switch in the banner. */
export function ViewSwitch() {
  const { t } = useTranslation();
  const { map, mode, setMode } = useMap();
  return (
    <div role="group" aria-label={t('map.modes.group')} className="flex gap-0.5 rounded-[10px] border border-white/18 bg-white/10 p-[3px]">
      {MODES.map((m) => (
        <button
          key={m.mode} type="button" aria-label={t(`map.modes.${m.mode}`)} aria-pressed={mode === m.mode} disabled={!map}
          onClick={() => setMode(m.mode)}
          className="flex h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-[15px] font-semibold text-white hover:bg-white/14 aria-pressed:bg-white aria-pressed:text-brand-night disabled:cursor-default max-[760px]:px-0"
        >
          <Icon name={m.icon} className="size-[17px]" />
          <span className="max-[760px]:hidden">{t(`map.modes.${m.mode}`)}</span>
        </button>
      ))}
    </div>
  );
}
