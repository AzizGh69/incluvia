import { CalendarCheck, CircleCheck, CircleX, ClipboardCheck, Clock, type LucideIcon } from 'lucide-react';
import { cx } from '../cx';
import { useUi, type RequestStatus } from '../i18n';

const styles: Record<RequestStatus, { className: string; Icon: LucideIcon }> = {
  pending: { className: 'bg-amber-100 text-amber-950 ring-amber-800/40', Icon: Clock },
  visitPlanned: { className: 'bg-sky-100 text-sky-950 ring-sky-800/40', Icon: CalendarCheck },
  visited: { className: 'bg-violet-100 text-violet-950 ring-violet-800/40', Icon: ClipboardCheck },
  published: { className: 'bg-emerald-100 text-emerald-950 ring-emerald-800/40', Icon: CircleCheck },
  rejected: { className: 'bg-red-100 text-red-950 ring-red-800/40', Icon: CircleX },
};

export interface StatusLabelProps {
  status: RequestStatus;
  className?: string;
}

/** Status of an opening or update request: icon and words, never colour alone. */
export function StatusLabel({ status, className }: StatusLabelProps) {
  const { strings } = useUi();
  const { className: tone, Icon } = styles[status];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset',
        tone,
        className,
      )}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      {strings.statuses[status]}
    </span>
  );
}
