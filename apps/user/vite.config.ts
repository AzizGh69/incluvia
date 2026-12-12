/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { installable } from '../../tools/pwa/plugin';

const app = installable({
  name: 'Dauphine-Ey : carte des lieux accessibles',
  shortName: 'Dauphine-Ey',
  description: 'Trouvez en Tunisie des lieux adaptés à vos besoins.',
  color: '#0d2f47',
  icon: 'user',
});

export default defineConfig({
  plugins: [react(), tailwindcss(), app],
  test: {
    // Component tests (*.test.tsx) need a DOM; the plain *.test.ts files run with node --test.
    environment: 'jsdom',
    include: ['src/**/*.test.tsx'],
  },
});
