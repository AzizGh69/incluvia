import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';

/**
 * Message about the whole form (sending failed, review refused). The live region is always in the page,
 * so screen readers announce the text as soon as it appears.
 */
export function FormAlert({ children }: { children?: ReactNode }) {
  return (
    <div role="alert">
      {children && (
        <div className="flex items-start gap-2 rounded-xl border-2 border-danger bg-surface p-3 font-medium text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          <div>{children}</div>
        </div>
      )}
    </div>
  );
}
