import { useEffect, useRef } from 'react';
import { useTranslation } from '@dauphine-ey/i18n';
import { BackLink } from '../auth/AuthPage';

/**
 * /trust: what the AI does, what people decide, where the data goes, and what is missing (docs/trust/).
 * Every sentence must stay true of the code: change it with the feature it describes. Never write that the
 * project is certified or compliant.
 */
const SECTIONS = [
  { title: 'trust.ai.title', items: ['trust.ai.assistant', 'trust.ai.visits', 'trust.ai.voice', 'trust.ai.images'] },
  { title: 'trust.people.title', items: ['trust.people.scores', 'trust.people.places', 'trust.people.reviews'] },
  {
    title: 'trust.data.title',
    items: [
      'trust.data.chat', 'trust.data.saved', 'trust.data.device', 'trust.data.free', 'trust.data.voice',
      'trust.data.position', 'trust.data.need', 'trust.data.images', 'trust.data.account',
    ],
  },
  { title: 'trust.accessibility.title', items: ['trust.accessibility.target', 'trust.accessibility.tests'] },
  {
    title: 'trust.missing.title',
    items: ['trust.missing.consent', 'trust.missing.rights', 'trust.missing.contracts', 'trust.missing.authority', 'trust.missing.people'],
  },
  {
    title: 'trust.references.title',
    intro: 'trust.references.notCertified',
    items: [
      'trust.references.iso42001', 'trust.references.iso23894', 'trust.references.iso24368', 'trust.references.iso12792',
      'trust.references.privacy', 'trust.references.aiAct',
    ],
  },
] as const;

export function TrustPage() {
  const { t } = useTranslation();
  const heading = useRef<HTMLHeadingElement>(null);
  const title = t('trust.title');
  useEffect(() => {
    heading.current?.focus();
    document.title = t('page.documentTitle', { name: title });
    return () => { document.title = t('app.title'); };
  }, [t, title]);
  return (
    <div className="pointer-events-auto absolute inset-0 z-3 scroll-pb-chat-bubble overflow-y-auto bg-canvas text-ink">
      <div className="mx-auto max-w-3xl px-4 pt-3 pb-chat-bubble">
        <BackLink />
        <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold sm:text-3xl">{title}</h1>
        <p className="mt-2 text-ink-muted">{t('trust.intro')}</p>
        {SECTIONS.map((section) => (
          <section key={section.title} aria-labelledby={section.title} className="mt-8">
            <h2 id={section.title} className="mb-2 text-xl font-semibold">{t(section.title)}</h2>
            {'intro' in section && <p className="mb-2 font-semibold">{t(section.intro)}</p>}
            <ul className="grid list-disc gap-2 ps-5">
              {section.items.map((item) => <li key={item}>{t(item)}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
