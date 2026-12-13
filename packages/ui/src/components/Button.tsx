import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components';
import { cx } from '../cx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg';

export interface ButtonProps extends Omit<AriaButtonProps, 'className'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-fill text-on-fill data-hovered:bg-fill-strong data-pressed:bg-fill-strong',
  secondary:
    'border-2 border-brand-700 bg-surface text-brand-700 data-hovered:bg-brand-50 data-pressed:bg-brand-100',
  ghost: 'bg-transparent text-brand-700 data-hovered:bg-brand-50 data-pressed:bg-brand-100',
  danger: 'bg-danger text-on-danger data-hovered:brightness-90 data-pressed:brightness-75',
};

// Both sizes are well above the 24 x 24 px minimum target of WCAG 2.2.
const sizes: Record<ButtonSize, string> = {
  md: 'min-h-11 gap-2 px-4 text-base',
  lg: 'min-h-13 gap-2.5 px-6 text-lg',
};

/** Button with keyboard, touch and screen reader support from React Aria. Use onPress, not onClick. */
export function Button({ variant = 'primary', size = 'md', className, ...props }: ButtonProps) {
  return (
    <AriaButton
      {...props}
      className={cx(
        'inline-flex cursor-pointer items-center justify-center rounded-xl font-medium transition-colors',
        'data-focus-visible:focus-ring data-disabled:cursor-not-allowed data-disabled:opacity-50',
        '[&_svg]:size-5 [&_svg]:shrink-0',
        variants[variant],
        sizes[size],
        className,
      )}
    />
  );
}
