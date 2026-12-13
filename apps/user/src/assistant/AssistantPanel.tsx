import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { Link } from 'react-router';
import { Check, ChevronUp, Info, LocateFixed, Mic, PanelBottom, PanelRight, Send, SlidersHorizontal, Square, Trash2, Volume2, X } from 'lucide-react';
import { textDirection, useLanguage, useListFormat, useTranslation } from '@dauphine-ey/i18n';
import { ChatMessage, ChatThread, cx, useUi } from '@dauphine-ey/ui';
import { prepareVoice, QUESTION_MAX, RECORDING_MAX_SECONDS, usingFakeApi } from '../api';
import wave from '../assets/assistant.webp';
import { useAuth } from '../auth/AuthContext';
import { categoryLabel } from '../data/category';
import { governorateLabel } from '../data/governorates';
import { usePlaces } from '../places/PlacesContext';
import { usePreferences } from '../places/preferences';
import { FormAlert } from '../components/form/FormAlert';
import { assistantErrorKey, microphoneErrorKey, voiceErrorKey } from './errorKey';
import { AssistantFace } from './AssistantFace';
import { setPlacement, showAnswerPlaces, useCanDock, useDocked, useShownAnswer } from './assistantLayout';
import { setAssistantOpen } from './assistantOpen';
import { LocalAnswerView, LocalPlaces } from './LocalAnswerView';
import { LoginPrompt } from './LoginPrompt';
import { MapChanges, ResetMapButton } from './MapChanges';
import { AnswerSources } from './AnswerSources';
import { PreparedQuestions } from './PreparedQuestions';
import { ProfileAnswer } from './ProfileAnswer';
import { PlacesAside, RecommendedPlaces } from './RecommendedPlaces';
import { useShareChats } from './shareChats';
import { useAssistantChat, type ChatEntry } from './useAssistantChat';
import { usePosition } from './usePosition';
import { useReadAloud } from './useReadAloud';
import { useRecorder } from './useRecorder';

const button = 'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-xl font-medium disabled:cursor-not-allowed disabled:opacity-60';
/** What can be added to a question: on or off. */
const extra = `${button} border border-line bg-surface px-2.5 text-xs font-semibold text-ink hover:bg-canvas aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-ink`;
const secondary = `${button} border border-line bg-surface px-3 text-ink hover:bg-canvas`;

/** The preferences in words, for a question to the AI. Empty without preferences. */
function useDescribePreferences(): string {
  const { t } = useTranslation();
  const { strings } = useUi();
  const { language } = useLanguage();
  const list = useListFormat();
  const { needs, categories, governorate } = usePreferences().preferences;
  const parts = [
    ...needs.map((need) => strings.needs[need]), ...categories.map((category) => categoryLabel(t, category)),
    ...(governorate ? [governorateLabel(governorate, language)] : []),
  ];
  return parts.length > 0 ? t('local.preferences', { list: list(parts) }) : '';
}

/**
 * Tells the page how much of the screen something of the assistant covers, so that the map and its controls keep clear of it:
 * - `panel`, the side panel or the phone's sheet: its height (`--chat-cover`) and its width from the end side (`--chat-inline`);
 * - `dock`, the bar at the bottom of the map: its height (`--dock-cover`);
 * - `places`, the recommended places, in the room of the list: their width from the start side (`--panel-inline`).
 */
function useCover(box: RefObject<HTMLElement | null>, active: boolean, kind: 'panel' | 'dock' | 'places') {
  useEffect(() => {
    const element = box.current;
    const root = document.documentElement;
    if (!active || !element) return;
    let mine = '';
    const update = () => {
      const area = element.getBoundingClientRect();
      if (area.height === 0) return; // Hidden: nothing is covered.
      const fromEnd = getComputedStyle(element).direction === 'rtl' ? area.right : window.innerWidth - area.left;
      if (kind === 'places') {
        // The place it has in the page, not the one on the screen: it is still sliding in.
        const { offsetLeft, offsetWidth } = element;
        const fromStart = getComputedStyle(element).direction === 'rtl' ? window.innerWidth - offsetLeft : offsetLeft + offsetWidth;
        mine = `${Math.ceil(fromStart)}px`;
        return root.style.setProperty('--panel-inline', mine);
      }
      const height = `${Math.ceil(window.innerHeight - area.top + 8)}px`;
      // With the soft start of the glass above it, which must not cover the credits of the map.
      if (kind === 'dock') root.style.setProperty('--dock-cover', `${parseInt(height) + 40}px`);
      if (kind === 'panel') root.style.setProperty('--chat-cover', height);
      if (kind === 'panel') root.style.setProperty('--chat-inline', `${Math.ceil(fromEnd + (element.classList.contains('assistant-side') ? 44 : 8))}px`);
    };
    update();
    if (kind === 'panel') root.dataset.chatOpen = '';
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(element);
    element.addEventListener('animationend', update); // It was measured while it slid in.
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      element.removeEventListener('animationend', update);
      window.removeEventListener('resize', update);
      if (kind === 'panel') delete root.dataset.chatOpen;
      // The list or a place may have taken this room since.
      if (kind === 'places') return void (root.style.getPropertyValue('--panel-inline') === mine && root.style.removeProperty('--panel-inline'));
      for (const name of kind === 'dock' ? ['--dock-cover'] : ['--chat-cover', '--chat-inline']) root.style.removeProperty(name);
    };
  }, [box, active, kind]);
}

interface Props {
  id: string;
  open: boolean;
  /** Under the login page: the conversation waits, out of sight. */
  covered: boolean;
  onClose: () => void;
}

/**
 * The message field grows with its text, typed or spoken, so that all of it can be checked before sending. CSS does it
 * (`field-sizing`). This is for browsers that do not know it yet.
 */
function useGrowingField(field: RefObject<HTMLTextAreaElement | null>, text: string) {
  useLayoutEffect(() => {
    const element = field.current;
    if (!element || typeof CSS === 'undefined' || CSS.supports?.('field-sizing', 'content')) return;
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight + element.offsetHeight - element.clientHeight}px`;
  }, [field, text]);
}

/**
 * The assistant (CONTEXT.md 8.9): a conversation, the map actions of each answer, the places behind it, and optional
 * voice (D-26). On a large screen it is a bar along the bottom of the map, always there, which opens upwards for the
 * conversation, floating on the map, with the recommended places in the room of the list; the person can move it to a panel on the side.
 * On a phone it is a sheet. Ready questions are free to use; writing or speaking needs an account.
 */
export function AssistantPanel({ id, open, covered, onClose }: Props) {
  const { t } = useTranslation();
  const titleId = useId();
  const panel = useRef<HTMLElement>(null);
  const places = useRef<HTMLElement>(null);
  const logInLink = useRef<HTMLAnchorElement>(null);
  const { account, checking } = useAuth();
  const mustLogIn = account === null && !checking;
  const [triedVoice, setTriedVoice] = useState(false);
  const canDock = useCanDock();
  const docked = useDocked();
  const shownAnswer = useShownAnswer();
  const { highlightedIds, places: known, fitPlaces, clear, selectedId } = usePlaces();
  /** Opened by a ready question: the focus stays on it, and no keyboard comes up on a touch screen. */
  const quiet = useRef(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  useGrowingField(field, text);
  const [status, setStatus] = useState('');
  const [voiceNotice, setVoiceNotice] = useState<{ id: string; key: string } | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  /** The text in the field was spoken, at least in part: its answer is then read aloud (D-42). */
  const spoken = useRef(false);
  /** The question being answered was spoken. */
  const answerAloud = useRef(false);
  const chat = useAssistantChat(account?.id);
  const [share, setShare] = useShareChats();
  const describe = useDescribePreferences();
  const [withPreferences, setWithPreferences] = useState(false);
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

  const answer = chat.entries.find((entry) => entry.id === shownAnswer);
  // An open place takes their room. They come back when it closes.
  const showPlaces = answer !== undefined && !covered && selectedId === null;
  useCover(panel, open && !docked && !covered, 'panel');
  useCover(panel, docked && !covered, 'dock');
  useCover(places, showPlaces, 'places');

  // The places of a new answer come beside the map. They leave with "back to the normal map".
  const newest = chat.entries.at(-1);
  useEffect(() => {
    if (newest?.id === chat.restoredId.current) return;
    if (newest?.author === 'assistant' && answerPlaces(newest)) showAnswerPlaces(newest.id);
    else if (newest?.local?.kind === 'compare') showAnswerPlaces(null);
  }, [newest?.id]);
  const highlighted = highlightedIds !== null;
  const wasHighlighted = useRef(highlighted);
  useEffect(() => {
    if (wasHighlighted.current && !highlighted) showAnswerPlaces(null);
    wasHighlighted.current = highlighted;
  }, [highlighted]);

  // The map was framed before the recommendations took their side: once they are in place, it is framed beside them.
  useEffect(() => {
    if (!showPlaces || selectedId !== null || !highlightedIds) return;
    const timer = setTimeout(() => fitPlaces(known.filter(({ id: place }) => new Set(highlightedIds).has(place))), 280);
    return () => clearTimeout(timer);
  }, [showPlaces, shownAnswer]);

  // An open place comes first: the bar folds, and the conversation waits in it.
  useEffect(() => {
    if (docked && selectedId !== null && open) setAssistantOpen(false);
  }, [selectedId]);

  // Logging out ends the conversation: the next person on this device must not read it.
  const moveButton = useRef<HTMLButtonElement>(null);
  const person = useRef(account?.id);
  useEffect(() => {
    if (person.current && !account) { chat.clear(); setText(''); showAnswerPlaces(null); }
    if (account) setTriedVoice(false);
    person.current = account?.id;
  }, [account, chat.clear]);

  // Back from the login page, the message that was started is still there, ready to send.
  const wasCovered = useRef(covered);
  useEffect(() => {
    if (wasCovered.current && !covered && account && text.trim()) {
      if (!docked) setAssistantOpen(true);
      requestAnimationFrame(() => field.current?.focus());
    }
    wasCovered.current = covered;
  }, [covered]);

  // Opening puts the focus in the message field. Closing stops the microphone and the voice.
  useEffect(() => {
    if (open && !covered) {
      if (!quiet.current) field.current?.focus();
      quiet.current = false;
    } else {
      recorder.cancel();
      voice.stop();
    }
  }, [open, covered]);

  /** The bar opens upwards, to show the answer that comes. */
  const unfold = () => {
    if (open) return;
    quiet.current = true;
    setAssistantOpen(true);
  };

  // A new message scrolls to its start (only inside the panel: scrollIntoView could also move the map
  // screen). A new answer is read aloud when the person turned that on.
  const read = useRef<string | null>(null);
  const last = newest;
  useEffect(() => {
    const box = scroller.current;
    if (!open) return;
    const message = box?.querySelector<HTMLElement>('ol > li:last-child');
    if (!last || !box || !message) return;
    // On a short screen the whole panel scrolls, under its header.
    if (getComputedStyle(box).overflowY === 'visible') panel.current!.scrollTop = message.offsetTop - 64;
    else box.scrollTop = message.offsetTop - box.offsetTop - 8;
    if (read.current === last.id) return; // Unfolding the bar again must not read the answer twice.
    read.current = last.id;
    if (last.author === 'assistant' && !last.profile && !last.local && (voice.enabled || answerAloud.current) && voice.supported && last.language) void voice.play(last.id, last.text, last.language);
  }, [last?.id, open]);

  useEffect(() => {
    if (recorder.state === 'recording') setMicError(null);
    if (recorder.state === 'recording') setStatus(t('assistant.mic.recording'));
    else if (recorder.state === 'transcribing') setStatus(t('assistant.mic.transcribing'));
  }, [recorder.state, t]);

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (chat.pending || !text.trim()) return;
    if (mustLogIn) return logInLink.current?.focus();
    unfold();
    // Added where the person can see it, and only when they asked for it: a need is sensitive (CONTEXT.md 8).
    const sent = withPreferences ? `${text.trim()} (${describe})` : text;
    const wasSpoken = spoken.current;
    answerAloud.current = wasSpoken;
    spoken.current = false;
    if (wasSpoken) prepareVoice(); // While the press still counts: phones refuse a sound that starts later.
    setText('');
    setStatus('');
    setMicError(null);
    if (!(await chat.send(sent, position.current))) {
      setText(text);
      spoken.current = wasSpoken;
    }
    field.current?.focus();
  };

  const onFieldKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends, Shift+Enter starts a new line. Not while an input method is composing a word.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) void submit(event);
  };

  const recording = recorder.state === 'recording';
  const micReady = recorder.supported && !recorder.denied;
  const micHelp = !recorder.supported ? t('assistant.mic.unsupported')
    : recorder.denied ? t('assistant.mic.denied')
    : t('assistant.mic.help', { seconds: RECORDING_MAX_SECONDS });

  const face = <AssistantFace className="size-9" />;
  const questions = (
    <PreparedQuestions
      compact={docked}
      onAsk={(...question) => { unfold(); chat.answerFromProfile(...question); }}
      onAskLocal={async (question, best) => { unfold(); await chat.askLocally(question, await position.current(), best); }}
    />
  );
  const readAloud = (
    <button
      type="button" role="switch" aria-checked={voice.enabled} disabled={!voice.supported} onClick={voice.toggle} title={t('assistant.voice.readAloud')}
      aria-describedby={voice.supported ? undefined : `${id}-voice-help`}
      className={`${button} px-2 text-sm hover:bg-canvas aria-checked:bg-accent-soft aria-checked:text-accent-ink`}
    >
      <Volume2 aria-hidden className="size-5 shrink-0" />
      <span className="sr-only">{t('assistant.voice.readAloud')}</span>
      {/* The state is said by the switch itself, and shown here by a mark, not by colour alone. */}
      <span aria-hidden className="grid size-5 place-items-center rounded border border-line text-xs">{voice.enabled ? '✓' : ''}</span>
    </button>
  );
  const move = () => {
    setPlacement(docked ? 'side' : 'bottom');
    quiet.current = true;
    if (docked) setAssistantOpen(true);
    requestAnimationFrame(() => moveButton.current?.focus());
  };
  const place = canDock && (
    <button ref={moveButton} type="button" onClick={move} aria-label={t(docked ? 'assistant.toSide' : 'assistant.toBottom')} title={t(docked ? 'assistant.toSide' : 'assistant.toBottom')} className={`${button} hover:bg-canvas`}>
      {docked ? <PanelRight aria-hidden className="size-5 rtl:-scale-x-100" /> : <PanelBottom aria-hidden className="size-5" />}
    </button>
  );
  const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && open) { event.stopPropagation(); onClose(); } };
  const conversation = (
    <>
        {chat.entries.length === 0 && <p className="mb-2 text-sm">{t('assistant.intro')} {t('assistant.ai')} {share && t('assistant.shareNotice')}</p>}
        {usingFakeApi && (
          <p className="mb-2 flex items-start gap-1.5 rounded-lg bg-canvas p-2 text-xs text-ink-muted">
            <Info aria-hidden className="size-4 shrink-0" />
            <span>{t('assistant.demo')}</span>
          </p>
        )}
        <details className="mb-3 text-xs text-ink-muted">
          <summary className="min-h-6 w-fit cursor-pointer font-semibold underline underline-offset-2">{t('assistant.privacyTitle')}</summary>
          <p className="mt-1">{t('assistant.privacy')}</p>
          <Link to="/trust" className="inline-flex min-h-11 items-center font-semibold text-accent-ink underline underline-offset-4 focus-visible:focus-ring">{t('trust.link')}</Link>
          <label className="mt-1 flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
            <input type="checkbox" checked={share} onChange={(event) => setShare(event.target.checked)} className="size-5 shrink-0 accent-accent" />{t('assistant.share')}
          </label>
          {chat.entries.length > 0 && (
            <button type="button" onClick={() => { chat.clear(); showAnswerPlaces(null); field.current?.focus(); }} className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-accent bg-surface px-3 text-sm font-semibold text-accent-ink hover:bg-accent-soft">
              <Trash2 aria-hidden className="size-4" />{t('assistant.erase')}
            </button>
          )}
          {micReady && <p id={`${id}-mic-help`} className="mt-1">{micHelp}</p>}
        </details>
        {!voice.supported && <p id={`${id}-voice-help`} className="mb-3 text-xs text-ink-muted">{t('assistant.voice.unsupported')}</p>}

        <ChatThread label={t('assistant.conversation')}>
            {chat.entries.map((entry) => entry.author === 'user' ? (
              <ChatMessage key={entry.id} from="me">
                <span dir={textDirection(entry.text)} className="block">{entry.text}</span>
              </ChatMessage>
            ) : entry.profile ? (
              <ChatMessage key={entry.id} from="assistant" avatar={face}><ProfileAnswer {...entry.profile} /></ChatMessage>
            ) : entry.local ? (
              <ChatMessage key={entry.id} from="assistant" avatar={face}><LocalAnswerView result={entry.local} headingId={`${entry.id}-places`} aside={docked} /><MapChanges done={entry.done} /></ChatMessage>
            ) : (
              <ChatMessage key={entry.id} from="assistant" avatar={face}>
                {/* Each answer in its own language and direction: Tunisian in Arabic letters right to left, Arabizi left to right (D-35). */}
                <span lang={entry.language ?? undefined} dir={textDirection(entry.text)} className="block">{entry.text}</span>
                <MapChanges done={entry.done} />
                {entry.places.length > 0 && (docked ? <PlacesAside /> : <RecommendedPlaces places={entry.places} headingId={`${entry.id}-places`} />)}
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
    </>
  );
  const write = (
    <>
        <FormAlert>{chat.error ? t(assistantErrorKey(chat.error) as 'errors.unknown') : micError && t(micError as 'errors.unknown')}</FormAlert>
        <p role="status" className="text-sm empty:hidden">
          {chat.pending ? <span className="motion-safe:animate-pulse">{t('assistant.thinking')}</span> : status}
        </p>
        <ResetMapButton className="mt-1 text-sm sm:hidden" />
        {position.state !== 'none' && (
          <p className="mt-1 text-sm" role="status">{t(`assistant.position.${position.state}`)}</p>
        )}

        {!docked && <div className="mt-1">{questions}</div>}
        {mustLogIn && (text.trim() !== '' || triedVoice) && <div role="status" className="mt-2"><LoginPrompt first={logInLink} /></div>}
        <form onSubmit={submit} className={docked ? 'mt-1 flex flex-wrap items-center gap-2' : cx('mt-2', !canDock && 'sticky bottom-0 bg-surface pt-1 pb-3')}>
          <label htmlFor={`${id}-field`} className="sr-only">{t('assistant.input')}</label>
          <div className="flex min-w-0 flex-1 basis-72 items-end gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={!recorder.supported || recorder.denied || recorder.state === 'asking' || recorder.state === 'transcribing'}
              onClick={recording ? recorder.stop : () => {
                if (mustLogIn) { setTriedVoice(true); requestAnimationFrame(() => logInLink.current?.focus()); return; }
                voice.stop(); // The microphone must not hear the answer.
                void recorder.start();
              }}
              aria-label={t(recording ? 'assistant.mic.stop' : 'assistant.mic.start')}
              className={`${button} border px-3 ${recording ? 'border-danger bg-danger text-on-danger' : 'border-line bg-surface text-ink hover:bg-canvas'}`}
            >
              {recording
                ? <><Square aria-hidden className="size-4 fill-current" /><span aria-hidden className="motion-safe:animate-pulse">●</span></>
                : <Mic aria-hidden className="size-5" />}
            </button>
            <textarea
              ref={field} id={`${id}-field`} value={text} rows={1} maxLength={QUESTION_MAX} dir="auto"
              placeholder={t(docked ? 'assistant.placeholder' : 'assistant.input')} aria-describedby={`${id}-mic-help`}
              onChange={(event) => {
                setText(event.target.value);
                if (!event.target.value.trim()) spoken.current = false; // A new message, written this time.
              }} onKeyDown={onFieldKey}
              className={cx(
                'block field-sizing-content min-h-11 min-w-0 flex-1 resize-none rounded-xl border border-line bg-surface px-3 py-2 text-base text-ink placeholder:text-ink-muted',
                // Then it scrolls. Beside the map, what is above it (about 32rem at most) must still fit in the window.
                canDock ? 'max-h-[clamp(4.5rem,100dvh-32rem,12rem)]' : 'max-h-[min(15rem,40dvh)]',
              )}
            />
            <button type="submit" aria-label={t('assistant.send')} title={t('assistant.send')} disabled={chat.pending || !text.trim()} className={`${button} bg-fill px-3 text-on-fill sm:px-4 hover:bg-fill-strong`}>
              <Send aria-hidden className="size-5 rtl:-scale-x-100" />
            </button>
            <button
              type="button" aria-pressed={position.state === 'ready'} onClick={position.state === 'ready' ? position.forget : position.ask}
              disabled={['locating', 'denied', 'unsupported'].includes(position.state)}
              aria-label={t(position.state === 'ready' ? 'assistant.position.cancel' : 'assistant.position.use')}
              title={t(position.state === 'ready' ? 'assistant.position.cancel' : 'assistant.position.use')}
              className={`${button} shrink-0 border ${position.state === 'ready' ? 'border-accent bg-accent-soft text-accent-ink' : 'border-line bg-surface text-ink hover:bg-canvas'}`}
            >
              <LocateFixed aria-hidden className="size-5" />
            </button>
          </div>
          {describe && (
            <button type="button" aria-pressed={withPreferences} onClick={() => setWithPreferences(!withPreferences)} className={cx(extra, !docked && 'mt-2')}>
              {withPreferences ? <Check aria-hidden className="size-4" /> : <SlidersHorizontal aria-hidden className="size-4" />}{t('local.withPreferences')}
            </button>
          )}
          {/* Why the microphone cannot be used, in sight. Its normal help is above the conversation. */}
          {!micReady && <p id={`${id}-mic-help`} className="mt-2 text-xs text-ink-muted">{micHelp}</p>}
        </form>
    </>
  );

  if (docked) {
    return (
      <>
        {/* The bar. The conversation opens above it, and the places of the answer take the room of the list. */}
        <section ref={panel} id={id} aria-labelledby={titleId} hidden={covered} onKeyDown={onKeyDown} className="assistant-dock assistant-glass pointer-events-auto absolute bottom-3 z-3 flex flex-col rounded-3xl text-ink">
          <h2 id={titleId} className="sr-only">{t('assistant.title')}</h2>
          <div ref={scroller} role="group" aria-label={t('assistant.conversation')} tabIndex={0} hidden={!open} className="assistant-talk reveal min-h-0 overflow-y-auto overscroll-contain rounded-3xl px-4 pt-6 pb-2 focus-visible:-outline-offset-3">
            {conversation}
          </div>
          <div className="flex items-end gap-3 p-2.5 ps-3">
            <img src={wave} alt="" draggable={false} className="pointer-events-none -mt-7 h-27 w-auto shrink-0 self-end max-lg:hidden" />
            <AssistantFace className="size-11 self-start lg:hidden" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <div className="min-w-0 flex-1">{questions}</div>
                {readAloud}
                {place}
                <button type="button" aria-expanded={open} aria-label={t(open ? 'assistant.fold' : 'assistant.unfold')} title={t(open ? 'assistant.fold' : 'assistant.unfold')} onClick={() => (open ? onClose() : setAssistantOpen(true))} className={`${button} hover:bg-canvas`}>
                  <ChevronUp aria-hidden className={cx('size-5 transition-transform duration-200', open && 'rotate-180')} />
                </button>
              </div>
              {write}
            </div>
          </div>
        </section>
        {showPlaces && (
          <aside ref={places} aria-labelledby={`${id}-places`} className="assistant-places slide-in pointer-events-auto absolute z-3 flex flex-col rounded-3xl bg-surface text-ink shadow-float">
            <div className="flex items-center justify-between gap-2 border-b border-line-subtle py-1.5 ps-4 pe-2">
              <p className="flex items-center gap-2"><AssistantFace className="size-8" /><span id={`${id}-places`} className="font-bold">{t('assistant.places.title')}</span></p>
              <button type="button" aria-label={t('assistant.places.close')} title={t('assistant.places.close')} onClick={() => { showAnswerPlaces(null); if (highlighted) clear(); field.current?.focus(); }} className={`${button} hover:bg-canvas`}>
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
              {answer.local ? <LocalPlaces ids={answer.local.ids} headingId={`${id}-places-list`} /> : <RecommendedPlaces places={answer.places} headingId={`${id}-places-list`} titled={false} />}
            </div>
          </aside>
        )}
      </>
    );
  }

  return (
    <section
      ref={panel} id={id} aria-labelledby={titleId} hidden={!open || covered} onKeyDown={onKeyDown}
      style={{ height: 'min(var(--chat-sheet-max), calc(100dvh - var(--bar-bottom, 0px) - 24px))' }}
      className={cx(
        // Beside the map: the same glass as the bar. On a phone it covers the map, so it stays a plain sheet.
        canDock ? 'assistant-glass assistant-side' : 'overflow-hidden bg-surface shadow-float',
        'chat-panel slide-up pointer-events-auto absolute inset-x-2 bottom-2 sm:bottom-3 z-3 flex flex-col rounded-3xl text-ink [--chat-sheet-max:80dvh] sm:inset-x-auto sm:end-3 sm:w-[min(27rem,calc(100%-36px))] lg:w-[clamp(27rem,40vw,38rem)] sm:[--chat-sheet-max:100dvh] short:inset-2! short:z-4 short:h-auto! short:w-auto! short:scroll-pt-16 short:overflow-y-auto',
      )}
    >
      <header className={cx('flex items-center justify-between gap-2 px-3 py-1.5 short:sticky short:top-0 short:z-1 short:bg-surface', !canDock && 'border-b border-line-subtle')}>
        <h2 id={titleId} className="flex items-center gap-2 text-base font-bold"><AssistantFace className="size-9" />{t('assistant.title')}</h2>
        <div className="flex items-center">
          {readAloud}
          {place}
          <button type="button" onClick={onClose} aria-label={t('assistant.close')} className={`${button} hover:bg-canvas`}>
            <X aria-hidden className="size-5" />
          </button>
        </div>
      </header>

      {/* Takes the focus, so that the arrow keys can scroll it. */}
      <div ref={scroller} role="group" aria-label={t('assistant.title')} tabIndex={0} className={cx('min-h-0 flex-1 overflow-y-auto px-3 py-3 focus-visible:-outline-offset-3 short:flex-none short:overflow-visible', canDock && 'assistant-talk')}>
        {conversation}
      </div>
      {/* On a phone, what is above the field scrolls when a long message needs the room: the field and its buttons stay in sight. */}
      <div className={cx('px-3 pt-2', canDock ? 'pb-3' : 'min-h-0 overflow-y-auto border-t border-line-subtle short:shrink-0 short:overflow-visible')}>{write}</div>
    </section>
  );
}

/** Whether an answer recommends places, to show beside the map. A comparison stays in the conversation, as a table. */
const answerPlaces = (entry: ChatEntry) => entry.places.length > 0 || (entry.local?.kind === 'places' && entry.local.ids.length > 0);
