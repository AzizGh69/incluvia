import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { auditId, DEMO } from '../mocks/ids';
import { readState } from '../mocks/store';
import { db, draftKey, enqueue, updateDraft } from '../offline/db';
import { flushOutbox } from '../offline/outbox';
import { API, logInAs } from './helpers';
import { server } from './setup';

const id = auditId(5);
const key = draftKey(DEMO.associationAriana, id);
const sent = () => readState().audits.find((item) => item.id === id)!.messages.filter((item) => item.author === 'auditor').map((item) => item.text);
const flush = () => flushOutbox(key, 'association', id);

beforeEach(() => logInAs('associationAriana'));

it('sends in order and empties the device', async () => {
  for (const text of ['un', 'deux', 'trois']) await enqueue(key, { kind: 'message', text });
  expect(await flush()).toMatchObject({ sent: 3, stopped: null });
  expect(sent().slice(-3)).toEqual(['un', 'deux', 'trois']);
  expect(await db.outbox.count()).toBe(0);
});

it('does not send twice a message whose answer was lost', async () => {
  // The server receives the message, then the connection drops before the answer.
  server.use(http.post(`${API}/association/audits/:id/messages`, async ({ request }) => {
    const copy = request.clone();
    server.resetHandlers();
    await fetch(copy);
    return HttpResponse.error();
  }));
  await enqueue(key, { kind: 'message', text: 'Le passage est étroit.' });
  expect(await flush()).toMatchObject({ sent: 0, stopped: 'network' });
  expect(await db.outbox.count()).toBe(1);
  expect(await flush()).toMatchObject({ sent: 1, stopped: null });
  expect(sent().filter((text) => text === 'Le passage est étroit.')).toHaveLength(1);
});

it('stops at the first refusal and keeps the rest', async () => {
  server.use(http.post(`${API}/association/audits/:id/messages`, () => HttpResponse.json({ code: 'conflict', message: 'x' }, { status: 409 })));
  await enqueue(key, { kind: 'message', text: 'un' });
  await enqueue(key, { kind: 'message', text: 'deux' });
  expect(await flush()).toMatchObject({ sent: 0, stopped: 'failed' });
  expect((await db.outbox.toArray()).map((item) => item.state)).toEqual(['failed', 'pending']);
});

it('runs once at a time', async () => {
  await enqueue(key, { kind: 'message', text: 'une seule fois' });
  await Promise.all([flush(), flush()]);
  expect(sent().filter((text) => text === 'une seule fois')).toHaveLength(1);
});

it('keeps the drafts of two accounts apart', async () => {
  await updateDraft(DEMO.associationAriana, id, { text: 'privé' });
  expect(await db.drafts.get(draftKey(DEMO.associationTunis, id))).toBeUndefined();
  expect((await db.drafts.get(key))!.text).toBe('privé');
});
