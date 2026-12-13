import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { Legend } from '../components/Legend';
import { i18n } from '../i18n';
import { TrustPage } from './TrustPage';

const TEXTS = {
  fr: { title: 'IA et vie privée', notCertified: /^Ce projet n’a aucune certification\./ },
  ar: { title: 'الذكاء الاصطناعي والخصوصية', notCertified: /^ليس لهذا المشروع أي شهادة مطابقة\./ },
  en: { title: 'AI and privacy', notCertified: /^This project has no certification\./ },
} as const;

function renderAt(path: string) {
  render(
    <LanguageProvider i18n={i18n}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route index element={<Legend />} />
          <Route path="trust" element={<TrustPage />} />
        </Routes>
      </MemoryRouter>
    </LanguageProvider>,
  );
}

describe('trust page', () => {
  afterEach(cleanup);

  for (const language of ['fr', 'ar', 'en'] as const) {
    it(`starts on its title and says that nothing is certified (${language})`, async () => {
      await i18n.changeLanguage(language);
      renderAt('/trust');
      expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: TEXTS[language].title }));
      expect(screen.getByText(TEXTS[language].notCertified)).toBeTruthy();
      // A missing text would show its key.
      expect(document.body.textContent).not.toContain('trust.');
    });
  }

  it('opens from the legend, and going back returns to the same link', async () => {
    await i18n.changeLanguage('fr');
    renderAt('/');
    fireEvent.click(screen.getByRole('button', { name: 'Légende' }));
    fireEvent.click(screen.getByRole('link', { name: 'IA et vie privée' }));
    fireEvent.click(screen.getByRole('link', { name: 'Retour à la carte' }));
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'IA et vie privée' }));
  });
});
