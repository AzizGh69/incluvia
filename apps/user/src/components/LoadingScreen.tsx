import { useTranslation } from '@dauphine-ey/i18n';

/** Covers the map until its first tiles are drawn. */
export function LoadingScreen() {
  const { t } = useTranslation();
  return (
    <div role="status" className="absolute inset-0 z-10 flex items-center justify-center gap-3 bg-brand-night text-white">
      <span className="size-5 animate-spin rounded-full border-3 border-white/30 border-t-white [animation-duration:0.8s] motion-reduce:[animation-duration:3s]" />
      {t('app.loading')}
    </div>
  );
}
