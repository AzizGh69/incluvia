import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { setToken, setUnauthorizedHandler } from '../api/client';
import { sessionSchema, type Account, type Session, type SessionRole } from '../api/schemas';

const KEY = 'dauphine-admin:session';

/** Kept for this tab only, so that closing it logs out. */
function restore(): Session | null {
  try {
    const saved = sessionSchema.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? 'null'));
    setToken(saved.success ? saved.data.access_token : null);
    return saved.success ? saved.data : null;
  } catch {
    return null;
  }
}

interface SessionValue {
  account: Account | null;
  /** The server ended the session: the login page says why the person is there. */
  expired: boolean;
  logIn: (session: Session) => void;
  logOut: () => void;
}
const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(restore);
  const [expired, setExpired] = useState(false);
  const client = useQueryClient();

  const [value, expire] = useMemo((): [SessionValue, () => void] => {
    const change = (next: Session | null, isExpired = false) => {
      setToken(next?.access_token ?? null);
      if (next) sessionStorage.setItem(KEY, JSON.stringify(next));
      else sessionStorage.removeItem(KEY);
      client.clear(); // Nothing read by one account is shown to the next one.
      setSession(next);
      setExpired(isExpired);
    };
    return [
      { account: session?.account ?? null, expired, logIn: (next) => change(next), logOut: () => change(null) },
      // A late answer after a normal logout is not an expired session.
      () => session && change(null, true),
    ];
  }, [session, expired, client]);

  useEffect(() => setUnauthorizedHandler(expire), [expire]);
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('SessionProvider is missing');
  return value;
}

/** Only inside a route protected by RequireRole. */
export function useAccount(): Account {
  const { account } = useSession();
  if (!account) throw new Error('Not logged in');
  return account;
}

export const homeOf = (role: SessionRole) => (role === 'association' ? '/association' : '/admin');
export const canUseApp = (role: Account['role']): role is SessionRole => role === 'admin' || role === 'association';
