import { defineConfig, devices } from '@playwright/test';

// Long-form manuscript suite — runs against the PRODUCTION build (NODE_ENV=
// production serves dist/), in real Chrome, because the artifact a reader
// receives is what must render sixteen ~90 KB manuscripts correctly.
//
// One worker: each test opens the app, dismisses the disclosure, and walks the
// normal navigation, so parallel browsers would only add noise to the timing
// assertions about the sticky controls.
const port = 3081;
export default defineConfig({
  testDir: './tests',
  testMatch: /pattern-longform-ui\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 600_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 25_000,
    navigationTimeout: 60_000,
  },
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: {
    command: `NODE_ENV=production PORT=${port} npm run dev`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
