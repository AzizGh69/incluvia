import { useId, useState } from 'react';
import { TEXTS } from '../texts';
import { Icon } from './Icon';

/** Collapsible legend on the end side of the map. */
export function Legend() {
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <div className="pointer-events-auto grid justify-items-end gap-2">
      <button
        type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)}
        className="group flex h-11 cursor-pointer items-center gap-1.5 rounded-[22px] bg-white px-4 text-sm font-semibold text-brand-night shadow-control"
      >
        {TEXTS.legend.button}
        <Icon name="chevron" className="size-[15px] transition-transform group-aria-expanded:rotate-180 motion-reduce:transition-none" />
      </button>
      <div id={panel} hidden={!open} className="max-w-64 rounded-[14px] bg-white/92 px-4 py-3.5 text-sm text-brand-ink shadow-control">
        <ul className="grid gap-2">
          <li className="flex items-center gap-[9px]">
            <i className="h-1 w-4 shrink-0 rounded bg-white ring-1 ring-slate-500" />
            {TEXTS.legend.border}
          </li>
          <li className="flex items-center gap-[9px]">
            <i className="size-4 shrink-0 rounded bg-brand-slate" />
            {TEXTS.legend.outside}
          </li>
          <li className="flex items-center gap-[9px]">
            <i className="grid h-5 w-7 shrink-0 place-items-center rounded-full bg-score-mid text-[11px] font-bold text-score-mid-ink not-italic ring-2 ring-white" aria-hidden>7</i>
            {TEXTS.legend.marker}
          </li>
        </ul>
      </div>
    </div>
  );
}
