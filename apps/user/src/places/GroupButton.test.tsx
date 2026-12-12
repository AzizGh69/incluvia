import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import type { Map } from 'maplibre-gl';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { i18n } from '../i18n';
import { MapContext } from '../map/MapContext';
import { GroupButton, type Item } from './PlaceMarkers';
import { PlacesProvider } from './PlacesContext';

const easeTo = vi.fn();
const map = { getMaxZoom: () => 18, easeTo, getBounds: () => ({ getWest: () => 7, getSouth: () => 30, getEast: () => 12, getNorth: () => 38 }), on: () => {}, off: () => {} } as unknown as Map;
const ids = ['20000000-0000-4000-8000-100000000001', '20000000-0000-4000-8000-100000000002', '20000000-0000-4000-8000-100000000003'];

function renderGroup(expansionZoom: number) {
  const group: Extract<Item, { kind: 'group' }> = { kind: 'group', key: 'group-1', clusterId: 1, ids, lngLat: [10.18, 36.8], expansionZoom };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LanguageProvider i18n={i18n}>
        <MemoryRouter>
          <MapContext value={{ map, mode: 'plan', setMode: () => {} }}>
            <PlacesProvider initialNeed={() => 'overall'}>
              <GroupButton map={map} group={group} />
            </PlacesProvider>
          </MapContext>
        </MemoryRouter>
      </LanguageProvider>
    </QueryClientProvider>,
  );
}

describe('group of nearby places', () => {
  beforeEach(() => i18n.changeLanguage('fr'));
  afterEach(() => { cleanup(); easeTo.mockClear(); });

  it('is a button named with its number of places, which zooms in until they separate', () => {
    renderGroup(15);
    const button = screen.getByRole('button', { name: '3 lieux, zoomer' });
    expect(button.textContent).toBe('3');
    fireEvent.click(button);
    expect(easeTo).toHaveBeenCalledWith({ center: [10.18, 36.8], zoom: 15 });
  });

  it('lists its places when even the closest zoom cannot separate them', async () => {
    renderGroup(19);
    const button = screen.getByRole('button', { name: '3 lieux au même endroit, voir la liste' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(button);
    expect(easeTo).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const list = await screen.findByRole('list', { name: 'Lieux de ce groupe' });
    await waitFor(() => expect([...list.querySelectorAll('a')].map((a) => a.textContent))
      .toEqual(['Café Exemple 1', 'Restaurant Exemple 2', 'Pharmacie Exemple 3']));
    fireEvent.keyDown(list, { key: 'Escape' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });
});
