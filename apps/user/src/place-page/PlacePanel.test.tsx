import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { PreparedQuestions } from '../assistant/PreparedQuestions';
import { ProfileAnswer } from '../assistant/ProfileAnswer';
import type { ProfileTopic } from '../assistant/profileFacts';
import type { PlaceDetails } from '../data/places';
import { AuthProvider } from '../auth/AuthContext';
import sampleListed from '../data/sample-listed.json';
import { establishmentQuery, establishmentsQuery } from '../data/queries';
import { i18n } from '../i18n';
import { MapContext } from '../map/MapContext';
import { PlaceList } from '../places/PlaceList';
import { PlacesProvider } from '../places/PlacesContext';
import { PlacePanel } from './PlacePanel';
import { useState } from 'react';

function Assistant() {
  const [asked, setAsked] = useState<{ place: PlaceDetails; topic: ProfileTopic } | null>(null);
  return (
    <aside>
      <PreparedQuestions onAsk={(place, topic) => setAsked({ place, topic })} onAskLocal={() => {}} />
      {asked && <ProfileAnswer {...asked} />}
    </aside>
  );
}

/** The panel opened from a link, with the real hooks and the fake API. */
async function open(id?: string) {
  const client = new QueryClient();
  const [first] = await client.fetchQuery(establishmentsQuery());
  const place = await client.fetchQuery(establishmentQuery(id ?? first!.id));
  render(
    <QueryClientProvider client={client}>
      <LanguageProvider i18n={i18n}>
        <MemoryRouter initialEntries={[`/place/${place.id}`]}>
          <AuthProvider>
            <MapContext value={{ map: null, mode: 'plan', setMode: () => {} }}>
              <PlacesProvider>
                <Routes>
                  <Route index element={<PlaceList />} />
                  <Route path="place/:id" element={<><PlacePanel /><Assistant /></>} />
                </Routes>
              </PlacesProvider>
            </MapContext>
          </AuthProvider>
        </MemoryRouter>
      </LanguageProvider>
    </QueryClientProvider>,
  );
  return place;
}

describe('the panel of a place', () => {
  afterEach(cleanup);

  it('starts with a summary whose name has the focus, then shows the full profile, and closes with Escape', async () => {
    const place = await open();
    const title = await screen.findByRole('heading', { level: 2, name: place.name });
    expect(document.activeElement).toBe(title);
    expect(screen.queryByRole('region', { name: 'The business' })).toBeNull(); // Only its summary.

    fireEvent.click(screen.getAllByRole('button', { name: 'See full profile' }).at(-1)!);
    // Each part says where it comes from.
    const business = screen.getByRole('region', { name: 'The business' });
    expect(within(business).getByText('From the business')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Accessibility' })).getByText('Verified on site')).toBeTruthy();

    fireEvent.keyDown(title, { key: 'Escape' });
    expect(screen.queryByRole('heading', { level: 2, name: place.name })).toBeNull();
  });

  it('never shows a place that only its business listed as verified, nor as not accessible', async () => {
    await open(sampleListed[0]!.id);
    expect((await screen.findAllByText('Listed')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Verified')).toBeNull();
    expect(screen.queryByText('Hard to access')).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: 'See full profile' }).at(-1)!);
    expect(within(screen.getByRole('region', { name: 'Accessibility' })).getByText('From the business')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /write a review/i })).toBeNull();
  });

  it('answers a question about the place from its own profile, without the AI', async () => {
    const place = await open();
    fireEvent.click(await screen.findByRole('button', { name: 'Is it suitable for a wheelchair user?' }));
    const answer = within(screen.getByRole('complementary'));
    expect(answer.getByText(new RegExp(`profile of ${place.name} says for: Mobility`))).toBeTruthy();
    for (const finding of place.criteria.filter((c) => c.needs.includes('mobility') && c.note)) {
      expect(answer.getAllByText(finding.note!).length).toBeGreaterThan(0);
    }
    expect(answer.getByText(/The profile says nothing more/)).toBeTruthy();
  });
});
