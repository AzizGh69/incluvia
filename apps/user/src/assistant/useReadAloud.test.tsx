import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { playAudio, unlockPlayer } from '../api/audioPlayer';
import { ApiError } from '../api/types';
import { microphoneErrorKey, voiceErrorKey } from './errorKey';

class FakeAudio {
  static all: FakeAudio[] = [];
  src = '';
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  pause = vi.fn();
  play = vi.fn(() => Promise.resolve());
  constructor() { FakeAudio.all.push(this); }
}

beforeEach(() => {
  vi.stubGlobal('Audio', FakeAudio);
  let n = 0;
  URL.createObjectURL = () => `blob:${++n}`;
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

it('plays with the player a press unlocked, one reading at a time', async () => {
  unlockPlayer();
  const first = await playAudio(new Blob(['a']));
  const second = await playAudio(new Blob(['b']));
  await first.finished; // The second reading ended the first.
  expect(FakeAudio.all).toHaveLength(1);
  const player = FakeAudio.all[0]!;
  expect(player.src).toBe('blob:2');

  first.stop(); // Too late: it must not stop the second one.
  expect(player.onended).not.toBeNull();
  player.onended!();
  await second.finished;
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
});

it('says what still works when the microphone or the voice cannot answer', () => {
  const error = (code: string) => new ApiError(503, { code, message: '', fields: [] });
  expect(microphoneErrorKey(error('ai_unavailable'))).toBe('assistant.mic.unavailable');
  expect(microphoneErrorKey(error('invalid_input'))).toBe('assistant.mic.notHeard');
  expect(microphoneErrorKey(error('file_too_large'))).toBe('assistant.errors.fileTooLarge');
  expect(voiceErrorKey(error('ai_unavailable'))).toBe('assistant.voice.unavailable');
  expect(voiceErrorKey(new DOMException('', 'NotAllowedError'))).toBe('assistant.voice.unavailable');
});
