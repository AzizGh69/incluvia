import { useCallback, useEffect, useRef, useState } from 'react';
import { RECORDING_MAX_SECONDS, transcribe } from '../api';
import type { Transcription } from '../api/types';
import { watchEndOfSpeech } from './endOfSpeech';

export type RecorderState = 'idle' | 'asking' | 'recording' | 'transcribing';

const supported = () =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

/**
 * "Appuyer pour parler" (D-26): one press starts recording, which stops by itself when the
 * person has finished, or on a second press. The recording is
 * sent for transcription and dropped: it is never kept or sent anywhere else. The text it gives goes
 * to the caller, which puts it in the message field for the person to correct before sending.
 */
export function useRecorder(onText: (result: Transcription) => void, onError: (error: unknown) => void) {
  const [state, setState] = useState<RecorderState>('idle');
  const [denied, setDenied] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  /** Set when the recording is dropped without being transcribed (the panel was closed). */
  const dropped = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stopWatching = useRef<() => void>(() => {});
  const callbacks = useRef({ onText, onError });
  callbacks.current = { onText, onError };

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    stopWatching.current();
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }, []);

  const cancel = useCallback(() => {
    dropped.current = true;
    stop();
  }, [stop]);

  const start = useCallback(async () => {
    if (!supported() || state !== 'idle') return;
    setState('asking');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setDenied(true);
      setState('idle');
      return;
    }
    dropped.current = false;
    const chunks: Blob[] = [];
    const media = new MediaRecorder(stream);
    recorder.current = media;
    media.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
    media.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop()); // The microphone light goes off.
      recorder.current = null;
      if (dropped.current) {
        chunks.length = 0;
        setState('idle');
        return;
      }
      setState('transcribing');
      try {
        callbacks.current.onText(await transcribe(new Blob(chunks, { type: media.mimeType }), null));
      } catch (error) {
        callbacks.current.onError(error);
      } finally {
        chunks.length = 0;
        setState('idle');
      }
    };
    media.start();
    stopWatching.current = watchEndOfSpeech(stream, stop);
    setState('recording');
    timer.current = setTimeout(stop, RECORDING_MAX_SECONDS * 1000);
  }, [state, stop]);

  // Closing the panel or leaving the app stops the microphone.
  useEffect(() => () => {
    clearTimeout(timer.current);
    stopWatching.current();
    const media = recorder.current;
    if (media?.state === 'recording') {
      media.onstop = null;
      media.stop();
      media.stream.getTracks().forEach((track) => track.stop());
    }
  }, []);

  return { state, supported: supported(), denied, start, stop, cancel };
}
