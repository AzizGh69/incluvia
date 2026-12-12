import { useEffect, type ReactNode } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { ChatMessage, ChatThread, NEEDS, NeedIcon, cx, useUi } from '@dauphine-ey/ui';
import { Header } from './Header';
import { EXAMPLE, ScoreExample } from './ScoreExample';
import { ADMIN_URL, BUSINESS_URL, LOG_IN_URL, MAP_URL, SIGN_UP_URL, SITE_NAME } from './site';

const STEPS = ['request', 'visit', 'confirm', 'publish'] as const;
const BENEFITS = ['report', 'reviews', 'promo', 'again'] as const;

/** "I am looking for a quiet café in Tunis". The Tunisian one is listed in packages/i18n/REVIEW.md. */
const QUESTIONS = [
  { lang: 'fr', dir: 'ltr', text: 'Je cherche un café calme à Tunis' },
  { lang: 'ar', dir: 'rtl', text: 'أبحث عن مقهى هادئ في تونس' },
  { lang: 'aeb-Latn', dir: 'ltr', text: 'n7eb 9ahwa hedya fi tounes' },
] as const;
/** Sensory score of "Café Exemple 1" in the sample data, quoted in the assistant's answer. */
const CAFE_SCORE = 8;

export function App() {
  const { t } = useTranslation();
  const { strings, formatNumber } = useUi();
  const title = t('meta.title', { name: SITE_NAME });

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <>
      <Header />
      <main id="contenu" tabIndex={-1} className="focus:outline-none">
        <section className="on-dark bg-brand-900 text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 sm:py-16 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-16 lg:py-20">
            <div>
              <h1 className="text-4xl leading-[1.12] font-bold text-balance sm:text-5xl sm:leading-[1.1] lg:text-6xl lg:leading-[1.08] rtl:leading-[1.4]">
                {t('hero.title', { score: formatNumber(EXAMPLE.overall) })}
              </h1>
              <p className="mt-6 max-w-prose text-lg text-pretty text-brand-100">{t('hero.text', { name: SITE_NAME })}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <ActionLink href={MAP_URL} tone="light">{t('hero.openMap')}</ActionLink>
                <p className="text-brand-100">{t('hero.noAccount')}</p>
              </div>
            </div>
            <ScoreExample />
          </div>
        </section>

        <Section>
          <Heading>{t('needs.title')}</Heading>
          <p className="mt-3 max-w-prose text-lg text-pretty text-ink-muted">{t('needs.text')}</p>
          <dl className="mt-8 border-t border-line-subtle">
            {NEEDS.map((need) => (
              <div key={need} className="grid gap-x-8 gap-y-1 border-b border-line-subtle py-5 md:grid-cols-[18rem_1fr] md:items-center">
                <dt className="flex items-center gap-3 text-lg font-semibold text-ink">
                  <NeedIcon need={need} className="size-7 shrink-0 text-brand-600" />
                  {strings.needs[need]}
                </dt>
                <dd className="text-ink-muted max-md:ps-10">{t(`needs.checked.${need}`)}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <div className="bg-surface">
          <Section>
            <Heading>{t('steps.title')}</Heading>
            <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li key={step} className="border-t-2 border-brand-700 pt-4">
                  <span aria-hidden className="text-2xl font-bold text-brand-600">{formatNumber(index + 1)}</span>
                  <h3 className="mt-2 text-lg leading-snug font-semibold text-ink">{t(`steps.${step}.title`)}</h3>
                  <p className="mt-2 text-ink-muted">{t(`steps.${step}.text`)}</p>
                </li>
              ))}
            </ol>
          </Section>
        </div>

        <Section className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <Heading>{t('assistant.title')}</Heading>
            <p className="mt-4 max-w-prose text-lg text-pretty text-ink-muted">{t('assistant.text')}</p>
            <div className="mt-7">
              <ActionLink href={MAP_URL} tone="outline">{t('assistant.action')}</ActionLink>
            </div>
          </div>
          <figure>
            <ChatThread label={t('assistant.chat')}>
              {QUESTIONS.map(({ lang, dir, text }) => (
                <ChatMessage key={lang} from="me"><span lang={lang} dir={dir}>{text}</span></ChatMessage>
              ))}
              <ChatMessage from="assistant">{t('assistant.answer', { score: formatNumber(CAFE_SCORE) })}</ChatMessage>
            </ChatThread>
            <figcaption className="mt-4 text-sm text-ink-muted">{t('assistant.caption')}</figcaption>
          </figure>
        </Section>

        <div className="bg-brand-100">
          <Section className="grid gap-8 lg:grid-cols-2 lg:gap-16">
            <div>
              <Heading>{t('business.title')}</Heading>
              <p className="mt-4 max-w-prose text-lg text-pretty text-ink">{t('business.text')}</p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                <ActionLink href={SIGN_UP_URL}>{t('business.action')}</ActionLink>
                <a
                  href={LOG_IN_URL}
                  className="inline-flex min-h-11 items-center font-medium text-brand-800 underline underline-offset-4 focus-visible:focus-ring"
                >
                  {t('business.login')}
                </a>
              </div>
            </div>
            <ul className="flex flex-col gap-4 self-center">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex gap-3 text-lg text-ink">
                  <Check aria-hidden className="mt-1 size-5 shrink-0 text-brand-700" strokeWidth={3} />
                  {t(`business.${benefit}`)}
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </main>

      <footer className="on-dark bg-brand-900 text-brand-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-10 gap-y-4 px-5 py-8">
          <div>
            <p className="font-bold text-white">{SITE_NAME}</p>
            <p className="mt-1">{t('footer.demo')}</p>
          </div>
          <nav aria-label={t('footer.links', { name: SITE_NAME })}>
            <ul className="flex flex-wrap gap-x-6">
              {([['map', MAP_URL], ['business', BUSINESS_URL], ['admin', ADMIN_URL]] as const).map(([key, href]) => (
                <li key={key}>
                  <a href={href} className="inline-flex min-h-11 items-center text-white underline underline-offset-4">
                    {t(`footer.${key}`)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </footer>
    </>
  );
}

function Section({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cx('mx-auto max-w-6xl px-5 py-14 sm:py-20', className)}>{children}</section>;
}

function Heading({ children }: { children: ReactNode }) {
  return <h2 className="text-3xl leading-tight font-bold text-balance text-brand-900 rtl:leading-normal">{children}</h2>;
}

const tones = {
  solid: 'bg-brand-700 text-white hover:bg-brand-800',
  outline: 'border-2 border-brand-700 bg-surface text-brand-700 hover:bg-brand-50',
  light: 'bg-white text-brand-900 hover:bg-brand-100',
};

/** A link that looks like the large Button of packages/ui. It changes page, so it stays a real link. */
function ActionLink({ href, tone = 'solid', children }: { href: string; tone?: keyof typeof tones; children: ReactNode }) {
  return (
    <a
      href={href}
      className={cx(
        'inline-flex min-h-13 items-center justify-center gap-2.5 rounded-xl px-6 py-2 text-lg font-medium transition-colors focus-visible:focus-ring',
        tones[tone],
      )}
    >
      {children}
      <ArrowRight aria-hidden className="size-5 shrink-0 rtl:-scale-x-100" />
    </a>
  );
}
