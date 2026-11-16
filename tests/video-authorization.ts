/**
 * Video catalog — server-side authorization and public exposure.
 *
 * Runs the real routers over a real HTTP listener, with an isolated catalog
 * file in a temp directory and a fixture token verifier standing in for
 * Supabase (`setVideoTokenVerifier`, the same seam `server.ts` fills with
 * `auth.getUser`). Nothing here asserts on a client-side flag: every check is a
 * request the server answers on its own.
 *
 * Contracts:
 *  1. no token -> 401; invalid token -> 401; signed-in without a role -> 403;
 *  2. a viewer may read the Studio and may not mutate it;
 *  3. only an explicit admin role may import, review or publish;
 *  4. public endpoints return published rows only, and never a diagnostic;
 *  5. the development owner session is armed only in development, only when
 *     DEV_VIDEO_STUDIO is the exact literal "true".
 */
import express from 'express';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createEventsRouter, createStudioRouter, createDevMediaRouter, patternDeepLink } from '../src/lib/server/videoRoutes';
import { setVideoTokenVerifier } from '../src/lib/server/videoAuth';
import { getVideoStore, setVideoStore } from '../src/lib/server/videoStore';
import { applyImportPlan, buildImportPlan, emptyCatalog } from '../src/lib/video/catalog';

let failed = 0;
const assert = (value: unknown, label: string) => {
  if (!value) {
    failed += 1;
    console.error(`FAIL ${label}`);
  } else console.log(`ok ${label}`);
};

const dir = mkdtempSync(join(tmpdir(), 'video-auth-'));
process.env.VIDEO_CATALOG_FILE = join(dir, 'catalog.json');
delete process.env.VIDEO_STUDIO_MEDIA_DIR;
delete process.env.DEV_VIDEO_STUDIO;
setVideoStore(undefined);

const fixture = (name: string) => readFileSync(join(process.cwd(), 'tests/fixtures/video', name), 'utf8');
const exportText = fixture('salem-titanic-export.txt');
const stateRaw = JSON.parse(fixture('salem-titanic-state.json'));

// Fixture identities. The verifier is the server's only source of identity.
setVideoTokenVerifier(async (token) => {
  if (token === 'admin-token') return { userId: 'user-admin' };
  if (token === 'viewer-token') return { userId: 'user-viewer' };
  if (token === 'member-token') return { userId: 'user-member' };
  return null;
});

// Seed roles through the store, exactly as an operator would seed app_roles.
const store = getVideoStore()!;
await store.update((current) => ({
  state: {
    ...current,
    roles: [
      { userId: 'user-admin', role: 'admin', grantedBy: 'setup', grantedAt: new Date().toISOString(), revokedAt: null },
      { userId: 'user-viewer', role: 'viewer', grantedBy: 'user-admin', grantedAt: new Date().toISOString(), revokedAt: null },
    ],
  },
  value: null,
}));

// Pre-import through the domain layer so the HTTP checks can focus on access.
await store.update((current) => {
  const plan = buildImportPlan({ label: 'salem-titanic', sourceName: 'archive', exportText, stateRaw }, current);
  return { state: applyImportPlan(current, plan, 'setup').state, value: null };
});

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(createEventsRouter());
app.use(createStudioRouter());
app.use(createDevMediaRouter());
const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const address = server.address();
const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;

const call = (path: string, init: RequestInit & { token?: string } = {}) => {
  const headers: Record<string, string> = { 'content-type': 'application/json', ...(init.headers as Record<string, string>) };
  if (init.token) headers.authorization = `Bearer ${init.token}`;
  return fetch(`${base}${path}`, { ...init, headers });
};

try {
  // 1 — identity gates -------------------------------------------------------
  assert((await call('/api/studio/catalog')).status === 401, 'no token -> 401');
  assert((await call('/api/studio/catalog', { token: 'bogus' })).status === 401, 'invalid token -> 401');
  assert((await call('/api/studio/catalog', { token: 'member-token' })).status === 403, 'signed in without a role -> 403 (not 404, not a redirect)');
  const viewerRead = await call('/api/studio/catalog', { token: 'viewer-token' });
  assert(viewerRead.status === 200, 'a viewer may read the Studio');
  assert(viewerRead.headers.get('cache-control') === 'no-store', 'Studio responses are no-store');
  assert(
    (await call('/api/studio/sketches/sk-salem-witch-trials-salem-01/publication', { method: 'POST', token: 'viewer-token', body: JSON.stringify({ state: 'published' }) })).status === 403,
    'a viewer may not publish',
  );
  assert(
    (await call('/api/studio/sketches/sk-salem-witch-trials-salem-01/select', { method: 'POST', token: 'viewer-token', body: JSON.stringify({ takeId: 'take-x' }) })).status === 403,
    'a viewer may not select a take',
  );

  // 2 — admin can read and mutate -------------------------------------------
  const adminCatalog = await call('/api/studio/catalog', { token: 'admin-token' });
  assert(adminCatalog.status === 200, 'an admin may read the Studio');
  const catalogBody = (await adminCatalog.json()) as { counts: { sketches: number; takes: number } };
  assert(catalogBody.counts.sketches === 50 && catalogBody.counts.takes === 49, `the Studio sees 50 sketches and 49 takes (got ${catalogBody.counts.sketches}/${catalogBody.counts.takes})`);

  const preview = await call('/api/studio/import/preview', { method: 'POST', token: 'admin-token', body: JSON.stringify({ label: 'salem-titanic', sourceName: 'archive', exportText, stateRaw }) });
  assert(preview.status === 200, 'import preview answers for an admin');
  const previewBody = (await preview.json()) as { plan: { summary: { alreadyImportedSource: boolean; sketches: number } } };
  assert(previewBody.plan.summary.alreadyImportedSource === true, 'the preview reports the source as already imported (no duplicate work)');
  assert(previewBody.plan.summary.sketches === 50, 'the preview plans all 50 sketches');

  const applyAgain = await call('/api/studio/import/apply', { method: 'POST', token: 'admin-token', body: JSON.stringify({ label: 'salem-titanic', sourceName: 'archive', exportText, stateRaw }) });
  const applyBody = (await applyAgain.json()) as { reused: boolean; created: Record<string, number> };
  assert(applyAgain.status === 200 && applyBody.reused === true, 're-applying the same source over HTTP is a no-op');
  assert(Object.values(applyBody.created).every((count) => count === 0), 'a re-import creates zero records');

  // 3 — #54 cannot be selected over HTTP ------------------------------------
  const mergedSelect = await call('/api/studio/sketches/sk-salem-witch-trials-salem-25/select', {
    method: 'POST',
    token: 'admin-token',
    body: JSON.stringify({ takeId: 'take-sub-batch-salem-titanic-54' }),
  });
  assert(mergedSelect.status === 409, 'selecting a take for an unresolved #54 sketch is refused with 409');

  // An unresolved assignment is only cleared by an authorized, noted decision.
  const viewerAssign = await call('/api/studio/submissions/sub-batch-salem-titanic-54/assignment', {
    method: 'POST',
    token: 'viewer-token',
    body: JSON.stringify({ depictsSketchId: 'sk-salem-witch-trials-salem-25', note: 'viewer guess' }),
  });
  assert(viewerAssign.status === 403, 'a viewer may not assign a render to a sketch');
  const anonymousAssign = await call('/api/studio/submissions/sub-batch-salem-titanic-54/assignment', {
    method: 'POST',
    body: JSON.stringify({ depictsSketchId: 'sk-salem-witch-trials-salem-25', note: 'anonymous guess' }),
  });
  assert(anonymousAssign.status === 401, 'an anonymous caller may not assign a render');
  const unNotedAssign = await call('/api/studio/submissions/sub-batch-salem-titanic-54/assignment', {
    method: 'POST',
    token: 'admin-token',
    body: JSON.stringify({ depictsSketchId: 'sk-salem-witch-trials-salem-25' }),
  });
  assert(unNotedAssign.status === 400, 'an assignment with no note is refused with 400');
  const notedAssign = await call('/api/studio/submissions/sub-batch-salem-titanic-54/assignment', {
    method: 'POST',
    token: 'admin-token',
    body: JSON.stringify({ depictsSketchId: 'sk-salem-witch-trials-salem-25', note: 'badger on the courthouse steps' }),
  });
  assert(notedAssign.status === 200, 'the admin can resolve #54 with a note');
  const titanicAfter = (await (await call('/api/studio/sketches/sk-sinking-of-the-titanic-titanic-01', { token: 'admin-token' })).json()) as {
    sketch: { takes: unknown[]; assignmentResolved: boolean };
  };
  assert(titanicAfter.sketch.takes.length === 0, 'the sibling sketch stops listing the assigned-away take');
  assert(titanicAfter.sketch.assignmentResolved === true, 'the sibling assignment is explicitly decided, not still open');

  // 4 — public exposure ------------------------------------------------------
  const before = (await (await call('/api/events')).json()) as { collections: unknown[] };
  assert(before.collections.length === 0, 'no collection is public before publication');
  assert((await call('/api/events/salem-witch-trials')).status === 404, 'an unpublished collection 404s publicly');

  // Publish the collection and one sketch, through the API, as the admin.
  const collectionId = 'col-salem-witch-trials';
  assert((await call(`/api/studio/collections/${collectionId}/publication`, { method: 'POST', token: 'admin-token', body: JSON.stringify({ state: 'published' }) })).status === 200, 'the admin can publish the collection');
  assert((await call('/api/events/salem-witch-trials')).status === 200, 'the published collection is readable anonymously');

  const publishUnready = await call('/api/studio/sketches/sk-salem-witch-trials-salem-01/publication', { method: 'POST', token: 'admin-token', body: JSON.stringify({ state: 'published' }) });
  assert(publishUnready.status === 409, 'publishing a sketch without a selected, approved take is refused (409)');

  // Give SALEM-01 a reviewable, selected take through the API.
  const detail = (await (await call('/api/studio/sketches/sk-salem-witch-trials-salem-01', { token: 'admin-token' })).json()) as {
    sketch: { takes: { id: string }[] };
  };
  const takeId = detail.sketch.takes[0].id;
  assert((await call(`/api/studio/sketches/sk-salem-witch-trials-salem-01`, { method: 'PATCH', token: 'admin-token', body: JSON.stringify({ explanation: 'A hero arrives, then reads the ring.' }) })).status === 200, 'the admin can write the public explanation');
  assert((await call(`/api/studio/sketches/sk-salem-witch-trials-salem-01/select`, { method: 'POST', token: 'admin-token', body: JSON.stringify({ takeId }) })).status === 200, 'the admin can select a take');
  assert((await call(`/api/studio/sketches/sk-salem-witch-trials-salem-01/review`, { method: 'POST', token: 'admin-token', body: JSON.stringify({ takeId, decision: 'approved' }) })).status === 200, 'the admin can review the take');

  // Selection is not publication: still nothing public for this sketch.
  const afterSelection = (await (await call('/api/events/salem-witch-trials')).json()) as { collection: { sketches: unknown[] } };
  assert(afterSelection.collection.sketches.length === 0, 'selecting and approving a take does not publish it');

  // No playable file yet, so this must still be refused: a review is not a file.
  assert(
    (await call('/api/studio/sketches/sk-salem-witch-trials-salem-01/publication', { method: 'POST', token: 'admin-token', body: JSON.stringify({ state: 'published' }) })).status === 409,
    'an approved take with no registered file still cannot be published',
  );

  // Register the file the CLI uploaded. The local-fixture branch exists because
  // there is no bucket credential in this checkout, and it is the only branch
  // that can honestly say SHA-256 was checked: the server hashes these bytes
  // itself. The hosted branch only HEADs a URL.
  process.env.NODE_ENV = 'development';
  process.env.DEV_VIDEO_STUDIO = 'true';
  process.env.VIDEO_STUDIO_MEDIA_DIR = dir;
  const fixtureBytes = 'verified-bytes-for-the-registration-contract';
  writeFileSync(join(dir, 'salem-01.mp4'), fixtureBytes);
  const registered = await call(`/api/studio/takes/${takeId}/asset`, {
    method: 'POST',
    token: 'admin-token',
    body: JSON.stringify({ storage: 'local-fixture', key: 'salem-01.mp4', probe: { width: 1280, height: 720, duration: 10.144 } }),
  });
  assert(registered.status === 200, 'the server registers and verifies a local fixture');
  const registration = (await registered.json()) as { verified: { bytes: number; sha256: string; sha256Checked: boolean; hashSource: string } };
  assert(
    registration.verified.bytes === Buffer.byteLength(fixtureBytes) && registration.verified.sha256.length === 64,
    `the server measured the bytes and computed the sha itself (got ${registration.verified.bytes} bytes)`,
  );
  assert(
    registration.verified.sha256Checked === true && registration.verified.hashSource === 'measured',
    'a local fixture reports its digest as measured, not supplied',
  );
  delete process.env.VIDEO_STUDIO_MEDIA_DIR;
  delete process.env.NODE_ENV;
  delete process.env.DEV_VIDEO_STUDIO;

  assert(
    (await call('/api/studio/sketches/sk-salem-witch-trials-salem-01/publication', { method: 'POST', token: 'admin-token', body: JSON.stringify({ state: 'published' }) })).status === 200,
    'the admin can publish the ready sketch',
  );
  // Production serves hosted objects only: a local-only file is published in the
  // catalog but must not be advertised to a public reader.
  const productionRead = (await (await call('/api/events/salem-witch-trials')).json()) as { collection: { sketches: unknown[] } };
  assert(productionRead.collection.sketches.length === 0, 'a local-only asset is not public outside the development preview');

  process.env.NODE_ENV = 'development';
  process.env.DEV_VIDEO_STUDIO = 'true';
  const publicSalem = (await (await call('/api/events/salem-witch-trials')).json()) as {
    collection: { sketches: { code: string; videoUrl: string; patterns: { name: string; href: string | null; status: string | null }[] }[] };
  };
  assert(publicSalem.collection.sketches.length === 1 && publicSalem.collection.sketches[0].code === 'SALEM-01', 'exactly the published sketch is public');

  // The pattern page is readable while its record is a draft, so the label links
  // to it and carries its real status; the publication flag is unchanged.
  const publicPattern = publicSalem.collection.sketches[0].patterns[0];
  assert(publicPattern?.name === 'White Knight', 'the pattern is named in public');
  assert(
    typeof publicPattern?.href === 'string' && publicPattern.href.includes('pattern=the-white-knight'),
    'a draft-but-readable pattern is linked, not suppressed',
  );
  assert(publicPattern?.status === 'draft', 'the link carries the record’s status rather than pretending it is published');

  // The deep link the reader's own pattern state reads: query parameter first,
  // tab hash second. A `pattern` inside the hash opens nothing.
  const deepLink = patternDeepLink('the-cynic');
  assert(deepLink === '/?pattern=the-cynic#/patternDynamics', `pattern deep link shape (got ${deepLink})`);
  const parsed = new URL(`http://local${deepLink}`);
  assert(parsed.searchParams.get('pattern') === 'the-cynic' && parsed.hash === '#/patternDynamics', 'the slug is in the query string, the tab in the hash');

  const publicText = JSON.stringify(publicSalem);
  for (const leak of ['task_', 'Prompt ', 'submission', 'sha256', 'unresolved', 'batch', 'reviewNote']) {
    assert(!publicText.includes(leak), `the public payload contains no "${leak}"`);
  }

  const index = (await (await call('/api/events')).json()) as { collections: { slug: string; count: number }[] };
  assert(index.collections.length === 1 && index.collections[0].count === 1, 'the events index lists one collection with one public sketch');

  delete process.env.DEV_VIDEO_STUDIO;
  delete process.env.NODE_ENV;

  // Unublish removes it, without deleting the take.
  assert(
    (await call('/api/studio/sketches/sk-salem-witch-trials-salem-01/publication', { method: 'POST', token: 'admin-token', body: JSON.stringify({ state: 'unpublished' }) })).status === 200,
    'the admin can unpublish',
  );
  const afterUnpublish = (await (await call('/api/events/salem-witch-trials')).json()) as { collection: { sketches: unknown[] } };
  assert(afterUnpublish.collection.sketches.length === 0, 'unpublishing removes the clip from the public page');
  const catalogAfter = (await (await call('/api/studio/catalog', { token: 'admin-token' })).json()) as { counts: { takes: number } };
  assert(catalogAfter.counts.takes === 49, 'the takes are still there after unpublishing');

  // 4b — folder scanning is a Studio action, and a preview writes nothing -----
  const scanRoot = join(dir, 'scan-root');
  mkdirSync(join(scanRoot, 'batch'), { recursive: true });
  writeFileSync(join(scanRoot, 'batch', 'batch_state.json'), JSON.stringify(stateRaw));
  writeFileSync(join(scanRoot, 'batch', 'completed_videos.txt'), exportText);
  process.env.VIDEO_SCAN_ROOTS = scanRoot;

  assert(
    (await call('/api/studio/folder/preview', { method: 'POST', body: JSON.stringify({ path: join(scanRoot, 'batch') }) })).status === 401,
    'an anonymous caller may not scan a folder',
  );
  assert(
    (await call('/api/studio/folder/preview', { method: 'POST', token: 'viewer-token', body: JSON.stringify({ path: join(scanRoot, 'batch') }) })).status === 403,
    'a viewer may not scan a folder',
  );
  const scanPreview = await call('/api/studio/folder/preview', {
    method: 'POST',
    token: 'admin-token',
    body: JSON.stringify({ path: join(scanRoot, 'batch') }),
  });
  assert(scanPreview.status === 200, 'the admin can preview a folder scan');
  const scanBody = (await scanPreview.json()) as { scan: { summary: { inputs: number; newSubmissions: number } } };
  assert(scanBody.scan.summary.inputs === 1, 'the scan found the input pair');
  const afterPreview = (await (await call('/api/studio/catalog', { token: 'admin-token' })).json()) as { counts: { localFiles: number } };
  assert(afterPreview.counts.localFiles === 0, 'a preview writes no file inventory');

  // Reviewing a downloaded file must not require uploading it — and a <video>
  // element cannot send a bearer token, so playback uses a signed URL.
  writeFileSync(join(scanRoot, 'batch', 'task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap.mp4'), 'local-media-bytes');
  const applied = await call('/api/studio/folder/apply', {
    method: 'POST',
    token: 'admin-token',
    body: JSON.stringify({ path: join(scanRoot, 'batch') }),
  });
  assert(applied.status === 200, 'the admin can import the scanned folder');
  const sketchDetail = (await (await call('/api/studio/sketches/sk-salem-witch-trials-salem-01', { token: 'admin-token' })).json()) as {
    sketch: { takes: { localFile: { mediaUrl?: string | null } | null }[] };
  };
  console.log('DEBUG files', JSON.stringify((sketchDetail as unknown as { localFiles: unknown }).localFiles));
  const mediaUrl = sketchDetail.sketch.takes[0]?.localFile?.mediaUrl ?? null;
  assert(typeof mediaUrl === 'string' && mediaUrl.includes('sig='), 'the detail response signs a playback URL for the local file');
  const playable = await fetch(`${base}${mediaUrl}`);
  assert(playable.status === 200 && playable.headers.get('content-type') === 'video/mp4', 'the signed URL plays without a bearer token');
  await playable.arrayBuffer();

  const forged = await fetch(`${base}${mediaUrl!.replace(/sig=[0-9a-f]+/, `sig=${'0'.repeat(64)}`)}`);
  assert(forged.status === 401, 'a forged signature does not play');
  const otherFile = await fetch(`${base}${mediaUrl!.replace(/local-files\/[^/]+/, 'local-files/some-other-file')}`);
  assert(otherFile.status === 401, 'a signature scoped to one file does not play another');
  const expired = await fetch(`${base}${mediaUrl!.replace(/expires=\d+/, 'expires=1')}`);
  assert(expired.status === 401, 'an expired signature does not play');
  assert(
    (await call('/api/studio/folder/preview', { method: 'POST', token: 'admin-token', body: JSON.stringify({ path: '/etc' }) })).status === 400,
    'a folder outside the configured roots is refused',
  );
  delete process.env.VIDEO_SCAN_ROOTS;

  // 5 — development session is not armed by default --------------------------
  assert((await call('/api/studio/catalog', { token: 'dev-owner' })).status === 401, 'the development owner token does nothing unless armed');
  assert((await call('/dev-media/deadbeef')).status === 404, 'the development media route 404s unless armed');

  process.env.NODE_ENV = 'development';
  process.env.DEV_VIDEO_STUDIO = 'true';
  const devSession = await call('/api/studio/catalog', { token: 'dev-owner' });
  assert(devSession.status === 200, 'the development owner session works in development when explicitly armed');
  assert((await call('/api/studio/catalog', { token: 'dev-viewer' })).status === 200, 'the development viewer session can read');
  assert(
    (await call('/api/studio/collections/col-salem-witch-trials/publication', { method: 'POST', token: 'dev-viewer', body: JSON.stringify({ state: 'published' }) })).status === 403,
    'the development viewer session still cannot publish',
  );
  process.env.NODE_ENV = 'production';
  assert((await call('/api/studio/catalog', { token: 'dev-owner' })).status === 401, 'the development session refuses to arm in production serving mode');
} finally {
  server.close();
  setVideoTokenVerifier(null);
  setVideoStore(undefined);
  delete process.env.VIDEO_CATALOG_FILE;
  delete process.env.NODE_ENV;
  delete process.env.DEV_VIDEO_STUDIO;
  rmSync(dir, { recursive: true, force: true });
}

console.log(failed === 0 ? '\nvideo authorization: all checks passed' : `\nvideo authorization: ${failed} check(s) failed`);
if (failed > 0) process.exit(1);
