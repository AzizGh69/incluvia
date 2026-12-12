import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@dauphine-ey/i18n';
import { Button } from '@dauphine-ey/ui';
import { establishmentsQuery } from '../data/queries';

/** Without it, a map or a list without places would look like an area without any. */
export function PlacesError() {
  const { t } = useTranslation();
  const { isError, isFetching, refetch } = useQuery(establishmentsQuery());
  return (
    // Always in the page, so that screen readers announce the message when it appears.
    <div role="alert" className="pointer-events-auto self-start empty:hidden">
      {isError && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-danger bg-surface px-3 py-2 text-ink shadow-control">
          <span>{t('list.error')}</span>
          <Button variant="secondary" isPending={isFetching} onPress={() => void refetch()}>{t('page.error.retry')}</Button>
        </div>
      )}
    </div>
  );
}
