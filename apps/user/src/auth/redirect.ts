/*
 * Where to go back after logging in or signing up. The page to return to travels in the address
 * (`/login?next=/place/…`), so it survives a reload. Only a page of this app is accepted: never another site.
 */

const APP_ORIGIN = 'http://app.invalid';
const AUTH_PAGES = ['/login', '/signup'];

/** Anchor of the review form on an establishment page: coming back to it opens the form. */
export const WRITE_REVIEW_HASH = '#write-review';

/** Anchor of the report form of one review: coming back to it opens the form. */
export const reportHash = (reviewId: string) => `#report-${reviewId}`;
/** Whether the page was asked to open one of its forms, which then takes the focus. */
export const opensForm = (hash: string) => hash === WRITE_REVIEW_HASH || hash.startsWith(reportHash(''));

/** `next` if it is a page of this app other than login or sign-up, otherwise the map ("/"). */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith('/')) return '/';
  let url: URL;
  try {
    url = new URL(next, APP_ORIGIN);
  } catch {
    return '/';
  }
  // "//site.com", "/\site.com" and the like leave the app: the URL parser gives them another origin.
  if (url.origin !== APP_ORIGIN || AUTH_PAGES.includes(url.pathname)) return '/';
  return `${url.pathname}${url.search}${url.hash}`;
}

/** The address of the login or sign-up page, with the page to return to. */
export function authPath(page: 'login' | 'signup', next: string): string {
  const safe = safeNext(next);
  return safe === '/' ? `/${page}` : `/${page}?${new URLSearchParams({ next: safe })}`;
}

/** The page to return to, read from the login or sign-up page's address (`location.search`). */
export const nextFrom = (search: string) => safeNext(new URLSearchParams(search).get('next'));
