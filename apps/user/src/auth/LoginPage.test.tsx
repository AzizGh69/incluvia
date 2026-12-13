import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { signUp } from '../api';
import { ComfortProvider } from '../comfort';
import { i18n } from '../i18n';
import { AuthProvider } from './AuthContext';
import { LoginPage } from './LoginPage';

const WRONG = {
  fr: 'Adresse email ou mot de passe incorrect. Vérifiez-les, puis réessayez.',
  ar: 'البريد الإلكتروني أو كلمة المرور غير صحيحة. تحقّق منهما، ثم أعد المحاولة.',
  en: 'Wrong email address or password. Check them, then try again.',
} as const;

function renderLogin() {
  render(
    <LanguageProvider i18n={i18n}>
      <ComfortProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/login']}>
            <LoginPage />
          </MemoryRouter>
        </AuthProvider>
      </ComfortProvider>
    </LanguageProvider>,
  );
}

async function logInWith(email: string, password: string) {
  fireEvent.change(document.getElementById('login-email')!, { target: { value: email } });
  fireEvent.change(document.getElementById('login-password')!, { target: { value: password } });
  fireEvent.submit(document.querySelector('form')!);
  // The fake API waits half a second, like a network.
  await waitFor(() => expect(document.querySelector('[role="alert"]')?.textContent).not.toBe(''), { timeout: 3000 });
  return document.querySelector('[role="alert"]')!.textContent;
}

describe('login page: wrong email or password (401 invalid_credentials)', () => {
  afterEach(cleanup);

  for (const language of ['fr', 'ar', 'en'] as const) {
    it(`says so in the interface language (${language}), for a wrong password`, async () => {
      const email = `amal-${language}@example.tn`;
      await signUp({ email, password: 'un-long-mot-de-passe', display_name: 'Amal', role: 'user', language });
      await i18n.changeLanguage(language);
      renderLogin();
      expect(await logInWith(email, 'pas-le-bon-mot')).toBe(WRONG[language]);
    });
  }

  it('says the same for an email without an account, so the form does not reveal who has one', async () => {
    await i18n.changeLanguage('fr');
    renderLogin();
    expect(await logInWith('personne@example.tn', 'un-long-mot-de-passe')).toBe(WRONG.fr);
  });
});

describe('login page: short logins of the online demo', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it('completes a name without @ only when the demo asks for it', async () => {
    await i18n.changeLanguage('fr');
    renderLogin();
    fireEvent.change(document.getElementById('login-email')!, { target: { value: 'user' } });
    fireEvent.change(document.getElementById('login-password')!, { target: { value: 'x' } });
    fireEvent.submit(document.querySelector('form')!);
    await waitFor(() => expect(document.getElementById('login-email')!.getAttribute('aria-invalid')).toBe('true'));
    cleanup();

    vi.stubEnv('VITE_SHORT_LOGINS', 'sample.example');
    renderLogin();
    // Sent to the server, which does not know this account here.
    expect(await logInWith('user', 'x')).toBe(WRONG.fr);
  });
});
