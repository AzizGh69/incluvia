// Draws the icons of the three apps, in tools/pwa/icons. Needs Google Chrome: node tools/pwa/make-icons.mjs
// The user app has the logo's "i" on white. The two others keep a place on a map, in their own colour, to tell them apart.
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const folder = fileURLToPath(new URL('./icons', import.meta.url));
const colors = { user: '#ffffff', admin: '#3b2a5c', business: '#1d5a43' };
// `scale`: a maskable icon is cut into a circle by some phones, so its drawing is smaller.
const sizes = { 192: [192, 1, 40], 512: [512, 1, 40], maskable: [512, 0.72, 0], apple: [180, 0.9, 0] };

const mark = `data:image/png;base64,${readFileSync(new URL('./incluvia-mark.png', import.meta.url)).toString('base64')}`;
const logo = (size, scale, radius) => `
  <div style="width:${size}px;height:${size}px;display:grid;place-items:center;background:#fff;border-radius:${(radius / 192) * size}px">
    <img src="${mark}" style="width:${76 * scale}%">
  </div>`;

const svg = (color, size, scale, radius) => `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" width="${size}" height="${size}" style="display:block">
    <rect width="192" height="192" rx="${radius}" fill="${color}"/>
    <g transform="translate(96 96) scale(${scale}) translate(-96 -96)">
      <path d="M96 28c-30 0-53 23-53 52 0 38 53 86 53 86s53-48 53-86c0-29-23-52-53-52z" fill="#fff"/>
      <path d="m72 81 17 17 32-34" fill="none" stroke="${color}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </svg>`;

mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
for (const [app, color] of Object.entries(colors)) {
  for (const [name, [size, scale, radius]] of Object.entries(sizes)) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0">${app === 'user' ? logo(size, scale, radius) : svg(color, size, scale, radius)}</body>`);
    await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
    await page.screenshot({ path: `${folder}/${app}-${name}.png`, omitBackground: true });
  }
}
await browser.close();
