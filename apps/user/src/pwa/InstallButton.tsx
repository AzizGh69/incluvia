import { useId, useState, useSyncExternalStore } from 'react';
import { Download } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { install } from './install';

/**
 * A small "Installer l'app" button, under the legend, only when the browser can install the app and
 * it is not installed yet. No pop-up: the browser's own window opens only on a press. On an iPhone,
 * the button shows how to do it from Safari's Share menu.
 */
export function InstallButton() {
  const { t } = useTranslation();
  const state = useSyncExternalStore(install.subscribe, install.state, () => 'none' as const);
  const [helpOpen, setHelpOpen] = useState(false);
  const help = useId();
  if (state === 'none') return null;

  const style = 'flex h-11 cursor-pointer items-center gap-1.5 rounded-[22px] bg-white px-4 text-sm font-semibold text-brand-night shadow-control hover:bg-brand-mist';
  if (state === 'prompt') {
    return (
      <button type="button" onClick={() => void install.ask()} className={style}>
        <Download aria-hidden className="size-4" />{t('pwa.install')}
      </button>
    );
  }
  return (
    <div className="grid max-w-64 justify-items-end gap-2">
      <button type="button" aria-expanded={helpOpen} aria-controls={help} onClick={() => setHelpOpen(!helpOpen)} className={style}>
        <Download aria-hidden className="size-4" />{t('pwa.install')}
      </button>
      <p id={help} hidden={!helpOpen} className="rounded-[14px] bg-white/92 px-4 py-3 text-sm text-brand-ink shadow-control">
        {t('pwa.iosHelp')}
      </p>
    </div>
  );
}
