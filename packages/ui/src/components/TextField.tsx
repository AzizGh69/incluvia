import {
  FieldError,
  Input,
  Label,
  Text,
  TextArea,
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
} from 'react-aria-components';
import { CircleAlert } from 'lucide-react';
import { cx } from '../cx';
import { useUi } from '../i18n';

export interface TextFieldProps extends Omit<AriaTextFieldProps, 'className' | 'children'> {
  label: string;
  /** Help shown under the field and read with it. */
  description?: string;
  /** Shown when the value is refused, for example by the bad-word filter. Makes the field invalid. */
  errorMessage?: string;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  className?: string;
}

const control = cx(
  'w-full rounded-xl border-2 border-line bg-surface px-3.5 py-2.5 text-base text-ink',
  'placeholder:text-ink-muted data-hovered:border-ink-muted',
  'data-focused:border-brand-700 data-focused:focus-ring data-invalid:border-danger',
);

/** Labelled text field (one line or several) with help text and error message. */
export function TextField({
  label,
  description,
  errorMessage,
  multiline,
  rows = 4,
  placeholder,
  className,
  isInvalid,
  ...props
}: TextFieldProps) {
  const { strings } = useUi();
  return (
    <AriaTextField
      {...props}
      isInvalid={isInvalid ?? (errorMessage ? true : undefined)}
      className={cx('flex flex-col gap-1.5', className)}
    >
      <Label className="font-medium text-ink">
        {label}
        {props.isRequired && <span className="font-normal text-ink-muted"> ({strings.required})</span>}
      </Label>
      {multiline ? (
        <TextArea rows={rows} placeholder={placeholder} className={cx(control, 'resize-y')} />
      ) : (
        <Input placeholder={placeholder} className={control} />
      )}
      {description && (
        <Text slot="description" className="text-sm text-ink-muted">
          {description}
        </Text>
      )}
      <FieldError className="flex items-start gap-1.5 text-sm font-medium text-danger">
        {(validation) => (
          <>
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {errorMessage ?? validation.validationErrors.join(' ')}
          </>
        )}
      </FieldError>
    </AriaTextField>
  );
}
