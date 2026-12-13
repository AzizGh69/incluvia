import { useTranslation } from '@dauphine-ey/i18n';
import { cx, useUi } from '@dauphine-ey/ui';
import type { AccessAnswers } from '../api/contract';
import { NEEDS } from '../data/scores';

const ANSWERS = ['yes', 'partly', 'no'] as const;

/** "Was it accessible?", for each need. Optional, about the place and never about the person, and only shown as a total. */
export function AccessQuestions({ value, onChange }: { value: AccessAnswers; onChange: (next: AccessAnswers) => void }) {
  const { t } = useTranslation();
  const { strings } = useUi();
  return (
    <div role="group" aria-labelledby="access-questions" aria-describedby="access-questions-help" className="grid gap-3">
      <div>
        <p id="access-questions" className="font-semibold">{t('feedback.ask')}</p>
        <p id="access-questions-help" className="text-sm text-ink-muted">{t('feedback.askHelp')}</p>
      </div>
      {NEEDS.map((need) => (
        <fieldset key={need} className="grid gap-1.5">
          <legend className="mb-1.5 text-sm font-semibold">{strings.needs[need]}</legend>
          <div className="flex flex-wrap gap-2">
            {[...ANSWERS, null].map((answer) => {
              const checked = (value[need] ?? null) === answer;
              return (
                <label key={answer ?? 'none'} className={cx('inline-flex min-h-11 cursor-pointer items-center rounded-xl border px-3 text-sm font-medium has-focus-visible:focus-ring', checked ? 'border-accent bg-fill text-on-fill' : 'border-line bg-surface hover:bg-canvas')}>
                  <input
                    type="radio" name={`access-${need}`} checked={checked} className="sr-only"
                    onChange={() => { const { [need]: _, ...others } = value; onChange(answer ? { ...others, [need]: answer } : others); }}
                  />
                  {t(answer ? `feedback.answers.${answer}` : 'feedback.answers.none')}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
