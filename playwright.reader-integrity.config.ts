import { defineConfig, devices } from '@playwright/test';

// CORPUS READER SMOKE — representative handbooks, not the whole shelf.
//
// The static audit (`scripts/audit-handbook-reader-integrity.ts`) proves the
// model for all 152 handbooks. This suite proves the RENDERER on six of them,
// chosen mechanically for the format families actually present in the corpus
// (see docs/handbook-reader-integrity.md). It runs against the production build
// so the artifact a reader receives is what is exercised.
const port = 3059;
export default defineConfig({
  testDir: './tests',
  testMatch: /handbook-reader-integrity\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 300_000,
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
