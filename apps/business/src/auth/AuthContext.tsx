/*
  The login session of the business space.
  It is kept in sessionStorage: it lasts while the tab is open and is forgotten when it closes.
  When the backend is connected, Aziz may prefer a cookie the page cannot read (more secure):
  only this file would change.
*/
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as api from '../api/client';
import { setSessionExpiredHandler } from '../api/queries';
import type { LogIn, Session, SignUp } from '../api/types';

const STORAGE_KEY = 'dauphine-ey:business-session';

function readStoredSession(): Session | null {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null;
    return stored && typeof stored.access_token === 'string' ? stored : null;
  } catch {
    return null;
  }
}

// Restore the session before the first page asks for data.
const initialSession = readStoredSession();
api.setAccessToken(initialSession?.access_token ?? null);

interface AuthValue {
  session: Session | null;
  logIn: (body: LogIn) => Promise<void>;
  /** Creates a business account and logs in. */
  signUp: (body: Omit<SignUp, 'role'>) => Promise<void>;
  logOut: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(initialSession);

  const save = useCallback(
    (next: Session | null) => {
      api.setAccessToken(next?.access_token ?? null);
      try {
        if (next) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        else sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // Storage can be refused: the session still works until the page closes.
      }
      // Forget the data of the previous account.
      queryClient.clear();
      setSession(next);
    },
    [queryClient],
  );

  const logIn = useCallback(async (body: LogIn) => save(await api.logIn(body)), [save]);
  const signUp = useCallback(
    async (body: Omit<SignUp, 'role'>) => save(await api.signUp({ ...body, role: 'business' })),
    [save],
  );
  const logOut = useCallback(() => save(null), [save]);

  // Log out when the API says the session is no longer valid.
  useEffect(() => {
    setSessionExpiredHandler(logOut);
    return () => setSessionExpiredHandler(null);
  }, [logOut]);

  const value = useMemo(() => ({ session, logIn, signUp, logOut }), [session, logIn, signUp, logOut]);
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthValue {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.');
  return value;
}

/** Keeps only addresses of this app, so a link cannot send people to another site after logging in. */
export function safeReturnPath(value: string | null): string {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : '/';
}
