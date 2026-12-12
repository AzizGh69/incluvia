import { CircleAlert } from 'lucide-react';

/** The help and error texts under a field, with the ids its aria-describedby points to. */
export function FieldMessages({ id, description, error }: { id: string; description?: string; error?: string }) {
  return (
    <>
      {description && <p id={`${id}-description`} className="text-sm text-ink-muted">{description}</p>}
      {error && (
        <p id={`${id}-error`} className="flex items-start gap-1.5 text-sm font-medium text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </>
  );
}

export const describedBy = (id: string, description?: string, error?: string) =>
  [description && `${id}-description`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
