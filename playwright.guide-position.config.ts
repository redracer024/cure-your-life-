import { defineConfig, devices } from '@playwright/test';

// Reader memory across the Satire ⇄ Recovery switch and the Book ⇄ Continuous
// switch: the position a reader actually stopped at has to survive both.
const port = 3059;
export default defineConfig({
  testDir: './tests',
  testMatch: /guide-reading-position-ui\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 120_000,
  expect: { timeout: 8_000 },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 20_000,
    navigationTimeout: 40_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `NODE_ENV=development PORT=${port} npm run dev`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
