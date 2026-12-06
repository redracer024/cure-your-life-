// VIDEO MANIFEST IMPORT — the receiving half of the Linux Video Studio
// hand-off, built to stay honest about what it does and does not know.
//
// The studio exports `bodysignal.video-manifest` v1. Its exact JSON is
// documented in that project (`docs/manifest.md`), which is NOT in this
// repository. So this module deliberately does not parse the studio's file.
// It defines the website's side of the boundary instead:
//
//   adapter (Stage B, pending)      the studio's JSON  → NormalizedManifest
//   this module (Stage A)           NormalizedManifest → validated plan
//   apply                           plan               → overrides + history
//
// Until the real contract lands, `parseStudioManifest` refuses every input with
// `contract-not-present`. Nothing here guesses a field name, and no test
// pretends the real file was read.
//
// What the engine guarantees, independent of the studio's shape:
//
//   • an unknown pattern, handbook, chapter, or media key is reported and never
//     applied — a dry run is the default, applying is an explicit second step;
//   • a delta's ABSENCE means "unchanged", never "delete"; only an explicit
//     removal record removes an assignment;
//   • a manually pinned selection is not replaced by an import unless the
//     caller names that chapter in `overwriteManual` — a conflict is reported,
//     not silently resolved;
//   • re-applying the same manifest is a no-op (same plan, same overrides,
//     history records the repeat without inventing a change);
//   • the checksum is verified against the payload the adapter says was hashed,
//     using the algorithm the manifest names. An unrecognised algorithm blocks
//     the import rather than being trusted.

import type { HandbookVideoOverride, HandbookVideoOverrides } from './handbookVideoSync';
import { adaptStudioManifest, isAdaptationError } from './studioManifestAdapter';

/** The website's own vocabulary for one assignment. Not the studio's schema. */
export interface ManifestAssignment {
  /** Pattern the studio believes this belongs to. Resolved, never trusted. */
  patternId: string;
  /** `brutal-guide` | `recovery-guide`. */
  handbookType: string;
  /** The studio's handbook identifier — may be a slug, a guide id, or neither. */
  handbookId: string;
  /** The chapter the studio means. The manuscript decides whether it exists. */
  chapter: number;
  /** Exact R2 object key. Spaces and punctuation are preserved. */
  key: string;
  /** `-vNN` the studio recorded, when it recorded one. */
  version: number | null;
  /** Editorial approval as the studio states it — never inferred from a match. */
  approved: boolean;
}

/** One explicit "this chapter has no clip" record. */
export interface ManifestRemoval {
  patternId: string;
  handbookType: string;
  handbookId: string;
  chapter: number;
  reason: string | null;
}

/** A record the studio itself skipped, carried through so the preview can show it. */
export interface ManifestSkipped {
  handbookId: string | null;
  chapter: number | null;
  reason: string;
}

export interface ManifestChecksum {
  /** Only algorithms this engine actually implements are accepted. */
  algorithm: string;
  value: string;
  /**
   * The exact string the studio hashed, as serialized by the Stage B adapter
   * under the studio's documented rule. This module never re-serializes it —
   * inventing a canonicalization would verify our own guess.
   */
  payload: string;
}

/** The website-side shape. The Stage B adapter is the only thing that builds one. */
export interface NormalizedManifest {
  /** The studio's schema id, as declared in the export. */
  schema: string;
  /** Integer schema version. */
  version: number;
  /** `full` replaces nothing by omission; `delta` may be a partial view. */
  mode: 'full' | 'delta';
  /** The studio's own export id/label, for the history row. */
  exportId: string | null;
  checksum: ManifestChecksum | null;
  assignments: ManifestAssignment[];
  removals: ManifestRemoval[];
  skipped: ManifestSkipped[];
}

/** A handbook as this app knows it — the catalog entry, reduced to what matters. */
export interface ManifestHandbookRef {
  guideId: string;
  slug: string;
  contentType: 'brutal-guide' | 'recovery-guide';
  /** Canonical pattern ids from the manuscript frontmatter. */
  patternIds: readonly string[];
  /** Manuscript chapter numbers, from `## Chapter N`. */
  chapters: readonly number[];
  /** The edition these chapters came from, when the guide has more than one. */
  edition?: { label: string; sourceFile: string };
  /**
   * Names a superseded edition answers to (file name, slug). A studio record
   * that uses one is naming an edition this website does not serve; it is
   * reported, never quietly mapped onto the current edition.
   */
  supersededAliases?: readonly string[];
  /** Chapters that exist ONLY in a superseded edition, with its label. */
  supersededChapters?: readonly { label: string; sourceFile: string; chapters: readonly number[] }[];
}

export type ManifestIssueCode =
  | 'unsupported-schema'
  | 'unsupported-mode'
  | 'checksum-missing'
  | 'checksum-unverifiable'
  | 'checksum-mismatch'
  | 'unknown-pattern'
  | 'unknown-handbook'
  | 'unknown-chapter'
  | 'duplicate-assignment'
  | 'invalid-media-key'
  | 'manual-selection-conflict'
  | 'superseded-edition'
  | 'record-malformed';

export interface ManifestIssue {
  code: ManifestIssueCode;
  /** Which record produced it, for the preview's row. */
  at: string;
  detail: string;
  /** Blocking issues stop an apply; the rest are informational. */
  blocking: boolean;
}

export type ManifestChangeKind = 'new' | 'identical' | 'updated' | 'conflict';

export interface ManifestChange {
  kind: ManifestChangeKind;
  guideId: string;
  chapter: number;
  handbookTitle: string;
  /** The object the import would assign. */
  nextKey: string;
  /** What the chapter plays today, if anything. */
  currentKey: string | null;
  /** True when the current key is a human pin (`--pin`), not a sync choice. */
  currentIsManual: boolean;
  version: number | null;
  approved: boolean;
  /** The record as received, kept so the preview can print what was claimed. */
  claimed: { patternId: string; handbookId: string; handbookType: string };
}

export interface ManifestRemovalChange {
  guideId: string;
  chapter: number;
  handbookTitle: string;
  currentKey: string | null;
  currentIsManual: boolean;
  reason: string | null;
}

export interface ManifestPlan {
  manifest: { schema: string; version: number; mode: 'full' | 'delta'; exportId: string | null };
  checksum: { declared: string | null; verified: boolean };
  /** Assignments that would be written. */
  changes: ManifestChange[];
  /** Assignments already true — nothing to write. */
  unchanged: ManifestChange[];
  /** Assignments blocked by a human pin the caller has not authorised replacing. */
  conflicts: ManifestChange[];
  removals: ManifestRemovalChange[];
  issues: ManifestIssue[];
  skipped: ManifestSkipped[];
  /** Counts for the dry-run header. */
  totals: {
    assignments: number;
    new: number;
    updated: number;
    unchanged: number;
    conflicts: number;
    removals: number;
    invalid: number;
    skipped: number;
    /** Assigned chapters in the overrides document BEFORE this import. */
    assignedBefore: number;
    /** Assigned chapters it would hold AFTER (before + applied − removals). */
    assignedAfter: number;
  };
  /** True when the plan may be applied as-is. */
  applicable: boolean;
}

/** The schema id the studio's v1 export declares. */
export const STUDIO_SCHEMA = 'bodysignal.video-manifest';
export const STUDIO_SCHEMA_VERSION = 1;
/** The only schema versions this importer understands. */
export const SUPPORTED_SCHEMA_VERSIONS: readonly number[] = [1];

const KEY_PREFIX = 'video/handbooks/';

/**
 * Validate an R2 object key without rewriting it.
 *
 * Spaces are legal (`sarcastic one/…` exists in the bucket), so nothing is
 * trimmed or re-encoded here: the key is compared and later URL-encoded by the
 * delivery layer, exactly once, at the point it becomes a URL.
 */
export function mediaKeyProblem(key: string): string | null {
  if (typeof key !== 'string' || key.length === 0) return 'key is empty';
  if (key !== key.trim()) return 'key has leading or trailing whitespace';
  if (!key.startsWith(KEY_PREFIX)) return `key must start with ${KEY_PREFIX}`;
  if (/[\u0000-\u001f\u007f]/.test(key)) return 'key contains a control character';
  if (key.includes('\\')) return 'key uses a backslash separator';
  if (key.includes('?') || key.includes('#')) return 'key carries a query or fragment';
  if (key.includes('//')) return 'key has an empty path segment';
  if (!/\.mp4$/i.test(key)) return 'key is not an .mp4';
  const segments = key.split('/');
  if (segments.length !== 4) return `key must be ${KEY_PREFIX}<folder>/<file>.mp4`;
  for (const segment of segments) {
    if (segment.length === 0) return 'key has an empty path segment';
    if (segment === '.' || segment === '..') return 'key has a traversal segment';
  }
  if (segments[2]!.startsWith(' ')) return 'folder name starts with a space';
  return null;
}

function normalise(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '-').replace(/^the-/, '');
}

function chapterLabel(guideId: string, chapter: number): string {
  return `${guideId}#${chapter}`;
}

function resolveHandbook(
  refs: readonly ManifestHandbookRef[],
  record: { handbookId: string; handbookType: string; patternId: string },
): { handbook: ManifestHandbookRef | null; issue: ManifestIssue | null } {
  // A name that belongs to a withheld edition is not an unknown id: the studio
  // is pointing at the manuscript this website replaced. Say so, and stop.
  const superseded = refs.find((ref) => (ref.supersededAliases ?? []).includes(record.handbookId));
  if (superseded) {
    const current = superseded.edition
      ? `${superseded.edition.sourceFile} (${superseded.edition.label})`
      : 'the declared primary edition';
    return {
      handbook: null,
      issue: {
        code: 'superseded-edition',
        at: record.handbookId,
        detail: `"${record.handbookId}" is a superseded edition of ${superseded.guideId}; this website serves ${current}. Re-export from the current edition.`,
        blocking: true,
      },
    };
  }

  const patterns = new Set(refs.flatMap((ref) => ref.patternIds.map(normalise)));
  if (!patterns.has(normalise(record.patternId))) {
    return {
      handbook: null,
      issue: {
        code: 'unknown-pattern',
        at: record.handbookId,
        detail: `no handbook claims pattern "${record.patternId}"`,
        blocking: true,
      },
    };
  }

  const wantedType = record.handbookType.trim();
  const typed = refs.filter((ref) => ref.contentType === wantedType);

  // The studio's identifier is resolved against every name this app knows for a
  // handbook — guide id and slug — plus the (pattern, type) pair. The two
  // projects are not assumed to share a naming convention: a studio id that
  // matches nothing falls through to the pair, and only then is it unknown.
  const byId = typed.find(
    (ref) => ref.guideId === record.handbookId || ref.slug === record.handbookId,
  );
  if (byId) {
    if (!byId.patternIds.map(normalise).includes(normalise(record.patternId))) {
      return {
        handbook: null,
        issue: {
          code: 'unknown-handbook',
          at: record.handbookId,
          detail: `${byId.guideId} does not serve pattern "${record.patternId}"`,
          blocking: true,
        },
      };
    }
    return { handbook: byId, issue: null };
  }

  const byPair = typed.filter((ref) =>
    ref.patternIds.map(normalise).includes(normalise(record.patternId)),
  );
  if (byPair.length === 1) return { handbook: byPair[0]!, issue: null };
  return {
    handbook: null,
    issue: {
      code: 'unknown-handbook',
      at: record.handbookId,
      detail:
        byPair.length === 0
          ? `no ${wantedType || 'handbook'} for pattern "${record.patternId}"`
          : `${byPair.length} handbooks serve pattern "${record.patternId}": ${byPair
              .map((ref) => ref.guideId)
              .join(', ')}`,
      blocking: true,
    },
  };
}

/** Chapters holding a clip in the curated overrides document. */
export function countAssignedChapters(overrides: HandbookVideoOverrides): number {
  let count = 0;
  for (const chapters of Object.values(overrides)) {
    for (const entry of Object.values(chapters ?? {})) {
      if (entry === null) continue;
      if (typeof entry === 'string') count += 1;
      else if (typeof entry.key === 'string') count += 1;
    }
  }
  return count;
}

function currentOverride(
  overrides: HandbookVideoOverrides,
  guideId: string,
  chapter: number,
): { key: string | null; manual: boolean } {
  const entry: HandbookVideoOverride | undefined = overrides[guideId]?.[String(chapter)];
  if (entry === undefined) return { key: null, manual: false };
  if (entry === null) return { key: null, manual: true };
  if (typeof entry === 'string') return { key: entry, manual: true };
  // A choice this importer wrote is revisable by a later manifest. Only a
  // person's pin (no `source`, or `curation`) needs an explicit decision.
  const fromManifest = entry.source === 'manifest';
  return { key: entry.key ?? null, manual: !fromManifest };
}

export interface PlanInput {
  manifest: NormalizedManifest;
  handbooks: readonly ManifestHandbookRef[];
  /** The curated decisions currently in force. */
  overrides?: HandbookVideoOverrides;
  /**
   * `guideId#chapter` values the caller has explicitly authorised replacing a
   * HUMAN pin. Anything not listed here becomes a reported conflict.
   */
  overwriteManual?: readonly string[];
  /** Returns a lowercase hex digest. Omit in a browser and the import blocks. */
  hash?: (algorithm: string, payload: string) => string;
  /** Restrict the import to these guide ids, when the studio exported a subset. */
  onlyGuideIds?: readonly string[];
}

/**
 * Validate a normalized manifest and compute the exact change set.
 * Pure: no filesystem, no network, no mutation of `overrides`.
 */
export function planVideoManifestImport(input: PlanInput): ManifestPlan {
  const { manifest, handbooks } = input;
  const overrides = input.overrides ?? {};
  const overwriteManual = new Set(input.overwriteManual ?? []);
  const issues: ManifestIssue[] = [];
  const changes: ManifestChange[] = [];
  const unchanged: ManifestChange[] = [];
  const conflicts: ManifestChange[] = [];
  const removals: ManifestRemovalChange[] = [];
  const scope = input.onlyGuideIds ? new Set(input.onlyGuideIds) : null;

  // 1. Envelope first: a schema this engine does not know must never reach the
  //    records, because a v2 could have renamed everything.
  if (manifest.schema !== STUDIO_SCHEMA) {
    issues.push({
      code: 'unsupported-schema',
      at: manifest.schema,
      detail: `expected ${STUDIO_SCHEMA}, got "${manifest.schema}"`,
      blocking: true,
    });
  }
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(manifest.version)) {
    issues.push({
      code: 'unsupported-schema',
      at: String(manifest.version),
      detail: `schema version ${manifest.version} is not supported (this importer knows ${SUPPORTED_SCHEMA_VERSIONS.join(
        ', ',
      )})`,
      blocking: true,
    });
  }
  if (manifest.mode !== 'full' && manifest.mode !== 'delta') {
    issues.push({
      code: 'unsupported-mode',
      at: String(manifest.mode),
      detail: `export mode "${manifest.mode}" is neither full nor delta`,
      blocking: true,
    });
  }

  // 2. Checksum. Unverifiable is treated as failed: an import that cannot be
  //    tied to the bytes the studio signed is not an import we may apply.
  let checksumVerified = false;
  if (manifest.checksum) {
    const { algorithm, value, payload } = manifest.checksum;
    const supported = algorithm.trim().toLowerCase().replace(/-/g, '');
    if (!input.hash) {
      issues.push({
        code: 'checksum-unverifiable',
        at: value,
        detail: `no ${algorithm} implementation is available in this environment; verify the manifest where node crypto is available`,
        blocking: true,
      });
    } else if (supported !== 'sha256' && supported !== 'sha512') {
      issues.push({
        code: 'checksum-unverifiable',
        at: value,
        detail: `algorithm "${algorithm}" is not one this importer implements (sha256, sha512)`,
        blocking: true,
      });
    } else {
      const actual = input.hash(supported, payload).toLowerCase();
      checksumVerified = actual === value.trim().toLowerCase();
      if (!checksumVerified) {
        issues.push({
          code: 'checksum-mismatch',
          at: value,
          detail: `declared ${value}, computed ${actual}`,
          blocking: true,
        });
      }
    }
  } else {
    issues.push({
      code: 'checksum-missing',
      at: manifest.exportId ?? 'manifest',
      detail: 'the manifest declares no checksum; nothing ties it to the studio export',
      blocking: true,
    });
  }

  // An envelope this engine cannot verify means the records are not evaluated at
  // all: printing a change list for a manifest that can never be applied would
  // read as "these assignments are valid", which is the one thing unknown.
  const envelopeOk =
    manifest.schema === STUDIO_SCHEMA &&
    SUPPORTED_SCHEMA_VERSIONS.includes(manifest.version) &&
    (manifest.mode === 'full' || manifest.mode === 'delta') &&
    (!manifest.checksum || checksumVerified);

  // 3. Assignments. A record is applied only if everything about it resolves.
  const seen = new Map<string, ManifestAssignment>();
  for (const record of envelopeOk ? manifest.assignments : []) {
    const label = `${record.handbookId}#${record.chapter} → ${record.key}`;
    if (!Number.isSafeInteger(record.chapter) || record.chapter <= 0) {
      issues.push({
        code: 'record-malformed',
        at: label,
        detail: `chapter "${String(record.chapter)}" is not a positive integer`,
        blocking: true,
      });
      continue;
    }
    const keyProblem = mediaKeyProblem(record.key);
    if (keyProblem) {
      issues.push({ code: 'invalid-media-key', at: label, detail: keyProblem, blocking: true });
      continue;
    }
    const { handbook, issue } = resolveHandbook(handbooks, record);
    if (!handbook) {
      if (issue) issues.push(issue);
      continue;
    }
    if (scope && !scope.has(handbook.guideId)) {
      issues.push({
        code: 'unknown-handbook',
        at: label,
        detail: `record is outside the authorised scope (${[...scope].join(', ')})`,
        blocking: false,
      });
      continue;
    }
    if (!handbook.chapters.includes(record.chapter)) {
      // A chapter that only the superseded edition has is a different fault
      // from a mistyped number: the record refers to prose this site does not
      // serve, so no clip for it can be correct under this guide id.
      const onlySuperseded = (handbook.supersededChapters ?? []).find((edition) =>
        edition.chapters.includes(record.chapter),
      );
      if (onlySuperseded) {
        issues.push({
          code: 'superseded-edition',
          at: label,
          detail: `chapter ${record.chapter} exists only in the superseded "${onlySuperseded.label}" (${onlySuperseded.sourceFile}); ${handbook.guideId} as served has chapters ${handbook.chapters.join(', ')}`,
          blocking: true,
        });
        continue;
      }
      issues.push({
        code: 'unknown-chapter',
        at: label,
        detail: `${handbook.guideId} has chapters ${handbook.chapters.join(', ') || 'none'}; no chapter ${record.chapter}`,
        blocking: true,
      });
      continue;
    }

    // Two records for one chapter: the studio contradicts itself, and picking
    // the newer one here would quietly overrule an editorial decision.
    const at = chapterLabel(handbook.guideId, record.chapter);
    const previous = seen.get(at);
    if (previous) {
      issues.push({
        code: 'duplicate-assignment',
        at,
        detail: `two records for this chapter: ${previous.key} (v${previous.version ?? '—'}) and ${record.key} (v${
          record.version ?? '—'
        }); neither is applied`,
        blocking: true,
      });
      seen.delete(at);
      continue;
    }
    seen.set(at, record);
  }

  // A chapter whose duplicate was reported must not be applied at all, even by
  // the surviving record; `seen` has already dropped it, so nothing to undo.

  for (const [at, record] of seen) {
    const { handbook } = resolveHandbook(handbooks, record);
    if (!handbook) continue;
    const current = currentOverride(overrides, handbook.guideId, record.chapter);
    // Same object already in force — whoever put it there, there is nothing to write.
    const isIdentical = current.key === record.key;
    const change: ManifestChange = {
      kind: isIdentical ? 'identical' : current.key === null ? 'new' : 'updated',
      guideId: handbook.guideId,
      chapter: record.chapter,
      handbookTitle: handbook.guideId,
      nextKey: record.key,
      currentKey: current.key,
      currentIsManual: current.manual,
      version: record.version,
      approved: record.approved,
      claimed: {
        patternId: record.patternId,
        handbookId: record.handbookId,
        handbookType: record.handbookType,
      },
    };

    if (isIdentical) {
      unchanged.push(change);
      continue;
    }
    // A sync choice (no override) may be replaced: the studio's approved
    // assignment is strictly more informed than a version policy. A HUMAN pin
    // may not, unless this chapter was named in `overwriteManual`.
    if (current.manual && !overwriteManual.has(at)) {
      change.kind = 'conflict';
      conflicts.push(change);
      issues.push({
        code: 'manual-selection-conflict',
        at,
        detail: `chapter is pinned to ${current.key}; the manifest proposes ${record.key}. Pass --overwrite-manual ${at} to accept`,
        blocking: false,
      });
      continue;
    }
    changes.push(change);
  }

  // 4. Removals. Only explicit records remove; an absent record never does, in
  //    either mode — a delta is a partial view and a full export may simply not
  //    mention an unchanged chapter.
  for (const record of envelopeOk ? manifest.removals : []) {
    const label = `${record.handbookId}#${record.chapter}`;
    if (!Number.isSafeInteger(record.chapter) || record.chapter <= 0) {
      issues.push({
        code: 'record-malformed',
        at: label,
        detail: `chapter "${String(record.chapter)}" is not a positive integer`,
        blocking: true,
      });
      continue;
    }
    const { handbook, issue } = resolveHandbook(handbooks, record);
    if (!handbook) {
      if (issue) issues.push(issue);
      continue;
    }
    if (scope && !scope.has(handbook.guideId)) continue;
    if (!handbook.chapters.includes(record.chapter)) {
      issues.push({
        code: 'unknown-chapter',
        at: label,
        detail: `${handbook.guideId} has no chapter ${record.chapter}`,
        blocking: true,
      });
      continue;
    }
    const current = currentOverride(overrides, handbook.guideId, record.chapter);
    const at = chapterLabel(handbook.guideId, record.chapter);
    if (current.key === null && !current.manual) {
      // Nothing to remove. Not an error: a removal for an already-empty chapter
      // is exactly what a repeated import looks like.
      continue;
    }
    if (current.manual && !overwriteManual.has(at)) {
      issues.push({
        code: 'manual-selection-conflict',
        at,
        detail: `chapter is pinned by a person; the manifest removes it. Pass --overwrite-manual ${at} to accept`,
        blocking: false,
      });
      continue;
    }
    removals.push({
      guideId: handbook.guideId,
      chapter: record.chapter,
      handbookTitle: handbook.guideId,
      currentKey: current.key,
      currentIsManual: current.manual,
      reason: record.reason,
    });
  }

  const invalid = issues.filter((issue) => issue.blocking).length;
  // Before/after, counted on the document the import writes. A removal only
  // subtracts when the chapter actually held a clip, which `removals` already
  // guarantees — an explicit removal of an empty chapter never reaches the plan.
  const assignedBefore = countAssignedChapters(overrides);
  const assignedAfter = assignedBefore + changes.length - removals.length;
  return {
    manifest: {
      schema: manifest.schema,
      version: manifest.version,
      mode: manifest.mode,
      exportId: manifest.exportId,
    },
    checksum: { declared: manifest.checksum?.value ?? null, verified: checksumVerified },
    changes,
    unchanged,
    conflicts,
    removals,
    issues,
    skipped: manifest.skipped,
    totals: {
      assignments: manifest.assignments.length,
      new: changes.filter((change) => change.kind === 'new').length,
      updated: changes.filter((change) => change.kind === 'updated').length,
      unchanged: unchanged.length,
      conflicts: conflicts.length,
      removals: removals.length,
      invalid,
      skipped: manifest.skipped.length,
      assignedBefore,
      assignedAfter,
    },
    applicable: invalid === 0,
  };
}

export interface ImportHistoryEntry {
  /** ISO timestamp supplied by the caller — the plan stays pure. */
  appliedAt: string;
  schema: string;
  version: number;
  mode: 'full' | 'delta';
  exportId: string | null;
  checksum: string | null;
  checksumVerified: boolean;
  new: number;
  updated: number;
  removals: number;
  unchanged: number;
  conflicts: number;
  changes: { guideId: string; chapter: number; from: string | null; to: string }[];
  removed: { guideId: string; chapter: number; was: string | null }[];
}

export interface ManifestImportHistory {
  /** Newest first. Append-only: a repeat import is recorded, not hidden. */
  imports: ImportHistoryEntry[];
}

/**
 * Apply a plan to the curated overrides document.
 *
 * Writes human-pin entries only, in the format the sync already reads, so a
 * manifest import is visible to `handbook-video-curate --list` and never exists
 * as a second source of truth. Unrelated handbooks and chapters are untouched.
 */
export function applyVideoManifestPlan({
  plan,
  overrides,
  history,
  appliedAt,
}: {
  plan: ManifestPlan;
  overrides: HandbookVideoOverrides;
  history?: ManifestImportHistory;
  appliedAt: string;
}): { overrides: HandbookVideoOverrides; history: ManifestImportHistory; entry: ImportHistoryEntry | null } {
  if (!plan.applicable) {
    return { overrides, history: history ?? { imports: [] }, entry: null };
  }
  // Structured clone through JSON so the caller's object is never mutated.
  const next = JSON.parse(JSON.stringify(overrides)) as HandbookVideoOverrides;
  const entry: ImportHistoryEntry = {
    appliedAt,
    schema: plan.manifest.schema,
    version: plan.manifest.version,
    mode: plan.manifest.mode,
    exportId: plan.manifest.exportId,
    checksum: plan.checksum.declared,
    checksumVerified: plan.checksum.verified,
    new: 0,
    updated: 0,
    removals: 0,
    unchanged: plan.unchanged.length,
    conflicts: plan.conflicts.length,
    changes: [],
    removed: [],
  };

  for (const change of plan.changes) {
    const chapters = next[change.guideId] ?? {};
    chapters[String(change.chapter)] = {
      key: change.nextKey,
      // Provenance, so a later manifest may revise this entry while a human pin
      // in the same file stays protected.
      source: 'manifest',
      note: `manifest ${plan.manifest.exportId ?? plan.manifest.schema}@${plan.manifest.version}${
        change.approved ? ' · approved' : ''
      }`,
    };
    next[change.guideId] = chapters;
    entry.changes.push({
      guideId: change.guideId,
      chapter: change.chapter,
      from: change.currentKey,
      to: change.nextKey,
    });
    if (change.kind === 'new') entry.new += 1;
    else entry.updated += 1;
  }

  for (const removal of plan.removals) {
    const chapters = next[removal.guideId] ?? {};
    chapters[String(removal.chapter)] = null;
    next[removal.guideId] = chapters;
    entry.removed.push({
      guideId: removal.guideId,
      chapter: removal.chapter,
      was: removal.currentKey,
    });
    entry.removals += 1;
  }

  const previous = history ?? { imports: [] };
  return { overrides: next, history: { imports: [entry, ...previous.imports] }, entry };
}

/**
 * A human-readable dry run. This is what an editor reads before pressing apply,
 * so it prints the four states separately and never summarises a conflict away.
 */
export function renderManifestPlan(plan: ManifestPlan): string {
  const lines: string[] = [];
  const { totals } = plan;
  lines.push(
    `manifest ${plan.manifest.schema}@${plan.manifest.version} (${plan.manifest.mode}) ${
      plan.manifest.exportId ?? ''
    }`.trim(),
  );
  lines.push(
    `checksum ${plan.checksum.declared ?? 'none'} — ${
      plan.checksum.verified ? 'verified' : 'NOT verified'
    }`,
  );
  lines.push(
    `${totals.assignments} records: ${totals.new} new, ${totals.updated} updated, ${totals.unchanged} unchanged, ${totals.conflicts} conflicts, ${totals.removals} removals, ${totals.invalid} invalid, ${totals.skipped} skipped by the studio`,
  );
  lines.push(`assigned chapters: ${totals.assignedBefore} before → ${totals.assignedAfter} after`);
  const section = (title: string, rows: string[]) => {
    lines.push('', title);
    if (rows.length === 0) lines.push('  (none)');
    else for (const row of rows) lines.push(`  ${row}`);
  };
  section(
    'New assignments',
    plan.changes.filter((c) => c.kind === 'new').map((c) => `${c.guideId}#${c.chapter} → ${c.nextKey}`),
  );
  section(
    'Updated assignments',
    plan.changes
      .filter((c) => c.kind === 'updated')
      .map((c) => `${c.guideId}#${c.chapter}: ${c.currentKey} → ${c.nextKey}`),
  );
  section(
    'Conflicts (not applied)',
    plan.conflicts.map((c) => `${c.guideId}#${c.chapter}: pinned ${c.currentKey}, proposed ${c.nextKey}`),
  );
  section('Explicit removals', plan.removals.map((r) => `${r.guideId}#${r.chapter}: remove ${r.currentKey}`));
  section('Invalid references', plan.issues.filter((i) => i.blocking).map((i) => `${i.at}: ${i.detail}`));
  section('Skipped by the studio', plan.skipped.map((s) => `${s.handbookId ?? '—'}#${s.chapter ?? '—'}: ${s.reason}`));
  lines.push('', plan.applicable ? 'APPLICABLE' : 'BLOCKED — fix the invalid references first');
  return lines.join('\n');
}

/**
 * Stage B: the adapter that turns the studio's own export into a
 * `NormalizedManifest`. It lives in `studioManifestAdapter.ts`; this entry point
 * keeps the raw-text → manifest call in one place.
 */
export const MANIFEST_CONTRACT_PATH = 'docs/manifest.md';
export const MANIFEST_SAMPLE_PATH = 'docs/samples/manifest-example.json';

/**
 * Which pieces of the studio contract this checkout holds. File presence is
 * reported as a fact and never enables an import on its own; the adapter is
 * what makes a raw studio export importable, and it verifies the checksum.
 */
export interface ManifestContractStatus {
  contractPath: string;
  samplePath: string;
  contractPresent: boolean;
  samplePresent: boolean;
  /** True: `studioManifestAdapter.ts` implements the mapping and checksum check. */
  adapterImplemented: boolean;
  detail: string;
}

export function manifestContractStatus(hasFile: (path: string) => boolean = () => false): ManifestContractStatus {
  const contractPresent = hasFile(MANIFEST_CONTRACT_PATH);
  const samplePresent = hasFile(MANIFEST_SAMPLE_PATH);
  return {
    contractPath: MANIFEST_CONTRACT_PATH,
    samplePath: MANIFEST_SAMPLE_PATH,
    contractPresent,
    samplePresent,
    adapterImplemented: true,
    detail:
      'The studio adapter is implemented and verifies the studio checksum against the exact ' +
      'canonical payload the studio signed (checksum_payload). Unknown patterns, handbooks and ' +
      'chapters are still reported by the engine and never guessed.',
  };
}

export interface StudioManifestParse {
  ok: boolean;
  manifest?: NormalizedManifest;
  warnings?: string[];
  reason?: string;
  detail?: string;
}

export function parseStudioManifest(
  text: string,
  hash?: (algorithm: string, payload: string) => string,
): StudioManifestParse {
  const adaptation = adaptStudioManifest(text, hash);
  if (isAdaptationError(adaptation)) {
    return {
      ok: false,
      reason: adaptation.reason,
      detail: `${adaptation.detail}. The studio's contract is documented in ${MANIFEST_CONTRACT_PATH}; nothing is guessed here.`,
    };
  }
  return { ok: true, manifest: adaptation.manifest, warnings: adaptation.warnings };
}
