import { Fragment, useEffect, useRef, useState } from 'react';
import { ArrowRight, MessageCircle, Send, X } from 'lucide-react';
import { Button, ChatMessage, ChatThread, cx, TextField } from '@dauphine-ey/ui';
import { Notice } from '../../components/common';
import { config } from '../../config';
import { STATE_LABELS } from '../../domain/coverage';
import { CRITERIA, type CriterionCode } from '../../domain/ontology';
import { GeneratedCard } from '../../genui/GeneratedCard';
import { cardsFor } from '../../genui/schema';
import { useAuditActions } from './AuditContext';
import { showCriterion } from './CriterionSlot';
import type { AuditState } from './useAudit';

/** The assistant, next to the form: a column on a wide screen, a sheet opened by a button on a smaller one. */
export function AssistantPanel({ state }: { state: AuditState }) {
  const { audit, canEdit } = useAuditActions();
  const [open, setOpen] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);

  // Only used by the sheet: on a wide screen the panel never opens nor closes.
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open) title.current?.focus();
    // Not when a criterion was just chosen: the focus is already on it.
    else if (wasOpen.current && panel.current?.contains(document.activeElement)) opener.current?.querySelector('button')?.focus();
    wasOpen.current = open;
  }, [open]);

  function show(criterion: CriterionCode) {
    showCriterion(criterion);
    setOpen(false);
  }

  return (
    <>
      <div ref={opener} className={cx('fixed end-4 bottom-4 z-20 xl:hidden', open && 'invisible')}>
        <Button className="shadow-lg" aria-expanded={open} onPress={() => setOpen(true)}>
          <MessageCircle aria-hidden /> Assistant
        </Button>
      </div>
      <aside
        ref={panel}
        aria-labelledby="assistant"
        onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}
        className={cx(
          'flex min-w-0 flex-col border border-line-subtle bg-canvas',
          'max-xl:fixed max-xl:end-0 max-xl:bottom-0 max-xl:z-30 max-xl:h-[80dvh] max-xl:w-full max-xl:max-w-lg max-xl:rounded-t-2xl max-xl:shadow-2xl',
          'xl:sticky xl:top-8 xl:h-[calc(100dvh-6rem)] xl:rounded-2xl',
          !open && 'max-xl:hidden',
        )}
      >
        <header className="flex items-start justify-between gap-2 border-b border-line-subtle px-4 py-3">
          <div>
            <h2 ref={title} id="assistant" tabIndex={-1} className="font-semibold outline-none">Assistant</h2>
            <p className="text-sm text-ink-muted">
              {config.demo
                ? 'Démonstration : un script à mots-clés répond, pas une intelligence artificielle.'
                : 'Décrivez ce que vous voyez : il prépare le formulaire, vous confirmez.'}
            </p>
          </div>
          <Button variant="ghost" className="xl:hidden" aria-label="Fermer l’assistant" onPress={() => setOpen(false)}><X aria-hidden /></Button>
        </header>
        <Conversation state={state} isOpen={open} onShow={show} />
        {canEdit && audit.status === 'in_progress' && state.draft !== undefined && <Composer state={state} />}
        {canEdit && audit.status === 'awaiting_confirmation' && (
          <div className="p-4"><Notice>La visite est terminée : l’assistant ne lit plus de message. Corrigez les critères dans le formulaire.</Notice></div>
        )}
      </aside>
    </>
  );
}

function Conversation({ state, isOpen, onShow }: { state: AuditState; isOpen: boolean; onShow: (criterion: CriterionCode) => void }) {
  const { audit } = useAuditActions();
  const { messages, outbox, sending } = state;
  const scroller = useRef<HTMLDivElement>(null);
  const waiting = outbox.filter((item) => item.kind === 'message');
  const last = messages.at(-1);

  // Only the conversation moves, never the form.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [messages.length, waiting.length, sending, isOpen, state.aiUnavailable]);

  return (
    <div
      ref={scroller} role="group" aria-label="Messages" tabIndex={0}
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4"
    >
      {messages.length + waiting.length === 0 && (
        <p className="text-ink-muted">Commencez par l’entrée. {CRITERIA.wheelchair_ramps.question}</p>
      )}
      <ChatThread label="Conversation avec l’assistant d’audit">
        {messages.map((message, index) => (
          <Fragment key={message.id}>
            <ChatMessage from={message.author === 'auditor' ? 'me' : 'assistant'} time={new Date(message.created_at)}>
              {message.text}
            </ChatMessage>
            {message.author === 'chatbot' && cardsFor(message, messages[index - 1], audit.evidence).map((card, position) => (
              // The answer already announces them.
              <li key={position} aria-live="off">
                {'criterionId' in card ? <FormLink criterion={card.criterionId} onShow={onShow} /> : <GeneratedCard instruction={card} />}
              </li>
            ))}
          </Fragment>
        ))}
        {waiting.map((item) => (
          <Fragment key={item.id}>
            <ChatMessage from="me" time={new Date(item.createdAt)}>{item.text}</ChatMessage>
            <li className="self-end text-sm text-ink-muted">{sending ? 'Envoi…' : 'Pas encore envoyé'}</li>
          </Fragment>
        ))}
        {sending && waiting.length > 0 && <li className="text-sm text-ink-muted">L’assistant lit votre message…</li>}
      </ChatThread>
      {state.aiUnavailable && (
        <Notice tone="warning" title="L’assistant IA ne répond pas" live>
          Votre message est enregistré sur le serveur. Réessayez plus tard, ou remplissez les critères à la main.
        </Notice>
      )}
      {last?.author === 'auditor' && waiting.length === 0 && audit.status === 'in_progress' && (
        <Button variant="secondary" className="self-start" isDisabled={sending || !state.online} onPress={() => void state.sendMessage(last.text)}>
          Redemander une réponse
        </Button>
      )}
    </div>
  );
}

/** The form is filled in one place only: the conversation points to it. */
function FormLink({ criterion, onShow }: { criterion: CriterionCode; onShow: (criterion: CriterionCode) => void }) {
  const { coverage } = useAuditActions();
  return (
    <button
      type="button" onClick={() => onShow(criterion)}
      className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-start hover:bg-brand-50"
    >
      <span>
        <span className="sr-only">Voir dans le formulaire : </span>
        <span className="font-medium text-brand-700">{CRITERIA[criterion].label}</span>{' '}
        <span className="block text-sm text-ink-muted">{STATE_LABELS[coverage.states[criterion]]}</span>
      </span>
      <ArrowRight aria-hidden className="size-5 shrink-0 text-brand-700" />
    </button>
  );
}

function Composer({ state }: { state: AuditState }) {
  const [text, setText] = useState(state.draft?.text ?? '');
  const empty = text.trim() === '';

  async function send() {
    if (empty || state.sending) return;
    const message = text.trim();
    setText('');
    await state.sendMessage(message);
  }

  return (
    <form
      className="flex flex-col gap-2 border-t border-line-subtle p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <TextField
        label="Votre observation" multiline rows={2} value={text} maxLength={4000}
        placeholder="Exemple : la rampe est large, mais encombrée."
        onChange={(value) => {
          setText(value);
          void state.saveText(value);
        }}
        onKeyDown={(event) => {
          // Enter sends, Shift+Enter starts a new line. Not while an input method is composing a word.
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          void send();
        }}
      />
      <Button type="submit" className="self-end" isDisabled={empty || state.sending}>
        <Send aria-hidden /> {state.online ? 'Envoyer' : 'Garder'}
      </Button>
    </form>
  );
}
