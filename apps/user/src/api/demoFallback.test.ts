import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import type { Api } from './contract.ts';
import { DEMO_UNTIL_BUILT, withDemoFallback } from './demoFallback.ts';
import { ApiError, type AssistantAnswer } from './types.ts';

const notBuilt = () => new ApiError(501, { code: 'not_built', message: 'Not built yet.', fields: [] });
const reply = (text: string) => ({ message: { text }, actions: [], places: [] }) as unknown as AssistantAnswer;

/** An API whose routes record their calls and answer with `answers`, or throw what it holds. */
function recording(name: string, answers: Partial<Record<keyof Api, unknown>>) {
  const calls: string[] = [];
  const api = Object.fromEntries((['signUp', 'logIn', 'getMe', 'postReview', 'reportReview', 'askAssistant', 'transcribe', 'speak'] as const)
    .map((route) => [route, async () => {
      calls.push(`${name}.${route}`);
      const answer = answers[route];
      if (answer instanceof Error) throw answer;
      return answer;
    }])) as unknown as Api;
  return { api, calls };
}

describe('real or fake API, route by route', () => {
  it('lists the assistant, the transcription and the voice, and nothing that must reach the database', () => {
    assert.deepEqual([...DEMO_UNTIL_BUILT].sort(), ['askAssistant', 'speak', 'transcribe']);
  });

  it('asks the real API for a built route, and never the fake one', async () => {
    const real = recording('real', { logIn: { access_token: 't' }, askAssistant: reply('real answer') });
    const fake = recording('fake', {});
    const api = withDemoFallback(real.api, () => fake.api);
    assert.deepEqual(await api.logIn({ email: 'a@b.tn', password: 'x' }), { access_token: 't' });
    const answer = await api.askAssistant({ text: 'x', history: [] });
    assert.equal(answer.message.text, 'real answer');
    assert.equal(answer.demo, undefined);
    assert.deepEqual(fake.calls, []);
  });

  it('falls back to the fake API for a listed route that answers 501, marks the reply as a demo, and stops asking the real one', async () => {
    const real = recording('real', { askAssistant: notBuilt() });
    const fake = recording('fake', { askAssistant: reply('demo answer') });
    const api = withDemoFallback(real.api, () => fake.api);
    const first = await api.askAssistant({ text: 'x', history: [] });
    const second = await api.askAssistant({ text: 'y', history: [] });
    assert.deepEqual([first.message.text, first.demo, second.demo], ['demo answer', true, true]);
    assert.deepEqual(real.calls, ['real.askAssistant']);
    assert.deepEqual(fake.calls, ['fake.askAssistant', 'fake.askAssistant']);
  });

  it('falls back route by route: the voice can be fake while the assistant is real', async () => {
    const real = recording('real', { askAssistant: reply('real answer'), speak: notBuilt() });
    const fake = recording('fake', { speak: { finished: Promise.resolve(), stop() {} } });
    const api = withDemoFallback(real.api, () => fake.api);
    await api.speak('Bonjour', 'fr');
    assert.equal((await api.askAssistant({ text: 'x', history: [] })).demo, undefined);
    assert.deepEqual(fake.calls, ['fake.speak']);
  });

  it('never uses the fake API for a route outside the list, such as posting a review, even on 501', async () => {
    const real = recording('real', { postReview: notBuilt() });
    const fake = recording('fake', {});
    const api = withDemoFallback(real.api, () => fake.api);
    await assert.rejects(api.postReview('t', 'p', { stars: 5, comment: null, image: null }), (error) => error instanceof ApiError && error.status === 501);
    assert.deepEqual(fake.calls, []);
  });

  it('lets other errors of a listed route through (429, 503, no connection), without falling back', async () => {
    const busy = new ApiError(503, { code: 'ai_unavailable', message: 'x', fields: [] });
    const real = recording('real', { askAssistant: busy });
    const fake = recording('fake', {});
    let created = 0;
    const api = withDemoFallback(real.api, () => { created += 1; return fake.api; });
    await assert.rejects(api.askAssistant({ text: 'x', history: [] }), (error) => error === busy);
    // The fake API (and the places it would read) is not even created.
    assert.equal(created, 0);
  });
});
