import { useId, useState } from 'react';
import { useTranslation } from '@dauphine-ey/i18n';
import { Icon } from './Icon';

/** The assistant's bubble and panel. Not connected yet: the assistant itself is described in CONTEXT.md 8.9. */
export function ChatBubble() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <>
      <section
        id={panel} aria-label={t('chat.title')} hidden={!open}
        className="absolute end-[18px] bottom-[max(var(--spacing-chat-bubble),var(--spacing-map-credits))] z-3 w-[min(300px,calc(100%-36px))] rounded-[14px] bg-white p-4 text-sm text-brand-ink shadow-control"
      >
        <h2 className="mb-1.5 text-base font-bold text-brand-night">{t('chat.title')}</h2>
        <p>{t('chat.notConnected')}</p>
      </section>
      <button
        type="button" aria-label={t('chat.title')} aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)}
        className="absolute end-[18px] bottom-[18px] z-3 grid size-[60px] cursor-pointer place-items-center rounded-full border-3 border-white bg-brand-teal text-white shadow-control"
      >
        <Icon name="chat" className="size-7" />
      </button>
    </>
  );
}
