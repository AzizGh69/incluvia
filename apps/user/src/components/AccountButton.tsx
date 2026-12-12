import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { LogIn, LogOut } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { useAuth } from '../auth/AuthContext';
import { authPath } from '../auth/redirect';

const style =
  'inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-surface px-3 font-medium text-ink max-[480px]:px-2.5 ' +
  'hover:bg-brand-50 focus-visible:focus-ring';

/**
 * "Se connecter" or "Se déconnecter". After logging out, the focus stays on the same spot (the login link that
 * replaces the button) and screen readers hear that it is done. On a phone the text is shorter ("Déconnexion"),
 * but always visible, and the name read is the text shown (WCAG 2.5.3).
 */
export function AccountButton() {
  const { t } = useTranslation();
  const { account, logOut } = useAuth();
  const location = useLocation();
  const [loggedOut, setLoggedOut] = useState(false);
  const logInLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => { if (loggedOut) logInLink.current?.focus(); }, [loggedOut]);
  useEffect(() => { if (account) setLoggedOut(false); }, [account]);

  return (
    <>
      {account ? (
        <button type="button" onClick={() => { logOut(); setLoggedOut(true); }} className={style}>
          <LogOut aria-hidden className="size-5 shrink-0 rtl:-scale-x-100 max-[480px]:hidden" />
          <Label long={t('account.logOut')} short={t('account.logOutShort')} />
        </button>
      ) : (
        <Link ref={logInLink} to={authPath('login', `${location.pathname}${location.search}`)} className={style}>
          <LogIn aria-hidden className="size-5 shrink-0 rtl:-scale-x-100 max-[480px]:hidden" />
          <Label long={t('account.logIn')} short={t('account.logInShort')} />
        </Link>
      )}
      <span role="status" className="sr-only">{loggedOut ? t('account.loggedOut') : ''}</span>
    </>
  );
}

/** Only one of the two texts is displayed, so the other is not read either. */
function Label({ long, short }: { long: string; short: string }) {
  return (
    <>
      <span className="max-[480px]:hidden">{long}</span>
      <span className="hidden text-sm max-[480px]:inline">{short}</span>
    </>
  );
}
