import { useTranslation } from '@dauphine-ey/i18n';
import { Button } from '@dauphine-ey/ui';
import { usePlaces } from '../places/PlacesContext';
import { useSlow } from './useSlow';

/**
 * Where the search of the places stands, over the map and the list. A hosted API on a free plan can take
 * up to a minute to wake up (docs/HOSTING.md): the person is told it is connecting, and after a failure is
 * offered to try again. Without it, an empty map would look like an area without places.
 */
export function PlacesError() {
  const { t } = useTranslation();
  const { load } = usePlaces();
  const slow = useSlow(load.waiting);

  return (
    <>
      {/* Both regions are always in the page, so that screen readers announce a message when it appears. */}
      <div role="status" className="pointer-events-auto self-start empty:hidden">
        {slow && !load.failed && (
          <p className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-ink shadow-control">
            <span aria-hidden className="size-4 shrink-0 animate-spin rounded-full border-2 border-brand-700 border-t-transparent motion-reduce:animate-none" />
            {t('list.waiting')}
          </p>
        )}
      </div>
      <div role="alert" className="pointer-events-auto self-start empty:hidden">
        {load.failed && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-danger bg-surface px-3 py-2 text-ink shadow-control">
            <span>{t('list.error')}</span>
            <Button variant="secondary" isPending={load.waiting} onPress={load.retry}>{t('page.error.retry')}</Button>
          </div>
        )}
      </div>
    </>
  );
}
