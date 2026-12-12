import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import { setToken } from '../api/client';
import { reset, server } from './server';

configure({ asyncUtilTimeout: 5000 });
// Missing in jsdom.
URL.createObjectURL = () => 'blob:example';
URL.revokeObjectURL = () => {};

beforeAll(() => {
  server.listen();
  // Node cannot send a file made by jsdom: its name is sent instead. The real upload needs a browser.
  const send = globalThis.fetch;
  globalThis.fetch = (address, options) => {
    const image = options?.body instanceof FormData && options.body.get('image');
    if (image instanceof File) (options!.body as FormData).set('image', image.name);
    return send(address, options);
  };
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
  sessionStorage.clear();
  setToken(null);
  reset();
  vi.restoreAllMocks();
});
afterAll(() => server.close());
