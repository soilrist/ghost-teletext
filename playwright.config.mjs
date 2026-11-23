import { defineConfig, devices } from '@playwright/test';

// Ghost Teletext — E2E config.
// Chromium only. Two projects: desktop (1280x800) and mobile (360x740). The
// webServer serves the built dist/ on port 4173, so run `npm run build` first.
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chromium'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chromium'],
        viewport: { width: 360, height: 740 },
      },
    },
  ],
  webServer: {
    command: 'npm run serve',
    port: 4173,
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
