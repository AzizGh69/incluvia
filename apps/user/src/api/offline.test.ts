import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Api } from './contract.ts';
import { refuseWhenOffline } from './offline.ts';
import { ApiError, ERROR_CODES } from './types.ts';

describe('nothing is sent while offline', () => {
  const sent: string[] = [];
  const record = (name: string) => async () => { sent.push(name); return {} as never; };
  const base = {
    signUp: record('signUp'), logIn: record('logIn'), getMe: record('getMe'), postReview: record('postReview'),
    askAssistant: record('askAssistant'), transcribe: record('transcribe'), speak: record('speak'),
  } as unknown as Api;

  it('refuses every request that sends something, with the offline code, and sends nothing', async () => {
    sent.length = 0;
    const api = refuseWhenOffline(base, () => true);
    for (const call of [
      () => api.signUp({} as never), () => api.logIn({ email: 'a@b.tn', password: 'x' } as never), () => api.postReview('t', 'p', {} as never),
      () => api.askAssistant({} as never), () => api.transcribe(new Blob()),
    ]) {
      await assert.rejects(call(), (error) => error instanceof ApiError && error.code === ERROR_CODES.offline && error.status === 0);
    }
    assert.deepEqual(sent, []);
  });

  it('lets them through when online', async () => {
    sent.length = 0;
    const api = refuseWhenOffline(base, () => false);
    await api.logIn({ email: 'a@b.tn', password: 'x' } as never);
    await api.postReview('t', 'p', {} as never);
    assert.deepEqual(sent, ['logIn', 'postReview']);
  });
});
