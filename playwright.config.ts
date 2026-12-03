import 'dotenv/config';
import { defineConfig } from '@playwright/test';

const baseURL = process.env.APP_ORIGIN || 'http://localhost:3000';
export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 45000,
  use: {
    baseURL, browserName: 'chromium', viewport: { width: 375, height: 812 },
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined },
  },
});
