/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { pwaOptions } from './src/pwa/pwaOptions.ts';

export default defineConfig({
  // The service worker is built by `npm run build` only: test the installed app with `npm run preview`.
  plugins: [react(), tailwindcss(), VitePWA(pwaOptions)],
  test: {
    // Component tests (*.test.tsx) need a DOM; the plain *.test.ts files run with node --test.
    environment: 'jsdom',
    include: ['src/**/*.test.tsx'],
  },
});
