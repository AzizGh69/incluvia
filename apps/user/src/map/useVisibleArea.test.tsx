import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { AREA_DELAY_MS, useVisibleArea } from './useVisibleArea';

/** A map that only knows its edges and its "moveend" listeners. */
function fakeMap() {
  const listeners = new Set<() => void>();
  let edges = { west: 10.1, south: 36.7, east: 10.3, north: 36.9 };
  const map = {
    getBounds: () => ({ getWest: () => edges.west, getSouth: () => edges.south, getEast: () => edges.east, getNorth: () => edges.north }),
    on: (_event: string, listener: () => void) => listeners.add(listener),
    off: (_event: string, listener: () => void) => listeners.delete(listener),
  };
  const move = (next: typeof edges) => {
    edges = next;
    listeners.forEach((listener) => listener());
  };
  return { map: map as unknown as maplibregl.Map, move, listeners };
}

describe('visible area of the map', () => {
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('reads the area at once, then once per stop after a delay, not once per move', () => {
    vi.useFakeTimers();
    const { map, move } = fakeMap();
    const renders: unknown[] = [];
    const { result } = renderHook(() => { const area = useVisibleArea(map); renders.push(area); return area; });
    expect(result.current).toEqual({ west: 10.1, south: 36.7, east: 10.3, north: 36.9 });

    const before = new Set(renders).size;
    act(() => {
      for (let step = 1; step <= 20; step += 1) move({ west: 10 + step / 10, south: 36.7, east: 10.2 + step / 10, north: 36.9 });
      vi.advanceTimersByTime(AREA_DELAY_MS - 1);
    });
    expect(new Set(renders).size).toBe(before);
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current).toEqual({ west: 12, south: 36.7, east: 12.2, north: 36.9 });
    expect(new Set(renders).size).toBe(before + 1);
  });

  it('stops listening when the map goes', () => {
    const { map, listeners } = fakeMap();
    const { unmount } = renderHook(() => useVisibleArea(map));
    expect(listeners.size).toBe(1);
    unmount();
    expect(listeners.size).toBe(0);
  });
});
