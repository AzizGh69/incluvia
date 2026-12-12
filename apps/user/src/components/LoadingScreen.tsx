import { TEXTS } from '../texts';

/** Covers the map until its first tiles are drawn. */
export function LoadingScreen() {
  return (
    <div role="status" className="absolute inset-0 z-10 flex items-center justify-center gap-3 bg-brand-night text-white">
      <span className="size-5 animate-spin rounded-full border-3 border-white/30 border-t-white [animation-duration:0.8s] motion-reduce:[animation-duration:3s]" />
      {TEXTS.app.loading}
    </div>
  );
}
