import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import { setToken } from '../api/client';
import { handlers } from '../mocks/handlers';
import { db } from '../offline/db';

// The same fictional server as the demo, in Node.
export const server = setupServer(...handlers);
configure({ asyncUtilTimeout: 5000 });

beforeAll(() => server.listen());
afterEach(async () => {
  cleanup();
  server.resetHandlers();
  localStorage.clear();
  sessionStorage.clear();
  setToken(null);
  vi.restoreAllMocks();
  await Promise.all([db.drafts.clear(), db.outbox.clear()]);
});
afterAll(() => server.close());
