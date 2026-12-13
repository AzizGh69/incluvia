/// <reference path="../assets.d.ts" />
import logo from '../assets/incluvia-logo.webp';
import logoDark from '../assets/incluvia-logo-dark.webp';
import mark from '../assets/incluvia-mark.webp';
import markDark from '../assets/incluvia-mark-dark.webp';
import { cx } from '../cx';

/**
 * The logo of Incluvia: the whole name, or only its "i" (`mark`) where there is little room. Its purple letters turn
 * white in the dark theme. `alt` stays empty where the name is already written beside it. `onDark` is for a dark band in the light theme. Give a height with `className`.
 */
export function Logo({ mark: small = false, alt = '', onDark = false, className }: { mark?: boolean; alt?: string; onDark?: boolean; className?: string }) {
  const image = cx('w-auto shrink-0 object-contain', className);
  if (onDark) return <img src={small ? markDark : logoDark} alt={alt} draggable={false} className={image} />;
  return (
    <>
      <img src={small ? mark : logo} alt={alt} draggable={false} className={cx(image, 'dark:hidden')} />
      <img src={small ? markDark : logoDark} alt={alt} draggable={false} className={cx(image, 'not-dark:hidden')} />
    </>
  );
}
