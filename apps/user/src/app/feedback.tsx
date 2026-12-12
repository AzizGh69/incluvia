import type { ReactNode, Ref } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { Button } from '@dauphine-ey/ui';
import { errorText } from '../api/errors';
import { texts } from '../texts';

export const Loading = () => <p role="status" className="text-ink-muted">{texts.loading}</p>;

/** An error, or a sentence chosen for it. */
export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (error == null) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-danger bg-surface p-4">
      <p className="flex items-start gap-2">
        <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />
        {typeof error === 'string' ? error : errorText(error)}
      </p>
      {onRetry && <Button variant="secondary" onPress={onRetry}>{texts.retry}</Button>}
    </div>
  );
}

export function SuccessNotice({ children, ref }: { children: ReactNode; ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} tabIndex={-1} role="status" className="flex items-start gap-2 rounded-xl border-2 border-brand-700 bg-surface p-4">
      <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-brand-700" />
      <p>{children}</p>
    </div>
  );
}

export const textLink = 'font-medium text-brand-700 underline underline-offset-4 hover:text-brand-900';
export const buttonLink =
  'inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-brand-700 px-4 font-medium text-white hover:bg-brand-800';
