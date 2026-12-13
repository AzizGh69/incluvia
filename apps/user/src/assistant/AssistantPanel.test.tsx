import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import type { Map } from 'maplibre-gl';
import { LanguageProvider } from '@dauphine-ey/i18n';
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

function renderChat() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LanguageProvider i18n={i18n}>
        <MemoryRouter>
          <MapContext value={{ map, mode: 'plan', setMode: () => {} }}>
            <PlacesProvider initialNeed={() => 'overall'}>
              <ChatBubble />
            </PlacesProvider>
          </MapContext>
        </MemoryRouter>
      </LanguageProvider>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Assistant' }));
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
afterEach(cleanup);

describe('the assistant panel', () => {
  it('opens with the focus in the message field, and closes with Escape back on the bubble', () => {
    renderChat();
    const field = screen.getByRole('textbox', { name: 'Votre message' });
    expect(document.activeElement).toBe(field);
    fireEvent.keyDown(field, { key: 'Escape' });
    const bubble = screen.getByRole('button', { name: 'Assistant' });
    expect(bubble.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(bubble);
  });

  it('always shows the barriers of a recommended place, with its four scores', async () => {
    renderChat();
    const answer = await ask('Je cherche un restaurant pour fauteuil roulant à Tunis');
    const card = within(answer).getByRole('link', { name: 'Restaurant Exemple 2' }).closest('li')!;
    const barriers = within(card).getByRole('heading', { name: 'Obstacles relevés pendant l’audit' });
    expect(barriers).toBeTruthy();
    expect(card.textContent).toContain("Marches à l'entrée, sans rampe.");
    expect(within(card).getAllByText(/sur 10/).length).toBeGreaterThanOrEqual(4);
    // The map moved, and the text under the answer says how.
    expect(moves).toContain('fit');
    expect(answer.textContent).toMatch(/La carte montre \d lieux? à Tunis/);
    expect(screen.getAllByRole('button', { name: 'Revenir à la carte normale' }).length).toBeGreaterThan(0);
  });

  it('shows each message in its own direction: Tunisian in Arabic letters right to left, Arabizi left to right', async () => {
    renderChat();
    const derja = await ask('نحب قهوة هادية في تونس');
    expect(derja.querySelector('[lang="aeb-Arab"]')?.getAttribute('dir')).toBe('rtl');
    const arabizi = await ask('n7eb 9ahwa hedya fi tounes');
    expect(arabizi.querySelector('[lang="aeb-Latn"]')?.getAttribute('dir')).toBe('ltr');
    // The interface stays in French.
    expect(screen.getByRole('button', { name: /Envoyer/ })).toBeTruthy();
  });

  it('keeps the conversation out of localStorage and sessionStorage', async () => {
    renderChat();
    await ask('Je cherche un café calme pour fauteuil roulant à Tunis');
    const saved = JSON.stringify({ ...localStorage, ...sessionStorage });
    expect(saved).not.toContain('calme');
    expect(saved).not.toContain('Café Exemple 1');
    expect(saved).not.toContain('mobility');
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
      renderChat();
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

  it('says why the voice buttons are missing when the browser cannot read aloud or record', () => {
    renderChat(); // jsdom has neither speechSynthesis nor MediaRecorder.
    expect((screen.getByRole('switch', { name: /Lire les réponses/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/La lecture à voix haute n’est pas possible/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Parler' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/ne permet pas d’enregistrer la voix/)).toBeTruthy();
  });
});
