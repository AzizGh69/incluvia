import { useId, useRef, useState } from 'react';
import { useTranslation } from '@dauphine-ey/i18n';
import { AssistantPanel } from '../assistant/AssistantPanel';
import { Icon } from './Icon';

/**
 * The assistant's bubble, which opens and closes its panel (CONTEXT.md 8.9). The panel stays mounted
 * while closed, so the conversation lasts until the page is closed, and no longer.
 */
export function ChatBubble() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const bubble = useRef<HTMLButtonElement>(null);
  const panel = useId();
  const close = () => {
    setOpen(false);
    bubble.current?.focus();
  };
  return (
    <>
      <AssistantPanel id={panel} open={open} onClose={close} />
      <button
        ref={bubble} type="button" aria-label={t('assistant.title')} aria-expanded={open} aria-controls={panel}
        onClick={() => (open ? close() : setOpen(true))}
        className="absolute end-[18px] bottom-[18px] z-3 grid size-[60px] cursor-pointer place-items-center rounded-full border-3 border-white bg-brand-teal text-white shadow-control"
      >
        <Icon name="chat" className="size-7" />
      </button>
    </>
  );
}
