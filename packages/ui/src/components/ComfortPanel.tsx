import { useId } from 'react';
import { Label, Radio, RadioGroup, Switch } from 'react-aria-components';
import { Check } from 'lucide-react';
import { TEXT_SIZES, type ComfortSettings, type TextSize } from '../comfort';
import { cx } from '../cx';
import { useUi } from '../i18n';

export interface ComfortPanelProps {
  value: ComfortSettings;
  onChange: (next: ComfortSettings) => void;
  className?: string;
}

const sampleSizes: Record<TextSize, string> = { normal: 'text-sm', large: 'text-base', larger: 'text-lg' };

/**
 * Lets each person adjust the display: calm mode, text size and spacing.
 * Use it with useComfortSettings, which remembers the choice and applies it.
 */
export function ComfortPanel({ value, onChange, className }: ComfortPanelProps) {
  const { strings } = useUi();
  const t = strings.comfort;
  const update = (patch: Partial<ComfortSettings>) => onChange({ ...value, ...patch });

  return (
    <fieldset className={cx('flex flex-col gap-4 rounded-2xl border border-line-subtle bg-surface p-4', className)}>
      <legend className="px-1 text-lg font-semibold text-ink">{t.title}</legend>

      <SwitchRow label={t.calm} help={t.calmHelp} isSelected={value.calm} onChange={(calm) => update({ calm })} />

      <RadioGroup
        value={value.textSize}
        onChange={(next) => update({ textSize: next as TextSize })}
        orientation="horizontal"
        className="flex flex-col gap-1.5"
      >
        <Label className="font-medium text-ink">{t.textSize}</Label>
        <div className="flex flex-wrap gap-2">
          {TEXT_SIZES.map((size) => (
            <Radio
              key={size}
              value={size}
              className={cx(
                'flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-line bg-surface px-3 text-ink',
                'data-hovered:border-ink-muted data-focus-visible:focus-ring',
                'data-selected:border-brand-700 data-selected:bg-brand-50 data-selected:text-brand-900',
              )}
            >
              {({ isSelected }) => (
                <>
                  {/* The check mark shows the choice without relying on colour. */}
                  {isSelected && <Check aria-hidden className="size-4 shrink-0" strokeWidth={3} />}
                  <span aria-hidden className={cx('font-bold', sampleSizes[size])}>
                    A
                  </span>
                  {t.sizes[size]}
                </>
              )}
            </Radio>
          ))}
        </div>
      </RadioGroup>

      <SwitchRow
        label={t.spacing}
        help={t.spacingHelp}
        isSelected={value.spacing === 'wide'}
        onChange={(wide) => update({ spacing: wide ? 'wide' : 'normal' })}
      />
    </fieldset>
  );
}

function SwitchRow({
  label,
  help,
  isSelected,
  onChange,
}: {
  label: string;
  help: string;
  isSelected: boolean;
  onChange: (selected: boolean) => void;
}) {
  const helpId = useId();
  return (
    <div className="flex flex-col gap-0.5">
      <Switch
        isSelected={isSelected}
        onChange={onChange}
        aria-describedby={helpId}
        className="group flex min-h-11 cursor-pointer items-center justify-between gap-4"
      >
        <span className="font-medium text-ink">{label}</span>
        {/* Track and thumb: the thumb's position and fill both change, not only the colour. */}
        <span
          aria-hidden
          className={cx(
            'flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-line bg-surface px-0.5 transition-colors',
            'group-data-selected:border-brand-700 group-data-selected:bg-brand-700 group-data-focus-visible:focus-ring',
          )}
        >
          <span
            className={cx(
              'size-5 rounded-full bg-ink-muted transition-transform group-data-selected:bg-on-brand',
              'ltr:group-data-selected:translate-x-5 rtl:group-data-selected:-translate-x-5',
            )}
          />
        </span>
      </Switch>
      <span id={helpId} className="text-sm text-ink-muted">
        {help}
      </span>
    </div>
  );
}
