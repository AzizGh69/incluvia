import { useEffect, useId, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ClipboardList, Inbox, LayoutDashboard, LogOut, MessageSquareText, Ticket, type LucideIcon } from 'lucide-react';
import { Button, cx } from '@dauphine-ey/ui';
import { IS_FAKE_API } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useEstablishment } from '../establishment/EstablishmentContext';
import type { ParseKeys } from 'i18next';
import { DisplaySettings } from './DisplaySettings';
import { LanguageSelect } from './LanguageSelect';
import { SkipLink } from './SkipLink';

const NAV_ITEMS: Array<{ to: string; label: ParseKeys; icon: LucideIcon; end?: boolean }> = [
  { to: '/', label: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/demandes', label: 'nav.requests', icon: Inbox },
  { to: '/rapport', label: 'nav.report', icon: ClipboardList },
  { to: '/avis', label: 'nav.reviews', icon: MessageSquareText },
  { to: '/codes-promo', label: 'nav.promoCodes', icon: Ticket },
];

/** Frame of the private pages: header, main menu and the page itself. */
export function AppLayout() {
  const { t } = useTranslation();
  const { logOut } = useAuth();
  const mainRef = useRef<HTMLElement>(null);
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const previousPath = useRef(pathname);

  // After moving to another page (or logging in), put the focus on the content,
  // so screen readers start reading there instead of at the top of the page.
  useEffect(() => {
    const askedByLogin = (state as { focusContent?: boolean } | null)?.focusContent === true;
    if (previousPath.current === pathname && !askedByLogin) return;
    previousPath.current = pathname;
    mainRef.current?.focus();
    // The browser keeps this request in its history: forget it, or a reload would skip the "skip to content" link.
    if (askedByLogin) navigate({ pathname, search, hash }, { replace: true, state: null });
  }, [pathname, search, hash, state, navigate]);

  return (
    <div className="min-h-screen">
      <SkipLink />
      <header className="border-b border-line-subtle bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3">
          <div className="me-auto">
            <p className="text-sm font-medium text-brand-700">Dauphine-Ey</p>
            <p className="flex flex-wrap items-center gap-2 text-lg font-bold text-ink">
              {t('app.name')}
              {IS_FAKE_API && (
                <span className="rounded-full border border-score-mid-line bg-score-mid px-2.5 py-0.5 text-xs font-semibold text-score-mid-ink">
                  {t('app.sampleData')}
                </span>
              )}
            </p>
          </div>
          <EstablishmentPicker />
          <LanguageSelect />
          <DisplaySettings />
          <Button variant="ghost" onPress={logOut}>
            <LogOut aria-hidden className="rtl:-scale-x-100" />
            {t('layout.logOut')}
          </Button>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-6 lg:flex-row lg:gap-10">
        <nav aria-label={t('layout.mainMenu')} className="lg:w-56 lg:shrink-0">
          <ul className="flex flex-wrap gap-2 lg:flex-col">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                {/* NavLink marks the current page with aria-current="page". The thick edge and bold text show it without colour. */}
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cx(
                      'flex min-h-11 items-center gap-3 rounded-xl border-s-4 px-3 focus-visible:focus-ring',
                      isActive
                        ? 'border-brand-700 bg-brand-50 font-semibold text-brand-900'
                        : 'border-transparent text-ink hover:bg-surface',
                    )
                  }
                >
                  <Icon aria-hidden className="size-5 shrink-0" />
                  {t(label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <main id="contenu" ref={mainRef} tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/** Shows the establishment, with a menu to switch when the account has several. */
function EstablishmentPicker() {
  const { t } = useTranslation();
  const { establishments, selected, select } = useEstablishment();
  const id = useId();

  if (!selected) return null;

  if (establishments.length === 1) {
    return (
      <p className="flex flex-col text-sm leading-tight">
        <span className="text-ink-muted">{t('layout.establishment')}</span>
        <span className="font-semibold text-ink">{selected.name}</span>
      </p>
    );
  }

  return (
    <div className="flex min-w-0 max-w-full items-center gap-2">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {t('layout.establishment')}
      </label>
      <select
        id={id}
        value={selected.id}
        onChange={(event) => select(event.target.value)}
        className="min-h-11 min-w-0 max-w-56 rounded-xl border-2 border-line bg-surface px-3 text-ink focus-visible:focus-ring"
      >
        {establishments.map((establishment) => (
          <option key={establishment.id} value={establishment.id}>
            {establishment.name}
          </option>
        ))}
      </select>
    </div>
  );
}
