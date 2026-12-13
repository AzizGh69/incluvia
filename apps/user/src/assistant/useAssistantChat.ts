import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router';
import { askAssistant } from '../api';
import { ApiError, ERROR_CODES, type Language, type Position, type AnswerSource, type RecommendedPlace } from '../api/types';
import type { PlaceDetails } from '../data/places';
import { establishmentQuery } from '../data/queries';
import { topMatches } from '../places/matching';
import { usePlaces } from '../places/PlacesContext';
import { usePreferences } from '../places/preferences';
import { historyToSend } from './history';
import { readChat, saveChat } from './savedChat';
import { newConversation, sharedConversation } from './shareChats';
import { answerQuestion, isPlaceFact, readQuestion, type LocalResult } from './localAnswer';
import type { ProfileTopic } from './profileFacts';
import { runActions, type ActionTarget, type DoneAction } from './runActions';

/** The question itself was refused: answering it in another way would hide that. */
const REFUSED: string[] = [ERROR_CODES.tooManyRequests, ERROR_CODES.invalidInput, ERROR_CODES.fileTooLarge];

/** One message of the conversation, as shown. */
export interface ChatEntry {
  id: string;
  author: 'user' | 'assistant';
  text: string;
  /** The reply's language (D-35), for its `lang`. Null for the person's own messages. */
  language: Language | null;
  places: RecommendedPlace[];
  sources: AnswerSource[];
  /** The map actions that ran, for the text that says how the map changed. */
  done: DoneAction[];
  /** An answer written from the open place's profile, without the AI (ProfileAnswer). */
  profile?: { place: PlaceDetails; topic: ProfileTopic };
  /** An answer made on the device from the places, without the AI (LocalAnswerView). */
  local?: LocalResult & { place?: PlaceDetails };
}

/**
 * The conversation with the assistant. With an account it is kept on this device (savedChat.ts) until the person erases
 * it. The server keeps the messages without their author, for the team, unless the person refuses (shareChats.ts).
 */
export function useAssistantChat(accountId: string | undefined) {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const loaded = useRef<string | undefined>(undefined);
  /** The last message of an earlier visit: it is shown, but it must not change the map again. */
  const restoredId = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (loaded.current === accountId) return;
    loaded.current = accountId;
    const saved = accountId ? readChat(accountId) : [];
    restoredId.current = saved.at(-1)?.id;
    if (saved.length > 0) setEntries((all) => [...saved, ...all]);
  }, [accountId]);
  useEffect(() => { if (accountId) saveChat(accountId, entries); }, [accountId, entries]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const places = usePlaces();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // The latest map functions and places, for a reply that arrives after a re-render.
  const { preferences } = usePreferences();
  const queryClient = useQueryClient();
  const now = { places, navigate, entries, pathname, preferences };
  const latest = useRef(now);
  latest.current = now;

  /** Answers from the places themselves, and shows them on the map. */
  const addLocalAnswer = useCallback(async (question: string, position: Position | null, best = false) => {
    const { places: state, preferences: wishes } = latest.current;
    const query = readQuestion(question, state.places);
    const local: LocalResult = best
      ? { kind: 'places', ids: topMatches(state.places, wishes, 5).map((p) => p.id), query: { ...query, needs: wishes.needs, governorate: wishes.governorate } }
      : await answerQuestion(question, {
        places: state.places, preferences: wishes, selectedId: state.selectedId, position,
        details: (id) => queryClient.fetchQuery(establishmentQuery(id)),
      });
    // The names are for the AI's memory of the conversation: the answer itself is drawn from the places.
    if (local.kind === 'say' || local.kind === 'profile') {
      const place = local.kind === 'profile' || isPlaceFact(local.said) ? await queryClient.fetchQuery(establishmentQuery(local.ids[0]!)) : undefined;
      setEntries((all) => [...all, {
        id: crypto.randomUUID(), author: 'assistant', text: place?.name ?? '-', language: null, places: [], sources: [], done: [],
        ...(local.kind === 'profile' ? { profile: { place: place!, topic: local.topic! } } : { local: { ...local, place } }),
      }]);
      return;
    }
    const names = local.ids.map((id) => state.places.find((p) => p.id === id)?.name).join(', ');
    if (local.ids.length > 0) latest.current.places.showPlaces(local.ids);
    setEntries((all) => [...all, {
      id: crypto.randomUUID(), author: 'assistant', text: names || '-', language: null, places: [], sources: [], local,
      done: local.ids.length > 0 ? [{ type: 'show_places', ids: local.ids }] : [],
    }]);
  }, [queryClient]);

  const send = useCallback(async (text: string, findPosition: () => Promise<Position | null>) => {
    const question = text.trim();
    if (!question) return false;
    const mine: ChatEntry = { id: crypto.randomUUID(), author: 'user', text: question, language: null, places: [], sources: [], done: [] };
    const history = historyToSend(latest.current.entries);
    setEntries((all) => [...all, mine]);
    setPending(true);
    setError(null);
    let position: Position | null = null;
    try {
      position = await findPosition();
      const reply = await askAssistant({ text: question, language: null, history, position, conversation_id: sharedConversation(), establishment_id: latest.current.places.selectedId });
      const { places: state, navigate: go } = latest.current;
      const target: ActionTarget = {
        showPlaces: state.showPlaces,
        focusPlace: (id) => {
          state.focusPlace(id);
          void go(`/place/${id}`, { replace: latest.current.pathname.startsWith('/place/') });
        },
        moveMap: state.moveMap,
        setFilters: state.setFilters,
        clear: state.clear,
      };
      const done = runActions(reply.actions, target, new Set(state.places.map((p) => p.id)));
      // A page covers the map: go back to it, so the change the answer describes can be seen.
      if (done.length > 0 && !done.some((d) => d.type === 'focus_place') && latest.current.pathname !== '/') void go('/');
      setEntries((all) => [...all, {
        id: reply.message.id, author: 'assistant', text: reply.message.text, language: reply.message.language,
        places: Array.isArray(reply.places) ? reply.places : [], sources: reply.sources ?? [], done,
      }]);
      return true;
    } catch (failure) {
      // Without the AI service, the places themselves can still answer simple questions.
      const refused = failure instanceof ApiError && REFUSED.includes(failure.code);
      if (!refused && await addLocalAnswer(question, position).then(() => true, () => false)) return true;
      // The message was not answered: it goes back to the field, to send again or change.
      setEntries((all) => all.filter((entry) => entry !== mine));
      setError(failure);
      return false;
    } finally {
      setPending(false);
    }
  }, [addLocalAnswer]);

  /** A prepared question: answered on the device, so nothing about the person's needs is sent. */
  const askLocally = useCallback(async (question: string, position: Position | null, best?: boolean) => {
    setError(null);
    setEntries((all) => [...all, { id: crypto.randomUUID(), author: 'user', text: question, language: null, places: [], sources: [], done: [] }]);
    try {
      await addLocalAnswer(question, position, best);
    } catch (failure) {
      setError(failure);
    }
  }, [addLocalAnswer]);

  const answerFromProfile = useCallback((place: PlaceDetails, topic: ProfileTopic, question: string) => {
    const base = { language: null, places: [], sources: [], done: [] };
    setError(null);
    setEntries((all) => [
      ...all,
      { ...base, id: crypto.randomUUID(), author: 'user', text: question },
      // The text is for the AI's memory of the conversation: the answer itself is drawn from the profile.
      { ...base, id: crypto.randomUUID(), author: 'assistant', text: `${place.name} : ${question}`, profile: { place, topic } },
    ]);
  }, []);

  const clear = useCallback(() => { newConversation(); setEntries([]); setError(null); }, []);

  return { entries, restoredId, pending, error, setError, clear, send, askLocally, answerFromProfile };
}
