/*
  The establishment the pages show. One account can own several establishments:
  the header lets people pick one, and the choice is kept while the tab is open.
*/
import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react';
import { useEstablishments } from '../api/queries';
import type { BusinessEstablishment } from '../api/types';

const STORAGE_KEY = 'dauphine-ey:business-establishment';

interface EstablishmentValue {
  establishments: BusinessEstablishment[];
  /** The establishment shown in the pages, or null when the account has none yet. */
  selected: BusinessEstablishment | null;
  select: (establishmentId: string) => void;
  isPending: boolean;
  isError: boolean;
}

const EstablishmentContext = createContext<EstablishmentValue | null>(null);

function readStoredId(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function EstablishmentProvider({ children }: { children: ReactNode }) {
  const query = useEstablishments();
  const [selectedId, setSelectedId] = useState<string | null>(readStoredId);

  const select = useCallback((establishmentId: string) => {
    setSelectedId(establishmentId);
    try {
      sessionStorage.setItem(STORAGE_KEY, establishmentId);
    } catch {
      // The choice still applies until the page closes.
    }
  }, []);

  const value = useMemo(() => {
    const establishments = query.data ?? [];
    return {
      establishments,
      selected: establishments.find((e) => e.id === selectedId) ?? establishments[0] ?? null,
      select,
      isPending: query.isPending,
      isError: query.isError,
    };
  }, [query.data, query.isPending, query.isError, selectedId, select]);

  return <EstablishmentContext value={value}>{children}</EstablishmentContext>;
}

export function useEstablishment(): EstablishmentValue {
  const value = use(EstablishmentContext);
  if (!value) throw new Error('useEstablishment must be used inside <EstablishmentProvider>.');
  return value;
}
