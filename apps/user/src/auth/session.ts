/*
 * *Proposed*: the token is kept in memory and in sessionStorage, never in localStorage. It survives a reload
 * but not closing the tab, and another tab or a later visitor on a shared device does not get it.
 */

const KEY = 'dauphine-ey.session';

export function loadToken(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(KEY, token);
    else sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the session lasts until the page is reloaded.
  }
}
