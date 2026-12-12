/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // Component tests (*.test.tsx) need a DOM; the plain *.test.ts files run with node --test.
    environment: 'jsdom',
    include: ['src/**/*.test.tsx'],
  },
});
