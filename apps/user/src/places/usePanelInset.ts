import { useLayoutEffect, type RefObject } from 'react';

/**
 * Tells the page how much of the map a panel covers: its width from the start side (`--panel-inline`) on a large
 * screen, or its height from the bottom (`--panel-cover`) for a sheet (`data-sheet`) on a phone. The map then centres
 * places in what is left, and its credits stay visible beside or above the panel (index.css).
 */
export function usePanelInset(panel: RefObject<HTMLElement | null>, active: boolean) {
  useLayoutEffect(() => {
    const element = panel.current;
    const root = document.documentElement;
    if (!active || !element) return;
    const update = () => {
      // The sheet is measured by its height, not its place: it is still sliding in the first time.
      const box = element.getBoundingClientRect();
      if (box.width === 0) return;
      const wide = window.innerWidth >= 640;
      const fromStart = getComputedStyle(element).direction === 'rtl' ? window.innerWidth - box.left : box.right;
      // A list that takes the whole width hides the map: there is nothing to keep clear of it.
      const beside = wide && window.innerWidth - fromStart > 160;
      root.style.setProperty('--panel-inline', beside ? `${Math.ceil(fromStart)}px` : '0px');
      root.style.setProperty('--panel-cover', !wide && element.dataset.sheet !== undefined ? `${element.offsetHeight}px` : '0px');
    };
    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(element);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      root.style.removeProperty('--panel-inline');
      root.style.removeProperty('--panel-cover');
    };
  }, [panel, active]);
}
