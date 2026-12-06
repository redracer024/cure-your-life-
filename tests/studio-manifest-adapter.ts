/**
 * STUDIO MANIFEST ADAPTER — the studio's own export, read for real.
 *
 * Every manifest here is produced the way the studio produces one: a checksum
 * over a canonical payload string that ships beside it (`checksum_payload`).
 * The adapter does not re-serialise that payload; it hashes the exact string and
 * proves the string describes the manifest.
 *
 * Covered:
 *
 *   envelope          schema id, version, mode, unknown JSON refused
 *   checksum          missing / malformed / tampered / payload-does-not-match
 *   mapping           pattern id, handbook type, chapter, key, version, approval
 *   studio skips      carried through, never promoted to assignments
 *   real registry     known chapter plans; unknown pattern / chapter blocks
 *   idempotency       applying the same manifest twice changes nothing
 *
 * Run: npx tsx tests/studio-manifest-adapter.ts
 */
import { createHash } from 'node:crypto';
import {
  applyVideoManifestPlan,
  planVideoManifestImport,
  type ManifestHandbookRef,
  type NormalizedManifest,
} from '../src/lib/media/videoManifestImport';
import {
  adaptStudioManifest,
  canonicalJson,
  isAdaptationError,
  looksLikeStudioManifest,
  type Adaptation,
} from '../src/lib/media/studioManifestAdapter';
import { loadHandbookGuideRegistry, manifestHandbookRefs } from '../content-import/pattern-library/handbookGuideRegistry';
import type { HandbookVideoOverrides } from '../src/lib/media/handbookVideoSync';

let failures = 0;
function assert(name: string, cond: boolean, extra = '') {
  if (!cond) {
    failures += 1;
    console.error(`FAIL ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

/** Why an adaptation failed, for a readable assertion message. */
const why = (adaptation: Adaptation) => (isAdaptationError(adaptation) ? adaptation.detail : '');

const sha256 = (algorithm: string, payload: string) => createHash(algorithm).update(payload).digest('hex');

/** Build a studio export exactly as the Linux exporter does. */
function studioExport(
  body: Record<string, unknown>,
  overrides: { checksum?: string | null; checksumPayload?: string | null } = {},
): string {
  const base = {
    kind: 'bodysignal.video-manifest',
    version: 1,
    generated_at: '2026-12-06T00:00:00+00:00',
    mode: 'full',
    project: { id: 'proj-1', slug: 'bodysignal', name: 'BodySignal' },
    storage: { provider: 'cloudflare-r2', bucket: 'bodysignal-media', prefix: 'video/handbooks/' },
    assignments: [],
    removals: [],
    skipped: [],
    ...body,
  };
  const payload = canonicalJson(base);
  const checksum = overrides.checksum !== undefined ? overrides.checksum : `sha256:${sha256('sha256', payload)}`;
  const out: Record<string, unknown> = { ...base };
  if (overrides.checksumPayload === undefined) out.checksum_payload = payload;
  else if (overrides.checksumPayload !== null) out.checksum_payload = overrides.checksumPayload;
  out.checksum = checksum;
  return JSON.stringify(out, null, 2);
}

function studioAssignment(extra: Record<string, unknown> = {}) {
  return {
    pattern_id: 'stonewaller',
    pattern_name: 'Stonewaller',
    handbook_type: 'brutal',
    chapter_id: 2,
    r2_key: 'video/handbooks/stonewaller/stonewaller-b02-v01.mp4',
    version: 1,
    approval: { status: 'approved', review_status: 'approved' },
    ...extra,
  };
}

const registry = loadHandbookGuideRegistry();
assert('the real manuscript registry resolves', registry.problems.length === 0, JSON.stringify(registry.problems));
const handbooks: ManifestHandbookRef[] = manifestHandbookRefs(registry);
const sample = handbooks.find(
  (ref) => ref.contentType === 'brutal-guide' && ref.patternIds.length > 0 && ref.chapters.length >= 2,
);
assert('a real brutal guide is available', Boolean(sample));
const samplePattern = sample?.patternIds[0] ?? '';
const sampleChapter = sample?.chapters[0] ?? 1;
const folder = sample?.slug ?? 'sample';
const realKey = (chapter: number) => `video/handbooks/${folder}/${folder}-b${String(chapter).padStart(2, '0')}.mp4`;
const realAssignment = (chapter: number) => ({
  pattern_id: samplePattern,
  handbook_type: 'brutal',
  chapter_id: chapter,
  r2_key: realKey(chapter),
  version: 1,
  approval: { status: 'approved' },
});

// ---- 1. mapping ------------------------------------------------------------
{
  const text = studioExport({ assignments: [studioAssignment()] });
  const adapted = adaptStudioManifest(text, sha256);
  assert('a well-formed studio export adapts', adapted.ok === true, why(adapted));
  if (!isAdaptationError(adapted)) {
    const manifest = adapted.manifest;
    assert('schema id is preserved', manifest.schema === 'bodysignal.video-manifest');
    assert('mode is preserved', manifest.mode === 'full');
    assert('checksum is the studio digest, not a re-hash of our JSON', manifest.checksum?.value === sha256('sha256', manifest.checksum!.payload));
    const record = manifest.assignments[0]!;
    assert('pattern id is passed through unresolved', record.patternId === 'stonewaller');
    assert('handbook type is translated to the website vocabulary', record.handbookType === 'brutal-guide');
    assert('chapter is copied', record.chapter === 2);
    assert('key is copied verbatim', record.key === 'video/handbooks/stonewaller/stonewaller-b02-v01.mp4');
    assert('version is copied', record.version === 1);
    assert('approval is copied', record.approved === true);
    assert('export id names the project and the export', (manifest.exportId ?? '').startsWith('bodysignal@'));
  }

  const withSpace = adaptStudioManifest(
    studioExport({ assignments: [studioAssignment({ r2_key: 'video/handbooks/sarcastic one/sarcastic one-b02 v01.mp4' })] }),
    sha256,
  );
  assert(
    'a key with spaces is preserved exactly',
    withSpace.ok && withSpace.manifest.assignments[0]?.key === 'video/handbooks/sarcastic one/sarcastic one-b02 v01.mp4',
  );
}

// ---- 2. envelope -----------------------------------------------------------
{
  const unknown = adaptStudioManifest('{"hello":"world"}', sha256);
  assert('unrelated JSON is refused', unknown.ok === false && unknown.reason === 'not-a-studio-manifest');
  assert('looksLikeStudioManifest is false for it', looksLikeStudioManifest({ hello: 'world' }) === false);

  const v2 = adaptStudioManifest(studioExport({ version: 2 }), sha256);
  assert('an unsupported studio version blocks the whole file', v2.ok === false && v2.reason === 'unsupported-version');

  const badMode = adaptStudioManifest(studioExport({ mode: 'patch' }), sha256);
  assert('an unsupported mode blocks the whole file', badMode.ok === false && badMode.reason === 'unsupported-mode');
}

// ---- 3. checksum -----------------------------------------------------------
{
  const missing = adaptStudioManifest(studioExport({}, { checksum: null }), sha256);
  assert('a missing checksum is refused', missing.ok === false && missing.reason === 'checksum-missing');

  const odd = adaptStudioManifest(studioExport({}, { checksum: 'sha1:abc' }), sha256);
  assert('an unknown algorithm is refused', odd.ok === false && odd.reason === 'checksum-unverifiable');

  const noHash = adaptStudioManifest(studioExport({ assignments: [studioAssignment()] }));
  assert('a checksum that cannot be verified is refused', noHash.ok === false && noHash.reason === 'checksum-unverifiable');

  const file = JSON.parse(studioExport({ assignments: [studioAssignment()] })) as Record<string, unknown>;
  (file.assignments as Record<string, unknown>[])[0]!.chapter_id = 9;
  const tampered = adaptStudioManifest(JSON.stringify(file), sha256);
  assert('a tampered record is caught by the checksum', tampered.ok === false && tampered.reason === 'checksum-mismatch');

  // A payload that hashes correctly but describes something else must not pass.
  const otherPayload = canonicalJson({ kind: 'bodysignal.video-manifest', version: 1, assignments: [] });
  const swapped = adaptStudioManifest(
    studioExport({}, { checksum: `sha256:${sha256('sha256', otherPayload)}`, checksumPayload: otherPayload }),
    sha256,
  );
  assert('a checksum over different content is refused', swapped.ok === false && swapped.reason === 'checksum-mismatch');
}

// ---- 4. studio skips -------------------------------------------------------
{
  const adapted = adaptStudioManifest(
    studioExport({
      assignments: [studioAssignment()],
      skipped: [{ pattern_id: 'stonewaller', handbook_type: 'brutal', chapter_id: 3, reason: 'no-r2-key' }],
    }),
    sha256,
  );
  assert(
    'a keyless approval stays a studio skip, never an assignment',
    adapted.ok && adapted.manifest.assignments.length === 1 && adapted.manifest.skipped[0]?.reason === 'no-r2-key',
  );
}

// ---- 5. against the real registry -----------------------------------------
{
  const text = studioExport({
    assignments: [realAssignment(sampleChapter), realAssignment(sampleChapter + 1)],
  });
  const adapted = adaptStudioManifest(text, sha256);
  assert('a real-identity export adapts', adapted.ok === true, why(adapted));
  if (!isAdaptationError(adapted)) {
    const plan = planVideoManifestImport({
      manifest: adapted.manifest,
      handbooks,
      overrides: {},
      hash: sha256,
    });
    assert('the plan verifies the checksum', plan.checksum.verified === true);
    assert('both real chapters are new assignments', plan.totals.new === 2, JSON.stringify(plan.totals));
    assert('the plan is applicable', plan.applicable === true, JSON.stringify(plan.issues));

    const overrides: HandbookVideoOverrides = {};
    const first = applyVideoManifestPlan({ plan, overrides, appliedAt: '2026-12-06T00:00:00Z' });
    const snapshot = JSON.stringify(first.overrides);
    const replay = planVideoManifestImport({
      manifest: adapted.manifest,
      handbooks,
      overrides: first.overrides,
      hash: sha256,
    });
    assert('a repeat import finds nothing to do', replay.totals.new === 0 && replay.totals.unchanged === 2);
    const second = applyVideoManifestPlan({ plan: replay, overrides: first.overrides, history: first.history, appliedAt: '2026-12-06T00:01:00Z' });
    assert('a repeat import leaves the overrides byte-identical', JSON.stringify(second.overrides) === snapshot);
    assert('and is recorded as a repeat', second.history.imports.length === 2 && second.entry?.new === 0);
  }
}

// ---- 6. unresolved identities are still refused ----------------------------
{
  const unknownPattern = studioExport({
    assignments: [realAssignment(sampleChapter), { ...realAssignment(sampleChapter + 1), pattern_id: 'sarcastic-one' }],
  });
  const adapted = adaptStudioManifest(unknownPattern, sha256);
  if (!isAdaptationError(adapted)) {
    const plan = planVideoManifestImport({ manifest: adapted.manifest, handbooks, overrides: {}, hash: sha256 });
    assert('an unknown pattern blocks the import', plan.applicable === false);
    assert('and is reported as unknown-pattern', plan.issues.some((issue) => issue.code === 'unknown-pattern' && issue.blocking));
    assert('the known chapter is still planned', plan.totals.new === 1);
  } else {
    assert('an unknown-pattern export still adapts', false, adapted.detail);
  }

  const farChapter = studioExport({ assignments: [realAssignment(99)] });
  const farAdapted = adaptStudioManifest(farChapter, sha256);
  if (!isAdaptationError(farAdapted)) {
    const plan = planVideoManifestImport({ manifest: farAdapted.manifest, handbooks, overrides: {}, hash: sha256 });
    assert('a chapter the manuscript does not have blocks the import', plan.applicable === false);
    assert('and is reported as unknown-chapter', plan.issues.some((issue) => issue.code === 'unknown-chapter' && issue.blocking));
  } else {
    assert('a far-chapter export still adapts', false, farAdapted.detail);
  }
}

console.log(failures === 0 ? 'studio manifest adapter: all checks passed' : `studio manifest adapter: ${failures} failure(s)`);
if (failures > 0) process.exitCode = 1;
