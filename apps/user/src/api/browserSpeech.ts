import { ApiError, ERROR_CODES, type Language } from './types.ts';
import type { Playback } from './contract.ts';

/*
 * Reading aloud with the browser's own voices (speechSynthesis), for the fake API only. It stands in
 * for Aziz's POST /api/assistant/speech while the voice tools are chosen (Q-18). Nothing leaves the device.
 */

/** The voice language for each reply language. Arabizi has no voice: an Arabic voice cannot read Latin letters. */
const VOICE_LANGUAGE: Record<Language, string | null> = {
  fr: 'fr-FR', en: 'en-GB', ar: 'ar', 'aeb-Arab': 'ar-TN', 'aeb-Latn': null,
};

export const browserCanSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speakWithBrowser(text: string, language: Language): Playback {
  const lang = VOICE_LANGUAGE[language];
  if (!browserCanSpeak() || !lang) {
    throw new ApiError(0, { code: ERROR_CODES.noVoice, message: 'No voice for this language on this device.', fields: [] });
  }
  const synth = window.speechSynthesis;
  synth.cancel(); // One reading at a time.
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  // Tunisian Arabic voices are rare: any Arabic voice is used then (whether that is acceptable is Q-18).
  const voices = synth.getVoices();
  utterance.voice = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase())
    ?? voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)))
    ?? null;
  const finished = new Promise<void>((resolve) => {
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
  });
  synth.speak(utterance);
  return { finished, stop: () => synth.cancel() };
}
