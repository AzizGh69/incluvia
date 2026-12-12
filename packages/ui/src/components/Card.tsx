import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../cx';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  /** Heading level of the title, to keep the page outline correct for screen readers. */
  headingLevel?: 2 | 3 | 4;
  /** Actions shown at the bottom, usually buttons. */
  footer?: ReactNode;
  as?: 'article' | 'section' | 'div';
}

export function Card({ title, headingLevel = 3, footer, as: Tag = 'article', className, children, ...rest }: CardProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <Tag {...rest} className={cx('rounded-2xl border border-line-subtle bg-surface p-5 shadow-sm', className)}>
      {title && <Heading className="mb-3 text-lg font-semibold text-ink">{title}</Heading>}
      <div className="text-ink">{children}</div>
      {footer && <div className="mt-4 flex flex-wrap gap-2 border-t border-line-subtle pt-4">{footer}</div>}
    </Tag>
  );
}
