import { defineConfig, devices } from '@playwright/test';

// Focused config for the Connected Exploration UI flows (Parts LIII–LV).
//
// The flows assert DEV-only surfaces (editorial preview patterns such as "The
// Controller", which production hides), so they run against the development
// server the shared playwright.config.ts also uses — port 3002,
// NODE_ENV=development. It reuses an already-running dev server when one is
// present, so the suite never fights the main harness for the port.
const TEST_PORT = 3002;

export default defineConfig({
  testDir: './tests',
  testMatch: /connected-exploration-ui\.spec\.ts/,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['list']],

  expect: { timeout: 8_000 },

  use: {
    baseURL: `http://localhost:${TEST_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },

  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],

  webServer: {
    command: `NODE_ENV=development PORT=${TEST_PORT} npm run dev`,
    url: `http://localhost:${TEST_PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
