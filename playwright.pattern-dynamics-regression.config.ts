import { defineConfig, devices } from '@playwright/test';

// Focused Chromium regression suite for the Pattern Dynamics repairs verified in
// Batch 1 (reverse guide resolution, shared guides, real practice links,
// Recovery <-> Brutal switching, draft isolation, search destination).
//
// Unlike the DEV suites, this server runs in PRODUCTION SERVING MODE: with
// NODE_ENV=production, server.ts serves the built `dist/` bundle instead of Vite
// middleware. That is deliberate — the draft-isolation assertions are about the
// artifact users actually receive, so DEV-only editorial surfaces (and the
// draft registry's DEV-guarded loader) must be absent.
//
// Run `npm run build` before this suite. The spec pins bundle markers from the
// current build and fails loudly if dist/ is stale or missing.
const port = 3056;

export default defineConfig({
  testDir: './tests',
  testMatch: /pattern-dynamics-regression\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  // The responsive smoke walks four viewports through library -> detail ->
  // guides -> practice links; each scenario sets its own generous timeout.
  timeout: 90_000,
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
    command: `NODE_ENV=production PORT=${port} npm run dev`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
