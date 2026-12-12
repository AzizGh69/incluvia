import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { AuthProvider } from '../auth/AuthContext';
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

  it('announces an image over 5 MB, with its size', async () => {
    const input = renderForm();
    const large = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    Object.defineProperty(large, 'size', { value: 6.2 * 1024 * 1024 });
    choose(input, large);
    await expectAnnounced(input, 'Cette image est trop lourde (6,2 Mo). Choisissez une image de 5 Mo au maximum.');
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
