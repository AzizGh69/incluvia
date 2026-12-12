import { useTranslation } from 'react-i18next';
import { Dialog, DialogTrigger, Popover } from 'react-aria-components';
import { SlidersHorizontal } from 'lucide-react';
import { Button, ComfortPanel } from '@dauphine-ey/ui';
import { useComfort } from '../comfort';

/**
 * "Display" button that opens the comfort settings of packages/ui.
 * React Aria handles the keyboard: Escape closes it and focus goes back to the button.
 */
export function DisplaySettings() {
  const { t } = useTranslation();
  const [comfort, setComfort] = useComfort();

  return (
    <DialogTrigger>
      <Button variant="ghost">
        <SlidersHorizontal aria-hidden />
        {t('layout.display')}
      </Button>
      <Popover
        placement="bottom end"
        className="w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-surface shadow-lg ring-1 ring-line-subtle"
      >
        <Dialog aria-label={t('layout.display')} className="outline-none">
          <ComfortPanel value={comfort} onChange={setComfort} className="border-0" />
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}
