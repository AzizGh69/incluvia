import type { RefObject } from 'react';
import { Link, useLocation } from 'react-router';
import { LockKeyhole } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { authPath } from '../auth/redirect';

/** Writing to the assistant needs an account. What was typed waits in its field, and the person comes back to the same place. */
export function LoginPrompt({ first }: { first: RefObject<HTMLAnchorElement | null> }) {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const next = `${pathname}${search}`;
  return (
    <div className="reveal mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-accent-soft p-3 text-accent-ink">
      <LockKeyhole aria-hidden className="size-5 shrink-0" />
      <p className="min-w-48 flex-1 text-sm"><span className="font-bold">{t('assistant.login.title')}</span> {t('assistant.login.text')}</p>
      <div className="flex flex-wrap gap-2 text-sm font-semibold">
        <Link ref={first} to={authPath('login', next)} className="inline-flex min-h-11 items-center rounded-xl bg-fill px-4 text-on-fill hover:bg-fill-strong">{t('auth.logIn.title')}</Link>
        <Link to={authPath('signup', next)} className="inline-flex min-h-11 items-center rounded-xl border-2 border-accent bg-surface px-3.5 text-accent hover:bg-canvas">{t('auth.signUp.title')}</Link>
      </div>
    </div>
  );
}
