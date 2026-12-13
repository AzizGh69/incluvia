import type { ReactNode, RefObject } from 'react';
import { Button, Dialog, DialogTrigger, Popover } from 'react-aria-components';
import { Check, Layers, MapPinned, Maximize, Minimize, Minus, Plus, Star, UtensilsCrossed } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { cx, useUi } from '@dauphine-ey/ui';
import { useMap } from '../map/MapContext';
import { usePlaces } from '../places/PlacesContext';
import { MapStyleField } from './MapStyleField';
import { useFullscreen } from './useFullscreen';
import { SHORT, useMedia } from './useMedia';

const square = 'grid size-11 cursor-pointer place-items-center rounded-2xl text-ink hover:bg-canvas disabled:cursor-default disabled:opacity-50';

/** The map's look, zoom, back to all the places, and full screen, on the end side of the map. */
export function MapControls({ fullscreenTarget }: { fullscreenTarget: RefObject<HTMLElement | null> }) {
  const { t } = useTranslation();
  const { map, setMode } = useMap();
  const { places, fitPlaces } = usePlaces();
  const fullscreen = useFullscreen(fullscreenTarget);
  const reset = () => {
    setMode('plan', false);
    fitPlaces(places);
  };
  return (
    <div className="pointer-events-auto flex flex-col gap-2 short:flex-row">
      <MapLook />
      <div className="rounded-2xl bg-surface shadow-control short:flex">
        <Control label={t('map.zoomIn')} disabled={!map} onClick={() => map?.zoomIn()}><Plus aria-hidden className="size-5" /></Control>
        <div aria-hidden className="mx-2 h-px bg-line-subtle short:hidden" />
        <Control label={t('map.zoomOut')} disabled={!map} onClick={() => map?.zoomOut()}><Minus aria-hidden className="size-5" /></Control>
      </div>
      <div className="rounded-2xl bg-surface shadow-control short:flex">
        <Control label={t('map.reset')} disabled={!map} onClick={reset}><MapPinned aria-hidden className="size-5" /></Control>
        {fullscreen.supported && (
          <Control label={t(fullscreen.active ? 'map.exitFullscreen' : 'map.fullscreen')} onClick={fullscreen.toggle} className="max-sm:hidden">
            {fullscreen.active ? <Minimize aria-hidden className="size-5" /> : <Maximize aria-hidden className="size-5" />}
          </Control>
        )}
      </div>
    </div>
  );
}

function Control({ label, disabled, onClick, className, children }: { label: string; disabled?: boolean; onClick: () => void; className?: string; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={cx(square, className)}>
      {children}
    </button>
  );
}

/** The look of the map, what it shows, and what its signs mean. */
function MapLook() {
  const { t } = useTranslation();
  const { formatNumber } = useUi();
  const { map, mode, setMode, look, setLook } = useMap();
  const short = useMedia(SHORT);
  if (!look || !setLook) return null;
  return (
    <DialogTrigger>
      <Button aria-label={t('look.button')} isDisabled={!map} className={cx(square, 'bg-surface shadow-control data-focus-visible:focus-ring')}>
        <Layers aria-hidden className="size-5" />
      </Button>
      <Popover
        // In full screen, the browser only draws what is inside the full screen element.
        placement={short ? 'bottom end' : 'start top'} UNSTABLE_portalContainer={document.fullscreenElement ?? undefined}
        className="w-[min(21rem,calc(100vw-5rem))] short:w-[min(21rem,calc(100vw-1.5rem))] overflow-auto rounded-3xl bg-surface shadow-float"
      >
        <Dialog aria-label={t('look.button')} className="grid gap-4 p-4 outline-none">
          <MapStyleField name="map-look" />
          <div className="grid">
            <Tick label={t('map.labels')} checked={look.names} onChange={(names) => setLook({ ...look, names })} />
            <Tick label={t('look.relief')} checked={mode === '3d'} onChange={(on) => setMode(on ? '3d' : 'plan')} />
          </div>
          <section aria-labelledby="legend-title" className="border-t border-line-subtle pt-3">
            <h2 id="legend-title" className="mb-2 font-bold">{t('legend.button')}</h2>
            <ul className="grid gap-2.5 text-sm">
              <li className="flex items-center gap-2.5"><Sign className="bg-[#5a2a91] text-white"><Check className="size-4" strokeWidth={3.5} /></Sign>{t('legend.verified')}</li>
              <li className="flex items-center gap-2.5"><Sign className="border-2 border-[#8c2f3f] bg-white text-[#8c2f3f]"><UtensilsCrossed className="size-3.5" /></Sign>{t('legend.listed')}</li>
              <li className="flex items-center gap-2.5"><Sign className="bg-[#fcb316] text-[#3a1657]"><Star className="size-4 fill-current" /></Sign>{t('legend.match')}</li>
              <li className="flex items-center gap-2.5"><Sign className="border-2 border-brand-500 bg-fill text-xs font-bold text-on-fill">{formatNumber(3)}</Sign>{t('legend.group')}</li>
            </ul>
          </section>
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}

/** A sign of the map, as drawn there. The text beside it says what it means. */
function Sign({ className, children }: { className: string; children: ReactNode }) {
  return <span aria-hidden className={cx('grid size-7 shrink-0 place-items-center rounded-full', className)}>{children}</span>;
}

function Tick({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-5 accent-accent" />
      {label}
    </label>
  );
}
