import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import type { Map } from 'maplibre-gl';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { i18n } from '../i18n';
import { MapContext } from '../map/MapContext';
import { PlaceList } from './PlaceList';
import { PlacesProvider } from './PlacesContext';
import { useView } from './useView';

// The list only asks the map which area it shows: here, all of Tunisia.
const map = { getBounds: () => ({ contains: () => true }), on: () => {}, off: () => {} } as unknown as Map;

let location = '';
function Address() {
  const { pathname, search } = useLocation();
  location = pathname + search;
  return null;
}

function Home() {
  const [view, setView] = useView();
  return (
    <>
      <button type="button" aria-pressed={view === 'list'} onClick={() => setView(view === 'list' ? 'map' : 'list')}>Liste</button>
      {view === 'list' ? <PlaceList /> : <p>Carte</p>}
    </>
  );
}

/** Stands for the establishment page and its way back (or the browser's back button). */
function Page() {
  const navigate = useNavigate();
  return <button type="button" onClick={() => void navigate(-1)}>Retour</button>;
}

function renderAt(entry: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LanguageProvider i18n={i18n}>
        <MemoryRouter initialEntries={[entry]}>
          <MapContext value={{ map, mode: 'plan', setMode: () => {} }}>
            <PlacesProvider>
              <Address />
              <Routes>
                <Route index element={<Home />} />
                <Route path="place/:id" element={<Page />} />
              </Routes>
            </PlacesProvider>
          </MapContext>
        </MemoryRouter>
      </LanguageProvider>
    </QueryClientProvider>,
  );
}

describe('list view in the address', () => {
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it('opens the list from a direct link to /?view=list', async () => {
    renderAt('/?view=list');
    expect(await screen.findByRole('link', { name: 'Pharmacie Exemple 3' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Liste' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('is open beside the map on a large screen, and closing it is kept in the address', async () => {
    renderAt('/');
    expect(await screen.findByRole('link', { name: 'Café Exemple 1' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Liste' }));
    expect(location).toBe('/?view=map');
    expect(screen.getByText('Carte')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Liste' }));
    expect(location).toBe('/');
  });

  it('starts on the map on a small screen, and keeps the switch and the address in step', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList);
    renderAt('/');
    expect(screen.getByText('Carte')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Liste' }));
    expect(location).toBe('/?view=list');
    expect(await screen.findByRole('link', { name: 'Café Exemple 1' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Liste' }));
    expect(location).toBe('/');
  });

  it('comes back from a place to the list, at the same scroll position, with the focus on that place', async () => {
    renderAt('/?view=list');
    const link = await screen.findByRole('link', { name: 'Musée Exemple 4' });
    const list = link.closest('section')!;
    list.scrollTop = 240;
    fireEvent.click(link);
    expect(location).toMatch(/^\/place\//);

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Retour' })); });
    expect(location).toBe('/?view=list');
    const again = await screen.findByRole('link', { name: 'Musée Exemple 4' });
    await waitFor(() => expect(document.activeElement).toBe(again));
    expect(again.closest('section')!.scrollTop).toBe(240);
  });
});
