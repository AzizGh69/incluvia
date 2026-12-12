import { useState } from 'react';
import { FieldError, Label, Radio, RadioGroup } from 'react-aria-components';
import { CircleAlert, Star, StarHalf } from 'lucide-react';
import { cx } from '../cx';
import { useUi } from '../i18n';

const STARS = [1, 2, 3, 4, 5] as const;

export interface StarRatingProps {
  /** Rating out of 5, can be an average such as 4.3. */
  value: number;
  showValue?: boolean;
  className?: string;
}

/** Read-only star rating, for reviews. Screen readers hear "4,5 étoiles sur 5". */
export function StarRating({ value, showValue = true, className }: StarRatingProps) {
  const { strings, formatNumber } = useUi();
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className={cx('inline-flex items-center gap-1.5', className)}>
      <span role="img" aria-label={strings.starsSentence(formatNumber(value))} className="inline-flex">
        {STARS.map((n) => (
          <span key={n} className="relative inline-flex">
            <Star aria-hidden className={cx('size-5', rounded >= n ? 'fill-star text-star' : 'text-line')} />
            {rounded === n - 0.5 && (
              <StarHalf aria-hidden className="absolute inset-0 size-5 fill-star text-star rtl:-scale-x-100" />
            )}
          </span>
        ))}
      </span>
      {showValue && (
        <span aria-hidden className="font-semibold tabular-nums">
          {formatNumber(value)}
        </span>
      )}
    </span>
  );
}

export interface StarRatingInputProps {
  label: string;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  isRequired?: boolean;
  errorMessage?: string;
  className?: string;
}

/** Star input for the review form: a group of five radio buttons, usable with arrow keys. */
export function StarRatingInput({
  label,
  value,
  defaultValue = 0,
  onChange,
  isRequired,
  errorMessage,
  className,
}: StarRatingInputProps) {
  const { strings } = useUi();
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;

  return (
    <RadioGroup
      value={current ? String(current) : null}
      onChange={(next) => {
        setOwn(Number(next));
        onChange?.(Number(next));
      }}
      orientation="horizontal"
      isRequired={isRequired}
      isInvalid={errorMessage ? true : undefined}
      className={cx('flex flex-col gap-1.5', className)}
    >
      <Label className="font-medium text-ink">
        {label}
        {isRequired && <span className="font-normal text-ink-muted"> ({strings.required})</span>}
      </Label>
      <div className="flex gap-0.5">
        {STARS.map((n) => (
          <Radio key={n} value={String(n)} className="cursor-pointer rounded-lg p-1 data-focus-visible:focus-ring">
            <Star
              aria-hidden
              strokeWidth={1.75}
              className={cx('size-9 transition-colors', n <= current ? 'fill-star text-star' : 'text-line')}
            />
            <span className="sr-only">{strings.starOption(n)}</span>
          </Radio>
        ))}
      </div>
      <FieldError className="flex items-start gap-1.5 text-sm font-medium text-danger">
        {(validation) => (
          <>
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {errorMessage ?? validation.validationErrors.join(' ')}
          </>
        )}
      </FieldError>
    </RadioGroup>
  );
}
