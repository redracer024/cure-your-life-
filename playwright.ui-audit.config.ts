import { defineConfig, devices } from '@playwright/test';

// Broad pattern-UI audit: library, detail tabs, tone switching, guides, media,
// search, journal entry points, and the reader position flows. Runs in DEV so
// the editorial-preview surfaces can be exercised.
//
// The port is deliberately not one of the other focused suites' ports: parallel
// agents on this checkout commonly hold 3055/3056, and a bound port would fail
// the whole audit before a single test ran.
const port = 3071;
export default defineConfig({
  testDir: './tests',
  testMatch: /(pattern-dynamics-ui|guide-reading-position-ui|journal-prompt-ui|handbook-library-reader|handbook-content-states|handbook-video-coverage)\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 180_000,
  // The dev server compiles the Pattern Dynamics chunk on first navigation; on
  // a cold, loaded machine that legitimately takes longer than a production
  // first paint. Assertions wait for the room instead of failing mid-import.
  expect: { timeout: 30_000 },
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
