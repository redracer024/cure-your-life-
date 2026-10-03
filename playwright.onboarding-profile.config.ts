import { defineConfig, devices } from '@playwright/test';

// Focused Chromium suite for onboarding / profile / personalization / feedback.
const port = 3055;
export default defineConfig({
  testDir: './tests',
  testMatch: /onboarding-profile-ui\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  expect: { timeout: 5_000 },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `NODE_ENV=development PORT=${port} npm run dev`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
