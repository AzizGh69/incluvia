import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { useUi } from '@dauphine-ey/ui';
import { controlStyle } from './controlStyle';
import { FieldMessages, describedBy } from './FieldMessage';

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  description?: string;
  error?: string;
}

/**
 * Password field with a show / hide button. packages/ui has no such field yet (to propose to Hiba).
 * The password is always written left to right, in Arabic too; the button stays at its end.
 */
export function PasswordField({ id, label, value, onChange, autoComplete, description, error }: Props) {
  const { t } = useTranslation();
  const { strings } = useUi();
  const [shown, setShown] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium text-ink">
        {label} <span className="font-normal text-ink-muted">({strings.required})</span>
      </label>
      <div dir="ltr" className="relative">
        <input
          id={id} type={shown ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete} autoCapitalize="none" spellCheck={false} required
          aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, description, error)}
          className={`${controlStyle} pe-14`}
        />
        <button
          type="button" aria-pressed={shown} aria-controls={id} title={t('auth.showPassword')}
          onClick={() => setShown(!shown)}
          className="absolute inset-y-0 end-0 m-1 flex min-w-11 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-brand-50 hover:text-ink focus-visible:focus-ring"
        >
          {shown ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
          <span className="sr-only">{t('auth.showPassword')}</span>
        </button>
      </div>
      <FieldMessages id={id} description={description} error={error} />
    </div>
  );
}
