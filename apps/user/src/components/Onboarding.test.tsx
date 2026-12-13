import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LanguageProvider } from '@dauphine-ey/i18n';
import { i18n } from '../i18n';
import { PreferencesProvider } from '../places/preferences';
import { Onboarding } from './Onboarding';

const show = () => render(<LanguageProvider i18n={i18n}><PreferencesProvider><Onboarding /></PreferencesProvider></LanguageProvider>);
const saved = () => JSON.parse(localStorage.getItem('dauphine-ey.preferences') ?? 'null');

describe('the first visit', () => {
  beforeEach(() => { localStorage.clear(); return i18n.changeLanguage('en'); });
  afterEach(cleanup);

  it('can be skipped, and does not come back', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(saved()).toEqual({ needs: [], categories: [], governorate: null, welcomed: true });
    cleanup();
    show();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the answers on the device', () => {
    show();
    fireEvent.click(screen.getByRole('checkbox', { name: /^Hearing/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Hotel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Governorate' }), { target: { value: 'Sfax' } });
    fireEvent.click(screen.getByRole('button', { name: 'See the places' }));
    expect(saved()).toEqual({ needs: ['hearing'], categories: ['hotel'], governorate: 'Sfax', welcomed: true });
  });

  it('keeps the need chosen in the older version, but not one that is gone', () => {
    localStorage.setItem('dauphine-ey.my-need', 'vision');
    show();
    expect((screen.getByRole('checkbox', { name: /^Vision/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByRole('checkbox', { name: /autis/i })).toBeNull();
  });
});
