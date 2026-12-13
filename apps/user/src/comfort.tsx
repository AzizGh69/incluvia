import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useComfortSettings, type ComfortSettings } from '@dauphine-ey/ui';
import { useMedia } from './components/useMedia';

type ComfortValue = [ComfortSettings, (next: ComfortSettings) => void];
export const THEMES = ['light', 'dark', 'auto'] as const;
export type Theme = (typeof THEMES)[number];

/** Also read in index.html, so that the opening screen is dark at once. */
const THEME_KEY = 'dauphine-ey.theme';

const ComfortContext = createContext<ComfortValue | null>(null);
const ThemeContext = createContext<{ theme: Theme; dark: boolean; setTheme: (next: Theme) => void }>({ theme: 'light', dark: false, setTheme: () => {} });

function loadTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY) as Theme;
    return THEMES.includes(saved) ? saved : 'light';
  } catch {
    return 'light';
  }
}

/** Shares calm mode, text size, spacing and the light or dark theme between every page. All of it stays on the device. */
export function ComfortProvider({ children }: { children: ReactNode }) {
  const comfort = useComfortSettings();
  const calm = comfort[0].calm;
  const [theme, setThemeState] = useState(loadTheme);
  const deviceDark = useMedia('(prefers-color-scheme: dark)');
  const still = useMedia('(prefers-reduced-motion: reduce)') || calm;
  const dark = theme === 'dark' || (theme === 'auto' && deviceDark);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1e162b' : '#3a1657');
  }, [dark]);

  const setTheme = useCallback((next: Theme) => {
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private browsing can refuse storage: the theme still applies until the page closes.
    }
    const change = () => {
      flushSync(() => setThemeState(next));
      document.documentElement.dataset.theme = next === 'dark' || (next === 'auto' && deviceDark) ? 'dark' : 'light';
    };
    // One soft fade of the whole screen, not a flash. Not for people who asked for less movement.
    if (still || !document.startViewTransition) change();
    else document.startViewTransition(change);
  }, [deviceDark, still]);

  const value = useMemo(() => ({ theme, dark, setTheme }), [theme, dark, setTheme]);
  return <ThemeContext value={value}><ComfortContext value={comfort}>{children}</ComfortContext></ThemeContext>;
}

export function useComfort(): ComfortValue {
  const value = use(ComfortContext);
  if (!value) throw new Error('useComfort must be used inside <ComfortProvider>.');
  return value;
}

export const useTheme = () => use(ThemeContext);
export const useDark = () => use(ThemeContext).dark;
