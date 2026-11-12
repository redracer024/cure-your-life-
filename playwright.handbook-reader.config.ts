import { defineConfig, devices } from '@playwright/test';

// One handbook, one reader: the Handbook Library and pattern-page entry paths,
// the Book/Continuous switch, chapter retention, entry-point Back, verified
// chapter clips, and the partial-media state.
//
// Runs against the PRODUCTION build (NODE_ENV=production serves dist/), so the
// artifact users receive is what is exercised. Real Chrome is used for H.264
// playback: Playwright's bundled Chromium ships without proprietary codecs, so
// a passing <video> check there would not prove the clips a reader can play.
const port = 3058;
export default defineConfig({
  testDir: './tests',
  testMatch: /handbook-library-reader\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 240_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 20_000,
    navigationTimeout: 40_000,
  },
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: {
    command: `NODE_ENV=production PORT=${port} npm run dev`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
