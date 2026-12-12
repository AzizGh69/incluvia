import { useState, type ReactNode, type RefObject } from 'react';
import { useMap } from '../map/MapContext';
import { showAllTunisia } from '../map/tunisia';
import { Icon } from './Icon';
import { useFullscreen } from './useFullscreen';

/** Zoom, full screen, place names and back to all of Tunisia, down the start side of the map. */
export function MapControls({ fullscreenTarget }: { fullscreenTarget: RefObject<HTMLElement | null> }) {
  const { map, setMode } = useMap();
  const fullscreen = useFullscreen(fullscreenTarget);
  const [labels, setLabels] = useState(true);

  const toggleLabels = () => {
    if (!map) return;
    map.setLayoutProperty('labels', 'visibility', labels ? 'none' : 'visible');
    setLabels(!labels);
  };
  const reset = () => {
    if (!map) return;
    setMode('plan', false);
    showAllTunisia(map);
  };

  return (
    <div className="absolute start-[14px] top-[88px] z-1 grid gap-[7px]">
      <ControlButton label="Zoom avant" disabled={!map} onClick={() => map?.zoomIn()}>
        <Icon name="plus" />
      </ControlButton>
      <ControlButton label="Zoom arrière" disabled={!map} onClick={() => map?.zoomOut()}>
        <Icon name="minus" />
      </ControlButton>
      {fullscreen.supported && (
        <ControlButton label={fullscreen.active ? 'Quitter le plein écran' : 'Plein écran'} onClick={fullscreen.toggle}>
          <Icon name="fullscreen" />
        </ControlButton>
      )}
      <ControlButton label="Noms des lieux" pressed={labels} disabled={!map} onClick={toggleLabels}>
        <Icon name="layers" />
      </ControlButton>
      <ControlButton label="Voir toute la Tunisie" disabled={!map} onClick={reset}>
        <Icon name="home" />
      </ControlButton>
    </div>
  );
}

interface ControlButtonProps {
  label: string;
  /** For on/off buttons only: drawn greyed out when off. */
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function ControlButton({ label, pressed, disabled, onClick, children }: ControlButtonProps) {
  return (
    <button
      type="button" aria-label={label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}
      className="grid size-11 cursor-pointer place-items-center rounded-lg bg-white text-brand-teal shadow-control hover:bg-brand-mist disabled:cursor-default aria-[pressed=false]:bg-brand-off aria-[pressed=false]:text-slate-500"
    >
      {children}
    </button>
  );
}
