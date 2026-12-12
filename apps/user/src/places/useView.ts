import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { searchWithView, viewFromSearch, type View } from './view';

/**
 * The view in the address, read and written with React Router. Each change is a new history entry,
 * so the back button undoes it too.
 */
export function useView(): [View, (view: View) => void] {
  const [params, setParams] = useSearchParams();
  const setView = useCallback((view: View) => setParams((current) => searchWithView(current, view)), [setParams]);
  return [viewFromSearch(params), setView];
}
