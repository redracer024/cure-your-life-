// Shared video catalog — the record types.
//
// These mirror the SQL in `supabase/migrations/20261115000000_video_catalog.sql`
// one-for-one (camelCase here, snake_case there). The point of the model is that
// every step between "a prompt was written" and "a clip is published in the app"
// is its own fact, because the real archive routinely has one and not the next:
//
//   planned submission -> submitted task -> completed result -> downloaded file
//   -> registered storage object -> reviewed take -> selected take -> publication
//
// Nothing here deletes anything. A rejected take, an unselected take and an
// unpublished sketch all keep their rows and their files.

export type SeriesKind = 'event' | 'handbook';

export interface VideoSeries {
  id: string;
  slug: string;
  kind: SeriesKind;
  title: string;
  description: string | null;
}

export type CollectionReviewState = 'proposed' | 'confirmed' | 'rejected' | 'merged';

export type CollectionAction = 'confirm' | 'rename' | 'reclassify' | 'merge' | 'split' | 'reject' | 'reopen';

/**
 * Everything an editorial decision can change, captured so it can be undone.
 * `proposedTitle` / `proposedKind` are deliberately not here: the import's own
 * reading of the archive is evidence and no decision may rewrite it.
 */
export interface VideoCollectionSnapshot {
  title: string;
  kind: SeriesKind;
  seriesId: string;
  subtitle: string | null;
  confirmedAt: string | null;
  confirmedBy: string | null;
  reviewState: CollectionReviewState;
  mergedIntoId: string | null;
  rejectedAt: string | null;
  rejectedBy: string | null;
  state: VideoCollection['state'];
  publishedAt: string | null;
  publishedBy: string | null;
}

/**
 * One editorial act on a discovered collection, append-only. `before`/`after`
 * are snapshots, `movedSketchIds` is what a merge or split relocated, and
 * `undoneAt` marks the decision as reversed without deleting its record.
 */
export interface VideoCollectionDecision {
  id: string;
  action: CollectionAction;
  collectionId: string;
  /** Merge: the collection that absorbed the sketches. Split: the one created. */
  counterpartId: string | null;
  actorId: string;
  decidedAt: string;
  note: string | null;
  before: VideoCollectionSnapshot;
  after: VideoCollectionSnapshot;
  movedSketchIds: string[];
  undoneAt: string | null;
  undoneBy: string | null;
}

export interface VideoCollection {
  id: string;
  seriesId: string;
  slug: string;
  title: string;
  /** The archive's own words, preserved verbatim; never rewritten by a rename. */
  proposedTitle: string;
  /** The kind the importer inferred; `kind` is the editorial decision. */
  proposedKind: SeriesKind;
  reviewState: CollectionReviewState;
  mergedIntoId: string | null;
  rejectedAt: string | null;
  rejectedBy: string | null;
  subtitle: string | null;
  description: string | null;
  eventYear: number | null;
  /** Event comedy and handbook clips never share a collection. */
  kind: SeriesKind;
  /**
   * When a human confirmed the discovered series' title and kind. A collection
   * found by an import is a proposal: it is written privately as a draft and
   * its title is only taken as final once someone confirms it.
   */
  confirmedAt: string | null;
  confirmedBy: string | null;
  /** The operator's own words the collection was discovered from. */
  sourceLabel: string | null;
  /** App publication of the collection itself, independent of its sketches. */
  state: 'draft' | 'published' | 'unpublished';
  publishedAt: string | null;
  publishedBy: string | null;
}

export type SketchStatus = 'draft' | 'needs-review' | 'approved' | 'archived';

export interface VideoSketch {
  id: string;
  collectionId: string;
  /** The code as written in the source (`SALEM-01`). Never re-derived. */
  code: string;
  title: string;
  premise: string | null;
  /** One-paragraph public explanation. Empty until a human writes it. */
  explanation: string | null;
  orderIndex: number;
  status: SketchStatus;
  needsReviewNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PatternMatchState = 'confirmed' | 'unresolved' | 'ambiguous';
export type PatternMatchedVia = 'prompt-label' | 'manual';

/**
 * A pattern association. `label` is the literal words from the prompt and is
 * always kept, matched or not: `ENSEMBLE FINALE` is a real label with no
 * canonical record, and `SELF-RIGHTEOUS` is a real label whose record is
 * `self-righteous-one`. Renaming either to fit the catalog would erase evidence.
 */
export interface VideoSketchPattern {
  sketchId: string;
  /** null when the label has no canonical record (never a guess). */
  patternId: string | null;
  label: string;
  role: 'primary' | 'secondary';
  matchState: PatternMatchState;
  matchedVia: PatternMatchedVia;
  /** For ambiguous labels: every record the label could mean. */
  candidates: string[];
}

export type MascotState = 'requested' | 'depicted-unconfirmed' | 'visually-confirmed';

/**
 * A character as depicted in one clip. Requested (from the prompt) and
 * visually confirmed (a human watched the render) are separate facts; a
 * prompt that corrects an older assignment ("Use raven, NOT octopus") is
 * recorded here, never written back to the pattern taxonomy.
 */
export interface VideoSketchCharacter {
  id: string;
  sketchId: string;
  characterId: string | null;
  label: string;
  role: 'protagonist' | 'antagonist' | 'bystander';
  depictedBehavior: string | null;
  mascotState: MascotState;
  confirmedBy: string | null;
  confirmedAt: string | null;
  note: string | null;
}

export interface VideoPromptRevision {
  id: string;
  sketchId: string | null;
  body: string;
  sha256: string;
  source: 'completed-export' | 'batch-state' | 'manual';
  createdAt: string;
}

export interface VideoBatch {
  id: string;
  label: string;
  /** The archive folder's own name, preserved verbatim (it can contain newlines). */
  sourceName: string;
  notes: string | null;
}

export type SubmissionState = 'completed' | 'in_progress' | 'pending' | 'failed' | 'unknown';

export interface VideoSubmission {
  id: string;
  batchId: string;
  /** The archive's own number. Preserved; never derived from a sketch code. */
  number: number;
  taskId: string | null;
  state: SubmissionState;
  sourceUrl: string | null;
  promptRevisionId: string | null;
}

/**
 * A submission can cover more than one sketch (Salem #54 contains SALEM-25 and
 * TITANIC-01 with one task id). When that happens the relation is stored but the
 * assignment stays `unresolved` until a human watches the render and names the
 * sketch it actually depicts. `not-depicted` is the other half of that decision:
 * the render was reviewed and belongs to a sibling sketch, so this sketch does
 * not own it. Neither state is ever inferred from the prompt's text order.
 */
export type AssignmentState = 'confirmed' | 'unresolved' | 'not-depicted';

/**
 * How a prompt came to name a sketch.
 *
 * `primary` is the first prompt that names it inside one batch; `repeat` is a
 * later prompt for the same code in that batch (the archive regenerated many
 * chapters, and calling both of them primary made half the catalogue look like
 * it had two originals); `merged-into-prompt` is the sibling sketch a single
 * prompt covered at the same time. Only one primary link can exist per sketch
 * per batch.
 */
export type SubmissionRelation = 'primary' | 'repeat' | 'merged-into-prompt';

export interface VideoSubmissionSketch {
  submissionId: string;
  sketchId: string;
  relation: SubmissionRelation;
  assignmentState: AssignmentState;
  note: string | null;
}

/**
 * Append-only history of who named a render's sketch, when, and what they said
 * they saw. The link rows carry the current state; this carries the audit trail
 * so a later correction does not erase the earlier decision.
 */
export interface VideoAssignmentDecision {
  id: string;
  submissionId: string;
  depictsSketchId: string;
  note: string;
  actorId: string;
  decidedAt: string;
}

export type TakeState = 'generated' | 'verified' | 'unavailable' | 'rejected';

export interface VideoTake {
  id: string;
  submissionId: string;
  taskId: string;
  provider: string | null;
  model: string | null;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  orientation: 'landscape' | 'portrait' | 'square' | null;
  state: TakeState;
  /** Generator URL: provenance only, never assumed to still host the bytes. */
  sourceUrl: string | null;
  createdAt: string;
}

export type AssetStorage = 'r2' | 'local-fixture';

export interface VideoAsset {
  id: string;
  takeId: string;
  kind: 'original' | 'poster' | 'caption';
  storage: AssetStorage;
  /** R2 object key, or the fixture id for a dev-only local file. */
  key: string;
  /** The URL a browser plays. Never a signed URL, never a secret. */
  url: string;
  sha256: string | null;
  /**
   * Where the digest came from. `measured` means this server hashed the bytes
   * it is serving (a local fixture). `supplied` means the operator typed it and
   * only the object's URL, size and MIME type were checked — a HEAD response
   * cannot prove a SHA-256, so the two must never be conflated.
   */
  hashSource: 'measured' | 'supplied' | null;
  bytes: number | null;
  mime: string;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  /** When the URL was last checked (answered, with a size and a video type). */
  verifiedAt: string | null;
  registeredBy: string | null;
  registeredAt: string;
}

export type ReviewDecision = 'unreviewed' | 'approved' | 'rejected' | 'needs-changes';

export interface VideoReview {
  id: string;
  sketchId: string;
  takeId: string | null;
  decision: ReviewDecision;
  note: string | null;
  reviewerId: string;
  createdAt: string;
}

export interface VideoSelection {
  id: string;
  sketchId: string;
  takeId: string;
  current: boolean;
  selectedBy: string;
  selectedAt: string;
  reason: string | null;
}

export interface VideoPublication {
  id: string;
  subjectType: 'sketch' | 'collection';
  subjectId: string;
  state: 'draft' | 'published' | 'unpublished';
  actorId: string;
  at: string;
}

export type ImportRowState = 'matched' | 'ambiguous' | 'unmatched' | 'conflict' | 'duplicate' | 'skipped';

/** A prompt a human can compare an unmatched file against. */
export interface LocalFileCandidate {
  submissionId: string;
  number: number;
  code: string;
  /** The prompt's own first words, enough to recognise the scene. */
  promptExcerpt: string;
  /** Why this prompt is a candidate at all (tag, chapter number, folder). */
  reason: string;
}

/**
 * A file found on disk by a folder scan. It is evidence, not an asset: nothing
 * is uploaded, copied, renamed or moved. `sha256` proves two files are the same
 * bytes; it never proves which sketch those bytes depict.
 */
export interface VideoLocalFile {
  /** Derived from the bytes and the relative path, so a rescan finds this row. */
  id: string;
  scanId: string;
  /** Path relative to the scanned root, preserved verbatim. */
  relPath: string;
  name: string;
  bytes: number;
  /** `null` when hashing was skipped (larger than the scan budget). */
  sha256: string | null;
  modifiedAt: string;
  matchState: 'task-id' | 'filename-proposed' | 'manual' | 'unmatched' | 'unmodelled' | 'ambiguous';
  note: string | null;
  submissionId: string | null;
  sketchCodes: string[];
  /** The filename's own tag, verbatim, when it carried one. */
  tag: string | null;
  /** Which catalogue the tag belongs to; null when it had no series token. */
  kind: SeriesKind | null;
  /** Prompts that plausibly own this file, for hands-on review. Never a match. */
  candidates: LocalFileCandidate[];
  /** The other row holding identical bytes, when this is a duplicate copy. */
  duplicateOf: string | null;
  /** Set when the operator registers this file; the bytes are never moved. */
  assetId: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
}

/** One scan of one explicitly chosen folder. */
export interface VideoScan {
  id: string;
  /** Absolute path the operator selected. */
  root: string;
  rootName: string;
  depth: number;
  scannedAt: string;
  scannedBy: string;
  dirsVisited: number;
  filesTotal: number;
  filesHashed: number;
  truncated: boolean;
  /** Folders the depth limit kept out of the walk, so the gap is never silent. */
  skippedDirs: string[];
  inputs: { dir: string; stateFile: string | null; exportFile: string | null; promptsFile?: string | null }[];
}

export interface VideoImportBatch {
  id: string;
  sourceKind: 'completed-export' | 'batch-state' | 'combined';
  sourceName: string;
  sourceSha256: string;
  importedAt: string;
  importedBy: string;
  rowsTotal: number;
  rowsMatched: number;
  rowsUnresolved: number;
  rowsSkipped: number;
}

export interface VideoImportRow {
  id: string;
  batchId: string;
  /** `completed_videos.txt:54` or `batch_state.json#54`. */
  locator: string;
  rawText: string;
  state: ImportRowState;
  reason: string | null;
  submissionId: string | null;
  sketchCodes: string[];
}

export type AppRole = 'admin' | 'editor' | 'viewer';

export interface AppRoleRecord {
  userId: string;
  role: AppRole;
  grantedBy: string | null;
  grantedAt: string;
  revokedAt: string | null;
}

/** Everything the catalog owns, in one serialisable document. */
export interface VideoCatalogState {
  schemaVersion: number;
  series: VideoSeries[];
  collections: VideoCollection[];
  sketches: VideoSketch[];
  sketchPatterns: VideoSketchPattern[];
  sketchCharacters: VideoSketchCharacter[];
  prompts: VideoPromptRevision[];
  batches: VideoBatch[];
  submissions: VideoSubmission[];
  submissionSketches: VideoSubmissionSketch[];
  assignmentDecisions: VideoAssignmentDecision[];
  takes: VideoTake[];
  assets: VideoAsset[];
  reviews: VideoReview[];
  selections: VideoSelection[];
  publications: VideoPublication[];
  importBatches: VideoImportBatch[];
  importRows: VideoImportRow[];
  /** Folder scans and the files they found. Older files may lack these. */
  scans: VideoScan[];
  localFiles: VideoLocalFile[];
  roles: AppRoleRecord[];
  /** Append-only editorial history for discovered collections. */
  collectionDecisions: VideoCollectionDecision[];
}
