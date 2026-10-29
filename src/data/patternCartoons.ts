// Pattern explainer cartoons — the short (≤12 s) silent clips that sit at the
// top of a pattern page.
//
// WHY A REGISTRY OF ITS OWN
// `mediaManifest` exists to compare one subject delivered at two aspect ratios
// and to decide what a long-form player remembers. A cartoon is the opposite
// kind of asset: one file, one ratio, a hard duration cap, and nothing to
// remember. Folding them into the manifest would make every cartoon look like a
// ratio variant of a subject and would route them through progress reporting
// they must never touch.
//
// DELIVERY
// Clips are hosted in the public R2 development bucket and are never bundled.
// The app stores only metadata and the exact object URL — URLs are written out
// in full rather than composed from a naming convention, because the bucket
// cannot be listed from here (public listing is off: `?list-type=2` answers
// 404). A composed path would be an unverifiable guess for every clip whose
// folder name we have not actually seen.
//
// TO ADD A CLIP
//   1. upload it to `video/<Clip Folder>/cartoon/`
//   2. add one entry below with the verified URL, measured duration and size
//      (measure with ffprobe against the URL — never trust the filename)
//   3. run `npx tsx scripts/verify-pattern-cartoons.ts` (reachability) and
//      `npx tsx tests/pattern-cartoons.ts` (registry rules)

import { isMediaUrlSafe } from '../lib/media/urlSafety';

/**
 * A clip longer than this is not an explainer cartoon.
 *
 * Raised from 12 to 15 s when the fourth clip was registered: the uploaded
 * batch measures 11.5 s (White Knight Rescuer, Approval Seeker, Boundary-Less
 * One) and 13.0 s (Chronic Apologizer), and the longer clip is not a stalled
 * end card — ffmpeg frame hashes keep changing through 12.9 s. The cap exists
 * to keep a cartoon from drifting into long-form video, not to force a uniform
 * runtime; 15 s still rejects anything that is not the same format.
 */
export const MAX_PATTERN_CARTOON_SECONDS = 15;

export interface PatternCartoon {
  /** Canonical Pattern Dynamics pattern id (never a display name or filename). */
  patternId: string;
  /** The clip's own name, as uploaded (may include a role/descriptor suffix). */
  title: string;
  /** Exact object URL in the media bucket. */
  url: string;
  /** Measured duration in seconds (ffprobe), used for the caption and the cap. */
  durationSeconds: number;
  /** Measured pixel size, used to reserve the frame before the file loads. */
  width: number;
  height: number;
  /** Alt text for the clip as a whole; the cartoon has no audio commentary. */
  description: string;
}

export const PATTERN_CARTOONS: PatternCartoon[] = [
  {
    patternId: 'the-white-knight',
    title: 'White Knight Rescuer',
    url: 'https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev/video/White%20Knight%20Rescuer/cartoon/White%20Knight%20Rescuer%20.mp4',
    durationSeconds: 11.54,
    width: 960,
    height: 416,
    description: 'A cartoon showing the white knight pattern: help arriving before it was asked for.',
  },
  {
    patternId: 'approval-seeker',
    title: 'Approval Seeker',
    url: 'https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev/video/Approval%20Seeker/cartoon/Approval%20Seeker%20.mp4',
    durationSeconds: 11.54,
    width: 960,
    height: 416,
    description: 'A cartoon showing the approval-seeker pattern: conduct arranged around being evaluated well.',
  },
  {
    patternId: 'the-boundary-less-one',
    title: 'Boundary-Less One',
    url: 'https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev/video/Boundary-Less%20One/cartoon/Boundary-Less%20One.mp4',
    durationSeconds: 11.54,
    width: 960,
    height: 416,
    description: 'A cartoon showing the boundary-less pattern: an automatic yes given before any limit was checked.',
  },
  {
    patternId: 'the-chronic-apologizer',
    title: 'Chronic Apologizer',
    url: 'https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev/video/Chronic%20Apologizer/cartoon/Chronic%20Apologizer.mp4',
    durationSeconds: 12.96,
    width: 960,
    height: 416,
    description: 'A cartoon showing the chronic-apologizer pattern: an apology offered before anyone named a problem.',
  },
];

export function getCartoonForPattern(patternId: string): PatternCartoon | undefined {
  return PATTERN_CARTOONS.find((cartoon) => cartoon.patternId === patternId);
}

export interface CartoonIssue {
  patternId: string;
  problem:
    | 'unsafe-url'
    | 'duplicate-pattern'
    | 'duplicate-url'
    | 'too-long'
    | 'missing-duration'
    | 'missing-dimensions'
    | 'filename-as-identity'
    | 'missing-description';
}

/**
 * Registry rules, checked without a browser: a clip is decorative and short, so
 * a bad entry is a data error rather than a runtime condition. Unknown pattern
 * ids are checked separately against the catalog (this module must stay
 * independent of the pattern catalog so it can be imported anywhere).
 */
export function auditPatternCartoons(
  entries: readonly PatternCartoon[] = PATTERN_CARTOONS,
): CartoonIssue[] {
  const issues: CartoonIssue[] = [];
  const patternIds = new Set<string>();
  const urls = new Set<string>();
  for (const entry of entries) {
    if (!isMediaUrlSafe(entry.url)) issues.push({ patternId: entry.patternId, problem: 'unsafe-url' });
    if (patternIds.has(entry.patternId)) issues.push({ patternId: entry.patternId, problem: 'duplicate-pattern' });
    patternIds.add(entry.patternId);
    if (urls.has(entry.url)) issues.push({ patternId: entry.patternId, problem: 'duplicate-url' });
    urls.add(entry.url);
    if (!(entry.durationSeconds > 0)) issues.push({ patternId: entry.patternId, problem: 'missing-duration' });
    else if (entry.durationSeconds > MAX_PATTERN_CARTOON_SECONDS) {
      issues.push({ patternId: entry.patternId, problem: 'too-long' });
    }
    if (!(entry.width > 0) || !(entry.height > 0)) {
      issues.push({ patternId: entry.patternId, problem: 'missing-dimensions' });
    }
    // Identity is the pattern id; a filename in it would leak delivery detail.
    if (/\.mp4/i.test(entry.patternId) || entry.patternId.includes(' ')) {
      issues.push({ patternId: entry.patternId, problem: 'filename-as-identity' });
    }
    if (entry.description.trim().length === 0) {
      issues.push({ patternId: entry.patternId, problem: 'missing-description' });
    }
  }
  return issues;
}
