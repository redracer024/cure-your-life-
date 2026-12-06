// STUDIO MANIFEST ADAPTER — Stage B of the video hand-off.
//
// The studio exports `bodysignal.video-manifest` v1 (documented in the studio's
// `docs/manifest.md`). This module turns that file into the `NormalizedManifest`
// that `videoManifestImport.ts` validates, plans and applies — so the website's
// importer no longer has to refuse a real studio export.
//
// What it does, and what it deliberately does not:
//
//   • schema id and version are checked here, before any record is read;
//   • the checksum is verified against the exact string the studio hashed
//     (`checksum_payload`). We never re-serialise a Python payload: float
//     formatting differs between languages, so we hash the signed string and
//     prove it describes this manifest by comparing parsed objects;
//   • field names and identity structures are translated — pattern id, handbook
//     type, chapter, key, version, approval — and nothing else is invented;
//   • an assignment the studio itself skipped is carried through as `skipped`,
//     never turned into an assignment;
//   • an unknown pattern / handbook / chapter is left for the engine to report.
//     The adapter does not map identities; that is the resolver's job and it
//     refuses to guess.
//
// Identity is preserved verbatim: the object key is not rewritten, the chapter
// number is not shifted, and the studio's pattern id is passed through so the
// engine's own resolution decides whether it exists.

import type {
  ManifestAssignment,
  ManifestChecksum,
  ManifestRemoval,
  ManifestSkipped,
  NormalizedManifest,
} from './videoManifestImport';

/** The studio's export envelope. Only the fields we read are typed. */
export interface StudioManifest {
  kind: string;
  version: number;
  mode?: string;
  generated_at?: string;
  project?: { id?: string; slug?: string; name?: string };
  assignments?: StudioAssignment[];
  removals?: StudioRemoval[];
  skipped?: StudioSkipped[];
  checksum?: string | null;
  checksum_payload?: string | null;
}

interface StudioAssignment {
  pattern_id?: string;
  pattern_name?: string;
  handbook_type?: string;
  chapter_id?: number;
  r2_key?: string;
  version?: number | null;
  approval?: { status?: string };
}

interface StudioRemoval {
  pattern_id?: string;
  handbook_type?: string;
  chapter_id?: number;
  reason?: string | null;
}

interface StudioSkipped {
  pattern_id?: string;
  handbook_type?: string;
  chapter_id?: number;
  filename?: string;
  reason?: string;
}

export const STUDIO_KIND = 'bodysignal.video-manifest';
export const STUDIO_HANDBOOK_TYPES: Readonly<Record<string, string>> = {
  brutal: 'brutal-guide',
  recovery: 'recovery-guide',
};

export type AdaptationFailure =
  | 'not-a-studio-manifest'
  | 'unsupported-version'
  | 'unsupported-mode'
  | 'malformed'
  | 'checksum-missing'
  | 'checksum-unverifiable'
  | 'checksum-mismatch';

export interface AdaptationOk {
  ok: true;
  manifest: NormalizedManifest;
  /** Non-blocking notes for the dry run (never used to accept a record). */
  warnings: string[];
}

export interface AdaptationError {
  ok: false;
  reason: AdaptationFailure;
  detail: string;
}

export type Adaptation = AdaptationOk | AdaptationError;

/**
 * Narrowing helper. This project compiles without `strict`, where literal
 * discriminants do not narrow a union; a type predicate does.
 */
export function isAdaptationError(value: Adaptation): value is AdaptationError {
  return value.ok === false;
}

/** Canonical JSON used only when a manifest omits `checksum_payload`. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(',')}}`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function looksLikeStudioManifest(value: unknown): boolean {
  return isObject(value) && value.kind === STUDIO_KIND;
}

function handleSkips(records: StudioSkipped[]): ManifestSkipped[] {
  return records.map((record) => ({
    handbookId: typeof record.handbook_type === 'string' ? record.handbook_type : null,
    chapter: typeof record.chapter_id === 'number' ? record.chapter_id : null,
    reason: typeof record.reason === 'string' && record.reason ? record.reason : 'skipped by the studio',
  }));
}

/**
 * Turn a studio export into the normalized manifest.
 *
 * `hash` is the same injection point the engine uses; the CLI passes node's
 * `createHash`. Without it a checksum cannot be verified and the adaptation is
 * refused rather than trusted.
 */
export function adaptStudioManifest(
  text: string,
  hash?: (algorithm: string, payload: string) => string,
): Adaptation {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return { ok: false, reason: 'not-a-studio-manifest', detail: `not JSON: ${(error as Error).message}` };
  }
  if (!isObject(parsed) || !looksLikeStudioManifest(parsed)) {
    return {
      ok: false,
      reason: 'not-a-studio-manifest',
      detail: `expected kind "${STUDIO_KIND}"`,
    };
  }
  const studio = parsed as unknown as StudioManifest;

  if (studio.version !== 1) {
    return {
      ok: false,
      reason: 'unsupported-version',
      detail: `studio schema version ${String(studio.version)} is not supported (this adapter knows 1)`,
    };
  }
  const mode = studio.mode ?? 'full';
  if (mode !== 'full' && mode !== 'delta') {
    return { ok: false, reason: 'unsupported-mode', detail: `mode "${String(mode)}" is not full or delta` };
  }
  if (!Array.isArray(studio.assignments) || !Array.isArray(studio.removals ?? [])) {
    return { ok: false, reason: 'malformed', detail: 'assignments and removals must be arrays' };
  }

  // ---- checksum -------------------------------------------------------------------------
  const declared = typeof studio.checksum === 'string' ? studio.checksum.trim() : '';
  if (!declared) {
    return {
      ok: false,
      reason: 'checksum-missing',
      detail: 'the studio export declares no checksum; nothing ties this file to the studio',
    };
  }
  if (!/^sha256:[0-9a-f]{64}$/i.test(declared)) {
    return {
      ok: false,
      reason: 'checksum-unverifiable',
      detail: `checksum "${declared}" is not "sha256:<64 hex characters>"`,
    };
  }
  if (!hash) {
    return {
      ok: false,
      reason: 'checksum-unverifiable',
      detail: 'no sha256 implementation is available here; verify where node crypto is present',
    };
  }
  const body: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (key === 'checksum' || key === 'checksum_payload') continue;
    body[key] = value;
  }
  const signed =
    typeof studio.checksum_payload === 'string' && studio.checksum_payload.length > 0
      ? studio.checksum_payload
      : canonicalJson(body);
  const digest = hash('sha256', signed).toLowerCase();
  if (`sha256:${digest}` !== declared.toLowerCase()) {
    return {
      ok: false,
      reason: 'checksum-mismatch',
      detail: `declared ${declared}, computed sha256:${digest} over ${signed.length} signed characters`,
    };
  }
  let signedBody: unknown;
  try {
    signedBody = JSON.parse(signed);
  } catch {
    return { ok: false, reason: 'checksum-unverifiable', detail: 'checksum_payload is not JSON' };
  }
  if (canonicalJson(signedBody) !== canonicalJson(body)) {
    return {
      ok: false,
      reason: 'checksum-mismatch',
      detail: 'checksum_payload hashes correctly but does not describe this manifest',
    };
  }

  const checksum: ManifestChecksum = { algorithm: 'sha256', value: digest, payload: signed };

  // ---- assignments ----------------------------------------------------------------------
  const warnings: string[] = [];
  const assignments: ManifestAssignment[] = [];
  studio.assignments.forEach((record, index) => {
    const at = `assignments[${index}]`;
    if (!isObject(record)) {
      warnings.push(`${at} is not an object and was dropped`);
      return;
    }
    const handbookType = STUDIO_HANDBOOK_TYPES[String(record.handbook_type ?? '')] ?? '';
    if (!handbookType) {
      // Unknown handbook values are passed through so the engine reports them; an
      // empty one cannot even be named, so it is refused here.
      warnings.push(`${at} has no recognised handbook_type (${String(record.handbook_type)}) and was dropped`);
      return;
    }
    if (typeof record.r2_key !== 'string' || record.r2_key.length === 0) {
      warnings.push(`${at} has no r2_key and was dropped (it should have been reported as skipped)`);
      return;
    }
    const approval = record.approval;
    assignments.push({
      patternId: typeof record.pattern_id === 'string' ? record.pattern_id : '',
      handbookType,
      // The studio has no website guide id. Passing its handbook type through makes
      // the engine resolve the guide from (pattern, type) — never from a guess.
      handbookId: String(record.handbook_type ?? ''),
      chapter: typeof record.chapter_id === 'number' ? record.chapter_id : Number.NaN,
      key: record.r2_key,
      version: typeof record.version === 'number' ? record.version : null,
      approved: isObject(approval) && approval.status === 'approved',
    });
  });

  const removals: ManifestRemoval[] = (studio.removals ?? []).map((record) => ({
    patternId: typeof record.pattern_id === 'string' ? record.pattern_id : '',
    handbookType: STUDIO_HANDBOOK_TYPES[String(record.handbook_type ?? '')] ?? '',
    handbookId: String(record.handbook_type ?? ''),
    chapter: typeof record.chapter_id === 'number' ? record.chapter_id : Number.NaN,
    reason: typeof record.reason === 'string' ? record.reason : null,
  }));

  const project = studio.project ?? {};
  const manifest: NormalizedManifest = {
    schema: STUDIO_KIND,
    version: 1,
    mode,
    exportId:
      [project.slug ?? project.id ?? 'studio', studio.generated_at ?? '']
        .filter(Boolean)
        .join('@') || null,
    checksum,
    assignments,
    removals,
    skipped: handleSkips(studio.skipped ?? []),
  };
  return { ok: true, manifest, warnings };
}
