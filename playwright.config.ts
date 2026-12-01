import { defineConfig } from '@playwright/test';

const existingPreview = process.env.ATLASPACT_PREVIEW_URL;

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  workers: 2,
  use: {
    baseURL: existingPreview ?? 'http://127.0.0.1:4173',
    launchOptions: { executablePath: process.env.ATLASPACT_CHROMIUM || undefined },
  },
  webServer: existingPreview ? undefined : {
    command: 'pnpm preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
  reporter: 'line',
  outputDir: '.playwright-results',
});
