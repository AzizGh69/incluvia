import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Frame of every page: its main heading, optional actions next to it, and the browser tab title
 * (screen readers announce it, and it helps people with many tabs open).
 */
export function Page({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  const { t } = useTranslation();

  useEffect(() => {
    document.title = `${title} · ${t('app.name')} · Dauphine-Ey`;
  }, [title, t]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-ink">{title}</h1>
        {actions}
      </div>
      {children}
    </div>
  );
}
