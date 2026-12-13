import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Building2, ClipboardCheck, ClipboardList, Handshake, LayoutDashboard, LogOut, Menu, MessagesSquare, MessageSquareWarning, ShieldAlert, type LucideIcon } from 'lucide-react';
import { Button, ComfortPanel, Logo, cx, useComfortSettings } from '@dauphine-ey/ui';
import type { SessionRole } from '../api/schemas';
import { config } from '../config';
import { simulateOffline, useSimulatedOffline } from '../offline/connectivity';
import { useSession } from '../session/session';

const menus: Record<SessionRole, { to: string; label: string; Icon: LucideIcon }[]> = {
  admin: [
    { to: '/admin', label: 'Tableau de bord', Icon: LayoutDashboard },
    { to: '/admin/requests', label: 'Demandes', Icon: ClipboardList },
    { to: '/admin/reports', label: 'Rapports', Icon: ClipboardCheck },
    { to: '/admin/alerts', label: 'Alertes qualité', Icon: ShieldAlert },
    { to: '/admin/chats', label: 'Besoins exprimés', Icon: MessagesSquare },
    { to: '/admin/reviews', label: 'Avis', Icon: MessageSquareWarning },
    { to: '/admin/businesses', label: 'Entreprises', Icon: Building2 },
    { to: '/admin/associations', label: 'Associations', Icon: Handshake },
  ],
  association: [{ to: '/association', label: config.associationApi ? 'Mes missions' : 'Mes visites', Icon: ClipboardList }],
};

export function AppShell({ role }: { role: SessionRole }) {
  const { account, logOut } = useSession();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const shown = useRef(pathname);
  const [comfort, setComfort] = useComfortSettings();
  // Only on a small screen: the menu is always open on a wide one.
  const [menuOpen, setMenuOpen] = useState(false);

  // A new page starts at its content for keyboards and screen readers, like a normal page load.
  useEffect(() => {
    setMenuOpen(false);
    if (shown.current === pathname) return;
    shown.current = pathname;
    main.current?.focus();
  }, [pathname]);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr] lg:grid-rows-[auto_1fr]">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3">Aller au contenu</a>
      {config.demo && <DemoBanner />}
      <header className="flex flex-col gap-4 bg-brand-900 p-4 text-white">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Link to={role === 'admin' ? '/admin' : '/association'} className="inline-flex min-h-11 items-center"><Logo onDark alt="Incluvia" className="h-10" /></Link>
            <p className="text-sm text-brand-100">{account?.display_name}</p>
          </div>
          <Button
            variant="ghost" className="text-white data-hovered:bg-brand-700 lg:hidden"
            aria-expanded={menuOpen} onPress={() => setMenuOpen((open) => !open)}
          >
            <Menu aria-hidden /> Menu
          </Button>
        </div>
        <div className={cx('flex-col gap-4 lg:flex', menuOpen ? 'flex' : 'hidden')}>
          <nav aria-label="Menu principal">
            <ul className="flex gap-1 max-lg:flex-wrap lg:flex-col">
              {menus[role].map(({ to, label, Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to} end={to === '/admin'}
                    className={({ isActive }) => cx(
                      'flex min-h-11 items-center gap-2 rounded-lg px-3 outline-offset-0 focus-visible:outline-white',
                      isActive ? 'bg-white font-semibold text-brand-900' : 'text-white hover:bg-brand-700',
                    )}
                  >
                    <Icon aria-hidden className="size-5 shrink-0" /> {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <Button variant="ghost" className="self-start text-white data-hovered:bg-brand-700" onPress={logOut}>
            <LogOut aria-hidden /> Se déconnecter
          </Button>
          <details>
            <summary className="cursor-pointer">Confort de lecture</summary>
            <ComfortPanel value={comfort} onChange={setComfort} className="mt-2" />
          </details>
        </div>
      </header>
      <main ref={main} id="content" tabIndex={-1} className="min-w-0 p-4 outline-none md:p-8"><Outlet /></main>
    </div>
  );
}

/** Always visible in the demo: nobody should take this data for real. */
export function DemoBanner() {
  const offline = useSimulatedOffline();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-100 px-4 py-2 text-amber-950 lg:col-span-2">
      <p><strong>Démo, données fictives.</strong> Serveur et assistant simulés dans ce navigateur.</p>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex min-h-11 cursor-pointer items-center gap-2">
          <input type="checkbox" className="size-5 accent-brand-700" checked={offline} onChange={(event) => simulateOffline(event.target.checked)} />
          Simuler une coupure de connexion
        </label>
        <button type="button" className="min-h-11 cursor-pointer underline underline-offset-4" onClick={() => void resetDemo()}>
          Réinitialiser la démo
        </button>
      </div>
    </div>
  );
}

async function resetDemo() {
  // The test on __DEMO__ also removes the fictional data from a normal build.
  if (__DEMO__ && window.confirm('Effacer les changements de la démo et les brouillons de cet appareil ?')) {
    const [{ resetState }, { db }] = await Promise.all([import('../mocks/store'), import('../offline/db')]);
    resetState();
    simulateOffline(false);
    await Promise.all([db.drafts.clear(), db.outbox.clear()]);
    window.location.assign('/');
  }
}
