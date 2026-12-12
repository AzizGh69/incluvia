import { useState } from 'react';
import { Label, Radio, RadioGroup } from 'react-aria-components';
import { useTranslation } from '@dauphine-ey/i18n';
import { NEEDS, NeedIcon, ScoreBadge, cx, useUi, type NeedKey } from '@dauphine-ey/ui';

/** "Restaurant Exemple 2" of the sample data (apps/user/src/data/sample-establishments.json). Fictional. */
export const EXAMPLE: { overall: number; needs: Record<NeedKey, number> } = {
  overall: 8,
  needs: { mobility: 2, sensory: 9, vision: 9, hearing: 8 },
};

/**
 * The point of the project in one card: a good overall score, and the need it hides. It opens on mobility, so the
 * gap shows without touching anything, and the five scores always stay together (CONTEXT.md 5.3).
 */
export function ScoreExample() {
  const { t } = useTranslation();
  const { strings } = useUi();
  const [need, setNeed] = useState<NeedKey>('mobility');

  return (
    <section aria-label={t('example.label')} className="rounded-3xl bg-surface p-5 text-ink sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-lg font-semibold">{t('example.place')}</p>
        <p className="rounded-lg bg-canvas px-2.5 py-1 text-sm text-ink-muted">{t('example.badge')}</p>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-y border-line-subtle py-4">
        {/* The badge already reads "Overall score" to screen readers. */}
        <span aria-hidden className="font-medium">{strings.overall}</span>
        <ScoreBadge score={EXAMPLE.overall} size="lg" />
      </div>

      <RadioGroup value={need} onChange={(next) => setNeed(next as NeedKey)} className="mt-4">
        <Label className="font-medium">{t('example.choose')}</Label>
        <div className="mt-3 flex flex-col gap-2">
          {NEEDS.map((key) => (
            <Radio
              key={key}
              value={key}
              className={cx(
                'flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border-2 border-line bg-surface px-3 py-1.5 transition-colors',
                'data-focus-visible:focus-ring data-hovered:border-ink-muted data-selected:border-brand-700 data-selected:bg-brand-50',
              )}
            >
              {({ isSelected }) => (
                <>
                  {/* The dot shows the choice without relying on colour. */}
                  <span aria-hidden className="grid size-4.5 shrink-0 place-items-center rounded-full border-2 border-brand-700">
                    {isSelected && <span className="size-2 rounded-full bg-brand-700" />}
                  </span>
                  <NeedIcon need={key} className="size-5 shrink-0 text-brand-700" />
                  <span aria-hidden className="min-w-0 flex-1 font-medium">{strings.needs[key]}</span>
                  <ScoreBadge score={EXAMPLE.needs[key]} need={key} size="sm" />
                </>
              )}
            </Radio>
          ))}
        </div>
      </RadioGroup>

      {/* The four texts share one cell, so the card keeps its height whatever the choice. */}
      <div role="status" className="mt-4 grid">
        {NEEDS.map((key) => (
          <p key={key} className={cx('col-start-1 row-start-1', key !== need && 'invisible')}>
            {t(`example.found.${key}`)}
          </p>
        ))}
      </div>
    </section>
  );
}
