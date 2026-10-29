import { defineConfig, devices } from '@playwright/test';

// Focused Chromium suite for Genre 10 Relationship Dynamics (Relationship Lab
// → browse → detail → modules/safety badge → draft-only visibility). One test,
// one worker, its own port, dev server per the repo's focused-suite pattern.
const port = 3066;
export default defineConfig({
  testDir: './tests',
  testMatch: /relationship-dynamics-ui\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 60_000,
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
