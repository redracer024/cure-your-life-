// Pattern-linked media registry: the public R2 educational videos, spoken
// audio, and blueprint slide decks, keyed by canonical pattern id.
//
// WHAT IS LISTED HERE AND WHY
// Every key below was read off a live bucket listing of `bodysignal-media`
// (video, audio, slides) — never guessed, never composed from a pattern the
// bucket has not actually shown. The public R2 domain serves them all; the
// app stores only metadata and exact URLs, and no credentials anywhere. The
// listing was first verified for the Handbook Library prototype; the keys
// are reproduced here verbatim because the bucket has not changed.
//
// WHAT IS NOT HERE
// Titles are filename-derived (dashes become spaces) and the UI labels them
// as such — a filename is not an editorial description, so no `description`
// is invented. Durations and aspect ratios come from the files at playback
// time. Two `video/martyr/gemini_*` objects are byte-identical duplicates of
// other chapter films and are excluded rather than listed twice. The
// `slides/invisible one/` keys duplicate `slides/invisible-one/` byte for
// byte; only the hyphenated set is listed. Folders with no verified canonical
// pattern (`genre 1`, `grief-bearer`) stay unlinked — their items remain
// browsable through search but never claim a pattern they cannot prove.
//
// PRODUCTION VISIBILITY
// These are finished public assets on the public bucket (not draft prose),
// so this module is safe to import anywhere, including production. It imports
// nothing DEV-guarded and no handbook text. Handbook links (which ARE draft-
// gated) resolve separately on the pattern page; this registry never implies
// a handbook exists.

import { isMediaUrlSafe } from '../lib/media/urlSafety';

export const R2_MEDIA_BASE = 'https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev';

export type PatternMediaKind = 'video' | 'audio' | 'pdf';
export type PatternMediaCategory = 'pattern-video' | 'audio' | 'slides';

export interface PatternMediaItem {
  /** Stable id, never a filename: `pattern-video-<slug>`, `audio-<slug>`, `slides-<slug>`. */
  id: string;
  /** Filename-derived display title (the UI says so); never an editorial description. */
  title: string;
  kind: PatternMediaKind;
  category: PatternMediaCategory;
  /** Exact public object URL. */
  url: string;
  mime: string;
  /**
   * Related behavioral pattern id, verified against the pattern catalog —
   * never inferred from the folder name alone. Absent when the media
   * folder matches no known pattern; an unlinked item is still browsable.
   */
  patternId?: string;
  /** True for every entry here: titles come from filenames, not editors. */
  filenameDerived: true;
}

export function r2MediaUrl(key: string): string {
  return `${R2_MEDIA_BASE}/${encodeURI(key)}`;
}

/**
 * Filename to honest display title: separators become spaces, `-s-` is the
 * filename's way of writing a possessive. Truncated upload names stay visibly
 * truncated — a title is never repaired into a guess.
 */
export function titleFromMediaKey(key: string): string {
  const base = key.split('/').pop() ?? key;
  const stem = base.replace(/\.[^.]+$/, '');
  return stem
    .replace(/[_-]+/g, ' ')
    .replace(/\b([A-Za-z]+) s\b/g, "$1's")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Media folder to canonical pattern id. Each mapping was checked against
 * handbook frontmatter (`patternIds:`) and the pattern catalog — a folder
 * whose name matches no canonical record maps to nothing, and the item
 * stays unlinked rather than guessing.
 */
const FOLDER_PATTERNS: Record<string, string | null> = {
  controller: 'controller',
  'grief-bearer': null,
  hypervigilant: 'hypervigilant-one',
  'invisible-one': 'invisible-one',
  martyr: 'martyr',
  'over-responsible-one': 'over-responsible-one',
  'overloaded-one': 'overloaded-one',
  perfectionist: 'perfectionist',
  'rescuer-white-knight': 'the-white-knight',
  'shame-bearer': 'shame-bearer',
  'silenced-one': 'the-self-silencer',
  'unheld-one': 'the-unheld-one',
  'genre 1': null,
};

function folderOf(key: string): string {
  const parts = key.split('/');
  return parts.length > 2 ? parts[1] : '';
}

function patternForKey(key: string): string | undefined {
  const pattern = FOLDER_PATTERNS[folderOf(key)];
  return pattern ?? undefined;
}

function slugFromKey(key: string): string {
  return (key.split('/').pop() ?? key)
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

interface StaticEntry {
  key: string;
  category: PatternMediaCategory;
  kind: PatternMediaKind;
  mime: string;
}

const usedIds = new Set<string>();

function toItem(entry: StaticEntry): PatternMediaItem {
  const patternId = patternForKey(entry.key);
  // Two different decks share one filename (`The_Architecture_of_Abandonment`
  // exists under both overloaded-one and unheld-one): the first keeps the
  // short id and later ones take the folder as a suffix, so every id stays
  // stable and unique without renaming the files that already work.
  const base = `${entry.category}-${slugFromKey(entry.key)}`;
  let id = base;
  if (usedIds.has(id)) id = `${base}-${folderOf(entry.key)}`;
  let suffix = 2;
  while (usedIds.has(id)) id = `${base}-${folderOf(entry.key)}-${suffix++}`;
  usedIds.add(id);
  return {
    id,
    title: titleFromMediaKey(entry.key),
    kind: entry.kind,
    category: entry.category,
    url: r2MediaUrl(entry.key),
    mime: entry.mime,
    ...(patternId ? { patternId } : {}),
    filenameDerived: true as const,
  };
}

// Educational / pattern videos under video/, verified by listing.
const PATTERN_VIDEOS: StaticEntry[] = [
  { key: 'video/The_Body_s_Narrative.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/The_Somatic_Ledger.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/controller/The_Controller_Pattern.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/genre 1/Distance___Withdrawal.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/genre 1/Excuse,_Explanation_or_Limit_.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/genre 1/Same_Act,_Different_Pattern.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/genre 1/The_Same_Damn_Text_Message.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/grief-bearer/The_Grief-Bearer.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/hypervigilant/The_Hypervigilant_One.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/invisible-one/Pain_Reflects_Emotions.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/invisible-one/The_Invisible_One.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/invisible-one/The_Invisible_One_Pattern.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/martyr/Anatomy_of_Martyr_Syndrome.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  {
    key: 'video/martyr/The_Hidden_Ledger__Anatomy_of_the_Martyr_Pattern.mp4',
    category: 'pattern-video',
    kind: 'video',
    mime: 'video/mp4',
  },
  { key: 'video/over-responsible-one/The_Over-Responsible_One.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/perfectionist/The_Perfectionist_Pattern.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/rescuer-white-knight/System_Overload.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/shame-bearer/The_Shame-Bearer_Pattern.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/silenced-one/The_Architecture_of_a_Silenced_Voice.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
  { key: 'video/silenced-one/The_Silenced_One.mp4', category: 'pattern-video', kind: 'video', mime: 'video/mp4' },
];

// Spoken audio under audio/, verified by listing.
const AUDIO_TRACKS: StaticEntry[] = [
  { key: 'audio/controller/The-World-s-Most-Exhausting-Air.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/grief-bearer/Why-Grieving-Partners-Shut-Other.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/grief-bearer/Why-unwept-grief-causes-back-pai.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/hypervigilant/How-hypervigilance-fuels-the-sub.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/invisible-one/The_Physical_Cost_of_Staying_Invisible.m4a', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/invisible-one/Why_being_low_maintenance_kills_intimacy.m4a', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/martyr/Is-Martyrdom-Survival-or-Control.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/martyr/Stop-Paying-Rent-for-Your-Relati.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/martyr/Stop-being-useful-to-feel-valuab.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  {
    key: 'audio/over-responsible-one/Stop_being_everyone_s_emotional_shock_absorber.m4a',
    category: 'audio',
    kind: 'audio',
    mime: 'audio/mpeg',
  },
  { key: 'audio/overloaded-one/The-Physical-Toll-of-Extreme-Com.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/overloaded-one/Why-you-carry-everyone-else-s-lo.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/perfectionist/Perfectionism-is-a-heavy-protect.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/perfectionist/Perfectionism-is-a-survival-stra.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/rescuer-white-knight/Being_needed_is_not_being_loved.m4a', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/rescuer-white-knight/Why_Saving_Everyone_Is_Breaking_You.m4a', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/shame-bearer/Why-You-Feel-Fundamentally-Defec.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/silenced-one/The-physical-cost-of-swallowed-w.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/silenced-one/The-physical-toll-of-swallowed-w.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/silenced-one/Why-your-body-traps-your-voice.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/unheld-one/When-The-Unheld-One-Sabotages-Lo.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/unheld-one/Why-fighting-feels-safer-than-si.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
  { key: 'audio/unheld-one/Why-testing-love-sabotages-relat.mp3', category: 'audio', kind: 'audio', mime: 'audio/mpeg' },
];

// Blueprint PDFs under slides/, verified by listing (hyphenated set only;
// `slides/invisible one/` duplicates it byte for byte).
const SLIDE_DECKS: StaticEntry[] = [
  { key: 'slides/Somatic_Schematics-1.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/The_Somatic_Blueprint.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/controller/The_Architecture_of_Control.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/controller/The_Controller_Blueprint.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/controller/The_Controller_Pattern.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/grief-bearer/The_Anatomy_of_Grief.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/grief-bearer/The_Grief_Bearer_Blueprint.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/hypervigilant/The_Hypervigilant_Algorithm.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/hypervigilant/The_Hypervigilant_Grid.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/invisible-one/The_Architecture_of_Invisibility.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/invisible-one/The_Cost_of_Hiding.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/martyr/The_Martyr_Architecture.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/martyr/The_Shadow_Ledger.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  {
    key: 'slides/over-responsible-one/The_Architecture_of_Over-Responsibility.pdf',
    category: 'slides',
    kind: 'pdf',
    mime: 'application/pdf',
  },
  { key: 'slides/overloaded-one/Overload_System_Diagnostics.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/overloaded-one/Somatic_Blueprint.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/overloaded-one/The_Architecture_of_Abandonment.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/overloaded-one/The_Overload_Blueprint.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/perfectionist/The_Flawed_Blueprint.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/perfectionist/The_Perfectionism_Blueprint.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/perfectionist/The_Price_of_Perfection.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/rescuer-white-knight/Anatomy_of_a_Rescue.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/rescuer-white-knight/The_Rescuer_Blueprint.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/rescuer-white-knight/The_Rescuer_Short_Circuit.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/shame-bearer/THE_SHAME-BEARER.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/shame-bearer/The_Defectiveness_Lens.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/silenced-one/Anatomy_of_Silence.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/silenced-one/THE_SILENCED_ONE.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/unheld-one/Abandonment_Blueprint.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/unheld-one/Somatic_Abandonment_Blueprint.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
  { key: 'slides/unheld-one/The_Architecture_of_Abandonment.pdf', category: 'slides', kind: 'pdf', mime: 'application/pdf' },
];

function buildRegistry(): PatternMediaItem[] {
  return [
    ...PATTERN_VIDEOS.map(toItem),
    ...AUDIO_TRACKS.map(toItem),
    ...SLIDE_DECKS.map(toItem),
  ];
}

export const PATTERN_MEDIA: PatternMediaItem[] = buildRegistry();

/** Every registry item linked to one canonical pattern id (stable ids only). */
export function mediaForPattern(patternId: string): PatternMediaItem[] {
  return PATTERN_MEDIA.filter((item) => item.patternId === patternId);
}

/** Registry items with no verified pattern link — browsable, never assigned. */
export function unlinkedMedia(): PatternMediaItem[] {
  return PATTERN_MEDIA.filter((item) => !item.patternId);
}

/** Patterns that have at least one linked item. */
export function patternIdsWithMedia(): string[] {
  return [...new Set(PATTERN_MEDIA.map((item) => item.patternId).filter((id): id is string => Boolean(id)))].sort();
}

/** Registry rules, checked without a browser: a bad entry is a data error. */
export interface PatternMediaIssue {
  id: string;
  problem: 'unsafe-url' | 'duplicate-id' | 'duplicate-url' | 'unknown-pattern' | 'filename-as-identity' | 'not-filename-derived';
}

export function auditPatternMedia(
  entries: readonly PatternMediaItem[] = PATTERN_MEDIA,
  knownPatternIds: ReadonlySet<string> | null = null,
): PatternMediaIssue[] {
  const issues: PatternMediaIssue[] = [];
  const ids = new Set<string>();
  const urls = new Set<string>();
  for (const entry of entries) {
    if (!isMediaUrlSafe(entry.url)) issues.push({ id: entry.id, problem: 'unsafe-url' });
    if (ids.has(entry.id)) issues.push({ id: entry.id, problem: 'duplicate-id' });
    ids.add(entry.id);
    if (urls.has(entry.url)) issues.push({ id: entry.id, problem: 'duplicate-url' });
    urls.add(entry.url);
    if (entry.id.includes('.mp4') || entry.id.includes('.mp3') || entry.id.includes('.pdf') || entry.id.includes(' ')) {
      issues.push({ id: entry.id, problem: 'filename-as-identity' });
    }
    if (entry.filenameDerived !== true) issues.push({ id: entry.id, problem: 'not-filename-derived' });
    if (entry.patternId && knownPatternIds && !knownPatternIds.has(entry.patternId)) {
      issues.push({ id: entry.id, problem: 'unknown-pattern' });
    }
  }
  return issues;
}
