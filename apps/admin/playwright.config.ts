import { defineConfig, devices } from '@playwright/test';

// The demo build, with its fictional server in the browser, and the normal build (e2e/api.spec.ts): no backend needed.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5184', locale: 'fr-FR', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'npx vite build --mode demo --outDir dist-demo && npx vite preview --outDir dist-demo --port 5184 --strictPort',
      url: 'http://localhost:5184',
      timeout: 120_000,
    },
    {
      // Fixed settings, so that a local .env does not change the result. Vite allows one preview per project unless told
      // otherwise: this one has its own folder and port.
      command: 'npx vite build --outDir dist && npx vite preview --outDir dist --port 5185 --strictPort --bypass-lock',
      url: 'http://localhost:5185',
      env: { VITE_API_URL: 'http://localhost:5185', VITE_ASSOCIATION_API: 'false' },
      timeout: 120_000,
    },
  ],
});
