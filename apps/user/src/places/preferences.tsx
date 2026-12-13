import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react';
import { NEEDS } from '../data/scores';
import { GOVERNORATES } from '../data/governorates';
import { NO_PREFERENCES, type Preferences } from './matching';

/*
 * The preferences stay in this device's localStorage: they are never sent to a server by themselves and need no account,
 * because a need can reveal a disability, which is sensitive data (CONTEXT.md 8).
 */
const KEY = 'dauphine-ey.preferences';
const OLD_NEED_KEY = 'dauphine-ey.my-need';

interface Saved extends Preferences { welcomed: boolean }

/** Reads only what is still valid, so an old or broken value never breaks the map. */
function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null;
    if (!raw) {
      const old = NEEDS.filter((need) => need === localStorage.getItem(OLD_NEED_KEY));
      return { ...NO_PREFERENCES, needs: old, welcomed: false };
    }
    return {
      needs: NEEDS.filter((need) => raw.needs?.includes(need)),
      categories: Array.isArray(raw.categories) ? raw.categories.filter((c) => typeof c === 'string') : [],
      governorate: GOVERNORATES.find((g) => g.name === raw.governorate)?.name ?? null,
      welcomed: raw.welcomed === true,
    };
  } catch {
    return { ...NO_PREFERENCES, welcomed: false };
  }
}

interface PreferencesState {
  preferences: Preferences;
  /** Whether the first-visit questions were answered or skipped. */
  welcomed: boolean;
  change: (next: Partial<Preferences>) => void;
  welcome: () => void;
}

const nothing = () => {};
const PreferencesContext = createContext<PreferencesState>({ preferences: NO_PREFERENCES, welcomed: true, change: nothing, welcome: nothing });

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState(load);
  const update = useCallback((next: Partial<Saved>) => setSaved((now) => {
    const all = { ...now, ...next };
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
      localStorage.removeItem(OLD_NEED_KEY);
    } catch {
      // Private browsing or storage turned off: the choice lasts until the page is closed.
    }
    return all;
  }), []);
  const value = useMemo(() => {
    const { welcomed, ...preferences } = saved;
    return { preferences, welcomed, change: update, welcome: () => update({ welcomed: true }) };
  }, [saved, update]);
  return <PreferencesContext value={value}>{children}</PreferencesContext>;
}

export const usePreferences = () => use(PreferencesContext);
