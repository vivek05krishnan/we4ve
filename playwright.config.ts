import { defineConfig } from '@playwright/test';
import fs from 'node:fs';

const chromeExe = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    launchOptions: fs.existsSync(chromeExe) ? { executablePath: chromeExe } : undefined,
  },
  webServer: {
    command: 'node scripts/preview-server.mjs',
    url: 'http://127.0.0.1:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 10_000,
  },
});
