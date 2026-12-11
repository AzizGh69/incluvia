import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';
import { createTunisiaMap, showAllTunisia } from './map';
import { MapViews, type Mode } from './views';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const onClick = (id: string, run: () => void) => $(id).addEventListener('click', run);

const map = createTunisiaMap($('map'));
const modeButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-mode]')];

const views = new MapViews(map, () => {
  modeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === views.mode)));
  $('flight-hud').hidden = views.mode !== 'flight';
  $('rotate').setAttribute('aria-pressed', String(views.rotating));
});

map.once('load', () => {
  modeButtons.forEach((b) => b.addEventListener('click', () => views.setMode(b.dataset.mode as Mode)));
  onClick('flight-exit', () => views.setMode('3d'));
  onClick('rotate', () => views.setRotating(!views.rotating));
  onClick('labels', () => {
    const show = map.getLayoutProperty('labels', 'visibility') === 'none';
    map.setLayoutProperty('labels', 'visibility', show ? 'visible' : 'none');
    $('labels').setAttribute('aria-pressed', String(show));
  });
  onClick('reset', () => {
    views.setMode('plan', false);
    showAllTunisia(map);
  });
});

onClick('zoom-in', () => map.zoomIn());
onClick('zoom-out', () => map.zoomOut());
onClick('fullscreen', () => {
  void (document.fullscreenElement ? document.exitFullscreen() : $('app').requestFullscreen());
});

function bindPanel(buttonId: string, panelId: string): void {
  onClick(buttonId, () => {
    const open = $(panelId).hidden;
    $(panelId).hidden = !open;
    $(buttonId).setAttribute('aria-expanded', String(open));
  });
}
bindPanel('legend-toggle', 'legend-panel');
bindPanel('chat-toggle', 'chat-panel');

// Hide the loading screen once the first tiles are drawn, or after 10 s on a slow connection.
const reveal = () => { $('boot').hidden = true; };
map.once('idle', reveal);
setTimeout(reveal, 10000);
