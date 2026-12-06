// Browser client for the video catalog.
//
// Deliberately does NOT import `lib/video/catalog`: that module hashes with
// node:crypto and belongs to the server. The types here are the API's JSON
// shapes, which is also the reminder that the public payload is a different,
// narrower contract than the Studio's view of the same sketch.

import { getSupabaseAccessToken } from '../supabaseClient';

export interface EventPatternLink {
  name: string;
  patternId: string | null;
  href: string | null;
  /** The pattern record's lifecycle status (`draft`, `published`, …). */
  status: string | null;
}

export interface EventCharacter {
  label: string;
  behavior: string | null;
  confirmed: boolean;
}

export interface EventSketch {
  code: string;
  title: string;
  explanation: string | null;
  durationSeconds: number | null;
  width: number;
  height: number;
  orientation: 'landscape' | 'portrait' | 'square';
  videoUrl: string;
  patterns: EventPatternLink[];
  characters: EventCharacter[];
}

export interface EventCollection {
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  eventYear: number | null;
  sketches: EventSketch[];
}

export interface EventSummary {
  slug: string;
  title: string;
  subtitle: string | null;
  eventYear: number | null;
  count: number;
  posterUrl: string | null;
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `Request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

export async function loadEventIndex(signal?: AbortSignal): Promise<EventSummary[]> {
  const response = await fetch('/api/events', { signal });
  const body = await readJson<{ collections: EventSummary[] }>(response);
  return body.collections;
}

export async function loadEvent(slug: string, signal?: AbortSignal): Promise<EventCollection> {
  const response = await fetch(`/api/events/${encodeURIComponent(slug)}`, { signal });
  const body = await readJson<{ collection: EventCollection }>(response);
  return body.collection;
}

// ---------------------------------------------------------------------------
// Studio
// ---------------------------------------------------------------------------

const DEV_TOKEN_KEY = 'video-studio-dev-token';

/** A development owner session token, entered by hand in a dev build only. */
export function getDevStudioToken(): string | null {
  try {
    return window.sessionStorage.getItem(DEV_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setDevStudioToken(token: string | null): void {
  try {
    if (token) window.sessionStorage.setItem(DEV_TOKEN_KEY, token);
    else window.sessionStorage.removeItem(DEV_TOKEN_KEY);
  } catch {
    /* storage can be unavailable; the Studio then simply asks again */
  }
}

async function studioToken(): Promise<string | null> {
  const dev = getDevStudioToken();
  if (dev) return dev;
  return getSupabaseAccessToken();
}

export async function studioFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await studioToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return fetch(path, { ...init, headers, cache: 'no-store' });
}

export interface StudioSession {
  actor: { userId: string; role: 'admin' | 'editor' | 'viewer'; source: 'supabase' | 'development' };
  developmentSession: boolean;
}

export type Availability =
  | 'playable'
  | 'no-take'
  | 'take-without-file'
  | 'selected-missing-asset'
  | 'unreviewed'
  | 'not-selected';

export interface StudioTake {
  id: string;
  taskId: string;
  state: string;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  orientation: string | null;
  sourceUrl: string | null;
  asset: { id: string; url: string; storage: string; bytes: number | null; sha256: string | null; verified: boolean } | null;
  hosted: boolean;
  /** `mediaUrl` is a short-lived signed URL, because <video> cannot send a bearer token. */
  localFile: { id: string; name: string; relPath: string; bytes: number; sha256: string | null; mediaUrl?: string | null } | null;
  review: 'unreviewed' | 'approved' | 'rejected' | 'needs-changes';
  selected: boolean;
}

export interface StudioSketch {
  id: string;
  code: string;
  title: string;
  collectionSlug: string;
  status: string;
  needsReviewNote: string | null;
  explanation: string | null;
  patterns: { label: string; patternId: string | null; state: string; candidates: string[]; role: string }[];
  characters: {
    id: string;
    label: string;
    role: string;
    depictedBehavior: string | null;
    mascotState: string;
    confirmedBy: string | null;
    note: string | null;
  }[];
  takes: StudioTake[];
  selectedTakeId: string | null;
  review: string;
  publication: 'draft' | 'published' | 'unpublished';
  availability: Availability;
  assignmentResolved: boolean;
  assignmentNote: string | null;
  canSelect: boolean;
  canPublish: boolean;
  publishBlockers: string[];
  submissionNumbers: number[];
}

export interface StudioCollection {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  eventYear: number | null;
  state: string;
  /** What the archive actually proposed. A rename never changes this. */
  proposedTitle?: string;
  proposedKind?: 'event' | 'handbook';
  reviewState?: 'proposed' | 'confirmed' | 'rejected' | 'merged';
  mergedIntoId?: string | null;
  rejectedAt?: string | null;
  kind?: 'event' | 'handbook';
}

export type StudioConfidence = 'confirmed' | 'strong' | 'probable' | 'weak';

export interface StudioCollectionRow extends StudioCollection {
  sketchCount: number;
  publishedCount: number;
  playableCount: number;
  unresolvedCount: number;
  readyCount: number;
  confidence: StudioConfidence;
  confidenceReasons: string[];
  evidence: {
    submissionCount: number;
    takeCount: number;
    fileCount: number;
    registeredCount: number;
    sketchesWithFile: number;
    sketchesWithPrompt: number;
    sketchesWithResolvedAssignment: number;
    labelsConfirmed: number;
    labelsTotal: number;
    prefixes: string[];
    duplicateTitles: string[];
    titleFromToken: boolean;
    namedInSource: boolean;
    kindInferredFromCode: boolean;
  };
  decisions: number;
}

export type CollectionDecisionAction =
  | 'confirm'
  | 'rename'
  | 'reclassify'
  | 'merge'
  | 'split'
  | 'reject'
  | 'reopen';

export interface StudioCollectionDecision {
  id: string;
  action: CollectionDecisionAction;
  collectionId: string;
  collectionTitle: string;
  counterpartId: string | null;
  counterpartTitle: string | null;
  actorId: string;
  decidedAt: string;
  note: string | null;
  movedSketches: number;
  before: { title: string; kind: 'event' | 'handbook'; reviewState: string; confirmedAt: string | null };
  after: { title: string; kind: 'event' | 'handbook'; reviewState: string; confirmedAt: string | null };
  undoneAt: string | null;
}

export interface StudioLocalFile {
  id: string;
  scanId: string;
  relPath: string;
  name: string;
  bytes: number;
  sha256: string | null;
  modifiedAt: string;
  matchState: 'task-id' | 'filename-proposed' | 'unmatched' | 'unmodelled';
  note: string | null;
  submissionId: string | null;
  sketchCodes: string[];
  duplicateOf: string | null;
  assetId: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface StudioSketchDetail {
  sketch: StudioSketch;
  submissions: {
    id: string | null;
    number: number | null;
    state: string;
    taskId: string | null;
    relation: string;
    assignmentState: string;
    note: string | null;
    sourceUrl: string | null;
    promptBody: string | null;
    assignmentHistory: { depictsCode: string; note: string; decidedAt: string }[];
    linkedSketches: { id: string; code: string; assignmentState: string }[];
  }[];
  localFiles: StudioLocalFile[];
}

export interface ImportPreview {
  plan: {
    label: string;
    sourceName: string;
    summary: {
      exportBlocks: number;
      stateSlots: number;
      modelledSubmissions: number;
      sketches: number;
      sketchesToCreate: number;
      labelParts: number;
      labelPartsConfirmed: number;
      submissionsToCreate: number;
      alreadyImportedSource: boolean;
      skippedBlocks: number;
    };
    conflicts: { kind: string; submissionNumber: number; message: string; sketchCodes: string[] }[];
    submissions: { number: number; taskId: string | null; state: string; sketches: { code: string; relation: string }[]; conflict: boolean; conflictNote: string | null }[];
    rows: { locator: string; state: string; reason: string | null; submissionNumber: number | null; sketchCodes: string[] }[];
    skipped: number;
  };
}

export async function getStudioSession(): Promise<StudioSession> {
  const response = await studioFetch('/api/studio/session');
  return readJson<StudioSession>(response);
}

export interface FolderScanPreview {
  root: string;
  rootName: string;
  depth: number;
  scannedAt: string;
  dirsVisited: number;
  skippedDirs: string[];
  summary: {
    inputs: number;
    modelledInputs: number;
    newSketches: number;
    newSubmissions: number;
    conflicts: number;
    files: number;
    filesHashed: number;
    taskIdMatches: number;
    filenameProposals: number;
    manualMatches: number;
    unmatchedFiles: number;
    unmodelledFiles: number;
    ambiguousFiles: number;
    duplicateFiles: number;
    malformedFiles: number;
    skippedBlocks: number;
    alreadyImportedInputs: number;
    truncated: boolean;
    eventFiles: number;
    handbookFiles: number;
    untaggedFiles: number;
    eventSubmissions: number;
    handbookSubmissions: number;
    untaggedBlocks: number;
    collections: number;
    confirmedCollections: number;
  };
  collections: {
    slug: string;
    kind: 'event' | 'handbook';
    title: string;
    confirmed: boolean;
    sketches: number;
    submissions: number;
    files: number;
    matchedFiles: number;
    unmatchedFiles: number;
    sources: string[];
  }[];
  inputs: {
    label: string;
    dir: string;
    stateFile: string | null;
    exportFile: string | null;
    problems: string[];
    promptsFile: string | null;
    stateFrom: string | null;
    exportFrom: string | null;
    eventBlocks: number;
    handbookBlocks: number;
    chapterBlocks: number;
    exportBlocks: number;
    stateSlots: number;
    sketches: number;
    sketchesToCreate: number;
    submissionsToCreate: number;
    alreadyImported: boolean;
    skippedBlocks: number;
    conflicts: { kind: string; submissionNumber: number; message: string; sketchCodes: string[] }[];
  }[];
  files: {
    id: string;
    relPath: string;
    name: string;
    bytes: number;
    sha256: string | null;
    modifiedAt: string;
    matchState: string;
    note: string | null;
    submissionId: string | null;
    sketchCodes: string[];
    tag: string | null;
    kind: 'event' | 'handbook' | null;
    chapterKey: string | null;
    candidates: { submissionId: string; number: number; code: string; promptExcerpt: string; reason: string }[];
    duplicateOf: string | null;
  }[];
  filesTruncated: boolean;
}

export async function confirmCollection(
  id: string,
  input: { title?: string; kind?: 'event' | 'handbook' },
): Promise<{ ok: boolean }> {
  const response = await studioFetch(`/api/studio/collections/${encodeURIComponent(id)}/confirm`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return readJson(response);
}

export async function attachLocalFile(id: string, submissionId: string): Promise<{ ok: boolean }> {
  const response = await studioFetch(`/api/studio/local-files/${encodeURIComponent(id)}/attach`, {
    method: 'POST',
    body: JSON.stringify({ submissionId }),
  });
  return readJson(response);
}

export async function previewFolder(path: string, depth?: number): Promise<{ scan: FolderScanPreview }> {
  const response = await studioFetch('/api/studio/folder/preview', { method: 'POST', body: JSON.stringify({ path, depth }) });
  return readJson<{ scan: FolderScanPreview }>(response);
}

export async function applyFolder(path: string, depth?: number): Promise<{
  scan: FolderScanPreview;
  created: Record<string, number>;
  updated: Record<string, number>;
  reusedInputs: number;
  newFiles: number;
  seenFiles: number;
  scanId: string;
}> {
  const response = await studioFetch('/api/studio/folder/apply', { method: 'POST', body: JSON.stringify({ path, depth }) });
  return readJson(response);
}

export async function getStudioCatalog(): Promise<{
  collections: StudioCollectionRow[];
  imports: { id: string; sourceName: string; importedAt: string; rowsTotal: number; rowsUnresolved: number }[];
  rows: { id: string; locator: string; state: string; reason: string | null; sketchCodes: string[] }[];
  counts: Record<string, number>;
  scans: { id: string; root: string; rootName: string; scannedAt: string; filesTotal: number; filesHashed: number; truncated: boolean }[];
  decisions: StudioCollectionDecision[];
  queue: {
    readySketchCount: number;
    blockedSketchCount: number;
    publishedSketchCount: number;
    collectionsReady: number;
    byBlocker: { blocker: string; count: number }[];
  };
}> {
  const response = await studioFetch('/api/studio/catalog');
  return readJson(response);
}

export async function decideCollection(
  id: string,
  input: {
    action: CollectionDecisionAction;
    title?: string;
    kind?: 'event' | 'handbook';
    targetCollectionId?: string;
    newSlug?: string;
    newTitle?: string;
    sketchIds?: string[];
    note?: string;
  },
): Promise<{ ok: boolean; decision: StudioCollectionDecision | null }> {
  const response = await studioFetch(`/api/studio/collections/${encodeURIComponent(id)}/decision`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return readJson(response);
}

export async function undoCollectionDecision(id: string): Promise<{ ok: boolean }> {
  const response = await studioFetch(`/api/studio/collection-decisions/${encodeURIComponent(id)}/undo`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return readJson(response);
}

export interface EditorialQueueResponse {
  collections: {
    id: string;
    slug: string;
    title: string;
    kind: 'event' | 'handbook';
    reviewState: string;
    confidence: StudioConfidence;
    readyCount: number;
    publishedCount: number;
    blockedCount: number;
    blockers: { blocker: string; count: number }[];
    sketches: { id: string; code: string; title: string; readiness: 'ready' | 'published' | 'blocked'; blockers: string[]; availability: string }[];
  }[];
  readySketchCount: number;
  blockedSketchCount: number;
  publishedSketchCount: number;
  collectionsReady: number;
  byBlocker: { blocker: string; count: number }[];
}

export async function getEditorialQueue(): Promise<EditorialQueueResponse> {
  const response = await studioFetch('/api/studio/editorial-queue');
  return readJson(response);
}

export async function getStudioCollection(slug: string): Promise<{ collection: StudioCollection; sketches: StudioSketch[] }> {
  const response = await studioFetch(`/api/studio/collections/${encodeURIComponent(slug)}`);
  return readJson(response);
}

export async function getStudioSketch(id: string): Promise<StudioSketchDetail> {
  const response = await studioFetch(`/api/studio/sketches/${encodeURIComponent(id)}`);
  return readJson(response);
}

export async function previewImport(payload: { label: string; sourceName: string; exportText: string; stateRaw: unknown }): Promise<ImportPreview> {
  const response = await studioFetch('/api/studio/import/preview', { method: 'POST', body: JSON.stringify(payload) });
  return readJson<ImportPreview>(response);
}

export async function applyImport(payload: { label: string; sourceName: string; exportText: string; stateRaw: unknown }): Promise<{
  reused: boolean;
  created: Record<string, number>;
  updated: Record<string, number>;
  summary: ImportPreview['plan']['summary'];
  conflicts: number;
}> {
  const response = await studioFetch('/api/studio/import/apply', { method: 'POST', body: JSON.stringify(payload) });
  return readJson(response);
}

export async function saveSketch(sketchId: string, patch: Record<string, unknown>): Promise<void> {
  const response = await studioFetch(`/api/studio/sketches/${encodeURIComponent(sketchId)}`, { method: 'PATCH', body: JSON.stringify(patch) });
  await readJson(response);
}

export async function reviewTake(sketchId: string, takeId: string, decision: 'approved' | 'rejected' | 'needs-changes', note: string | null): Promise<void> {
  const response = await studioFetch(`/api/studio/sketches/${encodeURIComponent(sketchId)}/review`, {
    method: 'POST',
    body: JSON.stringify({ takeId, decision, note }),
  });
  await readJson(response);
}

export async function selectTake(sketchId: string, takeId: string, reason: string | null): Promise<void> {
  const response = await studioFetch(`/api/studio/sketches/${encodeURIComponent(sketchId)}/select`, {
    method: 'POST',
    body: JSON.stringify({ takeId, reason }),
  });
  await readJson(response);
}

export async function setSketchPublication(sketchId: string, state: 'published' | 'unpublished'): Promise<void> {
  const response = await studioFetch(`/api/studio/sketches/${encodeURIComponent(sketchId)}/publication`, {
    method: 'POST',
    body: JSON.stringify({ state }),
  });
  await readJson(response);
}

export async function setCollectionPublication(collectionId: string, state: 'published' | 'unpublished'): Promise<void> {
  const response = await studioFetch(`/api/studio/collections/${encodeURIComponent(collectionId)}/publication`, {
    method: 'POST',
    body: JSON.stringify({ state }),
  });
  await readJson(response);
}

export async function registerAsset(
  takeId: string,
  payload: {
    storage: 'r2' | 'local-fixture';
    key?: string;
    localFileId?: string;
    url?: string;
    sha256?: string;
    probe: { width: number | null; height: number | null; duration: number | null };
  },
): Promise<{ verified: { bytes: number; sha256?: string; mime?: string; storage: string } }> {
  const response = await studioFetch(`/api/studio/takes/${encodeURIComponent(takeId)}/asset`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return readJson(response);
}

export async function addCharacter(
  sketchId: string,
  payload: { label: string; role: string; depictedBehavior: string | null; mascotState: string; note: string | null },
): Promise<void> {
  const response = await studioFetch(`/api/studio/sketches/${encodeURIComponent(sketchId)}/characters`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  await readJson(response);
}

export async function assignSubmissionRender(
  submissionId: string,
  depictsSketchId: string,
  note: string,
): Promise<void> {
  const response = await studioFetch(`/api/studio/submissions/${encodeURIComponent(submissionId)}/assignment`, {
    method: 'POST',
    body: JSON.stringify({ depictsSketchId, note }),
  });
  await readJson(response);
}

export async function confirmCharacter(rowId: string): Promise<void> {
  const response = await studioFetch(`/api/studio/characters/${encodeURIComponent(rowId)}/confirm`, { method: 'POST', body: JSON.stringify({}) });
  await readJson(response);
}

export async function setPatternLink(sketchId: string, label: string, patternId: string): Promise<void> {
  const response = await studioFetch(`/api/studio/sketches/${encodeURIComponent(sketchId)}/patterns`, {
    method: 'POST',
    body: JSON.stringify({ label, patternId: patternId || null }),
  });
  await readJson(response);
}
