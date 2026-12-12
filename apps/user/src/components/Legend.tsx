import { useId, useState } from 'react';
import { Icon } from './Icon';

/** Collapsible legend on the end side of the map. */
export function Legend() {
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <div className="absolute end-[14px] top-[88px] z-1 grid justify-items-end gap-2">
      <button
        type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)}
        className="group flex h-11 cursor-pointer items-center gap-1.5 rounded-[22px] bg-white px-4 text-sm font-semibold text-brand-night shadow-control"
      >
        Légende
        <Icon name="chevron" className="size-[15px] transition-transform group-aria-expanded:rotate-180 motion-reduce:transition-none" />
      </button>
      <div id={panel} hidden={!open} className="rounded-[14px] bg-white/92 px-4 py-3.5 text-sm text-brand-ink shadow-control">
        <ul className="grid gap-2">
          <li className="flex items-center gap-[9px]">
            <i className="h-1 w-4 rounded bg-white ring-1 ring-slate-500" />
            Frontière de la Tunisie
          </li>
          <li className="flex items-center gap-[9px]">
            <i className="size-4 rounded bg-brand-slate" />
            Hors de la Tunisie
          </li>
        </ul>
      </div>
    </div>
  );
}
