/**
 * The box the map and everything over it are drawn in: the whole screen in a browser, but under the
 * offline or update notice when one is shown, and inside the notch and rounded corners of an installed app.
 * Sizes shared through CSS variables (--map-header-bottom, --chat-cover) are measured in it.
 */
export function mapFrameBox(): DOMRect {
  return document.querySelector('[data-map-frame]')?.getBoundingClientRect()
    ?? new DOMRect(0, 0, window.innerWidth, window.innerHeight);
}
