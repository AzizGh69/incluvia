import { useEffect, useId, useRef } from 'react';
import { flushSync } from 'react-dom';
import { useTranslation } from '@dauphine-ey/i18n';
import { AssistantFace } from '../assistant/AssistantFace';
import { useDocked } from '../assistant/assistantLayout';
import { AssistantPanel } from '../assistant/AssistantPanel';
import { assistantOpener, setAssistantOpen, useAssistantOpen } from '../assistant/assistantOpen';

/**
 * The assistant, and the button that opens it where it is not a bar of its own (CONTEXT.md 8.9). It stays mounted while
 * closed and under the login page (`covered`), so the conversation lasts until the page is closed, and no longer.
 * The button leaves its room to the conversation while this one is open, and comes back, with the focus, when it closes.
 * On a phone the button steps aside for an open place, whose panel has its own button for the assistant.
 */
export function ChatBubble({ covered = false }: { covered?: boolean }) {
  const { t } = useTranslation();
  const open = useAssistantOpen();
  const docked = useDocked();
  const bubble = useRef<HTMLButtonElement>(null);
  const panel = useId();
  useEffect(() => () => setAssistantOpen(false), []);
  const close = () => {
    flushSync(() => setAssistantOpen(false)); // The button is back before it takes the focus.
    (assistantOpener() ?? bubble.current)?.focus();
  };
  return (
    <>
      <AssistantPanel id={panel} open={open} covered={covered} onClose={close} />
      {!docked && !covered && (
        <button
          ref={bubble} type="button" hidden={open} aria-label={t('assistant.title')} aria-expanded={open} aria-controls={panel}
          onClick={() => setAssistantOpen(true)}
          className="chat-bubble absolute end-3 bottom-3 z-3 inline-flex h-15 cursor-pointer items-center gap-2.5 rounded-full bg-fill py-1.5 ps-1.5 pe-5 font-semibold text-on-fill shadow-float transition-colors hover:bg-fill-strong short:end-2 short:bottom-2 short:h-12 short:p-1"
        >
          <AssistantFace className="size-12 short:size-10" />
          <span className="short:sr-only">{t('assistant.title')}</span>
        </button>
      )}
    </>
  );
}
