import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4173';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: url, browserName: 'chromium' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 720 } } },
    {
      name: 'phone-360',
      use: { viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
    },
  ],
  // Tests run against the production build, the same files that get deployed.
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url,
  },
});
