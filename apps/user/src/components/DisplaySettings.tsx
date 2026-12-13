import { useState } from 'react';
import { Button, Dialog, DialogTrigger, Popover } from 'react-aria-components';
import { SlidersHorizontal } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { ComfortPanel, cx } from '@dauphine-ey/ui';
import { ThemeField } from './ThemeField';
import { useComfort } from '../comfort';

/**
 * "Affichage": calm mode, text size and spacing (packages/ui), for everyone and kept on the device only.
 * React Aria handles the keyboard: Escape closes it and the focus goes back to the button.
 */
export function DisplaySettings({ className }: { className?: string }) {
  const { t } = useTranslation();
  const [comfort, setComfort] = useComfort();
  const [open, setOpen] = useState(false);
  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <Button
        className={cx(
          'inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-2xl border border-line bg-surface px-3 font-medium text-ink',
          'hover:bg-canvas data-focus-visible:focus-ring',
          className,
        )}
      >
        <SlidersHorizontal aria-hidden className="size-5 shrink-0" />
        <span className="lg:@max-[66rem]:sr-only">{t('display.button')}</span>
      </Button>
      <Popover
        placement="bottom end"
        // In full screen, the browser only draws what is inside the full screen element.
        UNSTABLE_portalContainer={document.fullscreenElement ?? undefined}
        className="w-[min(26rem,calc(100vw-2rem))] overflow-auto rounded-3xl bg-surface shadow-float"
      >
        <Dialog aria-label={t('display.button')} className="pt-3 outline-none">
          <div className="px-4 pt-1"><ThemeField name="display-theme" /></div>
          <ComfortPanel value={comfort} onChange={setComfort} className="border-0" />
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}
