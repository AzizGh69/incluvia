import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

/**
 * The place being looked at before opening it: under the pointer, or with the keyboard focus. Its marker stands out,
 * and a short preview shows beside it when it was found on the map (from the list, the card already says as much).
 */
interface Preview {
  id: string;
  from: 'map' | 'list';
}

interface PreviewState {
  preview: Preview | null;
  show: (id: string, from: Preview['from']) => void;
  /** Hides it after a moment, so that the pointer can move onto the preview (WCAG 1.4.13). */
  hide: () => void;
  /** With an id, only when that place is the one shown. */
  hideNow: (id?: string) => void;
}

const nothing = () => {};
const PreviewContext = createContext<PreviewState>({ preview: null, show: nothing, hide: nothing, hideNow: nothing });

export function PreviewProvider({ children }: { children: ReactNode }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const timer = useRef(0);
  const show = useCallback((id: string, from: Preview['from']) => {
    window.clearTimeout(timer.current);
    setPreview((now) => (now?.id === id && now.from === from ? now : { id, from }));
  }, []);
  const hideNow = useCallback((id?: string) => {
    if (id === undefined) window.clearTimeout(timer.current);
    setPreview((now) => (id === undefined || now?.id === id ? null : now));
  }, []);
  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPreview(null), 180);
  }, []);
  // Escape hides it without moving the pointer or the focus (WCAG 1.4.13).
  useEffect(() => {
    if (!preview) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') hideNow(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview, hideNow]);
  const value = useMemo(() => ({ preview, show, hide, hideNow }), [preview, show, hide, hideNow]);
  return <PreviewContext value={value}>{children}</PreviewContext>;
}

export const usePreview = () => use(PreviewContext);
