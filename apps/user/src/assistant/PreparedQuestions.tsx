import type { ReactNode } from 'react';
import { GitCompare, MapPin, Sparkles } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@dauphine-ey/i18n';
import type { PlaceDetails } from '../data/places';
import { establishmentQuery } from '../data/queries';
import { NEEDS } from '../data/scores';
import { hasPreferences } from '../places/matching';
import { usePlaces } from '../places/PlacesContext';
import { usePreferences } from '../places/preferences';
import type { ProfileTopic } from './profileFacts';

interface Props {
  onAsk: (place: PlaceDetails, topic: ProfileTopic, question: string) => void;
  /** `best`: the person's matches. Otherwise the question is read like one typed (localAnswer.ts). */
  onAskLocal: (question: string, best?: boolean) => void;
  /** One line, for the bar at the bottom of the map. */
  compact?: boolean;
}

/** Questions ready to send: about the open place, whose profile answers them, or else to find a place. */
export function PreparedQuestions(props: Props) {
  const { selectedId } = usePlaces();
  return selectedId === null ? <ToFind {...props} /> : <AboutPlace id={selectedId} {...props} />;
}

function Prompt({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  return (
    <li className="shrink-0">
      <button type="button" onClick={onPress} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-2xl border border-accent bg-surface px-3 text-start text-sm font-medium text-accent-ink hover:bg-accent-soft">
        {children}
      </button>
    </li>
  );
}

const row = 'prompt-row -mx-3 flex gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:thin] short:flex-wrap';
const line = 'flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]';

function ToFind({ onAskLocal, compact }: Props) {
  const { t } = useTranslation();
  const { preferences } = usePreferences();
  return (
    <ul aria-label={t('local.prompts')} className={compact ? line : `${row} mb-1`}>
      {hasPreferences(preferences) && <Prompt onPress={() => onAskLocal(t('local.ask.best'), true)}><Sparkles aria-hidden className="size-4" />{t('local.ask.best')}</Prompt>}
      {(['stepFree', 'hearing', 'hotel'] as const).map((id) => <Prompt key={id} onPress={() => onAskLocal(t(`local.ask.${id}`))}>{t(`local.ask.${id}`)}</Prompt>)}
      <Prompt onPress={() => onAskLocal(t('local.ask.compare'))}><GitCompare aria-hidden className="size-4" />{t('local.ask.compare')}</Prompt>
    </ul>
  );
}

function AboutPlace({ id, onAsk, onAskLocal, compact }: Props & { id: string }) {
  const { t } = useTranslation();
  const { needs } = usePlaces();
  const { data: place } = useQuery(establishmentQuery(id));
  if (!place) return null;
  const topics: ProfileTopic[] = [...NEEDS].sort((a, b) => Number(needs.includes(b)) - Number(needs.includes(a)));
  return (
    <div className={compact ? '' : 'mb-1 grid gap-1'}>
      <p className={compact ? 'sr-only' : 'flex items-center gap-1.5 text-sm font-semibold'}>
        <MapPin aria-hidden className="size-4 shrink-0 text-accent" />
        <span className="truncate">{t('assistant.about.title', { name: place.name })}</span>
      </p>
      <ul className={compact ? line : row}>
        {[...topics, 'visitors' as const].map((topic) => {
          const question = t(`assistant.about.${topic}`);
          return <Prompt key={topic} onPress={() => onAsk(place, topic, question)}>{question}</Prompt>;
        })}
        <Prompt onPress={() => onAskLocal(t('local.ask.compareThis'))}><GitCompare aria-hidden className="size-4" />{t('local.ask.compareThis')}</Prompt>
      </ul>
    </div>
  );
}
