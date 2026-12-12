import { useId, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, LoaderCircle, type LucideIcon } from 'lucide-react';
import { Button, TextField, cx } from '@dauphine-ey/ui';
import { errorText } from '../api/client';

export const linkButton =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-brand-700 px-4 font-medium text-brand-700 hover:bg-brand-50';
export const textLink = 'font-medium text-brand-700 underline underline-offset-4 hover:text-brand-900';

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6">
      <title>{`${title} · Dauphine-Ey`}</title>
      <h1 className="text-2xl font-semibold text-ink">{title}</h1>
      {children && <div className="mt-1 max-w-prose text-ink-muted">{children}</div>}
    </header>
  );
}

const tones = {
  info: { box: 'border-brand-300 bg-brand-50', Icon: Info },
  warning: { box: 'border-amber-700/50 bg-amber-50', Icon: CircleAlert },
  danger: { box: 'border-danger bg-red-50', Icon: CircleAlert },
  success: { box: 'border-emerald-800/40 bg-emerald-50', Icon: CircleCheck },
} as const;

/** `live` announces it to screen readers when it appears: use it for what follows an action. */
export function Notice({ tone = 'info', title, live, children }: { tone?: keyof typeof tones; title?: string; live?: boolean; children?: ReactNode }) {
  const { box, Icon } = tones[tone];
  return (
    <div role={live ? (tone === 'danger' ? 'alert' : 'status') : undefined} className={cx('flex gap-3 rounded-xl border p-4 text-ink', box)}>
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  );
}

export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <Notice tone="danger" live>
      <p>{errorText(error)}</p>
      {onRetry && <Button variant="secondary" className="mt-3" onPress={onRetry}>Réessayer</Button>}
    </Notice>
  );
}

export function Loading({ label = 'Chargement…' }: { label?: string }) {
  return (
    <p role="status" className="flex items-center gap-2 py-6 text-ink-muted">
      <LoaderCircle aria-hidden className="size-5 animate-spin" /> {label}
    </p>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-xl border border-dashed border-line p-6 text-center text-ink-muted">{children}</p>
);

interface QueryLike<T> {
  data: T | undefined;
  error: unknown;
  refetch: () => unknown;
}

/** Shows the waiting and error states of a query, then its data. Data already read stays visible after an error. */
export function Loaded<T>({ query, children }: { query: QueryLike<T>; children: (data: T) => ReactNode }) {
  return (
    <>
      {query.error != null && <ErrorNotice error={query.error} onRetry={() => void query.refetch()} />}
      {query.data !== undefined ? children(query.data) : query.error == null && <Loading />}
    </>
  );
}

const pillTones = {
  neutral: 'bg-slate-100 text-slate-900 ring-slate-600/40',
  wait: 'bg-amber-100 text-amber-950 ring-amber-800/40',
  active: 'bg-sky-100 text-sky-950 ring-sky-800/40',
  done: 'bg-emerald-100 text-emerald-950 ring-emerald-800/40',
  stop: 'bg-red-100 text-red-950 ring-red-800/40',
} as const;
export type PillTone = keyof typeof pillTones;

/** A state in words. The colour only repeats it. */
export function Pill({ tone = 'neutral', Icon, children }: { tone?: PillTone; Icon?: LucideIcon; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset', pillTones[tone])}>
      {Icon && <Icon aria-hidden className="size-4 shrink-0" />}
      {children}
    </span>
  );
}

interface SelectProps<T extends string> {
  label: string;
  value: T | '';
  onChange: (value: T | '') => void;
  options: readonly { value: T; label: string }[];
  /** Text of the empty choice. */
  empty?: string;
}

export function Select<T extends string>({ label, value, onChange, options, empty }: SelectProps<T>) {
  const id = useId();
  return (
    <div className="flex min-w-44 flex-col gap-1.5">
      <label htmlFor={id} className="font-medium text-ink">{label}</label>
      <select id={id} className="field" value={value} onChange={(event) => onChange(event.target.value as T | '')}>
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </div>
  );
}

interface ChoicesProps<T extends string | number> {
  label: string;
  value: T | null;
  onChange: (value: T) => void;
  options: readonly { value: T; label: ReactNode }[];
}

/** Radio buttons large enough for a finger. */
export function Choices<T extends string | number>({ label, value, onChange, options }: ChoicesProps<T>) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 font-medium text-ink">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border-2 border-line bg-surface px-3 py-2 has-checked:border-brand-700 has-checked:bg-brand-50"
          >
            <input
              type="radio" name={name} className="size-5 shrink-0 accent-brand-700" checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface ReasonFormProps {
  label: string;
  description?: string;
  submit: string;
  isPending: boolean;
  danger?: boolean;
  onSubmit: (reason: string) => void;
  onCancel: () => void;
}

/** Asks for the reason that a refusal or a return always needs. */
export function ReasonForm({ label, description, submit, isPending, danger, onSubmit, onCancel }: ReasonFormProps) {
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const missing = reason.trim() === '';
  return (
    <form
      noValidate
      className="flex flex-col gap-3 rounded-xl border border-line-subtle bg-canvas p-4"
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
        if (!missing && !isPending) onSubmit(reason.trim());
      }}
    >
      <TextField
        label={label} description={description} multiline rows={3} isRequired autoFocus value={reason} onChange={setReason} maxLength={2000}
        validationBehavior="aria" errorMessage={tried && missing ? 'Indiquez un motif.' : undefined}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant={danger ? 'danger' : 'primary'} isDisabled={isPending}>{isPending ? 'Envoi…' : submit}</Button>
        <Button variant="ghost" onPress={onCancel}>Annuler</Button>
      </div>
    </form>
  );
}

const dates = new Intl.DateTimeFormat('fr-TN', { dateStyle: 'medium' });
const datesWithTime = new Intl.DateTimeFormat('fr-TN', { dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23' });
export const formatDate = (iso: string | null | undefined) => (iso ? dates.format(new Date(iso)) : '—');
export const formatDateTime = (iso: string) => datesWithTime.format(new Date(iso));

/** Search without accents or capitals. */
export const simplify = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
