import * as maplibregl from 'maplibre-gl';

export type Mode = 'plan' | '3d' | 'flight';

const FLIGHT_KEYS = new Set(['z', 'w', 's', 'q', 'a', 'd', 'e', 'r', 'f', 't', 'g', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);

/** The three ways to look at the map: flat, tilted with relief, and a free keyboard flight. */
export class MapViews {
  mode: Mode = 'plan';
  rotating = false;
  private keys = new Set<string>();
  private frame = 0;

  constructor(private readonly map: maplibregl.Map, private readonly onChange: () => void) {
    const stop = () => this.setRotating(false);
    map.on('mousedown', stop);
    map.on('touchstart', stop);
    map.on('moveend', () => { if (this.rotating) this.rotateStep(); });
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => this.keys.clear());
  }

  setMode(mode: Mode, move = true): void {
    if (mode === this.mode) return;
    const map = this.map;
    this.mode = mode;
    this.rotating = false;
    this.keys.clear();
    map.stop();

    if (mode === 'plan') {
      map.setTerrain(null);
    } else {
      map.setTerrain({ source: 'relief', exaggeration: 1.2 });
      map.setSky({
        'sky-color': '#7fb4e0', 'horizon-color': '#dbe9f4', 'fog-color': '#eef3f7',
        'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.4,
      });
    }

    if (mode === 'flight') {
      map.keyboard.disable();
      map.setMaxPitch(85);
    } else {
      map.keyboard.enable();
      map.setMaxPitch(60);
    }

    if (move) {
      if (mode === 'plan') map.easeTo({ pitch: 0, bearing: 0, duration: 700 });
      else if (mode === '3d') map.easeTo({ pitch: 60, bearing: -20, duration: 1200 });
      else map.easeTo({ pitch: 72, zoom: Math.max(map.getZoom(), 12), duration: 1500 });
    }
    this.onChange();
  }

  setRotating(on: boolean): void {
    if (on === this.rotating) return;
    this.rotating = on;
    if (on) this.rotateStep();
    else this.map.stop();
    this.onChange();
  }

  private rotateStep(): void {
    this.map.rotateTo(this.map.getBearing() + 45, { duration: 6000, easing: (t) => t });
  }

  /** Z/W, Q, S, D or arrows to move, A/E to turn, R/F for altitude, T/G to tilt. */
  private onKey(e: KeyboardEvent, down: boolean): void {
    const key = e.key.toLowerCase();
    if (!down) { this.keys.delete(key); return; }
    if (this.mode !== 'flight' || e.ctrlKey || e.metaKey || e.altKey || !FLIGHT_KEYS.has(key)) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    this.setRotating(false);
    this.keys.add(key);
    if (!this.frame) this.frame = requestAnimationFrame(() => this.tick());
  }

  private tick(): void {
    if (!this.keys.size || this.mode !== 'flight') { this.frame = 0; return; }
    const { map, keys } = this;
    const any = (...names: string[]) => names.some((n) => keys.has(n));
    const speed = 9;
    const dx = (any('d', 'arrowright') ? speed : 0) - (any('q', 'arrowleft') ? speed : 0);
    const dy = (any('s', 'arrowdown') ? speed : 0) - (any('z', 'w', 'arrowup') ? speed : 0);
    const turn = (any('e') ? 1.2 : 0) - (any('a') ? 1.2 : 0);
    const climb = (any('f') ? 0.02 : 0) - (any('r') ? 0.02 : 0);
    const tilt = (any('t') ? 0.8 : 0) - (any('g') ? 0.8 : 0);
    map.jumpTo({
      center: map.unproject(map.project(map.getCenter()).add(new maplibregl.Point(dx, dy))),
      bearing: map.getBearing() + turn,
      zoom: map.getZoom() + climb,
      pitch: Math.max(0, Math.min(85, map.getPitch() + tilt)),
    });
    this.frame = requestAnimationFrame(() => this.tick());
  }
}
