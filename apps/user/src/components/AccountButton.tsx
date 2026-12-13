import { useEffect, useRef, useState } from 'react';
import { Button, Dialog, DialogTrigger, Popover } from 'react-aria-components';
import { Link, useLocation } from 'react-router';
import { LogIn, LogOut } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { useAuth } from '../auth/AuthContext';
import { authPath } from '../auth/redirect';
import { BusinessLink } from './BusinessLink';
import { PreferencesButton } from './PreferencesButton';

/**
 * "Se connecter", or the person's account. After logging out, the focus stays on the same spot (the login link that
 * replaces the button) and screen readers hear that it is done.
 */
export function AccountButton() {
  const { t } = useTranslation();
  const { account } = useAuth();
  const location = useLocation();
  const [loggedOut, setLoggedOut] = useState(false);
  const logInLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => { if (loggedOut) logInLink.current?.focus(); }, [loggedOut]);
  useEffect(() => { if (account) setLoggedOut(false); }, [account]);

  return (
    <>
      {account ? (
        <DialogTrigger>
          <Button
            aria-label={t('account.menu', { name: account.display_name })}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-fill text-lg font-bold text-on-fill uppercase hover:bg-fill-strong data-focus-visible:focus-ring"
          >
            <span aria-hidden>{[...account.display_name][0]}</span>
          </Button>
          <Popover
            placement="bottom end" UNSTABLE_portalContainer={document.fullscreenElement ?? undefined}
            className="w-[min(20rem,calc(100vw-1.5rem))] overflow-auto rounded-3xl bg-surface shadow-float"
          >
            <Dialog aria-label={t('account.title')} className="outline-none"><AccountDetails onLogOut={() => setLoggedOut(true)} /></Dialog>
          </Popover>
        </DialogTrigger>
      ) : (
        <Link
          ref={logInLink} to={authPath('login', `${location.pathname}${location.search}`)}
          className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-2xl border border-line bg-surface px-3 font-semibold text-ink hover:bg-canvas focus-visible:focus-ring"
        >
          <LogIn aria-hidden className="size-5 shrink-0 rtl:-scale-x-100" />{t('account.logIn')}
        </Link>
      )}
      <span role="status" className="sr-only">{loggedOut ? t('account.loggedOut') : ''}</span>
    </>
  );
}

/** What the API knows of the person. It has no way to change it yet. */
function AccountDetails({ onLogOut }: { onLogOut: () => void }) {
  const { t } = useTranslation();
  const { account, logOut } = useAuth();
  if (!account) return null;
  return (
    <div className="grid gap-3 p-4">
      <div>
        <p className="text-lg font-bold"><bdi>{account.display_name}</bdi></p>
        <p dir="ltr" className="truncate text-sm text-ink-muted rtl:text-end">{account.email}</p>
      </div>
      <p className="text-sm text-ink-muted">{t('account.canReview')}</p>
      <PreferencesButton variant="solid" />
      <BusinessLink />
      <button type="button" onClick={() => { logOut(); onLogOut(); }} className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-line px-3 font-semibold hover:bg-canvas">
        <LogOut aria-hidden className="size-5 shrink-0 rtl:-scale-x-100" />{t('account.logOut')}
      </button>
    </div>
  );
}
