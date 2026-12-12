import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { usePosition } from './usePosition';

let answer: { found: PositionCallback; failed: PositionErrorCallback };
const browser = (permission: PermissionState) => {
  const status = Object.assign(new EventTarget(), { state: permission });
  vi.stubGlobal('navigator', {
    geolocation: { getCurrentPosition: (found: PositionCallback, failed: PositionErrorCallback) => { answer = { found, failed }; } },
    permissions: { query: () => Promise.resolve(status) },
  });
  return status;
};
const here = { coords: { longitude: 10.2, latitude: 36.7 } } as GeolocationPosition;
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('keeps the position for every message, and a message waits for a search in progress', async () => {
  browser('prompt');
  const { result } = renderHook(usePosition);
  expect(await result.current.current()).toBeNull();
  act(() => result.current.ask());
  const sent = result.current.current();
  act(() => answer.found(here));
  expect(await sent).toEqual({ longitude: 10.2, latitude: 36.7 });
  expect(await result.current.current()).toEqual({ longitude: 10.2, latitude: 36.7 });
  expect(result.current.state).toBe('ready');
  act(() => result.current.forget());
  expect(await result.current.current()).toBeNull();
});

it('is blocked while the browser blocks it, and usable when it is allowed again', async () => {
  const status = browser('denied');
  const { result } = renderHook(usePosition);
  await waitFor(() => expect(result.current.state).toBe('denied'));
  status.state = 'granted';
  act(() => { status.dispatchEvent(new Event('change')); });
  expect(result.current.state).toBe('none');
});

it('tells a refusal from a failure that can be tried again', () => {
  browser('prompt');
  const { result } = renderHook(usePosition);
  act(() => result.current.ask());
  act(() => answer.failed({ code: 3 } as GeolocationPositionError));
  expect(result.current.state).toBe('unavailable');
  act(() => result.current.ask());
  act(() => answer.failed({ code: 1 } as GeolocationPositionError));
  expect(result.current.state).toBe('denied');
});
