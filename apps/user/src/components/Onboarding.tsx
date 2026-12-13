import { useEffect, useRef, useState } from 'react';
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { useTranslation } from '@dauphine-ey/i18n';
import { Button, Logo } from '@dauphine-ey/ui';
import { usePreferences } from '../places/preferences';
import { LanguageSelect } from './LanguageSelect';
import { CategoryFields, GovernorateField, NeedFields } from './PreferenceFields';

const STEPS = [
  { id: 'needs', Fields: NeedFields }, { id: 'categories', Fields: CategoryFields }, { id: 'place', Fields: GovernorateField },
] as const;

/** Three short questions on the first visit. Each one is optional, and everything can be skipped and changed later. */
export function Onboarding() {
  const { t } = useTranslation();
  const { welcomed, welcome } = usePreferences();
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [step]);
  if (welcomed) return null;
  const { id, Fields } = STEPS[step]!;
  const last = step === STEPS.length - 1;
  return (
    <ModalOverlay
      isOpen onOpenChange={(open) => { if (!open) welcome(); }}
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-3"
    >
      <Modal className="w-full max-w-lg rounded-3xl bg-surface text-ink shadow-float">
        <Dialog className="grid gap-4 p-5 outline-none max-sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Logo alt={t('app.title')} className="h-12" />
            <LanguageSelect />
          </div>
          <div>
            <p className="text-sm font-semibold text-accent">{t('welcome.step', { step: step + 1, count: STEPS.length })}</p>
            <div aria-hidden className="mt-1.5 grid grid-cols-3 gap-1.5">
              {STEPS.map((s, i) => <span key={s.id} className={`h-1.5 rounded-full ${i <= step ? 'bg-accent' : 'bg-line-subtle'}`} />)}
            </div>
          </div>
          <div>
            <Heading slot="title" level={2} ref={heading} tabIndex={-1} className="text-xl font-bold">{t(`welcome.${id}.title`)}</Heading>
            <p className="mt-1 text-ink-muted">{t(`welcome.${id}.text`)}</p>
          </div>
          <Fields />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="ghost" onPress={welcome}>{t('welcome.skip')}</Button>
            <div className="flex flex-wrap gap-2">
              {step > 0 && <Button variant="secondary" onPress={() => setStep(step - 1)}>{t('welcome.back')}</Button>}
              <Button onPress={() => (last ? welcome() : setStep(step + 1))}>{t(last ? 'welcome.done' : 'welcome.next')}</Button>
            </div>
          </div>
          <p className="text-xs text-ink-muted">{t('preferences.private')}</p>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
