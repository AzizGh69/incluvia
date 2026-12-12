import { useEffect, useRef, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { Button } from '@dauphine-ey/ui';
import { useSession } from '../session/session';
import { texts } from '../texts';

const link = 'flex min-h-11 items-center rounded-lg px-3 hover:bg-brand-700 aria-[current=page]:bg-brand-700 aria-[current=page]:font-semibold';

/** A normal page, next to the map. It scrolls by itself, because the map keeps the document still. */
export function Page({ title, children }: { title: string; children: ReactNode }) {
  const { account, logOut } = useSession();
  const { key } = useLocation();
  const main = useRef<HTMLElement>(null);

  // After a link, keyboards and screen readers start at the content, like a normal page load.
  useEffect(() => {
    if (key !== 'default') main.current?.focus();
  }, [key]);
  useEffect(() => {
    document.title = `${title} | Dauphine-Ey`;
    return () => {
      document.title = 'Dauphine-Ey';
    };
  }, [title]);

  return (
    <div className="page h-dvh overflow-y-auto bg-canvas text-ink">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-brand-900 px-4 py-2 text-white">
        <Link to="/" className="flex min-h-11 items-center text-lg font-semibold">Dauphine-Ey</Link>
        <nav aria-label={texts.nav.label} className="flex">
          <NavLink to="/" end className={link}>{texts.nav.map}</NavLink>
          <NavLink to="/places" className={link}>{texts.nav.places}</NavLink>
        </nav>
        {account && (
          <div className="flex flex-wrap items-center gap-x-2">
            <bdi className="break-all">{account.display_name}</bdi>
            <Button variant="ghost" className="text-white data-hovered:bg-brand-700" onPress={logOut}>{texts.session.logOut}</Button>
          </div>
        )}
      </header>
      <main ref={main} tabIndex={-1} className="mx-auto flex max-w-3xl flex-col gap-6 p-4 md:py-8">{children}</main>
    </div>
  );
}
