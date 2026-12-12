import type { Ref } from 'react';
import { useTranslation } from '@dauphine-ey/i18n';
import { focusField } from './focusField';

export interface FieldProblem {
  id: string;
  message: string;
}

/**
 * List of the invalid fields, at the top of a form, when there are several. It receives the focus after
 * sending, and each line leads to its field.
 */
interface Props {
  problems: FieldProblem[];
  /** One level under the form's own title: 2 on the login pages (title h1), 4 in the review form (title h3). */
  headingLevel: 2 | 3 | 4;
  ref?: Ref<HTMLDivElement>;
}

export function ErrorSummary({ problems, headingLevel, ref }: Props) {
  const { t } = useTranslation();
  const Heading = `h${headingLevel}` as const;
  return (
    <div ref={ref} tabIndex={-1} aria-labelledby="error-summary-title" className="rounded-xl border-2 border-danger bg-surface p-4 focus-visible:focus-ring">
      <Heading id="error-summary-title" className="font-semibold text-danger">{t('form.summaryTitle')}</Heading>
      <ul className="mt-2 grid list-disc gap-1 ps-5">
        {problems.map(({ id, message }) => (
          <li key={id}>
            <a
              href={`#${id}`} onClick={(e) => { e.preventDefault(); focusField(id); }}
              className="font-medium text-danger underline underline-offset-4"
            >
              {message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
