import { defineConfig, devices } from '@playwright/test';

// The shared video catalog: the private Studio flow and the public event page.
//
// Real Chrome (`channel: 'chrome'`) because the sample clip is H.264/AAC and
// Playwright's bundled Chromium ships without those codecs — a passing <video>
// assertion there would not prove a reader can play the file.
//
// The catalog starts EMPTY for every run, in a temp file, so the import really
// is the first thing that happens and idempotency is observable.
const port = 3078;
const catalogFile = '.local/video-catalog/e2e.json';

export default defineConfig({
  testDir: './tests',
  testMatch: /video-studio-library\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 240_000,
  expect: { timeout: 15_000 },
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
      `rm -f ${catalogFile} &&`,
      `NODE_ENV=development PORT=${port}`,
      `VIDEO_CATALOG_FILE=${catalogFile}`,
      // The folder scan is only allowed inside explicit roots; the spec builds
      // its archive here rather than pointing the walk at the home directory.
      'VIDEO_SCAN_ROOTS=".local/video-scan-root"',
      'VIDEO_STUDIO_MEDIA_DIR="$HOME/Downloads"',
      'DEV_VIDEO_STUDIO=true',
      'npm run dev',
    ].join(' '),
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
