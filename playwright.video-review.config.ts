import { defineConfig, devices } from '@playwright/test';

// Collection review and real-file playback, against a COPY of the real catalog.
//
// The 64 collections, their 1,045 scanned files and their scan root are real,
// but every write in these tests lands in `review-e2e.json`. The working
// catalog (`studio.json`) is never opened by this server, so confirming,
// renaming, splitting or registering here cannot change the operator's data.
//
// Real Chrome again: the playback test must decode H.264/AAC, and no bundled
// Chromium codec would prove that a reader can watch the clip.
const port = 3079;
const source = '.local/video-catalog/studio.json';
const catalogFile = '.local/video-catalog/review-e2e.json';

export default defineConfig({
  testDir: './tests',
  testMatch: /video-(collection-review|playback)\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 300_000,
  expect: { timeout: 20_000 },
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
    command: [
      `cp "${source}" ${catalogFile} &&`,
      `NODE_ENV=development PORT=${port}`,
      `VIDEO_CATALOG_FILE=${catalogFile}`,
      // The catalog's scan root is the real archive; local playback resolves
      // paths under it, so the walk root must include it.
      'VIDEO_SCAN_ROOTS="$HOME/Downloads"',
      'VIDEO_STUDIO_MEDIA_DIR="$HOME/Downloads"',
      'DEV_VIDEO_STUDIO=true',
      'npm run dev',
    ].join(' '),
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
