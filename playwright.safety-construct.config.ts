import { defineConfig, devices } from '@playwright/test';

// Focused Chromium suite for Genre 11 Safety Constructs (Relationship Lab →
// Safety & Harm → browse → Trauma Bonder / Predator detail → guides,
// reflection, badges → public search exclusion). One test, one worker, its own
// port, dev server per the repo's focused-suite pattern.
const port = 3067;
export default defineConfig({
  testDir: './tests',
  testMatch: /safety-construct-ui\.spec\.ts/,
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
