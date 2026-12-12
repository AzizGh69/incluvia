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
export function ErrorSummary({ problems, ref }: { problems: FieldProblem[]; ref?: Ref<HTMLDivElement> }) {
  const { t } = useTranslation();
  return (
    <div ref={ref} tabIndex={-1} aria-labelledby="error-summary-title" className="rounded-xl border-2 border-danger bg-surface p-4 focus-visible:focus-ring">
      <h2 id="error-summary-title" className="font-semibold text-danger">{t('form.summaryTitle')}</h2>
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
