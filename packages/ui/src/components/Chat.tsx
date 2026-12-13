import type { ReactNode } from 'react';
import { Bot } from 'lucide-react';
import { cx } from '../cx';
import { useUi } from '../i18n';

export interface ChatThreadProps {
  /** Name of the conversation for screen readers, for example "Conversation avec l'assistant". */
  label: string;
  children: ReactNode;
  className?: string;
}

/** List of chat messages. New messages are announced politely by screen readers. */
export function ChatThread({ label, children, className }: ChatThreadProps) {
  return (
    <div role="log" aria-label={label} aria-live="polite" className={className}>
      <ol className="flex flex-col gap-3">{children}</ol>
    </div>
  );
}

export interface ChatMessageProps {
  /** "me" is the person using the screen: the visitor, or the auditor during a visit. */
  from: 'me' | 'assistant';
  children: ReactNode;
  time?: Date;
  /** Replaces "Vous" or "Assistant". */
  authorName?: string;
  /** Replaces the robot beside the assistant's name. */
  avatar?: ReactNode;
}

/** One message, placed at the end for "me" and at the start for the assistant (flips in Arabic). */
export function ChatMessage({ from, children, time, authorName, avatar }: ChatMessageProps) {
  const { strings, formatTime } = useUi();
  const mine = from === 'me';
  const author = authorName ?? strings.chatAuthors[from];

  return (
    <li className={cx('flex max-w-[85%] flex-col gap-1', mine ? 'items-end self-end' : 'items-start self-start')}>
      <span className={cx('flex items-center gap-1.5 px-1 text-sm font-medium text-ink-muted', mine && 'sr-only')}>
        {!mine && (avatar ?? <Bot aria-hidden className="size-4" />)}
        {author}
      </span>
      <div
        className={cx(
          'whitespace-pre-line rounded-2xl px-4 py-2.5 text-base leading-relaxed',
          mine ? 'rounded-ee-sm bg-fill text-on-fill' : 'rounded-es-sm border border-line-subtle bg-surface text-ink',
        )}
      >
        {children}
      </div>
      {time && (
        <time dateTime={time.toISOString()} className="px-1 text-xs text-ink-muted">
          {formatTime(time)}
        </time>
      )}
    </li>
  );
}
