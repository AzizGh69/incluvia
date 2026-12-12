/**
 * Map or list view, kept in the address (`/?view=list`), so the back button, a reload and a shared
 * link all find the same view. The map is the default and has no parameter.
 */
export type View = 'map' | 'list';

export function viewFromSearch(search: string | URLSearchParams): View {
  return new URLSearchParams(search).get('view') === 'list' ? 'list' : 'map';
}

/** The same search parameters, with this view. */
export function searchWithView(search: string | URLSearchParams, view: View): URLSearchParams {
  const next = new URLSearchParams(search);
  if (view === 'list') next.set('view', 'list');
  else next.delete('view');
  return next;
}
