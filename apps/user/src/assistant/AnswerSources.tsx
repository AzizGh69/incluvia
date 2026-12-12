import { Link, useLocation } from 'react-router';
import { textDirection, useTranslation } from '@dauphine-ey/i18n';
import type { AnswerSource } from '../api/types';
import { rememberOpener } from '../places/returnTo';

/** The published texts behind an answer (D-45), so that anyone can check what the assistant says. Closed at first. */
export function AnswerSources({ sources }: { sources: AnswerSource[] }) {
  const { t } = useTranslation();
  const { key } = useLocation();
  return (
    <details className="mt-3 whitespace-normal rounded-xl border border-line bg-surface p-3 text-sm text-ink">
      <summary className="min-h-6 cursor-pointer font-semibold focus-visible:focus-ring">{t('assistant.sources.title')}</summary>
      <ul className="mt-2 grid gap-3">
        {sources.map((source, index) => (
          <li key={index} className="border-s-4 border-line-subtle ps-3">
            <p className="text-ink-muted">
              {t(`assistant.sources.${source.type}`)}{' · '}
              {source.establishment_id ? (
                <Link
                  to={`/place/${source.establishment_id}`} dir="auto" className="underline underline-offset-2 focus-visible:focus-ring"
                  onClick={() => rememberOpener(key, { placeId: source.establishment_id!, from: 'card' })}
                >
                  {source.title}
                </Link>
              ) : <span dir="auto">{source.title}</span>}
            </p>
            <p dir={textDirection(source.text)} className="whitespace-pre-line">{source.text}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}
