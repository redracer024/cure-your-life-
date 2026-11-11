import { defineConfig, devices } from '@playwright/test';

// Production-build visibility suite: runs against `dist/` served by
// `node dist/server.cjs` (NODE_ENV=production), NOT the Vite dev middleware.
// The contract under test is production behavior — draft manuscripts and
// unpublished patterns are readable there — so a dev server would prove
// nothing. Build first: `npm run build`.
const port = 3061;

export default defineConfig({
  testDir: './tests',
  testMatch: /pattern-visibility-production\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 120_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 20_000,
    navigationTimeout: 30_000,
  },
  // Real Chrome, not Playwright's Chromium: the chapter clips are H.264/AAC
  // and the bundled Chromium has no proprietary codecs, so a headless run
  // there would prove nothing about playback.
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: {
    command: `NODE_ENV=production PORT=${port} node dist/server.cjs`,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
