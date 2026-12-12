import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { sessionSchema, type Session } from '../api/api';
import { setToken, setUnauthorizedHandler } from '../api/client';

const KEY = 'dauphine-user:session';

/** Kept for this tab only, so that closing it logs out. */
function restore(): Session | null {
  try {
    const saved = sessionSchema.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? 'null'));
    const session = saved.success ? saved.data : null;
    setToken(session?.access_token ?? null);
    return session;
  } catch {
    return null;
  }
}

interface SessionValue {
  account: Session['account'] | null;
  /** The server ended the session. */
  expired: boolean;
  logIn: (session: Session) => void;
  logOut: () => void;
}
const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(restore);
  const [expired, setExpired] = useState(false);

  const [value, expire] = useMemo((): [SessionValue, () => void] => {
    const change = (next: Session | null, isExpired = false) => {
      setToken(next?.access_token ?? null);
      try {
        if (next) sessionStorage.setItem(KEY, JSON.stringify(next));
        else sessionStorage.removeItem(KEY);
      } catch {
        // Storage can be refused: the login then lasts until the page is closed.
      }
      setSession(next);
      setExpired(isExpired);
    };
    return [
      { account: session?.account ?? null, expired, logIn: (next) => change(next), logOut: () => change(null) },
      () => session && change(null, true),
    ];
  }, [session, expired]);

  useEffect(() => setUnauthorizedHandler(expire), [expire]);
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('SessionProvider is missing');
  return value;
}
