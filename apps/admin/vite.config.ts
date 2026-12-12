import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { installable } from '../../tools/pwa/plugin';

const app = installable({
  name: 'Dauphine-Ey : administration et visites',
  shortName: 'Dauphine-Ey Admin',
  description: 'Demandes, visites et avis.',
  color: '#0d2f47',
  icon: 'admin',
});

export default defineConfig(({ mode }) => {
  // Demo mode answers with fictional data in the browser. It is chosen at build time, so that a normal
  // build contains neither the fake server nor its service worker (the only file in public/).
  const demo = mode === 'demo' || mode === 'test';
  return {
    // The demo already has a service worker at the same address.
    plugins: [react(), tailwindcss(), demo ? null : app],
    publicDir: demo ? 'public' : false,
    define: { __DEMO__: JSON.stringify(demo) },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['src/test/setup.ts'],
      env: { VITE_API_URL: 'http://localhost:5174' },
      testTimeout: 15_000,
    },
  };
});
