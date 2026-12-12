import { useCallback, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { askAssistant } from '../api';
import type { Language, Position, RecommendedPlace } from '../api/types';
import { usePlaces } from '../places/PlacesContext';
import { historyToSend } from './history';
import { runActions, type ActionTarget, type DoneAction } from './runActions';

/** One message of the conversation, as shown. */
export interface ChatEntry {
  id: string;
  author: 'user' | 'assistant';
  text: string;
  /** The reply's language (D-35), for its `lang`. Null for the person's own messages. */
  language: Language | null;
  places: RecommendedPlace[];
  /** The map actions that ran, for the text that says how the map changed. */
  done: DoneAction[];
  /** The fake assistant answered (api/demoFallback.ts): the chat says it is a demo reply. */
  demo: boolean;
}

/**
 * The conversation with the assistant. It lives in this component's memory only: never in
 * localStorage or sessionStorage, and the server keeps none of it (CONTEXT.md 8.9). Closing or
 * reloading the page ends it. The needs it mentions are not saved either (CONTEXT.md 8).
 */
export function useAssistantChat() {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const places = usePlaces();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // The latest map functions and places, for a reply that arrives after a re-render.
  const latest = useRef({ places, navigate, entries, pathname });
  latest.current = { places, navigate, entries, pathname };

  const send = useCallback(async (text: string, position: Position | null) => {
    const question = text.trim();
    if (!question) return false;
    const mine: ChatEntry = { id: crypto.randomUUID(), author: 'user', text: question, language: null, places: [], done: [], demo: false };
    const history = historyToSend(latest.current.entries);
    setEntries((all) => [...all, mine]);
    setPending(true);
    setError(null);
    try {
      const reply = await askAssistant({ text: question, language: null, history, position });
      const { places: state, navigate: go } = latest.current;
      const target: ActionTarget = {
        showPlaces: state.showPlaces,
        focusPlace: (id) => {
          state.focusPlace(id);
          void go(`/place/${id}`);
        },
        moveMap: state.moveMap,
        setFilters: state.setFilters,
        clear: state.clear,
      };
      const recommended = Array.isArray(reply.places) ? reply.places : [];
      // The map has loaded only the visible area: the places of the answer may lie outside it.
      const named = recommended.map((r) => r.establishment).filter((p) => p && typeof p.id === 'string');
      state.learnPlaces(named);
      const done = runActions(reply.actions, target, new Set([...state.places, ...named].map((p) => p.id)));
      // A page covers the map: go back to it, so the change the answer describes can be seen.
      if (done.length > 0 && !done.some((d) => d.type === 'focus_place') && latest.current.pathname !== '/') void go('/');
      setEntries((all) => [...all, {
        id: reply.message.id, author: 'assistant', text: reply.message.text, language: reply.message.language,
        places: recommended, done, demo: reply.demo === true,
      }]);
      return true;
    } catch (failure) {
      // The message was not answered: it goes back to the field, to send again or change.
      setEntries((all) => all.filter((entry) => entry !== mine));
      setError(failure);
      return false;
    } finally {
      setPending(false);
    }
  }, []);

  return { entries, pending, error, setError, send };
}
