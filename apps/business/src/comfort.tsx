/*
  Shares the comfort settings of packages/ui (calm mode, text size, spacing)
  between the login page and the business space, so a choice made on one applies to both.
*/
import { createContext, use, type ReactNode } from 'react';
import { useComfortSettings, type ComfortSettings } from '@dauphine-ey/ui';

type ComfortValue = [ComfortSettings, (next: ComfortSettings) => void];

const ComfortContext = createContext<ComfortValue | null>(null);

export function ComfortProvider({ children }: { children: ReactNode }) {
  const value = useComfortSettings();
  return <ComfortContext value={value}>{children}</ComfortContext>;
}

export function useComfort(): ComfortValue {
  const value = use(ComfortContext);
  if (!value) throw new Error('useComfort must be used inside <ComfortProvider>.');
  return value;
}
