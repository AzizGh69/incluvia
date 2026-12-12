import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { ApiError } from '../api/types';
import { i18n } from '../i18n';
import { AuthProvider, useAuth } from './AuthContext';
import { loadToken, saveToken } from './session';

/* GET /api/auth/me is replaced: each call takes the next answer of the list. */
const answers = vi.hoisted(() => ({ list: [] as unknown[] }));
vi.mock('../api', async (original) => ({
  ...(await original<typeof import('../api')>()),
  getMe: async () => {
    const next = answers.list.shift();
    if (next instanceof Error) throw next;
    return next;
  },
}));

const network = () => new ApiError(0, { code: 'network_error', message: 'x', fields: [] });
const refused = () => new ApiError(401, { code: 'not_logged_in', message: 'x', fields: [] });
const visitor = { id: 'a', email: 'v@example.tn', display_name: 'Visiteur', role: 'user', language: 'fr' };

function Shown() {
  const { account } = useAuth();
  return <p data-testid="account">{account?.display_name ?? 'nobody'}</p>;
}
const shown = () => document.querySelector('[data-testid="account"]')?.textContent;
const renderAuth = () => render(<LanguageProvider i18n={i18n}><AuthProvider><Shown /></AuthProvider></LanguageProvider>);

describe('saved session after a reload', () => {
  afterEach(() => { cleanup(); saveToken(null); vi.useRealTimers(); });

  it('keeps the token while the server cannot be reached, and checks it again once it answers', async () => {
    vi.useFakeTimers();
    saveToken('saved-token');
    answers.list = [network(), network(), visitor];
    renderAuth();
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    expect(shown()).toBe('nobody');
    expect(loadToken()).toBe('saved-token');
    // Then again after 2 s (still unreachable), and after 4 more seconds (the server answers).
    await act(async () => { await vi.advanceTimersByTimeAsync(2_000); });
    expect(shown()).toBe('nobody');
    await act(async () => { await vi.advanceTimersByTimeAsync(4_000); });
    expect(shown()).toBe('Visiteur');
  });

  it('forgets a token that the API refuses (401)', async () => {
    saveToken('expired-token');
    answers.list = [refused()];
    renderAuth();
    await act(async () => { await Promise.resolve(); });
    expect(loadToken()).toBeNull();
    expect(shown()).toBe('nobody');
  });
});
