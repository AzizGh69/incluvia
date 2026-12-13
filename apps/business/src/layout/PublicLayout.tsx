import { Logo } from '@dauphine-ey/ui';
import { Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DisplaySettings } from './DisplaySettings';
import { LanguageSelect } from './LanguageSelect';
import { SkipLink } from './SkipLink';

/** Frame of the pages open without logging in: login, sign-up, page not found. */
export function PublicLayout() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen">
      <SkipLink />
      <header className="border-b border-line-subtle bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3">
          <div className="me-auto">
            <Logo alt="Incluvia" className="mb-1 h-9" />
            <p className="text-lg font-bold text-ink">{t('app.name')}</p>
          </div>
          <LanguageSelect />
          <DisplaySettings />
        </div>
      </header>
      <main id="contenu" tabIndex={-1} className="mx-auto max-w-6xl px-5 py-10 focus:outline-none">
        <Outlet />
      </main>
    </div>
  );
}
