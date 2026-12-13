import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useTranslation } from '@dauphine-ey/i18n';
import { openerFor, rememberOpener } from '../places/returnTo';
import { Icon } from './Icon';

/** Collapsible legend on the end side of the map. */
export function Legend() {
  const { t } = useTranslation();
  const { key } = useLocation();
  // Back from the trust page: the legend is open again, with the focus on its link.
  const [returning] = useState(() => openerFor(key)?.from === 'legend');
  const [open, setOpen] = useState(returning);
  const panel = useId();
  const trustLink = useRef<HTMLAnchorElement>(null);
  useEffect(() => { if (returning) trustLink.current?.focus(); }, [returning]);
  return (
    <div className="pointer-events-auto grid justify-items-end gap-2">
      <button
        type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(!open)}
        className="group flex h-11 cursor-pointer items-center gap-1.5 rounded-[22px] bg-white px-4 text-sm font-semibold text-brand-night shadow-control"
      >
        {t('legend.button')}
        <Icon name="chevron" className="size-[15px] transition-transform group-aria-expanded:rotate-180 motion-reduce:transition-none" />
      </button>
      <div id={panel} hidden={!open} className="max-w-64 rounded-[14px] bg-white/92 px-4 py-3.5 text-sm text-brand-ink shadow-control">
        <ul className="grid gap-2">
          <li className="flex items-center gap-[9px]">
            <i className="h-1 w-4 shrink-0 rounded bg-white ring-1 ring-slate-500" />
            {t('legend.border')}
          </li>
          <li className="flex items-center gap-[9px]">
            <i className="size-4 shrink-0 rounded bg-brand-slate" />
            {t('legend.outside')}
          </li>
          <li className="flex items-center gap-[9px]">
            <i className="grid h-5 w-7 shrink-0 place-items-center rounded-full bg-score-mid text-[11px] font-bold text-score-mid-ink not-italic ring-2 ring-white" aria-hidden>7</i>
            {t('legend.marker')}
          </li>
          <li className="flex items-center gap-[9px]">
            <i className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-night text-[11px] font-bold text-white not-italic ring-2 ring-white" aria-hidden>3</i>
            {t('legend.group')}
          </li>
        </ul>
        <Link
          ref={trustLink} to="/trust" onClick={() => rememberOpener(key, { placeId: '', from: 'legend' })}
          className="mt-2 flex min-h-11 items-center rounded border-t border-line font-semibold text-brand-700 underline underline-offset-4 focus-visible:focus-ring"
        >
          {t('trust.title')}
        </Link>
      </div>
    </div>
  );
}
