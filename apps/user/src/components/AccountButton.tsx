import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { LogIn, LogOut } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { useAuth } from '../auth/AuthContext';
import { authPath } from '../auth/redirect';

const style =
  'inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-surface px-3 font-medium text-ink ' +
  'hover:bg-brand-50 focus-visible:focus-ring';

/**
 * "Se connecter" or "Se déconnecter". After logging out, the focus stays on the same spot (the login link that
 * replaces the button) and screen readers hear that it is done. On a phone, the text is read but not shown.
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
          <LogOut aria-hidden className="size-5 shrink-0 rtl:-scale-x-100" />
          <span className="max-[480px]:sr-only">{t('account.logOut')}</span>
        </button>
      ) : (
        <Link ref={logInLink} to={authPath('login', `${location.pathname}${location.search}`)} className={style}>
          <LogIn aria-hidden className="size-5 shrink-0 rtl:-scale-x-100" />
          <span className="max-[480px]:sr-only">{t('account.logIn')}</span>
        </Link>
      )}
      <span role="status" className="sr-only">{loggedOut ? t('account.loggedOut') : ''}</span>
    </>
  );
}
