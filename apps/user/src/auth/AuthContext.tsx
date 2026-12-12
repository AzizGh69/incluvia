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
}

const AuthContext = createContext<AuthValue | null>(null);

/** Login state of the user app. An account is needed only to post a review (D-11). */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { language } = useLanguage();
  const [token, setToken] = useState(loadToken);
  const [account, setAccount] = useState<CurrentAccount | null>(null);
  const [checking, setChecking] = useState(token !== null);

  const open = useCallback((session: Session) => {
    saveToken(session.access_token);
    setToken(session.access_token);
    setAccount(session.account);
  }, []);

  const logOut = useCallback(() => {
    saveToken(null);
    forgetDrafts();
    setToken(null);
    setAccount(null);
  }, []);

  // After a reload, the saved token is checked once. A token the API refuses is forgotten.
  useEffect(() => {
    if (!token || account) return;
    let current = true;
    getMe(token)
      .then((me) => { if (current) setAccount(me); })
      .catch((error: unknown) => {
        if (current && error instanceof ApiError && error.code === ERROR_CODES.notLoggedIn) logOut();
      })
      .finally(() => { if (current) setChecking(false); });
    return () => { current = false; };
  }, [token, account, logOut]);

  const value = useMemo<AuthValue>(() => ({
    account,
    token,
    checking,
    logIn: async (email, password) => open(await apiLogIn({ email: email.trim(), password })),
    // The user app always creates a "user" account, in the language of the interface (D-35).
    signUp: async ({ email, password, displayName }) =>
      open(await apiSignUp({ email: email.trim(), password, display_name: displayName.trim(), role: 'user', language })),
    logOut,
  }), [account, token, checking, open, logOut, language]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.');
  return value;
}
