import { Map as MapIcon } from 'lucide-react';
import { useListFormat, useTranslation } from '@dauphine-ey/i18n';
import { useUi } from '@dauphine-ey/ui';
import { NEEDS } from '../data/scores';
import { usePlaces } from '../places/PlacesContext';
import type { DoneAction } from './runActions';

/** One sentence per action that ran, in the interface language: how the map changed. */
export function useDescribeActions() {
  const { t } = useTranslation();
  const { strings, formatNumber } = useUi();
  const list = useListFormat();
  const { places } = usePlaces();

  return (done: DoneAction[]): string[] => done.map((action) => {
    switch (action.type) {
      case 'show_places': {
        const shown = action.ids.map((id) => places.find((p) => p.id === id)).filter((p) => p !== undefined);
        const cities = [...new Set(shown.map((p) => p.city))];
        const n = formatNumber(action.ids.length);
        return cities.length === 1
          ? t('assistant.map.shownIn', { count: action.ids.length, n, city: cities[0] })
          : t('assistant.map.shown', { count: action.ids.length, n });
      }
      case 'focus_place':
        return t('assistant.map.focused', { name: places.find((p) => p.id === action.id)?.name ?? '' });
      case 'move_map':
        return t('assistant.map.moved', { label: action.label });
      case 'set_filters': {
        const needs = list(action.needs.map((n) => strings.needs[n]));
        if (action.minScore !== null) {
          return t('assistant.map.filteredMin', { needs: needs || list(NEEDS.map((n) => strings.needs[n])), min: formatNumber(action.minScore) });
        }
        return action.needs.length > 0 ? t('assistant.map.filtered', { needs }) : t('assistant.map.unfiltered');
      }
      case 'clear':
        return t('assistant.map.cleared');
    }
  });
}

/** The short text under an answer that says what changed on the map. Read with the answer by screen readers. */
export function MapChanges({ done }: { done: DoneAction[] }) {
  const describe = useDescribeActions();
  if (done.length === 0) return null;
  return (
    <p className="mt-2 flex items-start gap-1.5 whitespace-normal text-sm font-medium">
      <MapIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{describe(done).join(' ')}</span>
    </p>
  );
}

/** "Back to the normal map" (`clear`), shown while the assistant's actions change the map. */
export function ResetMapButton({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const { highlightedIds, filters, clear } = usePlaces();
  if (highlightedIds === null && filters === null) return null;
  return (
    <button
      type="button" onClick={clear}
      className={`inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-brand-700 bg-surface px-4 font-medium text-brand-700 hover:bg-brand-50 ${className}`}
    >
      {t('assistant.map.reset')}
    </button>
  );
}
