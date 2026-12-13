import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import type { Map } from 'maplibre-gl';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { signUp } from '../api';
import { AuthProvider } from '../auth/AuthContext';
import { saveToken } from '../auth/session';
import { ChatBubble } from '../components/ChatBubble';
import { i18n } from '../i18n';
import { MapContext } from '../map/MapContext';
import { PlacesProvider } from '../places/PlacesContext';

// A map that records how the assistant's actions moved it.
const moves: string[] = [];
const map = {
  getBounds: () => ({ contains: () => true }), on: () => {}, off: () => {}, getZoom: () => 6,
  getContainer: () => document.body,
  fitBounds: () => moves.push('fit'), easeTo: () => moves.push('ease'),
} as unknown as Map;

/** Writing to the assistant needs an account: the tests that write log in first. */
async function renderChat({ loggedIn = true, phone = true } = {}) {
  // On a phone a button opens the assistant; on a large screen it is a bar, always there.
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ matches: !phone, media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList);
  if (loggedIn) saveToken((await signUp({ email: `${crypto.randomUUID()}@example.com`, password: 'motdepasse', display_name: 'Test', role: 'user', language: 'fr' })).access_token);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LanguageProvider i18n={i18n}>
        <AuthProvider><MemoryRouter>
          <MapContext value={{ map, mode: 'plan', setMode: () => {} }}>
            <PlacesProvider>
              <ChatBubble />
            </PlacesProvider>
          </MapContext>
        </MemoryRouter></AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>,
  );
  if (phone) fireEvent.click(screen.getByRole('button', { name: 'Assistant' }));
}

/** Sends a message and waits for the fake API's answer (it waits 500 ms). */
async function ask(text: string) {
  const before = screen.getByRole('log').querySelectorAll(':scope ol > li').length;
  fireEvent.change(screen.getByRole('textbox', { name: 'Votre message' }), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: /Envoyer/ }));
  await waitFor(() => expect(screen.getByRole('log').querySelectorAll(':scope ol > li').length).toBe(before + 2), { timeout: 3000 });
  const answers = screen.getByRole('log').querySelectorAll<HTMLElement>(':scope ol > li');
  return answers[answers.length - 1]!;
}

beforeEach(async () => {
  await i18n.changeLanguage('fr');
  localStorage.clear();
  sessionStorage.clear();
  moves.length = 0;
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('the assistant panel', () => {
  it('opens with the focus in the message field, and closes with Escape back on the bubble', async () => {
    await renderChat();
    const field = screen.getByRole('textbox', { name: 'Votre message' });
    expect(document.activeElement).toBe(field);
    fireEvent.keyDown(field, { key: 'Escape' });
    const bubble = screen.getByRole('button', { name: 'Assistant' });
    expect(bubble.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(bubble);
  });

  it('is a bar on a large screen: it unfolds for an answer, with the places beside the map, and can move to the side', async () => {
    await renderChat({ phone: false });
    expect(screen.queryByRole('button', { name: 'Assistant' })).toBeNull();
    expect(screen.queryByRole('log')).toBeNull(); // Folded.
    fireEvent.change(screen.getByRole('textbox', { name: 'Votre message' }), { target: { value: 'Je cherche un restaurant pour fauteuil roulant à Tunis' } });
    fireEvent.click(screen.getByRole('button', { name: /Envoyer/ }));
    const beside = await screen.findByRole('complementary', { name: 'Lieux proposés' }, { timeout: 3000 });
    expect(screen.getByRole('log')).toBeTruthy();
    expect(within(beside).getAllByRole('link').length).toBeGreaterThan(0);
    fireEvent.click(within(beside).getByRole('button', { name: i18n.t('assistant.places.close') }));
    expect(screen.queryByRole('complementary', { name: 'Lieux proposés' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: i18n.t('assistant.toSide') }));
    expect(screen.getByRole('button', { name: i18n.t('assistant.toBottom') })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: i18n.t('assistant.toBottom') }));
  });

  it('asks to log in before a written message, keeps the text, and leaves the ready questions free', async () => {
    await renderChat({ loggedIn: false });
    const field = screen.getByRole('textbox', { name: 'Votre message' }) as HTMLTextAreaElement;
    const prompt = () => screen.queryByText('Connectez-vous pour écrire à l’assistant.');
    expect(prompt()).toBeNull();
    fireEvent.change(field, { target: { value: 'Un café à Tunis' } });
    expect(prompt()).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Se connecter' }).getAttribute('href')).toBe('/login');
    fireEvent.click(screen.getByRole('button', { name: /Envoyer/ }));
    expect(field.value).toBe('Un café à Tunis');
    const log = screen.getByRole('log');
    expect(log.querySelectorAll(':scope ol > li').length).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Hôtels accessibles en fauteuil roulant' }));
    await waitFor(() => expect(log.querySelectorAll(':scope ol > li').length).toBe(2));
  });

  it('always shows the barriers of a recommended place, with the level of each need', async () => {
    await renderChat();
    const answer = await ask('Je cherche un restaurant pour fauteuil roulant à Tunis');
    const card = within(answer).getByRole('link', { name: 'Restaurant Exemple 2' }).closest('li')!;
    const barriers = within(card).getByRole('heading', { name: 'Obstacles relevés pendant l’audit' });
    expect(barriers).toBeTruthy();
    expect(card.textContent).toContain("Marches à l'entrée, sans rampe.");
    for (const need of ['Mobilité', 'Vue', 'Audition']) expect(within(card).getByText(new RegExp(`^${need} : `))).toBeTruthy();
    // The map moved, and the text under the answer says how.
    expect(moves).toContain('fit');
    expect(answer.textContent).toMatch(/La carte montre \d lieux? à Tunis/);
    expect(screen.getAllByRole('button', { name: 'Revenir à la carte normale' }).length).toBeGreaterThan(0);
  });

  it('shows each message in its own direction: Tunisian in Arabic letters right to left, Arabizi left to right', async () => {
    await renderChat();
    const derja = await ask('نحب قهوة هادية في تونس');
    expect(derja.querySelector('[lang="aeb-Arab"]')?.getAttribute('dir')).toBe('rtl');
    const arabizi = await ask('n7eb 9ahwa hedya fi tounes');
    expect(arabizi.querySelector('[lang="aeb-Latn"]')?.getAttribute('dir')).toBe('ltr');
    // The interface stays in French.
    expect(screen.getByRole('button', { name: /Envoyer/ })).toBeTruthy();
  });

  it('keeps the conversation of an account on the device, and erases it on request', async () => {
    await renderChat();
    await ask('Je cherche un café calme à Tunis');
    const saved = () => Object.keys(localStorage).filter((key) => key.startsWith('dauphine-ey.chat.'));
    expect(localStorage.getItem(saved()[0]!)).toContain('calme');
    cleanup();
    vi.restoreAllMocks();
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList);
    await renderChat({ loggedIn: false }); // The same session, after a reload.
    expect(await screen.findByText('Je cherche un café calme à Tunis')).toBeTruthy();
    fireEvent.click(screen.getByText('Effacer la conversation'));
    expect(screen.queryByText('Je cherche un café calme à Tunis')).toBeNull();
    expect(saved()).toEqual([]);
  });

  it('reads the answer aloud after a spoken question only', async () => {
    const speak = vi.fn();
    vi.stubGlobal('speechSynthesis', { speak, cancel: () => {}, getVoices: () => [] });
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
    vi.stubGlobal('MediaRecorder', class {
      state = 'inactive';
      mimeType = 'audio/webm';
      ondataavailable: ((event: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start() { this.state = 'recording'; }
      stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['x']) }); this.onstop?.(); }
    });
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => ({ getTracks: () => [] }) } });
    try {
      await renderChat();
      const field = screen.getByRole('textbox', { name: 'Votre message' }) as HTMLTextAreaElement;
      const say = async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Parler' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Arrêter l’enregistrement' }));
        await waitFor(() => expect(field.value).not.toBe(''), { timeout: 3000 });
      };
      await ask('Bonjour');
      expect(speak).not.toHaveBeenCalled();

      await say();
      const spoken = await ask(`${field.value} !`); // Corrected, and still a spoken question.
      await waitFor(() => expect(speak).toHaveBeenCalledTimes(1));
      expect(spoken.textContent).toContain(speak.mock.calls[0]![0].text);

      await say();
      fireEvent.change(field, { target: { value: '' } }); // Given up, then written.
      await ask('Bonjour');
      expect(speak).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(navigator, 'mediaDevices');
    }
  }, 15_000);

  it('says why the voice buttons are missing when the browser cannot read aloud or record', async () => {
    await renderChat(); // jsdom has neither speechSynthesis nor MediaRecorder.
    expect((screen.getByRole('switch', { name: /Lire les réponses/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/La lecture à voix haute n’est pas possible/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Parler' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/ne permet pas d’enregistrer la voix/)).toBeTruthy();
  });
});
