/**
 * Installing the app, when the browser offers it (the beforeinstallprompt event of Chrome, Edge and
 * Android). The event can come before React draws the page, so it is kept here from the start.
 */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let offer: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    // No mini-infobar of the browser: the app's own discreet button offers it.
    event.preventDefault();
    offer = event as InstallPromptEvent;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    offer = null;
    installed = true;
    changed();
  });
}

export const install = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  /** What the button can do now: the browser's prompt, the iPhone help, or nothing. */
  state(): 'prompt' | 'ios' | 'none' {
    if (installed || runsInstalled()) return 'none';
    if (offer) return 'prompt';
    return isAppleMobile() ? 'ios' : 'none';
  },
  async ask() {
    const event = offer;
    if (!event) return;
    // The browser lets the prompt be shown once per event.
    offer = null;
    changed();
    await event.prompt();
    if ((await event.userChoice).outcome === 'accepted') installed = true;
    changed();
  },
};

/** Opened from the home screen, as an installed app. */
export function runsInstalled() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}

/** iPhone and iPad (which says it is a Mac, but with touch): Safari installs from its Share menu only. */
function isAppleMobile() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
