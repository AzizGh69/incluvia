import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { BusinessLink } from '../components/BusinessLink';
import { DisplaySettings } from '../components/DisplaySettings';
import { Logo } from '@dauphine-ey/ui';
import { nextFrom } from './redirect';

/** Frame of the login and sign-up pages, over the map like the establishment page. */
export function AuthPage({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  const { t } = useTranslation();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    document.title = t('page.documentTitle', { name: title });
    return () => { document.title = t('app.title'); };
  }, [t, title]);

  return (
    <div className="pointer-events-auto absolute inset-0 z-3 scroll-pb-chat-bubble overflow-y-auto bg-canvas text-ink">
      {/* The bubble is hidden here, but the same room is kept, as on the other pages over the map. */}
      <div className="mx-auto max-w-md px-4 pt-3 pb-chat-bubble">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BackLink />
          <DisplaySettings />
        </div>
        <Logo alt={t('app.title')} className="mt-3 mb-4 h-14" />
        <h1 ref={heading} tabIndex={-1} className="mb-2 text-2xl font-bold">{title}</h1>
        <div className="mb-5 grid gap-2 text-ink-muted">{intro}</div>
        {children}
        <div className="mt-6 border-t border-line-subtle pt-3"><BusinessLink className="-ms-2" /></div>
      </div>
    </div>
  );
}

/** Back to the page the person came from: the history, after a move inside the app, otherwise a link to it. */
export function BackLink() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const next = nextFrom(location.search);
  const back = (event: MouseEvent<HTMLAnchorElement>) => {
    const plainClick = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (location.key !== 'default' && plainClick) {
      event.preventDefault();
      void navigate(-1);
    }
  };
  return (
    <Link
      to={next} onClick={back}
      className="mb-2 inline-flex min-h-11 items-center gap-2 rounded-xl pe-3 font-semibold text-brand-700 underline-offset-4 hover:underline"
    >
      <ArrowLeft aria-hidden className="size-5 shrink-0 rtl:-scale-x-100" />
      {t('auth.back')}
    </Link>
  );
}
