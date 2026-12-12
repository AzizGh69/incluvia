import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { i18n } from '../i18n';
import { OfflineBanner } from './OfflineBanner';

/** What the browser does when the connection is lost or comes back. */
function setOnline(online: boolean) {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online });
  act(() => { window.dispatchEvent(new Event(online ? 'online' : 'offline')); });
}

const renderBanner = () => render(<LanguageProvider i18n={i18n}><OfflineBanner /></LanguageProvider>);

describe('offline banner', () => {
  beforeEach(() => i18n.changeLanguage('fr'));
  afterEach(() => { cleanup(); setOnline(true); });

  it('appears in a polite live region when the connection is lost, and goes away when it comes back', () => {
    renderBanner();
    const region = screen.getByRole('status');
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.textContent).toBe('');

    setOnline(false);
    expect(region.textContent).toBe('Vous êtes hors ligne : la carte et les nouvelles informations ne peuvent pas se charger.');

    setOnline(true);
    expect(region.textContent).toBe('');
  });

  it('shows at once when the app opens offline, in Arabic too', async () => {
    await i18n.changeLanguage('ar');
    setOnline(false);
    renderBanner();
    expect(screen.getByRole('status').textContent).toBe('أنت غير متصل بالإنترنت: لا يمكن تحميل الخريطة ولا المعلومات الجديدة.');
  });
});
