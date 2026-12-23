import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

const url = `http://localhost:4173${process.env.BASE_PATH ?? '/'}`;
const localChromium = '/opt/pw-browsers/chromium';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 390, height: 844 },
    locale: 'de-DE',
    baseURL: url,
    trace: 'off',
    launchOptions: existsSync(localChromium) ? { executablePath: localChromium } : {},
  },
  // Tested against the production build, because the service worker only exists there.
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
