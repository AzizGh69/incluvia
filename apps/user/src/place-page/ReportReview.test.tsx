import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { api, signUp } from '../api';
import { ApiError, type Review } from '../api/types';
import { AuthProvider } from '../auth/AuthContext';
import { forgetDrafts, readDraft } from '../auth/drafts';
import { saveToken } from '../auth/session';
import { i18n } from '../i18n';
import { ReportReview } from './ReportReview';

const review: Review = { id: 'r1', author_name: 'Amal', stars: 1, comment: 'x', image_url: null, created_at: '2026-12-11T14:30:00Z' };
const Address = () => { const { pathname, search } = useLocation(); return <output>{pathname + search}</output>; };

function open(path = '/place/p1') {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LanguageProvider i18n={i18n}>
        <AuthProvider>
          <MemoryRouter initialEntries={[path]}>
            <Routes><Route path="/place/:id" element={<ReportReview placeId="p1" review={review} />} /></Routes>
            <Address />
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>,
  );
}

async function logInAs(role: 'user' | 'business') {
  const session = await signUp({
    email: `${crypto.randomUUID()}@example.tn`, password: 'un-long-mot-de-passe', display_name: 'Nour', role, language: 'fr',
  });
  saveToken(session.access_token);
}

const slow = { timeout: 4000 };
/** The form, opened as after a login. */
async function openForm() {
  open('/place/p1#report-r1');
  return await screen.findByRole('textbox', {}, slow) as HTMLTextAreaElement;
}
const send = (field: HTMLTextAreaElement, reason: string) => {
  fireEvent.change(field, { target: { value: reason } });
  fireEvent.submit(field.form!);
};

describe('report a review', () => {
  beforeEach(() => i18n.changeLanguage('fr'));
  afterEach(() => { cleanup(); saveToken(null); forgetDrafts(); vi.restoreAllMocks(); });

  it('leads to the login page without an account, and back to the same review', () => {
    open();
    fireEvent.click(screen.getByRole('link', { name: 'Signaler l’avis de Amal' }));
    expect(screen.getByRole('status').textContent).toBe('/login?next=%2Fplace%2Fp1%23report-r1');
  });

  it('opens the form after the login, asks for a reason, then thanks', async () => {
    await logInAs('user');
    const field = await openForm();
    expect(document.activeElement).toBe(field);
    fireEvent.submit(field.form!);
    expect(await screen.findByText('Expliquez le problème en quelques mots.')).toBeTruthy();
    send(field, 'Donne le nom d’un employé.');
    const thanks = await screen.findByText(/Votre signalement est envoyé/, {}, slow);
    await waitFor(() => expect(document.activeElement).toBe(thanks));
  });

  it('says that a business account cannot report', async () => {
    await logInAs('business');
    send(await openForm(), 'x');
    expect(await screen.findByText(/Seuls les comptes visiteurs peuvent signaler un avis/, {}, slow)).toBeTruthy();
  });

  it('keeps the reason when the session has expired', async () => {
    await logInAs('user');
    vi.spyOn(api, 'reportReview').mockRejectedValue(new ApiError(401, { code: 'not_logged_in', message: '', fields: [] }));
    send(await openForm(), 'À garder');
    fireEvent.click(await screen.findByRole('link', { name: 'Se connecter' }, slow));
    expect(readDraft('report:r1')).toBe('À garder');
  });
});
