import { useEffect, useState } from 'react';

export type TextSize = 'normal' | 'large' | 'larger';
export const TEXT_SIZES: readonly TextSize[] = ['normal', 'large', 'larger'];

/** Display preferences each person can choose, whatever their needs. */
export interface ComfortSettings {
  /** Softer colours and no animation. */
  calm: boolean;
  textSize: TextSize;
  /** "wide" adds space between lines, words and (outside Arabic) letters. */
  spacing: 'normal' | 'wide';
}

export const DEFAULT_COMFORT: ComfortSettings = { calm: false, textSize: 'normal', spacing: 'normal' };

/**
 * Kept on the device only, never sent to the server: a preference can hint at a
 * disability, which is sensitive information (CONTEXT.md section 8).
 */
const STORAGE_KEY = 'dauphine-ey:comfort';

/** Sets the data attributes that theme.css reads. Put them on <html> so the text size works. */
export function applyComfortSettings(settings: ComfortSettings, element: HTMLElement = document.documentElement) {
  element.dataset.calm = String(settings.calm);
  element.dataset.textSize = settings.textSize;
  element.dataset.spacing = settings.spacing;
}

function readStored(): ComfortSettings {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<ComfortSettings> | null;
    if (!stored) return DEFAULT_COMFORT;
    return {
      calm: stored.calm === true,
      textSize: TEXT_SIZES.includes(stored.textSize as TextSize) ? (stored.textSize as TextSize) : 'normal',
      spacing: stored.spacing === 'wide' ? 'wide' : 'normal',
    };
  } catch {
    return DEFAULT_COMFORT;
  }
}

/** Current comfort settings, remembered on the device and applied to the page. */
export function useComfortSettings(): [ComfortSettings, (next: ComfortSettings) => void] {
  const [settings, setSettings] = useState<ComfortSettings>(readStored);

  useEffect(() => {
    applyComfortSettings(settings);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Private browsing can refuse storage: the settings still apply until the page closes.
    }
  }, [settings]);

  return [settings, setSettings];
}
