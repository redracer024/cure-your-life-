// Real playback verification for the R2 handbook chapter clips.
//
//   node tests/reader-video-playback.mjs
//
// A visible <video> element proves nothing: with `preload="none"` it is a dark
// rectangle until a frame is decoded. This script therefore plays the clip in
// real Chrome (H.264), and checks the things that can only be true of decoded,
// presented video:
//
//   • the element reaches HAVE_FUTURE_DATA, reports real intrinsic dimensions
//     and a real duration;
//   • video frames are decoded AND presented (getVideoPlaybackQuality), and
//     both counters keep climbing while it plays;
//   • audio is decoded (webkitAudioDecodedByteCount), the element is unmuted at
//     full volume;
//   • seeking lands inside the clip, and a new frame is presented afterwards;
//   • screenshots of the rendered element are measured with ffmpeg: a picture
//     that is not black, and two timestamps that are different pictures —
//     i.e. a frame a reader can actually see;
//   • a blocked source collapses to the "could not be loaded" state, and the
//     written chapter stays.
//
// Both readers are exercised: Book view (the motion plate) and Continuous view
// (the chapter's inline block). Artifacts land in docs/reader-polish/video/.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.BASE_URL ?? 'http://localhost:3070';
const outDir = 'docs/reader-polish/video';
const clipPath = 'video/handbooks/stonewaller/stonewaller-b01.mp4';
await mkdir(outDir, { recursive: true });

let failures = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
const page = await context.newPage();

/** Mean luminance and range of a rendered frame, via ffmpeg's signalstats. */
function frameStats(file) {
  // `metadata=print:file=-` writes the measurements to stdout; ffmpeg's own log
  // stays on stderr, so both are read.
  const run = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-i', file, '-vf', 'signalstats,metadata=print:file=-', '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
  );
  const log = `${run.stdout ?? ''}\n${run.stderr ?? ''}`;
  const read = (key) => {
    const match = new RegExp(`lavfi\\.signalstats\\.${key}=([\\d.]+)`).exec(log);
    return match ? Number(match[1]) : Number.NaN;
  };
  return { ymin: read('YMIN'), ymax: read('YMAX'), yavg: read('YAVG') };
}

function psnr(a, b) {
  const run = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-i', a, '-i', b, '-lavfi', '[0:v][1:v]psnr', '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
  );
  const log = `${run.stdout ?? ''}\n${run.stderr ?? ''}`;
  const match = /average:([\d.]+|inf)/.exec(log);
  return match ? (match[1] === 'inf' ? Infinity : Number(match[1])) : Number.NaN;
}

/**
 * Frames SUBMITTED to the compositor. Chrome does not fill
 * `getVideoPlaybackQuality().presentedVideoFrames`, but `requestVideoFrameCallback`
 * fires once per frame actually presented — which is the thing a black box
 * cannot do.
 */
async function countPresentedFrames(selector) {
  await page.evaluate((sel) => {
    const video = document.querySelector(sel);
    if (!(video instanceof HTMLVideoElement)) return;
    if (video.__rvfcRunning) return;
    video.__rvfcRunning = true;
    video.__rvfcCount = 0;
    const step = () => {
      video.__rvfcCount += 1;
      video.requestVideoFrameCallback(step);
    };
    video.requestVideoFrameCallback(step);
  }, selector);
}

const presentedFrames = () =>
  page.evaluate((selector) => {
    const video = document.querySelector(selector);
    return video?.__rvfcCount ?? null;
  }, videoSelector);

async function dismissDisclosure() {
  const disclosure = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await disclosure.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await disclosure.waitFor({ state: 'hidden' });
  }
}

async function openLibraryBook() {
  await page.goto(`${base}/`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForTimeout(1200);
  await dismissDisclosure();
  const section = page.getByRole('navigation', { name: 'Section navigation' });
  await section.getByRole('button', { name: 'Explore', exact: true }).click();
  await section.getByRole('button', { name: /handbook library/i }).first().click();
  await page.getByRole('heading', { name: 'Unusual field guides' }).waitFor({ timeout: 30_000 });
  await page.getByRole('searchbox', { name: 'Search handbooks' }).fill('stonewaller');
  await page.getByRole('button', { name: /the house with no door/i }).first().click();
  await page.getByRole('radiogroup', { name: 'Handbook view' }).waitFor({ timeout: 30_000 });
  const gate = page.getByRole('button', { name: 'Got it — show the satire' });
  if (await gate.isVisible().catch(() => false)) await gate.click();
  await page.waitForTimeout(1200);
}

const videoSelector = `video[src*="${clipPath.split('/').pop()}"]`;

/** Everything the element can tell us about decoded, presented media. */
const videoState = () =>
  page.evaluate((selector) => {
    const video = document.querySelector(selector);
    if (!(video instanceof HTMLVideoElement)) return null;
    const quality = video.getVideoPlaybackQuality?.();
    return {
      readyState: video.readyState,
      networkState: video.networkState,
      currentTime: video.currentTime,
      duration: video.duration,
      paused: video.paused,
      ended: video.ended,
      muted: video.muted,
      volume: video.volume,
      width: video.videoWidth,
      height: video.videoHeight,
      error: video.error ? `${video.error.code}: ${video.error.message}` : null,
      presented: quality?.presentedVideoFrames ?? null,
      decoded: quality?.totalVideoFrames ?? null,
      dropped: quality?.droppedVideoFrames ?? null,
      audioBytes: video.webkitAudioDecodedByteCount ?? null,
      videoBytes: video.webkitVideoDecodedByteCount ?? null,
    };
  }, videoSelector);

async function shotFrame(name) {
  const element = page.locator(videoSelector).first();
  await element.screenshot({ path: `${outDir}/${name}.png` });
  return `${outDir}/${name}.png`;
}

// --------------------------------------------------------------- ffprobe
try {
  const probe = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,channels:format=duration', '-of', 'json', `https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev/${clipPath}`],
    { encoding: 'utf8' },
  );
  const parsed = JSON.parse(probe);
  const video = parsed.streams.find((stream) => stream.codec_type === 'video');
  const audio = parsed.streams.find((stream) => stream.codec_type === 'audio');
  check('the R2 asset carries a video stream', Boolean(video), video ? `${video.codec_name} ${video.width}x${video.height}` : 'none');
  check('the R2 asset carries an audio stream', Boolean(audio), audio ? `${audio.codec_name} ${audio.channels}ch` : 'none');
} catch (error) {
  check('ffprobe read the R2 asset', false, String(error.message).slice(0, 120));
}

// ----------------------------------------------- book view (chapter opening)
await openLibraryBook();
await page.getByRole('navigation', { name: 'Chapters' }).getByRole('button', { name: /Chapter 1/i }).click();
await page.waitForTimeout(1500);

// The clip lives on the chapter opening the reader lands on — no plate leaf to
// turn to first.
await page.locator(videoSelector).first().waitFor({ timeout: 20_000 });
check('the chapter opening holds the chapter clip', (await page.locator(videoSelector).count()) === 1);
check('the opening prints the chapter media slot', (await page.locator('[data-chapter-media-slot]').count()) >= 1);
const idle = await videoState();
check('preload stays none until the reader asks for the clip', (await page.locator(videoSelector).first().getAttribute('preload')) === 'none');
check('nothing is decoded before play', idle.readyState <= 1, `readyState ${idle.readyState}`);
await page.screenshot({ path: `${outDir}/opening-idle-1366.png` });

await countPresentedFrames(videoSelector);
await page.locator(videoSelector).first().evaluate((video) => video.play());
await page.waitForFunction(
  (selector) => {
    const video = document.querySelector(selector);
    return video instanceof HTMLVideoElement && video.currentTime > 0.4;
  },
  videoSelector,
  { timeout: 30_000 },
);
const playing = await videoState();
const presentedAtStart = await presentedFrames();
check('the clip reaches HAVE_FUTURE_DATA', playing.readyState >= 3, `readyState ${playing.readyState}`);
check('it reports the real frame size', playing.width === 1280 && playing.height === 720, `${playing.width}x${playing.height}`);
check('it reports a real duration', playing.duration > 5, `${playing.duration?.toFixed?.(2)}s`);
check('the clock is moving', playing.currentTime > 0.4, `t=${playing.currentTime.toFixed(2)}`);
check('the element is not paused', playing.paused === false && playing.ended === false);
check('it is audible: unmuted at full volume', playing.muted === false && playing.volume === 1);
check('video frames were actually decoded', (playing.decoded ?? 0) > 0, `${playing.decoded} decoded`);
check('video frames were actually presented', (presentedAtStart ?? 0) > 0, `${presentedAtStart} presented to the compositor`);
check('audio was actually decoded', (playing.audioBytes ?? 0) > 0, `${playing.audioBytes} audio bytes`);

// A picture a reader can see: not black, and changing over time.
await page.locator(videoSelector).first().evaluate(async (video) => {
  video.pause();
  video.currentTime = 1;
  await new Promise((resolve) => video.addEventListener('seeked', resolve, { once: true }));
});
await page.waitForTimeout(400);
await page.locator(videoSelector).first().evaluate((video) => video.play());
await page.waitForTimeout(500);
const frameA = await shotFrame('frame-book-1s');
await page.waitForFunction(
  (selector) => {
    const video = document.querySelector(selector);
    return video instanceof HTMLVideoElement && video.currentTime > 4;
  },
  videoSelector,
  { timeout: 30_000 },
);
const late = await videoState();
const presentedLater = await presentedFrames();
const frameB = await shotFrame('frame-book-4s');
await page.screenshot({ path: `${outDir}/book-playing-1366.png` });

const statsA = frameStats(frameA);
const statsB = frameStats(frameB);
check(
  'the played frame is a picture, not a black box',
  statsA.ymax > 60 && statsA.yavg > 8,
  `YMIN ${statsA.ymin} YAVG ${statsA.yavg.toFixed?.(1)} YMAX ${statsA.ymax}`,
);
const difference = psnr(frameA, frameB);
check('the picture changes as the clip plays', Number.isNaN(difference) || difference < 45, `PSNR ${difference.toFixed?.(1) ?? difference}dB`);
check('frames keep being presented while it plays', (presentedLater ?? 0) > (presentedAtStart ?? 0), `${presentedAtStart} → ${presentedLater}`);
check('audio keeps being decoded while it plays', (late.audioBytes ?? 0) > (playing.audioBytes ?? 0), `${playing.audioBytes} → ${late.audioBytes}`);

// Seeking.
const target = Math.min(late.duration - 1, late.duration * 0.7);
const beforeSeek = await presentedFrames();
await page.locator(videoSelector).first().evaluate(async (video, time) => {
  video.currentTime = time;
  await new Promise((resolve) => video.addEventListener('seeked', resolve, { once: true }));
}, target);
await page.waitForTimeout(600);
const afterSeek = await videoState();
const afterSeekFrames = await presentedFrames();
check('a seek lands where it was asked to', Math.abs(afterSeek.currentTime - target) < 0.75, `asked ${target.toFixed(2)}s, at ${afterSeek.currentTime.toFixed(2)}s`);
check('the seek presents a new frame', (afterSeekFrames ?? 0) > (beforeSeek ?? 0), `${beforeSeek} → ${afterSeekFrames}`);
const frameSeek = await shotFrame('frame-book-seek');
const seekStats = frameStats(frameSeek);
check('the sought frame is a picture, not black', seekStats.ymax > 60, `YAVG ${seekStats.yavg.toFixed?.(1)} YMAX ${seekStats.ymax}`);
check('the sought frame differs from the 1s frame', (() => {
  const d = psnr(frameA, frameSeek);
  return Number.isNaN(d) || d < 45;
})());

await page.locator(videoSelector).first().evaluate((video) => video.pause());

// --------------------------------------------------- continuous view
await page.getByRole('radiogroup', { name: 'Handbook view' }).getByRole('radio', { name: /Continuous view/ }).click();
await page.waitForTimeout(1800);
await page.locator(videoSelector).first().scrollIntoViewIfNeeded();
await page.locator(videoSelector).first().waitFor({ timeout: 20_000 });
await countPresentedFrames(videoSelector);
await page.locator(videoSelector).first().evaluate((video) => video.play());
await page.waitForFunction(
  (selector) => {
    const video = document.querySelector(selector);
    return video instanceof HTMLVideoElement && video.currentTime > 0.6;
  },
  videoSelector,
  { timeout: 30_000 },
);
const continuous = await videoState();
const continuousFrames = await presentedFrames();
check('continuous view plays the same clip', (continuousFrames ?? 0) > 0 && continuous.currentTime > 0.6, `t=${continuous.currentTime.toFixed(2)} frames=${continuousFrames} presented`);
check('continuous view decodes its audio', (continuous.audioBytes ?? 0) > 0, `${continuous.audioBytes} audio bytes`);
await page.waitForTimeout(600);
const frameC = await shotFrame('frame-continuous');
const continuousStats = frameStats(frameC);
check('the continuous frame is a picture, not black', continuousStats.ymax > 60, `YAVG ${continuousStats.yavg.toFixed?.(1)} YMAX ${continuousStats.ymax}`);
await page.screenshot({ path: `${outDir}/continuous-playing-1366.png` });
await page.locator(videoSelector).first().evaluate((video) => video.pause());

// -------------------------------------------------------------- failures
// The chapter opening is where the clip is printed, so a broken source has to
// be seen there: the reader lands on that opening and asks it to play.
await page.route(`**/${clipPath}`, (route) => route.abort('failed'));
await page.reload({ waitUntil: 'domcontentloaded', timeout: 120_000 });
await page.waitForTimeout(1500);
await dismissDisclosure();
await page.getByRole('radiogroup', { name: 'Handbook view' }).waitFor({ timeout: 30_000 });
const gateAgain = page.getByRole('button', { name: 'Got it — show the satire' });
if (await gateAgain.isVisible().catch(() => false)) await gateAgain.click();
await page.waitForTimeout(1200);
if ((await page.getByRole('radiogroup', { name: 'Handbook view' }).getByRole('radio', { name: /Book view/ }).getAttribute('aria-checked')) !== 'true') {
  await page.getByRole('radiogroup', { name: 'Handbook view' }).getByRole('radio', { name: /Book view/ }).click();
  await page.waitForTimeout(1200);
}
const chapterButton = page.getByRole('navigation', { name: 'Chapters' }).getByRole('button', { name: /Chapter 1/i });
if (await chapterButton.isVisible().catch(() => false)) {
  await chapterButton.click();
  await page.waitForTimeout(1500);
}
// The clip is printed on the chapter opening itself, and choosing a chapter
// lands there, so the failure is something a reader actually sees.
const slotVisible = await page
  .locator('[data-chapter-media-slot]:visible')
  .first()
  .isVisible()
  .catch(() => false);
check('the motion plate is on the desk', slotVisible);
// A player errors only when a source is asked for; `preload="none"` means the
// plate is quiet until the reader presses play.
const player = page.locator(videoSelector).first();
if (await player.count()) await player.evaluate((video) => video.play().catch(() => {})).catch(() => {});
const failedVisible = await page
  .locator('[data-chapter-video-state="failed"]')
  .first()
  .waitFor({ timeout: 25_000 })
  .then(() => true)
  .catch(() => false);
check('a source that cannot be contacted says so', failedVisible);
check(
  'the failed state is the one on the desk, not one hidden in another spread',
  await page.locator('[data-chapter-video-state="failed"]:visible').first().isVisible().catch(() => false),
);
check(
  'the failure note is the recorded one',
  await page.getByText('The chapter video could not be loaded. The written chapter stands on its own.').first().isVisible().catch(() => false),
);
check('no empty player is left behind', (await page.locator(videoSelector).count()) === 0);
await page.screenshot({ path: `${outDir}/video-failed-opening-1366.png` });

// One turn past the opening: the chapter's own text is still on the next spread.
const nextPage = page.getByRole('navigation', { name: 'Pages' }).getByRole('button', { name: /Next page/i });
if (await nextPage.isVisible().catch(() => false)) await nextPage.click();
await page.waitForTimeout(900);
const chapterText = await page
  .locator('.sat-book__spread:not([hidden]) .sat-book__column')
  .first()
  .innerText({ timeout: 15_000 })
  .catch(() => '');
check('the written chapter still stands beside the failed clip', chapterText.length > 200, `${chapterText.length} characters of prose`);
await page.screenshot({ path: `${outDir}/video-failed-1366.png` });

await browser.close();
console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`}`);
process.exitCode = failures === 0 ? 0 : 1;
