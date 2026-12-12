import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import { createEndOfSpeech, NO_SPEECH_MS, PAUSE_MS } from './endOfSpeech.ts';

/** Plays levels, each for a time in ms, and gives the moment the recording stops, or null. */
function play(...parts: [level: number, ms: number][]) {
  const ended = createEndOfSpeech(0);
  let now = 0;
  for (const [level, ms] of parts) {
    for (const end = now + ms; now < end;) {
      now += 50;
      // A voice goes up and down, and falls to the level of the room between words.
      if (ended(level > 0.05 && now % 600 < 100 ? 0.006 : level, now)) return now;
    }
  }
  return null;
}

describe('the end of speech', () => {
  it('stops after a pause', () => {
    const stopped = play([0.003, 1000], [0.1, 3000], [0.003, 5000]);
    assert.ok(stopped && Math.abs(stopped - (4000 + PAUSE_MS)) <= 150, String(stopped));
  });
  it('does not stop while the person looks for a word', () => {
    assert.equal(play([0.1, 2000], [0.003, PAUSE_MS - 300], [0.1, 2000], [0.003, PAUSE_MS - 300]), null);
  });
  it('does not stop during a long sentence', () => assert.equal(play([0.1, 50_000]), null));
  it('stops in a room with a steady noise', () => {
    const stopped = play([0.02, 3000], [0.15, 3000], [0.02, 10_000]);
    assert.ok(stopped && stopped <= 12_000, String(stopped));
  });
  it('waits for a slow start, and stops when nobody speaks', () => {
    assert.equal(play([0.003, NO_SPEECH_MS - 1000], [0.1, 1000]), null);
    assert.equal(play([0.003, 20_000]), NO_SPEECH_MS);
  });
  it('does not take a click for a voice', () => assert.equal(play([0.003, 500], [0.04, 100], [0.003, 20_000]), NO_SPEECH_MS));
});
