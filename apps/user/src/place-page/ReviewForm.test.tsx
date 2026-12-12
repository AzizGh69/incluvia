import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { signUp } from '../api';
import { AuthProvider } from '../auth/AuthContext';
import { saveToken } from '../auth/session';
import { i18n } from '../i18n';
import { ReviewForm } from './ReviewForm';

function renderForm() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LanguageProvider i18n={i18n}>
        <AuthProvider>
          <MemoryRouter>
            <ReviewForm placeId="place" onPosted={() => {}} onCancel={() => {}} />
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>,
  );
  return document.getElementById('review-image') as HTMLInputElement;
}

/** What a person does with the file picker: one file is chosen, then the input fires "change". */
function choose(input: HTMLInputElement, file: File) {
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  fireEvent.change(input);
}

/** The refused image's message: in an alert region, linked to the image button, which has the focus. */
async function expectAnnounced(input: HTMLInputElement, message: string) {
  const error = document.getElementById('review-image-error');
  // Intl puts no-break spaces in sizes such as "5 Mo": compare the words only.
  const words = (text?: string | null) => text?.replace(/\s+/g, ' ');
  expect(words(error?.textContent)).toBe(words(message));
  expect(error?.closest('[role="alert"]')).not.toBeNull();
  expect(input.getAttribute('aria-invalid')).toBe('true');
  expect(input.getAttribute('aria-describedby')?.split(' ')).toContain('review-image-error');
  await waitFor(() => expect(document.activeElement).toBe(input));
  // Emptied, so that the same file name can be chosen again.
  expect(input.value).toBe('');
  expect(document.querySelector('figure img')).toBeNull();
}

describe('review form: refused image', () => {
  beforeEach(() => i18n.changeLanguage('fr'));
  afterEach(cleanup);

  it('announces a file that is not a JPEG, PNG or WebP image and puts the focus back on the image button', async () => {
    const input = renderForm();
    choose(input, new File(['%PDF-1.7'], 'menu.pdf', { type: 'application/pdf' }));
    await expectAnnounced(input, 'Ce fichier n’est pas une image JPEG, PNG ou WebP. Choisissez une autre image.');
  });

  it('announces an image over 10 MB, with its size', async () => {
    const input = renderForm();
    const large = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    Object.defineProperty(large, 'size', { value: 11.2 * 1024 * 1024 });
    choose(input, large);
    await expectAnnounced(input, 'Cette image est trop lourde (11,2 Mo). Choisissez une image de 10 Mo au maximum.');
  });

  it('says it in the interface language, in Arabic too', async () => {
    await i18n.changeLanguage('ar');
    const input = renderForm();
    choose(input, new File(['%PDF'], 'menu.pdf', { type: 'application/pdf' }));
    await expectAnnounced(input, 'هذا الملف ليس صورة JPEG أو PNG أو WebP. اختر صورة أخرى.');
  });

  it('does not put the errors found when sending in the alert region: the summary gives them', async () => {
    const input = renderForm();
    choose(input, new File(['%PDF'], 'menu.pdf', { type: 'application/pdf' }));
    fireEvent.submit(input.form!);
    await waitFor(() => expect(document.activeElement?.closest('#review-stars')).not.toBeNull());
    expect(document.getElementById('review-image-error')).toBeNull();
  });
});

describe('review form: account that is not a visitor (403 forbidden)', () => {
  afterEach(() => { cleanup(); saveToken(null); });

  it('says that only visitor accounts post reviews, and keeps the stars and the comment', async () => {
    await i18n.changeLanguage('fr');
    const business = await signUp({
      email: 'cafe@example.tn', password: 'un-long-mot-de-passe', display_name: 'Café', role: 'business', language: 'fr',
    });
    saveToken(business.access_token);
    renderForm();
    fireEvent.click(document.querySelectorAll<HTMLInputElement>('#review-stars input[type="radio"]')[3]);
    const comment = document.getElementById('review-comment') as HTMLTextAreaElement;
    fireEvent.change(comment, { target: { value: 'Entrée large et accueil patient.' } });
    fireEvent.submit(comment.form!);

    await waitFor(
      () => expect(document.querySelector('[role="alert"]')?.textContent).toContain(
        'Seuls les comptes visiteurs peuvent publier un avis. Votre avis n’est pas envoyé, il reste écrit ici.',
      ),
      { timeout: 3000 },
    );
    expect(comment.value).toBe('Entrée large et accueil patient.');
    expect(document.querySelectorAll<HTMLInputElement>('#review-stars input[type="radio"]')[3].checked).toBe(true);
    // Logging in again would not help a business account: no link to the login page.
    expect(document.querySelector('[role="alert"] a')).toBeNull();
  });
});

describe('review form: offline', () => {
  afterEach(() => {
    cleanup();
    saveToken(null);
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
    window.dispatchEvent(new Event('online'));
  });

  it('says clearly that nothing was sent, and keeps the stars and the comment', async () => {
    await i18n.changeLanguage('fr');
    const visitor = await signUp({
      email: 'hors-ligne@example.tn', password: 'un-long-mot-de-passe', display_name: 'Visiteur', role: 'user', language: 'fr',
    });
    saveToken(visitor.access_token);
    renderForm();
    fireEvent.click(document.querySelectorAll<HTMLInputElement>('#review-stars input[type="radio"]')[4]);
    const comment = document.getElementById('review-comment') as HTMLTextAreaElement;
    fireEvent.change(comment, { target: { value: 'Rampe à l’entrée, mais toilettes étroites.' } });

    // As the browser does: TanStack Query listens to this event too, and would pause the request.
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
    act(() => { window.dispatchEvent(new Event('offline')); });
    fireEvent.submit(comment.form!);

    await waitFor(() => expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      'Vous êtes hors ligne : rien n’a été envoyé. Ce que vous avez écrit reste ici : réessayez quand la connexion revient.',
    ));
    expect(comment.value).toBe('Rampe à l’entrée, mais toilettes étroites.');
    expect(document.querySelectorAll<HTMLInputElement>('#review-stars input[type="radio"]')[4].checked).toBe(true);
  });
});
