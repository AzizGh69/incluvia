import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Send } from 'lucide-react';
import { Button, ChatMessage, ChatThread, TextField } from '@dauphine-ey/ui';
import type { SessionRole } from '../../api/schemas';
import { linkButton, Notice, PageTitle } from '../../components/common';
import { config } from '../../config';
import { CRITERIA } from '../../domain/ontology';
import { GeneratedCard } from '../../genui/GeneratedCard';
import { ContradictionCard } from '../../genui/cards';
import { cardsFor } from '../../genui/schema';
import { useAuditActions } from './AuditContext';
import { AuditProvider } from './AuditProvider';
import { CoverageSummary, CriteriaList } from './CoveragePanel';
import { SyncBanner } from './SyncBanner';
import { useAudit, type AuditState } from './useAudit';

/** The screen used on a phone during the visit: conversation, cards to confirm, and progress. */
export function AuditWorkspace({ scope }: { scope: SessionRole }) {
  const { id = '' } = useParams();
  const state = useAudit(scope, id);
  return (
    <AuditProvider scope={scope} state={state}>
      {({ audit, coverage, summaryPath, canEdit }) => (
        <>
          <PageTitle title={`Audit : ${audit.establishment.name}`}>
            {audit.establishment.city}. Décrivez ce que vous voyez, l’assistant prépare des cartes, et vous confirmez.
          </PageTitle>
          <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
            <section aria-label="Conversation" className="flex min-w-0 flex-col gap-4">
              {config.demo && (
                <p className="text-sm text-ink-muted">
                  Démonstration : les réponses viennent d’un script à mots-clés, pas d’une intelligence artificielle.
                </p>
              )}
              {audit.mission?.status === 'returned' && audit.mission.reason && (
                <Notice tone="warning" title="L’administration demande des précisions"><p>{audit.mission.reason}</p></Notice>
              )}
              {!canEdit && <Notice>Cet audit ne peut plus être modifié.</Notice>}
              <Conversation state={state} />
              <SyncBanner state={state} />
              {state.aiUnavailable && (
                <Notice tone="warning" title="L’assistant IA ne répond pas" live>
                  Votre message est enregistré sur le serveur. Réessayez plus tard, ou remplissez les critères à la main.
                </Notice>
              )}
              {canEdit && audit.status === 'in_progress' && state.draft !== undefined && <Composer state={state} />}
              {canEdit && audit.status === 'awaiting_confirmation' && (
                <Notice>La visite est terminée : l’assistant ne lit plus de message. Corrigez les critères dans « Avancement ».</Notice>
              )}
            </section>
            <section aria-labelledby="progress" className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line-subtle bg-surface p-5">
              <h2 id="progress" className="text-lg font-semibold">Avancement</h2>
              <CoverageSummary coverage={coverage} />
              <Link to={summaryPath} className={linkButton}>Voir le résumé et terminer</Link>
              <CriteriaList />
            </section>
          </div>
        </>
      )}
    </AuditProvider>
  );
}

function Conversation({ state }: { state: AuditState }) {
  const { audit } = useAuditActions();
  const { messages, outbox, sending } = state;
  const end = useRef<HTMLDivElement>(null);
  const waiting = outbox.filter((item) => item.kind === 'message');
  const count = messages.length + waiting.length;
  // Only for a new message: when the audit opens, its title and the reason of a return must be seen first.
  const seen = useRef(count);
  useEffect(() => {
    if (seen.current > 0 && count > seen.current) end.current?.scrollIntoView?.({ block: 'nearest' });
    seen.current = count;
  }, [count]);

  // Open contradictions without a card in the conversation, for example after the AI sent an unusable one.
  const shown = new Set(messages.flatMap((message, index) =>
    cardsFor(message, messages[index - 1], audit.evidence).map((card) => (card.type === 'contradiction' ? card.props.conflictId : ''))));
  const orphans = audit.conflicts.filter((item) => item.status === 'open' && !shown.has(item.id));
  const last = messages.at(-1);

  return (
    <>
      {count === 0 && (
        <Notice title="Commencez par l’entrée">
          <p>{CRITERIA.wheelchair_ramps.question}</p>
        </Notice>
      )}
      <ChatThread label="Conversation avec l’assistant d’audit">
        {messages.map((message, index) => (
          <Fragment key={message.id}>
            <ChatMessage from={message.author === 'auditor' ? 'me' : 'assistant'} time={new Date(message.created_at)}>
              {message.text}
            </ChatMessage>
            {message.author === 'chatbot' && cardsFor(message, messages[index - 1], audit.evidence).map((card, position) => (
              // The answer already announces the cards: reading every field aloud would be too much.
              <li key={position} aria-live="off"><GeneratedCard instruction={card} /></li>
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
      {orphans.map((item) => <ContradictionCard key={item.id} conflictId={item.id} />)}
      {last?.author === 'auditor' && waiting.length === 0 && audit.status === 'in_progress' && (
        <Button variant="secondary" className="self-start" isDisabled={sending || !state.online} onPress={() => void state.sendMessage(last.text)}>
          Redemander une réponse
        </Button>
      )}
      <div ref={end} />
    </>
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
      className="sticky bottom-0 z-10 flex items-end gap-2 border-t border-line-subtle bg-canvas py-3"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <TextField
        label="Votre observation" multiline rows={2} className="flex-1" value={text} maxLength={4000}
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
      <Button type="submit" isDisabled={empty || state.sending}>
        <Send aria-hidden /> {state.online ? 'Envoyer' : 'Garder'}
      </Button>
    </form>
  );
}
