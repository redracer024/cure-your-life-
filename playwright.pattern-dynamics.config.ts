import { defineConfig, devices } from '@playwright/test';

// Focused Chromium suite for Pattern Dynamics (library, detail, brutal/recovery
// guides, saved patterns, My BodySignal, unified search, responsive QA).
const port = 3055;
export default defineConfig({
  testDir: './tests',
  testMatch: /pattern-dynamics-ui\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  // The onboarding-heavy tests (dark-humor preference) run ~22s of a 30s
  // default; give them headroom so load spikes do not flip a passing flow.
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
