/*
  Form pieces shared by the business pages, connected to React Hook Form.
  Errors are written as translation names by the rules (schemas.ts) and translated here.
*/
import { useId, type ReactNode } from 'react';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { CircleAlert } from 'lucide-react';
import type { ParseKeys, TFunction } from 'i18next';
import { TextField, cx, useUi, type TextFieldProps } from '@dauphine-ey/ui';
import { ApiError } from '../api/client';

/** Translates an error written by the rules. */
export function useErrorText() {
  const { t } = useTranslation();
  return (message: string | undefined) => (message ? t(message as ParseKeys) : undefined);
}

/** What to say when the API refuses a form, or does not answer. */
export function errorText(t: TFunction, error: unknown) {
  const code = error instanceof ApiError ? error.code : null;
  if (code === 'network') return t('errors.network');
  if (code === 'too_many_requests') return t('errors.tooMany');
  if (code === 'bad_words') return t('errors.badWords');
  return t('errors.generic');
}

/**
 * After a refused submit, puts the cursor in the first field to correct (in page order),
 * so people using a keyboard or a screen reader know where to look.
 */
export function focusFirstError() {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>('[aria-invalid="true"], [data-error-focus="true"]')?.focus();
  });
}

type FormTextFieldProps<T extends FieldValues, O> = Omit<
  TextFieldProps,
  'name' | 'value' | 'onChange' | 'onBlur' | 'errorMessage' | 'validationBehavior'
> & {
  control: Control<T, unknown, O>;
  name: FieldPath<T>;
};

/** The shared text field, filled and checked by React Hook Form. */
export function FormTextField<T extends FieldValues, O>({ control, name, ...props }: FormTextFieldProps<T, O>) {
  const { field, fieldState } = useController({ control, name });
  const errorText = useErrorText();
  return (
    <TextField
      {...props}
      name={field.name}
      value={String(field.value ?? '')}
      onChange={field.onChange}
      onBlur={field.onBlur}
      errorMessage={errorText(fieldState.error?.message)}
      validationBehavior="aria"
    />
  );
}

type SelectFieldProps<T extends FieldValues, O> = {
  control: Control<T, unknown, O>;
  name: FieldPath<T>;
  label: string;
  placeholder: string;
  options: { value: string; label: string }[];
  isRequired?: boolean;
};

/** A labelled list to choose from. The native list works well with keyboards, phones and screen readers. */
export function SelectField<T extends FieldValues, O>({
  control,
  name,
  label,
  placeholder,
  options,
  isRequired,
}: SelectFieldProps<T, O>) {
  const { field, fieldState } = useController({ control, name });
  const { strings } = useUi();
  const errorText = useErrorText();
  const id = useId();
  const error = errorText(fieldState.error?.message);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium text-ink">
        {label}
        {isRequired && <span className="font-normal text-ink-muted"> ({strings.required})</span>}
      </label>
      <select
        id={id}
        ref={field.ref}
        name={field.name}
        value={String(field.value ?? '')}
        onChange={(event) => field.onChange(event.target.value)}
        onBlur={field.onBlur}
        aria-required={isRequired || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cx(
          'w-full rounded-xl border-2 border-line bg-surface px-3 py-2.5 text-base text-ink',
          'hover:border-ink-muted focus-visible:border-brand-700 focus-visible:focus-ring',
          error && 'border-danger',
        )}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <FieldMessage id={`${id}-error`}>{error}</FieldMessage>}
    </div>
  );
}

/** An error under a field, with an icon so it does not rely on the red colour alone. */
export function FieldMessage({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm font-medium text-danger">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}

/** An error about the whole form. role="alert": screen readers read it as soon as it appears. */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border-2 border-danger p-3 font-medium text-danger">
      <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
      {children}
    </p>
  );
}

/** A group of fields with a visible title, read together by screen readers. */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-5">
      <legend className="mb-4 text-lg font-semibold text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}
