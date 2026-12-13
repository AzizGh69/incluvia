import { useEffect, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@dauphine-ey/i18n';
import { establishmentsQuery } from '../data/queries';
import { Logo } from '@dauphine-ey/ui';

/** Covers the map until its first tiles are drawn, under the search, the list and the open place: none of them needs the map. */
export function LoadingScreen() {
  const { t } = useTranslation();
  return (
    <div role="status" className="absolute inset-0 z-1 flex items-center justify-center gap-3 bg-canvas ps-(--panel-inline) font-medium text-ink">
      <Logo mark className="h-10 animate-pulse motion-reduce:animate-none" />
      {t('app.loading')}
    </div>
  );
}

/**
 * The opening screen: the logo, until the places arrive. It continues the one of index.html, shown before this script runs.
 * `children` come after it: the first-visit questions. Never longer than needed: a slow or failed request gives way to the app, which explains what is missing.
 */
export function Splash({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { isPending } = useQuery(establishmentsQuery());
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), 4000);
    return () => clearTimeout(timer);
  }, []);
  if (!isPending || late) return children;
  return (
    <div role="status" className="fixed inset-0 z-40 grid place-content-center justify-items-center gap-4 bg-surface text-center text-ink">
      <Logo alt={t('app.title')} className="h-28 max-w-[80vw]" />
      <p className="text-ink-muted">{t('app.tagline')}</p>
      <span className="sr-only">{t('app.loading')}</span>
    </div>
  );
}
