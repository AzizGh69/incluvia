/**
 * Whether the list is open, kept in the address (`/?view=list`), so the back button, a reload and a shared link all
 * find the same view. On a wide screen the list is beside the map and open by default; elsewhere it covers the map and
 * is closed by default. The default has no parameter.
 */
export type View = 'map' | 'list';

export function viewFromSearch(search: string | URLSearchParams, wide = false): View {
  const view = new URLSearchParams(search).get('view');
  return view === 'list' || view === 'map' ? view : wide ? 'list' : 'map';
}

/** The same search parameters, with this view. */
export function searchWithView(search: string | URLSearchParams, view: View, wide = false): URLSearchParams {
  const next = new URLSearchParams(search);
  if (view === viewFromSearch('', wide)) next.delete('view');
  else next.set('view', view);
  return next;
}
