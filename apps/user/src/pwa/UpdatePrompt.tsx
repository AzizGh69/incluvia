import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useTranslation } from '@dauphine-ey/i18n';

/** Whether a field of the page holds text that a reload would erase: a review, a message, a login form. */
function hasDraft() {
  return [...document.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>('textarea, input[type="text"], input[type="email"], input:not([type])')]
    .some((field) => field.value.trim() !== '');
}

const button = 'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 font-semibold';

/**
 * A new version of the app is ready: it says so, and reloads only when the person presses "Recharger"
 * (registerType "prompt"). Nothing reloads on its own, and a text being written is not erased without
 * a warning. The announcement does not move the focus.
 */
export function UpdatePrompt() {
  const { t } = useTranslation();
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW();
  const [warned, setWarned] = useState(false);

  const reload = () => {
    if (!warned && hasDraft()) return setWarned(true);
    void updateServiceWorker(true);
  };

  return (
    <div role="status" aria-live="polite">
      {needRefresh && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-brand-mist px-4 py-1.5 text-sm text-ink">
          <p>{t('pwa.update')}</p>
          {warned && <p className="basis-full font-semibold">{t('pwa.draft')}</p>}
          <button type="button" onClick={reload} className={`${button} bg-brand-700 text-white hover:bg-brand-800`}>
            <RefreshCw aria-hidden className="size-4" />{warned ? t('pwa.reloadAnyway') : t('pwa.reload')}
          </button>
          <button type="button" onClick={() => { setNeedRefresh(false); setWarned(false); }} className={`${button} text-brand-800 underline hover:bg-white`}>
            {t('pwa.later')}
          </button>
        </div>
      )}
    </div>
  );
}
