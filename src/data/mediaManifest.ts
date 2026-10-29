// Media manifest — typed, canonical identity for pattern micro-videos and
// other media. Content identity is the `contentId`/`mediaId`, NEVER a filename
// (the files are named "Cynic 21:9.mp4" etc.; those names are a delivery detail
// and must never leak into navigation, progress, or search).
//
// Aspect ratio is a first-class field because the same subject is delivered at
// more than one ratio while the responsive strategy is being decided. See
// docs/BodySignal-media-progress.md for the measured recommendation.

import { isMediaUrlSafe } from '../lib/media/urlSafety';

export const MEDIA_MANIFEST_VERSION = 1;

export type ManifestAspectRatio = '21:9' | '16:9';
export type ManifestPlacement =
  | 'pattern-detail'
  | 'pattern-library'
  | 'practice'
  | 'attachment'
  | 'unplaced';

export interface MediaManifestEntry {
  /** Canonical content id (the pattern/practice/concept this belongs to). */
  contentId: string;
  /** Media id — the stable key used by progress, never a filename. */
  mediaId: string;
  title: string;
  mediaType: 'video' | 'audio';
  /** Path relative to the site root, or an https URL. */
  source: string;
  aspectRatio: ManifestAspectRatio;
  durationSeconds?: number;
  placement: ManifestPlacement;
  status: 'published' | 'draft';
  poster?: string;
  /** Decorative micro-clips never persist progress. */
  decorative: boolean;
}

/**
 * The two subjects the aspect-ratio comparison uses. Both are DRAFT entries:
 * they exist so the pattern-page media component can be evaluated, and nothing
 * here publishes them into search or the library.
 */
export const MEDIA_MANIFEST: MediaManifestEntry[] = [
  // contentId values are the CANONICAL pattern ids from the Pattern Dynamics
  // catalog, not display names.
  {
    contentId: 'cynic',
    mediaId: 'cynic-micro-21-9',
    title: 'Cynic',
    mediaType: 'video',
    source: '/video/Cynic 21:9.mp4',
    aspectRatio: '21:9',
    placement: 'pattern-detail',
    status: 'draft',
    decorative: true,
  },
  {
    contentId: 'cynic',
    mediaId: 'cynic-micro-16-9',
    title: 'Cynic',
    mediaType: 'video',
    source: '/video/Cynic 16:9.mp4',
    aspectRatio: '16:9',
    placement: 'pattern-detail',
    status: 'draft',
    decorative: true,
  },
  {
    contentId: 'the-resentful-one',
    mediaId: 'resentful-one-micro-21-9',
    title: 'The Resentful One',
    mediaType: 'video',
    source: '/video/Resentful One 21:9.mp4',
    aspectRatio: '21:9',
    placement: 'pattern-detail',
    status: 'draft',
    decorative: true,
  },
  {
    contentId: 'the-resentful-one',
    mediaId: 'resentful-one-micro-16-9',
    title: 'The Resentful One',
    mediaType: 'video',
    source: '/video/Resentful-One 16:9.mp4',
    aspectRatio: '16:9',
    placement: 'pattern-detail',
    status: 'draft',
    decorative: true,
  },
];

export function getManifestEntry(mediaId: string): MediaManifestEntry | undefined {
  return MEDIA_MANIFEST.find((entry) => entry.mediaId === mediaId);
}

export function getManifestByContent(contentId: string): MediaManifestEntry[] {
  return MEDIA_MANIFEST.filter((entry) => entry.contentId === contentId);
}

export function getManifestByRatio(contentId: string, aspectRatio: ManifestAspectRatio): MediaManifestEntry | undefined {
  return MEDIA_MANIFEST.find((entry) => entry.contentId === contentId && entry.aspectRatio === aspectRatio);
}

/** Asset-level integrity: unsafe sources and duplicate media ids are rejected. */
export interface ManifestIssue {
  mediaId: string;
  problem: 'unsafe-source' | 'duplicate-media-id' | 'filename-as-identity';
}

export function auditMediaManifest(entries: readonly MediaManifestEntry[] = MEDIA_MANIFEST): ManifestIssue[] {
  const issues: ManifestIssue[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!isMediaUrlSafe(entry.source)) issues.push({ mediaId: entry.mediaId, problem: 'unsafe-source' });
    if (seen.has(entry.mediaId)) issues.push({ mediaId: entry.mediaId, problem: 'duplicate-media-id' });
    seen.add(entry.mediaId);
    // Identity must not be derived from the delivery filename.
    if (entry.mediaId.includes('.mp4') || entry.contentId.includes(' ')) {
      issues.push({ mediaId: entry.mediaId, problem: 'filename-as-identity' });
    }
  }
  return issues;
}

const ASPECT_RATIO_VALUES: Record<ManifestAspectRatio, number> = { '21:9': 21 / 9, '16:9': 16 / 9 };

export function aspectRatioValue(ratio: ManifestAspectRatio): number {
  return ASPECT_RATIO_VALUES[ratio];
}

// ---------------------------------------------------------------------------
// Responsive strategy
// ---------------------------------------------------------------------------

/**
 * The measured recommendation (see the docs):
 *
 *  - WIDE (>=1024px): deliver 21:9. At 21:9 the subject stays centred and the
 *    frame uses the horizontal space a laptop/desktop actually has, instead of
 *    pillarboxing a 16:9 asset in a wide column.
 *  - NARROW (<1024px): deliver 16:9. At phone widths a 21:9 frame becomes a
 *    thin letterbox — the subject's head and hands crop at 320/390px.
 *
 * One master asset with responsive cropping (option B in the brief) was
 * rejected: CSS cropping cannot restore vertical information the 21:9 master
 * never encoded, so a narrow viewport would lose the top/bottom of the subject
 * with no way back.
 */
export const ASPECT_RATIO_BREAKPOINT_PX = 1024;

export function preferredAspectRatio(viewportWidth: number): ManifestAspectRatio {
  return viewportWidth >= ASPECT_RATIO_BREAKPOINT_PX ? '21:9' : '16:9';
}

/**
 * The manifest entry to render at a given viewport, preferring the requested
 * ratio and falling back to the other one, then to undefined. Never guesses a
 * media id.
 */
export function selectManifestEntry(contentId: string, viewportWidth: number): MediaManifestEntry | undefined {
  const preferred = preferredAspectRatio(viewportWidth);
  const fallback: ManifestAspectRatio = preferred === '21:9' ? '16:9' : '21:9';
  return getManifestByRatio(contentId, preferred) ?? getManifestByRatio(contentId, fallback);
}
