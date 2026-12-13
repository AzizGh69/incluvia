import { cx } from '@dauphine-ey/ui';
import head from '../assets/assistant-head.webp';

/** The assistant's face. It never carries an information by itself: its name is always written or said. */
export function AssistantFace({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cx('inline-grid shrink-0 place-items-end overflow-hidden rounded-full bg-[#e7d9fa]', className)}>
      <img src={head} alt="" draggable={false} className="size-full object-cover" />
    </span>
  );
}
