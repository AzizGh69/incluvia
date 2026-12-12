import { Link, type LinkProps } from 'react-router';
import { cx } from '@dauphine-ey/ui';

const variants = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800',
  secondary: 'border-2 border-brand-700 bg-surface text-brand-700 hover:bg-brand-50',
};

/** A link that looks like the Button of packages/ui. Use it when pressing it opens another page. */
export function ButtonLink({
  variant = 'primary',
  className,
  ...props
}: LinkProps & { variant?: keyof typeof variants; className?: string }) {
  return (
    <Link
      {...props}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-medium transition-colors',
        'focus-visible:focus-ring [&_svg]:size-5 [&_svg]:shrink-0',
        variants[variant],
        className,
      )}
    />
  );
}
