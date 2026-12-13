import type { ReactNode } from 'react';
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { Link } from 'react-router';
import { X } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { Button, ComfortPanel } from '@dauphine-ey/ui';
import { useComfort } from '../comfort';
import { NO_PREFERENCES } from '../places/matching';
import { usePreferences } from '../places/preferences';
import { MapStyleField } from './MapStyleField';
import { CategoryFields, GovernorateField, NeedFields } from './PreferenceFields';
import { ThemeField } from './ThemeField';
import { setPreferencesOpen, usePreferencesOpen } from './preferencesOpen';

/** Everything the person can adjust, in one panel. Each change applies at once and stays on this device. */
export function PreferencesPanel() {
  const { t } = useTranslation();
  const open = usePreferencesOpen();
  const { change } = usePreferences();
  const [comfort, setComfort] = useComfort();
  return (
    <ModalOverlay
      isOpen={open} onOpenChange={setPreferencesOpen} isDismissable
      // In full screen, the browser only draws what is inside the full screen element.
      UNSTABLE_portalContainer={document.fullscreenElement ?? undefined}
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
    >
      <Modal className="h-full w-full max-w-md bg-surface text-ink shadow-float">
        <Dialog className="flex h-full flex-col outline-none short:block short:overflow-y-auto">
          <div className="flex items-center justify-between gap-2 border-b border-line-subtle px-4 py-2.5">
            <Heading slot="title" level={2} className="text-lg font-bold">{t('preferences.title')}</Heading>
            <button type="button" aria-label={t('place.close')} onClick={() => setPreferencesOpen(false)} className="grid size-11 cursor-pointer place-items-center rounded-full hover:bg-canvas">
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <div className="grid min-h-0 flex-1 content-start gap-6 overflow-y-auto p-4 short:overflow-visible">
            <p className="text-sm text-ink-muted">{t('preferences.private')}</p>
            <Part title={t('welcome.needs.title')}><NeedFields /></Part>
            <Part title={t('welcome.categories.title')}><CategoryFields /></Part>
            <GovernorateField />
            <ThemeField name="preferences-theme" />
            <MapStyleField name="preferences-look" />
            <ComfortPanel value={comfort} onChange={setComfort} />
            <Link to="/trust" onClick={() => setPreferencesOpen(false)} className="inline-flex min-h-11 items-center font-semibold text-accent-ink underline underline-offset-4 focus-visible:focus-ring">{t('trust.link')}</Link>
          </div>
          <div className="flex flex-wrap justify-between gap-2 border-t border-line-subtle p-3">
            <Button variant="ghost" onPress={() => change(NO_PREFERENCES)}>{t('preferences.clear')}</Button>
            <Button onPress={() => setPreferencesOpen(false)}>{t('welcome.done')}</Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 font-bold">{title}</h3>
      {children}
    </section>
  );
}
