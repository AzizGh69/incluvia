import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { Link } from 'react-router';
import { Info, LocateFixed, Mic, Send, Square, Volume2, X } from 'lucide-react';
import { textDirection, useTranslation } from '@dauphine-ey/i18n';
import { ChatMessage, ChatThread } from '@dauphine-ey/ui';
import { prepareVoice, QUESTION_MAX, RECORDING_MAX_SECONDS, usingFakeApi } from '../api';
import { FormAlert } from '../components/form/FormAlert';
import { assistantErrorKey, microphoneErrorKey, voiceErrorKey } from './errorKey';
import { MapChanges, ResetMapButton } from './MapChanges';
import { AnswerSources } from './AnswerSources';
import { RecommendedPlaces } from './RecommendedPlaces';
import { useAssistantChat } from './useAssistantChat';
import { usePosition } from './usePosition';
import { useReadAloud } from './useReadAloud';
import { useRecorder } from './useRecorder';

const button = 'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-xl font-medium disabled:cursor-not-allowed disabled:opacity-60';
const secondary = `${button} border border-line bg-surface px-3 text-ink hover:bg-canvas`;

/**
 * Tells the page how much of the screen the open panel covers: its height from the bottom (`--chat-cover`)
 * and its width from the end side (`--chat-inline`). Pages add that much room at their end and scroll a
 * focused field above the panel (index.css); the list view stays beside it on a large screen.
 */
function useCoverHeight(panel: RefObject<HTMLElement | null>, open: boolean) {
  useEffect(() => {
    const element = panel.current;
    const root = document.documentElement;
    if (!open || !element) return;
    const update = () => {
      const box = element.getBoundingClientRect();
      if (box.height === 0) return; // Hidden: nothing is covered.
      const fromEnd = getComputedStyle(element).direction === 'rtl' ? box.right : window.innerWidth - box.left;
      root.style.setProperty('--chat-cover', `${Math.ceil(window.innerHeight - box.top + 8)}px`);
      root.style.setProperty('--chat-inline', `${Math.ceil(fromEnd + 8)}px`);
    };
    update();
    root.dataset.chatOpen = '';
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(element);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      delete root.dataset.chatOpen;
      root.style.removeProperty('--chat-cover');
      root.style.removeProperty('--chat-inline');
    };
  }, [panel, open]);
}

/**
 * The assistant (CONTEXT.md 8.9): a conversation, the map actions of each answer, the places behind it,
 * and optional voice (D-26). It is a panel beside the map on a large screen and a sheet at the bottom on
 * a phone (*Proposed*), between the page's header and the map credits, so it never covers "© Esri"
 * (Q-02) or the map's fields. Everything works in writing.
 */
export function AssistantPanel({ id, open, onClose }: { id: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const titleId = useId();
  const panel = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [voiceNotice, setVoiceNotice] = useState<{ id: string; key: string } | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  /** The text in the field was spoken, at least in part: its answer is then read aloud (D-42). */
  const spoken = useRef(false);
  /** The question being answered was spoken. */
  const answerAloud = useRef(false);
  const chat = useAssistantChat();
  const position = usePosition();
  const voice = useReadAloud(useCallback((messageId: string, error: unknown) => {
    setVoiceNotice({ id: messageId, key: voiceErrorKey(error) });
  }, []));
  const recorder = useRecorder(
    ({ text: heard }) => {
      // The person checks and corrects the text: nothing is sent by itself.
      setText((current) => (current.trim() ? `${current.trim()} ${heard}` : heard));
      spoken.current = true;
      setStatus(t('assistant.mic.heard'));
      field.current?.focus();
    },
    (error) => { setStatus(''); setMicError(microphoneErrorKey(error)); },
  );

  useCoverHeight(panel, open);

  // Opening puts the focus in the message field. Closing stops the microphone and the voice.
  useEffect(() => {
    if (open) field.current?.focus();
    else {
      recorder.cancel();
      voice.stop();
    }
  }, [open]);

  // A new message scrolls to its start (only inside the panel: scrollIntoView could also move the map
  // screen). A new answer is read aloud when the person turned that on.
  const last = chat.entries.at(-1);
  useEffect(() => {
    const box = scroller.current;
    const message = box?.querySelector<HTMLElement>('ol > li:last-child');
    if (!last || !box || !message) return;
    box.scrollTop = message.offsetTop - box.offsetTop - 8;
    if (last.author === 'assistant' && (voice.enabled || answerAloud.current) && voice.supported && last.language) void voice.play(last.id, last.text, last.language);
  }, [last?.id]);

  useEffect(() => {
    if (recorder.state === 'recording') setMicError(null);
    if (recorder.state === 'recording') setStatus(t('assistant.mic.recording'));
    else if (recorder.state === 'transcribing') setStatus(t('assistant.mic.transcribing'));
  }, [recorder.state, t]);

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (chat.pending || !text.trim()) return;
    const sent = text;
    const wasSpoken = spoken.current;
    answerAloud.current = wasSpoken;
    spoken.current = false;
    if (wasSpoken) prepareVoice(); // While the press still counts: phones refuse a sound that starts later.
    setText('');
    setStatus('');
    setMicError(null);
    if (!(await chat.send(sent, position.current))) {
      setText(sent);
      spoken.current = wasSpoken;
    }
    field.current?.focus();
  };

  const onFieldKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends, Shift+Enter starts a new line. Not while an input method is composing a word.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) void submit(event);
  };

  const recording = recorder.state === 'recording';
  const micHelp = !recorder.supported ? t('assistant.mic.unsupported')
    : recorder.denied ? t('assistant.mic.denied')
    : t('assistant.mic.help', { seconds: RECORDING_MAX_SECONDS });

  return (
    <section
      ref={panel} id={id} aria-labelledby={titleId} hidden={!open}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } }}
      style={{ height: 'min(var(--chat-sheet-max), calc(100dvh - max(90px, var(--spacing-map-credits)) - var(--map-header-bottom, 0px) - 16px))' }}
      className="pointer-events-auto absolute inset-x-2 bottom-[max(90px,var(--spacing-map-credits))] z-3 flex flex-col overflow-hidden rounded-2xl border border-line-subtle bg-surface text-ink shadow-control [--chat-sheet-max:62dvh] sm:inset-x-auto sm:end-[18px] sm:w-[min(420px,calc(100%-36px))] sm:[--chat-sheet-max:44rem]"
    >
      <header className="flex items-center justify-between gap-2 border-b border-line-subtle px-3 py-1.5">
        <h2 id={titleId} className="text-base font-bold">{t('assistant.title')}</h2>
        <div className="flex items-center gap-1">
          <button
            type="button" role="switch" aria-checked={voice.enabled} disabled={!voice.supported} onClick={voice.toggle}
            aria-describedby={voice.supported ? undefined : `${id}-voice-help`}
            className={`${button} px-2 text-sm hover:bg-canvas aria-checked:bg-brand-50 aria-checked:text-brand-700`}
          >
            <Volume2 aria-hidden className="size-5 shrink-0" />
            <span>{t('assistant.voice.readAloud')}</span>
            {/* The state is said by the switch itself, and shown here by a mark, not by colour alone. */}
            <span aria-hidden className="grid size-5 place-items-center rounded border border-line text-xs">{voice.enabled ? '✓' : ''}</span>
          </button>
          <button type="button" onClick={onClose} aria-label={t('assistant.close')} className={`${button} hover:bg-canvas`}>
            <X aria-hidden className="size-5" />
          </button>
        </div>
      </header>

      {/* Takes the focus, so that the arrow keys can scroll it. */}
      <div ref={scroller} role="group" aria-label={t('assistant.title')} tabIndex={0} className="min-h-0 flex-1 overflow-y-auto px-3 py-3 focus-visible:-outline-offset-3">
        <p className="mb-2 text-sm">{t('assistant.intro')}</p>
        {usingFakeApi && (
          <p className="mb-2 flex items-start gap-1.5 rounded-lg bg-canvas p-2 text-xs text-ink-muted">
            <Info aria-hidden className="size-4 shrink-0" />
            <span>{t('assistant.demo')}</span>
          </p>
        )}
        <div className="mb-3 text-xs text-ink-muted">
          <p>{t('assistant.privacy')}</p>
          {/* Closes the panel: on a phone it would cover the page. */}
          <Link to="/trust" onClick={onClose} className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-4 focus-visible:focus-ring">
            {t('trust.link')}
          </Link>
        </div>
        {!voice.supported && <p id={`${id}-voice-help`} className="mb-3 text-xs text-ink-muted">{t('assistant.voice.unsupported')}</p>}

        <ChatThread label={t('assistant.conversation')}>
            {chat.entries.map((entry) => entry.author === 'user' ? (
              <ChatMessage key={entry.id} from="me">
                <span dir={textDirection(entry.text)} className="block">{entry.text}</span>
              </ChatMessage>
            ) : (
              <ChatMessage key={entry.id} from="assistant">
                {/* Each answer in its own language and direction: Tunisian in Arabic letters right to left, Arabizi left to right (D-35). */}
                <span lang={entry.language ?? undefined} dir={textDirection(entry.text)} className="block">{entry.text}</span>
                <MapChanges done={entry.done} />
                {entry.places.length > 0 && <RecommendedPlaces places={entry.places} headingId={`${entry.id}-places`} />}
                {entry.sources.length > 0 && <AnswerSources sources={entry.sources} />}
                {voice.supported && (
                  <span className="mt-2 flex flex-wrap gap-2 whitespace-normal">
                    <button
                      type="button" aria-label={t('assistant.voice.listenLabel')}
                      onClick={() => { setVoiceNotice(null); void voice.play(entry.id, entry.text, entry.language ?? 'fr'); }}
                      className={`${secondary} text-sm`}
                    >
                      <Volume2 aria-hidden className="size-4" />{t('assistant.voice.listen')}
                    </button>
                    <button
                      type="button" aria-label={t('assistant.voice.stopLabel')} disabled={voice.playingId !== entry.id} onClick={voice.stop}
                      className={`${secondary} text-sm`}
                    >
                      <Square aria-hidden className="size-4" />{t('assistant.voice.stop')}
                    </button>
                  </span>
                )}
                <span role="status" className="mt-1 block whitespace-normal text-sm text-ink-muted empty:hidden">
                  {voice.preparing && voice.playingId === entry.id ? t('assistant.voice.preparing') : null}
                </span>
                {voiceNotice?.id === entry.id && <span className="mt-1 block whitespace-normal text-sm text-ink-muted">{t(voiceNotice.key as 'assistant.voice.noVoice')}</span>}
              </ChatMessage>
            ))}
        </ChatThread>
      </div>

      <div className="border-t border-line-subtle px-3 pt-2 pb-3">
        <FormAlert>{chat.error ? t(assistantErrorKey(chat.error) as 'errors.unknown') : micError && t(micError as 'errors.unknown')}</FormAlert>
        <p role="status" className="text-sm empty:hidden">
          {chat.pending ? <span className="motion-safe:animate-pulse">{t('assistant.thinking')}</span> : status}
        </p>
        <ResetMapButton className="mt-1 text-sm" />
        {position.state !== 'none' && (
          <p className="mt-1 text-sm" role="status">{t(`assistant.position.${position.state}`)}</p>
        )}

        <form onSubmit={submit} className="mt-2">
          <label htmlFor={`${id}-field`} className="sr-only">{t('assistant.input')}</label>
          <div className="flex items-stretch gap-2">
            <textarea
              ref={field} id={`${id}-field`} value={text} rows={2} maxLength={QUESTION_MAX} dir="auto"
              placeholder={t('assistant.input')} aria-describedby={`${id}-mic-help`}
              onChange={(event) => {
                setText(event.target.value);
                if (!event.target.value.trim()) spoken.current = false; // A new message, written this time.
              }} onKeyDown={onFieldKey}
              className="block min-w-0 flex-1 resize-none rounded-xl border border-line bg-surface px-3 py-2 text-base text-ink placeholder:text-ink-muted"
            />
            <button type="submit" disabled={chat.pending || !text.trim()} className={`${button} bg-brand-700 px-4 text-white hover:bg-brand-800`}>
              <Send aria-hidden className="size-4 rtl:-scale-x-100" />{t('assistant.send')}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!recorder.supported || recorder.denied || recorder.state === 'asking' || recorder.state === 'transcribing'}
              onClick={recording ? recorder.stop : () => {
                voice.stop(); // The microphone must not hear the answer.
                void recorder.start();
              }}
              aria-label={t(recording ? 'assistant.mic.stop' : 'assistant.mic.start')}
              className={`${button} border px-3 ${recording ? 'border-danger bg-danger text-white' : 'border-line bg-surface text-ink hover:bg-canvas'}`}
            >
              {recording
                ? <><Square aria-hidden className="size-4 fill-current" /><span aria-hidden className="motion-safe:animate-pulse">●</span></>
                : <Mic aria-hidden className="size-5" />}
            </button>
            {position.state === 'ready' ? (
              <button type="button" onClick={position.forget} className={`${secondary} border-brand-700 text-sm`}>
                <LocateFixed aria-hidden className="size-4" />{t('assistant.position.cancel')}
              </button>
            ) : (
              <button type="button" onClick={position.ask} disabled={['locating', 'denied', 'unsupported'].includes(position.state)} className={`${secondary} text-sm`}>
                <LocateFixed aria-hidden className="size-4" />{t('assistant.position.use')}
              </button>
            )}
          </div>
          <p id={`${id}-mic-help`} className="mt-1 text-xs text-ink-muted">{micHelp}</p>
        </form>
      </div>
    </section>
  );
}
