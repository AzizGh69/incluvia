import { WifiOff } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { useOnline } from './useOnline';

/**
 * Says that the browser is offline, and goes away when the connection comes back. The live region is
 * always in the page, so screen readers announce the text when it appears (WCAG 4.1.3).
 */
export function OfflineBanner() {
  const { t } = useTranslation();
  const online = useOnline();
  return (
    <div role="status" aria-live="polite">
      {!online && (
        <p className="flex items-center gap-2 bg-surface px-4 py-2 text-sm text-ink">
          <WifiOff aria-hidden className="size-4 shrink-0" />
          {t('pwa.offline')}
        </p>
      )}
    </div>
  );
}
