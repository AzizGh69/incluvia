import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLanguage } from '@dauphine-ey/i18n';
import { getMe, logIn as apiLogIn, signUp as apiSignUp } from '../api';
import { ApiError, ERROR_CODES, type CurrentAccount, type Session } from '../api/types';
import { forgetDrafts } from './drafts';
import { loadToken, saveToken } from './session';

export interface SignUpInput {
  email: string;
  password: string;
  displayName: string;
}

interface AuthValue {
  /** The account logged in, or null. It holds no information about a disability (CONTEXT.md 8). */
  account: CurrentAccount | null;
  token: string | null;
  /** True while a saved session is checked after a reload. */
  checking: boolean;
  logIn(email: string, password: string): Promise<void>;
  signUp(input: SignUpInput): Promise<void>;
  logOut(): void;
  /**
   * The API refused the token (401 `not_logged_in`): the session ends at once, but the forms keep what was
   * typed, and offer to log in again (drafts.ts). Unlike logOut(), nothing is forgotten.
   */
  expireSession(): void;
  /** True once the session has expired, until the next login or logout. */
  expired: boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

/** Login state of the user app. An account is needed only to post a review (D-11). */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { language } = useLanguage();
  const [token, setToken] = useState(loadToken);
  const [account, setAccount] = useState<CurrentAccount | null>(null);
  const [checking, setChecking] = useState(token !== null);
  const [expired, setExpired] = useState(false);

  const open = useCallback((session: Session) => {
    saveToken(session.access_token);
    setToken(session.access_token);
    setAccount(session.account);
    setExpired(false);
  }, []);

  const end = useCallback(() => {
    saveToken(null);
    setToken(null);
    setAccount(null);
  }, []);

  const logOut = useCallback(() => {
    end();
    forgetDrafts();
    setExpired(false);
  }, [end]);

  const expireSession = useCallback(() => {
    end();
    setExpired(true);
  }, [end]);

  // After a reload, the saved token is checked. A token the API refuses (401) is forgotten. When the server
  // cannot be reached (asleep, down, offline), the token is kept and checked again later, with growing waits.
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!token || account) return;
    let current = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    getMe(token)
      .then((me) => { if (current) setAccount(me); })
      .catch((error: unknown) => {
        if (!current) return;
        if (error instanceof ApiError && error.code === ERROR_CODES.notLoggedIn) logOut();
        else retry = setTimeout(() => setAttempt((n) => n + 1), Math.min(30_000, 2_000 * 2 ** attempt));
      })
      .finally(() => { if (current) setChecking(false); });
    return () => { current = false; clearTimeout(retry); };
  }, [token, account, logOut, attempt]);

  const value = useMemo<AuthValue>(() => ({
    account,
    token,
    checking,
    logIn: async (email, password) => open(await apiLogIn({ email: email.trim(), password })),
    // The user app always creates a "user" account, in the language of the interface (D-35).
    signUp: async ({ email, password, displayName }) =>
      open(await apiSignUp({ email: email.trim(), password, display_name: displayName.trim(), role: 'user', language })),
    logOut,
    expireSession,
    expired,
  }), [account, token, checking, open, logOut, expireSession, expired, language]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.');
  return value;
}
