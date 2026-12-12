import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { LanguageProvider } from '@dauphine-ey/i18n';
import type { ReviewInput } from '../api';
import { ApiError } from '../api/types';
import { AuthProvider, useAuth } from '../auth/AuthContext';
import { readDraft } from '../auth/drafts';
import { loadToken, saveToken } from '../auth/session';
import { i18n } from '../i18n';
import { ReviewsSection } from './ReviewsSection';

/*
 * What the review form says for each error code of the contract (POST /api/establishments/{id}/reviews),
 * whichever API answers. The route is replaced here; the rest of the fake API stays.
 */
const answer = vi.hoisted(() => ({ error: null as unknown }));
vi.mock('../api', async (original) => ({
  ...(await original<typeof import('../api')>()),
  postReview: async (_token: string, _placeId: string, _review: ReviewInput) => { throw answer.error; },
}));

const PLACE = '20000000-0000-4000-8000-100000000001';
const COMMENT = 'Rampe à l’entrée, mais toilettes étroites.';
const fail = (status: number, code: string, fields: string[] = []) =>
  new ApiError(status, { code, message: 'English, never shown', fields: fields.map((field) => ({ field, message: 'x' })) });

function Account() {
  const { account } = useAuth();
  return <p data-testid="account">{account?.display_name ?? 'nobody'}</p>;
}

// One visitor account for every test: the fake API limits sign-ups per minute, like the real one.
let visitorToken = '';
beforeAll(async () => {
  const { signUp } = await vi.importActual<typeof import('../api')>('../api');
  const visitor = await signUp({
    email: 'visiteur-erreurs@example.tn', password: 'un-long-mot-de-passe', display_name: 'Visiteur', role: 'user', language: 'fr',
  });
  visitorToken = visitor.access_token;
});

async function openFormAndSend(error: unknown) {
  answer.error = error;
  saveToken(visitorToken);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LanguageProvider i18n={i18n}>
        <AuthProvider>
          <MemoryRouter>
            <Account />
            <ReviewsSection placeId={PLACE} reviewCount={0} averageStars={null} />
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>,
  );
  // The saved session is checked (GET /auth/me), then "Écrire un avis" opens the form.
  fireEvent.click(await waitFor(() => {
    const button = document.getElementById('write-review-button');
    if (!button) throw new Error('not yet');
    return button;
  }, { timeout: 3000 }));
  fireEvent.click(document.querySelectorAll<HTMLInputElement>('#review-stars input[type="radio"]')[3]);
  const comment = document.getElementById('review-comment') as HTMLTextAreaElement;
  fireEvent.change(comment, { target: { value: COMMENT } });
  fireEvent.submit(comment.form!);
  return comment;
}

const alertText = () => document.querySelector('form [role="alert"]')?.textContent ?? '';
const saysSomething = () => waitFor(() => expect(alertText()).not.toBe(''));
const keptEverything = (comment: HTMLTextAreaElement) => {
  expect(comment.value).toBe(COMMENT);
  expect(document.querySelectorAll<HTMLInputElement>('#review-stars input[type="radio"]')[3].checked).toBe(true);
};

describe('review form: every error code of the contract', () => {
  beforeEach(() => i18n.changeLanguage('fr'));
  afterEach(() => { cleanup(); saveToken(null); });

  it.each([
    ['403 forbidden', fail(403, 'forbidden'), 'Seuls les comptes visiteurs peuvent publier un avis.'],
    ['404 not_found', fail(404, 'not_found'), 'Ce lieu ou cet avis n’existe plus.'],
    ['422 bad_words', fail(422, 'bad_words', ['comment']), 'Votre avis n’est pas publié : le commentaire doit être modifié.'],
    ['422 invalid_input', fail(422, 'invalid_input', ['stars']), 'Votre avis n’est pas envoyé.'],
    ['429 too_many_requests', fail(429, 'too_many_requests'), 'Vous avez envoyé beaucoup d’avis.'],
    ['501 not_built', fail(501, 'not_built'), 'Cette fonction n’est pas encore prête sur le serveur.'],
    ['503 images_unavailable', fail(503, 'images_unavailable'), 'image'],
    ['503 from the server', fail(503, 'service_unavailable'), 'Le serveur a un problème en ce moment.'],
    ['no connection', fail(0, 'network_error'), 'Connexion impossible.'],
  ])('%s: a clear text, and the stars and comment stay', async (_name, error, text) => {
    const comment = await openFormAndSend(error);
    await saysSomething();
    expect(alertText()).toContain(text);
    expect(alertText()).not.toContain('English');
    keptEverything(comment);
  });

  it('413 file_too_large: the image field says why', async () => {
    const comment = await openFormAndSend(fail(413, 'file_too_large'));
    await waitFor(() => expect(document.getElementById('review-image-error')?.textContent).toContain('10'));
    keptEverything(comment);
  });

  it('401 not_logged_in (token expired or refused): logs out at once, keeps the open form, and offers to log in again with the review kept', async () => {
    const comment = await openFormAndSend(fail(401, 'not_logged_in'));
    await saysSomething();
    expect(alertText()).toContain('Votre session a expiré. Votre avis est gardé : connectez-vous, puis publiez-le.');
    // The session is over: the token is forgotten, and no account is shown any more.
    await waitFor(() => expect(document.querySelector('[data-testid="account"]')?.textContent).toBe('nobody'));
    expect(loadToken()).toBeNull();
    keptEverything(comment);

    const logIn = document.querySelector<HTMLAnchorElement>('form [role="alert"] a')!;
    expect(logIn.getAttribute('href')).toContain('/login');
    fireEvent.click(logIn);
    expect(readDraft<ReviewInput>(`review:${PLACE}`)).toMatchObject({ stars: 4, comment: COMMENT });
  });
});
