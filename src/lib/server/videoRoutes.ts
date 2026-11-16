// Video catalog HTTP surface.
//
//   /api/events/*          public, read-only, published rows only
//   /api/studio/*          bearer token + role + capability on every request
//   /dev-media/:token      development-only playback of a registered local file
//
// The public router and the Studio router are constructed separately so a
// mistake in one cannot widen the other. The public projection is built by
// `publicCollection`, which has no field for a task id, submission number,
// prompt, review note or asset key.
//
// `express.json` already ran with the general limit; the Studio import needs a
// larger one (a batch export is tens of kilobytes), so the import routes mount
// their own parser with an explicit limit.

import express from 'express';
import { existsSync, createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { basename, join, resolve, sep } from 'node:path';
import { getPatternBySlug } from '../patterns/catalog';
import {
  applyFolderPlan,
  applyImportPlan,
  applyMutation,
  buildFolderPlan,
  buildImportPlan,
  CatalogError,
  EVENTS_SERIES_ID,
  HANDBOOK_SERIES_ID,
  publicCollection,
  publicCollections,
  sketchView,
  takesForSketch,
  type CatalogMutation,
} from '../video/catalog';
import type { AppRole, VideoCatalogState } from '../video/types';
import { AuthorizedError, assertCapability, developmentStudioArmed, resolveVideoActor, type VideoCapability } from './videoAuth';
import { getVideoStore } from './videoStore';
import { ScanError, scanFolder } from './videoScan';

const NO_STORE = { 'Cache-Control': 'no-store' } as const;

// Local playback URLs. A <video> element cannot send an Authorization header,
// and putting the bearer token in a query string would leak it into logs and
// history. Instead the Studio detail response carries a short-lived signature
// for that one inventory file, bound to its id and an expiry. The key is
// per-process: a restart invalidates every issued URL, and none of this is a
// production credential. Local files are a development-only storage option in
// the first place.
const LOCAL_MEDIA_KEY = randomBytes(32);
const LOCAL_MEDIA_TTL_MS = 2 * 60 * 60 * 1000;

function localMediaSignature(fileId: string, expires: number): string {
  return createHmac('sha256', LOCAL_MEDIA_KEY).update(`${fileId}:${expires}`).digest('hex');
}

function localMediaUrl(fileId: string): string {
  const expires = Date.now() + LOCAL_MEDIA_TTL_MS;
  return `/api/studio/local-files/${encodeURIComponent(fileId)}/media?expires=${expires}&sig=${localMediaSignature(fileId, expires)}`;
}

function validLocalMediaSignature(fileId: string, expires: number, signature: string): boolean {
  if (!Number.isFinite(expires) || expires < Date.now() || signature.length !== 64) return false;
  const expected = Buffer.from(localMediaSignature(fileId, expires), 'hex');
  const supplied = Buffer.from(signature, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

/**
 * The app has no router: the pattern is a query parameter and the tab is the
 * hash, in that order (`/?pattern=the-cynic#/patternDynamics`). Pattern state is
 * read from `location.search`, so putting `pattern` inside the hash opens
 * nothing — this shape is what the reader's own deep links use.
 */
export function patternDeepLink(slug: string): string {
  return `/?pattern=${encodeURIComponent(slug)}#/patternDynamics`;
}

/**
 * The pattern page is readable for every canonical record: drafts render with
 * the app's own draft banner. The link therefore exists whenever a record does,
 * and carries the record's real lifecycle status so the label can say what the
 * reader is about to open. A missing record stays an unlinked label.
 */
function patternLink(patternId: string): { href: string; status: string } | null {
  const pattern = getPatternBySlug(patternId);
  if (!pattern) return null;
  return { href: patternDeepLink(pattern.slug), status: pattern.status };
}

function sendError(res: express.Response, status: number, error: string) {
  res.status(status).set(NO_STORE).json({ error });
}

const asString = (value: unknown, field: string, max = 20_000): string => {
  if (typeof value !== 'string' || value.trim().length === 0) throw new CatalogError(`${field} is required`, 400);
  if (value.length > max) throw new CatalogError(`${field} is too long`, 400);
  return value;
};

const optionalString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 ? value : null;

const asNumber = (value: unknown, field: string): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new CatalogError(`${field} must be a number`, 400);
  return value;
};

const asNullableNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------

export function createEventsRouter(): express.Router {
  const router = express.Router();

  router.get('/api/events', async (_req, res) => {
    const store = getVideoStore();
    if (!store) return res.status(200).set(NO_STORE).json({ collections: [] });
    const state = await store.read();
    // Local fixture files are a development preview; a production server only
    // advertises hosted objects.
    res.status(200).set(NO_STORE).json({
      collections: publicCollections(state, patternLink, { allowLocalAssets: developmentStudioArmed() }),
    });
  });

  router.get('/api/events/:slug', async (req, res) => {
    const store = getVideoStore();
    if (!store) return sendError(res, 404, 'not found');
    const state = await store.read();
    const collection = publicCollection(state, req.params.slug, patternLink, { allowLocalAssets: developmentStudioArmed() });
    if (!collection) return sendError(res, 404, 'not found');
    res.status(200).set(NO_STORE).json({ collection });
  });

  return router;
}

// ---------------------------------------------------------------------------
// Studio
// ---------------------------------------------------------------------------

type StudioHandler = (
  req: express.Request,
  res: express.Response,
  ctx: { actorId: string; role: AppRole; state: VideoCatalogState },
) => Promise<void> | void;

function studioRoute(router: express.Router, capability: VideoCapability, method: 'get' | 'post' | 'patch', path: string, handler: StudioHandler) {
  router[method](path, async (req, res) => {
    const store = getVideoStore();
    if (!store) return sendError(res, 503, 'the video catalog is not configured on this server');
    try {
      const state = await store.read();
      const resolved = await resolveVideoActor(req, state);
      if (!resolved.actor) return sendError(res, resolved.status, resolved.reason);
      assertCapability(resolved.actor, capability);
      await handler(req, res, { actorId: resolved.actor.userId, role: resolved.actor.role, state });
    } catch (error) {
      if (error instanceof AuthorizedError) return sendError(res, error.status, error.message);
      if (error instanceof CatalogError) return sendError(res, error.status, error.message);
      console.error('[studio] request failed', error);
      return sendError(res, 500, 'the request could not be completed');
    }
  });
}

function collectionSummary(state: VideoCatalogState) {
  return state.collections.map((collection) => {
    const sketches = state.sketches.filter((sketch) => sketch.collectionId === collection.id);
    const views = sketches.map((sketch) => sketchView(state, sketch));
    return {
      id: collection.id,
      slug: collection.slug,
      title: collection.title,
      subtitle: collection.subtitle,
      eventYear: collection.eventYear,
      kind: collection.kind ?? 'event',
      confirmedAt: collection.confirmedAt ?? null,
      sourceLabel: collection.sourceLabel ?? null,
      state: collection.state,
      publishedAt: collection.publishedAt,
      sketchCount: sketches.length,
      publishedCount: views.filter((view) => view.publication === 'published').length,
      playableCount: views.filter((view) => view.availability === 'playable').length,
      unresolvedCount: views.filter((view) => !view.assignmentResolved || view.patterns.some((pattern) => pattern.state !== 'confirmed')).length,
    };
  });
}

export function createStudioRouter(): express.Router {
  const router = express.Router();
  router.use('/api/studio', (_req, res, next) => {
    res.set(NO_STORE);
    next();
  });

  // Who am I — the Studio needs to know whether to render or to say "no role".
  router.get('/api/studio/session', async (req, res) => {
    const store = getVideoStore();
    if (!store) return sendError(res, 503, 'the video catalog is not configured on this server');
    const state = await store.read();
    const resolved = await resolveVideoActor(req, state);
    if (!resolved.actor) return sendError(res, resolved.status, resolved.reason);
    res.status(200).set(NO_STORE).json({
      actor: { userId: resolved.actor.userId, role: resolved.actor.role, source: resolved.actor.source },
      developmentSession: developmentStudioArmed(),
    });
  });

  studioRoute(router, 'read', 'get', '/api/studio/catalog', async (_req, res, { state }) => {
    res.json({
      collections: collectionSummary(state),
      imports: state.importBatches.slice().reverse(),
      rows: state.importRows.filter((row) => row.state !== 'matched' && row.state !== 'skipped').slice(-60),
      counts: {
        sketches: state.sketches.length,
        takes: state.takes.length,
        assets: state.assets.length,
        publishedSketches: state.publications.filter((row) => row.subjectType === 'sketch' && row.state === 'published').length,
        unresolvedAssignments: state.submissionSketches.filter((link) => link.assignmentState === 'unresolved').length,
        unresolvedLabels: state.sketchPatterns.filter((pattern) => pattern.matchState !== 'confirmed').length,
        localFiles: (state.localFiles ?? []).length,
        localFilesUnmatched: (state.localFiles ?? []).filter(
          (file) => file.matchState === 'unmatched' || file.matchState === 'unmodelled' || file.matchState === 'ambiguous',
        ).length,
        localFilesManual: (state.localFiles ?? []).filter((file) => file.matchState === 'manual').length,
        localFilesRegistered: (state.localFiles ?? []).filter((file) => file.assetId !== null).length,
      },
      scans: (state.scans ?? []).slice(-5).reverse().map((scan) => ({
        id: scan.id,
        root: scan.root,
        rootName: scan.rootName,
        scannedAt: scan.scannedAt,
        filesTotal: scan.filesTotal,
        filesHashed: scan.filesHashed,
        truncated: scan.truncated,
      })),
    });
  });

  studioRoute(router, 'read', 'get', '/api/studio/collections/:slug', async (req, res, { state }) => {
    const collection = state.collections.find((entry) => entry.slug === req.params.slug);
    if (!collection) throw new CatalogError('unknown collection', 404);
    const sketches = state.sketches
      .filter((sketch) => sketch.collectionId === collection.id)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((sketch) => sketchView(state, sketch));
    res.json({
      collection: {
        id: collection.id,
        slug: collection.slug,
        title: collection.title,
        subtitle: collection.subtitle,
        eventYear: collection.eventYear,
        kind: collection.kind ?? 'event',
        confirmedAt: collection.confirmedAt ?? null,
        sourceLabel: collection.sourceLabel ?? null,
        state: collection.state,
      },
      sketches,
    });
  });

  studioRoute(router, 'read', 'get', '/api/studio/sketches/:id', async (req, res, { state }) => {
    const sketch = state.sketches.find((entry) => entry.id === req.params.id);
    if (!sketch) throw new CatalogError('unknown sketch', 404);
    const view = sketchView(state, sketch);
    const links = state.submissionSketches.filter((link) => link.sketchId === sketch.id);
    const submissions = links.map((link) => {
      const submission = state.submissions.find((entry) => entry.id === link.submissionId);
      const prompt = state.prompts.find((entry) => entry.id === submission?.promptRevisionId) ?? null;
      return {
        id: submission?.id ?? null,
        number: submission?.number ?? null,
        state: submission?.state ?? 'unknown',
        taskId: submission?.taskId ?? null,
        relation: link.relation,
        assignmentState: link.assignmentState,
        note: link.note,
        sourceUrl: submission?.sourceUrl ?? null,
        promptBody: prompt?.body ?? null,
        // Every sketch this one submission was linked to, so the reviewer can
        // name the render's real subject instead of guessing from text order.
        assignmentHistory: (state.assignmentDecisions ?? [])        
          .filter((decision) => decision.submissionId === link.submissionId)
          .map((decision) => ({
            depictsCode: state.sketches.find((entry) => entry.id === decision.depictsSketchId)?.code ?? decision.depictsSketchId,
            note: decision.note,
            decidedAt: decision.decidedAt,
          })),
        linkedSketches: state.submissionSketches
          .filter((sibling) => sibling.submissionId === link.submissionId)
          .map((sibling) => ({
            id: sibling.sketchId,
            code: state.sketches.find((entry) => entry.id === sibling.sketchId)?.code ?? sibling.sketchId,
            assignmentState: sibling.assignmentState,
          })),
      };
    });
    const localFiles = (state.localFiles ?? []).filter(
      (file) =>
        file.sketchCodes.includes(sketch.code) ||
        submissions.some((submission) => submission.id !== null && submission.id === file.submissionId),
    );
    // The browser can play these without an upload and without a bearer token in
    // the URL; the signature covers this file id and an expiry.
    const takes = view.takes.map((take) =>
      take.localFile ? { ...take, localFile: { ...take.localFile, mediaUrl: localMediaUrl(take.localFile.id) } } : take,
    );
    res.json({ sketch: { ...view, takes }, submissions, localFiles });
  });

  router.post(
    '/api/studio/import/preview',
    express.json({ limit: '2mb', type: ['application/json', 'application/*+json'] }),
    async (req, res) => {
      const store = getVideoStore();
      if (!store) return sendError(res, 503, 'the video catalog is not configured on this server');
      try {
        const state = await store.read();
        const resolved = await resolveVideoActor(req, state);
        if (!resolved.actor) return sendError(res, resolved.status, resolved.reason);
        assertCapability(resolved.actor, 'import');
        const plan = buildImportPlan(readImportBody(req.body), state);
        res.json({
          plan: {
            label: plan.label,
            sourceName: plan.sourceName,
            summary: plan.summary,
            conflicts: plan.conflicts,
            submissions: plan.submissions.map((submission) => ({
              number: submission.number,
              taskId: submission.taskId,
              state: submission.state,
              sketches: submission.sketches,
              conflict: submission.conflict,
              conflictNote: submission.conflictNote,
            })),
            rows: plan.rows.filter((row) => row.state !== 'skipped'),
            skipped: plan.rows.filter((row) => row.state === 'skipped').length,
          },
        });
      } catch (error) {
        if (error instanceof AuthorizedError) return sendError(res, error.status, error.message);
        if (error instanceof CatalogError) return sendError(res, error.status, error.message);
        console.error('[studio] import preview failed', error);
        return sendError(res, 500, 'the import could not be planned');
      }
    },
  );

  router.post(
    '/api/studio/import/apply',
    express.json({ limit: '2mb', type: ['application/json', 'application/*+json'] }),
    async (req, res) => {
      const store = getVideoStore();
      if (!store) return sendError(res, 503, 'the video catalog is not configured on this server');
      try {
        const state = await store.read();
        const resolved = await resolveVideoActor(req, state);
        if (!resolved.actor) return sendError(res, resolved.status, resolved.reason);
        assertCapability(resolved.actor, 'import');
        const body = readImportBody(req.body);
        const outcome = await store.update((current) => {
          // Plan against the same document we write to, inside the serialized
          // update: two concurrent imports cannot both create the same rows.
          const plan = buildImportPlan(body, current);
          const applied = applyImportPlan(current, plan, resolved.actor!.userId);
          return { state: applied.state, value: applied.result };
        });
        res.json({
          reused: outcome.reused,
          created: outcome.created,
          updated: outcome.updated,
          summary: outcome.plan.summary,
          conflicts: outcome.plan.conflicts.length,
        });
      } catch (error) {
        if (error instanceof AuthorizedError) return sendError(res, error.status, error.message);
        if (error instanceof CatalogError) return sendError(res, error.status, error.message);
        console.error('[studio] import apply failed', error);
        return sendError(res, 500, 'the import could not be applied');
      }
    },
  );

  // Folder scans --------------------------------------------------------------
  //
  // The operator names a folder inside an allowed root. The scan reads its
  // state/export files and inventories the MP4s; it writes nothing until the
  // operator applies, and applying still copies no bytes.
  const folderBody = (body: unknown) => {
    const value = (body ?? {}) as Record<string, unknown>;
    return {
      path: asString(value.path, 'path', 1000),
      depth: asNullableNumber(value.depth) ?? undefined,
    };
  };

  const folderResponse = (folder: ReturnType<typeof buildFolderPlan>) => ({
    root: folder.scan.root,
    rootName: folder.scan.rootName,
    depth: folder.scan.depth,
    scannedAt: folder.scan.scannedAt,
    dirsVisited: folder.scan.dirsVisited,
    skippedDirs: folder.scan.skippedDirs,
    summary: folder.summary,
    collections: folder.collections,
    inputs: folder.inputs.map(({ input, plan }) => ({
      label: input.label,
      dir: input.dir.slice(folder.scan.root.length + 1) || '.',
      stateFile: input.stateFile,
      exportFile: input.exportFile,
      promptsFile: input.promptsFile,
      stateFrom: input.stateFrom,
      exportFrom: input.exportFrom,
      problems: input.problems,
      eventBlocks: plan.summary.eventBlocks,
      handbookBlocks: plan.summary.handbookBlocks,
      chapterBlocks: plan.summary.chapterBlocks,
      exportBlocks: plan.summary.exportBlocks,
      stateSlots: plan.summary.stateSlots,
      sketches: plan.summary.sketches,
      sketchesToCreate: plan.summary.sketchesToCreate,
      submissionsToCreate: plan.summary.submissionsToCreate,
      alreadyImported: plan.summary.alreadyImportedSource,
      skippedBlocks: plan.summary.skippedBlocks,
      conflicts: plan.conflicts.map((conflict) => ({
        kind: conflict.kind,
        submissionNumber: conflict.submissionNumber,
        message: conflict.message,
        sketchCodes: conflict.sketchCodes,
      })),
    })),
    files: folder.files.slice(0, 400).map((file) => ({
      id: file.id,
      relPath: file.relPath,
      name: file.name,
      bytes: file.bytes,
      sha256: file.sha256,
      modifiedAt: file.modifiedAt,
      matchState: file.matchState,
      note: file.note,
      submissionId: file.submissionId,
      sketchCodes: file.sketchCodes,
      tag: file.tag,
      kind: file.tagKind,
      chapterKey: file.chapterKey,
      candidates: file.candidates,
      // A <video> element cannot send the bearer token, so the preview gets the
      // same short-lived signature the sketch detail uses. Nothing is copied.
      mediaUrl: localMediaUrl(file.id),
      duplicateOf: file.duplicateOf,
    })),
    filesTruncated: folder.files.length > 400,
  });

  router.post(
    '/api/studio/folder/preview',
    express.json({ limit: '256kb' }),
    async (req, res) => {
      const store = getVideoStore();
      if (!store) return sendError(res, 503, 'the video catalog is not configured on this server');
      try {
        const state = await store.read();
        const resolved = await resolveVideoActor(req, state);
        if (!resolved.actor) return sendError(res, resolved.status, resolved.reason);
        assertCapability(resolved.actor, 'import');
        const body = folderBody(req.body);
        const scan = await scanFolder({ path: body.path, depth: body.depth });
        res.json({ scan: folderResponse(buildFolderPlan(scan, state)) });
      } catch (error) {
        if (error instanceof AuthorizedError) return sendError(res, error.status, error.message);
        if (error instanceof ScanError) return sendError(res, error.status, error.message);
        if (error instanceof CatalogError) return sendError(res, error.status, error.message);
        console.error('[studio] folder preview failed', error);
        return sendError(res, 500, 'the folder could not be scanned');
      }
    },
  );

  router.post(
    '/api/studio/folder/apply',
    express.json({ limit: '256kb' }),
    async (req, res) => {
      const store = getVideoStore();
      if (!store) return sendError(res, 503, 'the video catalog is not configured on this server');
      try {
        const state = await store.read();
        const resolved = await resolveVideoActor(req, state);
        if (!resolved.actor) return sendError(res, resolved.status, resolved.reason);
        assertCapability(resolved.actor, 'import');
        const body = folderBody(req.body);
        const scan = await scanFolder({ path: body.path, depth: body.depth });
        const outcome = await store.update((current) => {
          // Re-plan against the document being written, inside the serialized
          // update, so two concurrent scans cannot both create the same rows.
          const applied = applyFolderPlan(current, buildFolderPlan(scan, current), resolved.actor!.userId);
          return { state: applied.state, value: applied.result };
        });
        res.json({
          scan: folderResponse(outcome.plan),
          created: outcome.created,
          updated: outcome.updated,
          reusedInputs: outcome.reusedInputs,
          newFiles: outcome.newFiles,
          seenFiles: outcome.seenFiles,
          scanId: outcome.scan.id,
        });
      } catch (error) {
        if (error instanceof AuthorizedError) return sendError(res, error.status, error.message);
        if (error instanceof ScanError) return sendError(res, error.status, error.message);
        if (error instanceof CatalogError) return sendError(res, error.status, error.message);
        console.error('[studio] folder apply failed', error);
        return sendError(res, 500, 'the folder could not be imported');
      }
    },
  );

  // Confirming a discovered collection ---------------------------------------
  //
  // An import proposes a collection: its title is the parser's best reading of
  // the archive's own words, its kind is inferred from the code shape, and it
  // is a private draft. This records the human's decision — the title, the
  // event/handbook split — without ever publishing it.
  router.post('/api/studio/collections/:id/confirm', express.json({ limit: '16kb' }), async (req, res) => {
    const store = getVideoStore();
    if (!store) return sendError(res, 503, 'the video catalog is not configured on this server');
    try {
      const state = await store.read();
      const resolved = await resolveVideoActor(req, state);
      if (!resolved.actor) return sendError(res, resolved.status, resolved.reason);
      assertCapability(resolved.actor, 'review');
      const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 160) : undefined;
      const kind = req.body?.kind === 'handbook' || req.body?.kind === 'event' ? req.body.kind : undefined;
      if (title !== undefined && title.length === 0) throw new CatalogError('a collection needs a title', 400);
      await store.update((current) => {
        const next = JSON.parse(JSON.stringify(current)) as VideoCatalogState;
        const collection = next.collections.find((entry) => entry.id === req.params.id || entry.slug === req.params.id);
        if (!collection) throw new CatalogError('unknown collection', 404);
        if (title) collection.title = title;
        if (kind) {
          collection.kind = kind;
          collection.seriesId = kind === 'handbook' ? HANDBOOK_SERIES_ID : EVENTS_SERIES_ID;
        }
        collection.confirmedAt = new Date().toISOString();
        collection.confirmedBy = resolved.actor!.userId;
        return { state: next, value: null };
      });
      res.json({ ok: true });
    } catch (error) {
      if (error instanceof AuthorizedError) return sendError(res, error.status, error.message);
      if (error instanceof CatalogError) return sendError(res, error.status, error.message);
      console.error('[studio] collection confirm failed', error);
      return sendError(res, 500, 'the collection could not be confirmed');
    }
  });

  // Attaching an unresolved file ---------------------------------------------
  //
  // The fallback when the evidence is silent. It records a human decision (and
  // a rescan will not overwrite it), links the file to one submission, and
  // copies nothing: playback still comes from where the file already sits.
  router.post('/api/studio/local-files/:id/attach', express.json({ limit: '16kb' }), async (req, res) => {
    const store = getVideoStore();
    if (!store) return sendError(res, 503, 'the video catalog is not configured on this server');
    try {
      const state = await store.read();
      const resolved = await resolveVideoActor(req, state);
      if (!resolved.actor) return sendError(res, resolved.status, resolved.reason);
      assertCapability(resolved.actor, 'review');
      const targetSubmissionId = asString(req.body?.submissionId, 'submissionId', 200);
      await store.update((current) => {
        const next = JSON.parse(JSON.stringify(current)) as VideoCatalogState;
        const file = (next.localFiles ?? []).find((entry) => entry.id === req.params.id);
        if (!file) throw new CatalogError('no such file', 404);
        const submission = next.submissions.find((entry) => entry.id === targetSubmissionId);
        if (!submission) throw new CatalogError('unknown submission', 404);
        const links = next.submissionSketches.filter((link) => link.submissionId === submission.id);
        if (links.length === 0) throw new CatalogError('that prompt is not linked to a sketch', 400);
        file.submissionId = submission.id;
        file.sketchCodes = links
          .map((link) => next.sketches.find((sketch) => sketch.id === link.sketchId)?.code)
          .filter((code): code is string => Boolean(code));
        file.matchState = 'manual';
        file.note = `attached by hand to prompt #${submission.number}`;
        file.candidates = [];
        return { state: next, value: null };
      });
      res.json({ ok: true });
    } catch (error) {
      if (error instanceof AuthorizedError) return sendError(res, error.status, error.message);
      if (error instanceof CatalogError) return sendError(res, error.status, error.message);
      console.error('[studio] local file attach failed', error);
      return sendError(res, 500, 'the file could not be attached');
    }
  });

  // A scanned file can be played and reviewed exactly where it lives. Nothing
  // is copied, and the route is Studio-authorized: a public reader never sees
  // a local path.
  router.get('/api/studio/local-files/:id/media', async (req, res) => {
    const store = getVideoStore();
    if (!store) return sendError(res, 503, 'the video catalog is not configured on this server');
    const state = await store.read();
    // Two ways in: a bearer token (curl, tests) or the signed URL the Studio
    // hands to its <video> element. The signature is scoped to this file id and
    // expires; either way the caller may only read.
    const signedRequest = validLocalMediaSignature(
      req.params.id,
      Number(req.query.expires ?? 0),
      String(req.query.sig ?? ''),
    );
    if (!signedRequest) {
      const resolved = await resolveVideoActor(req, state);
      if (!resolved.actor) return sendError(res, resolved.status, resolved.reason);
      assertCapability(resolved.actor, 'read');
    }
    const file = (state.localFiles ?? []).find((entry) => entry.id === req.params.id);
    if (!file) return sendError(res, 404, 'no such file');
    const scan = (state.scans ?? []).find((entry) => entry.id === file.scanId);
    if (!scan) return sendError(res, 404, 'the scan that found this file is no longer on record');
    const path = resolve(scan.root, file.relPath);
    if (!path.startsWith(`${scan.root}${sep}`) || !existsSync(path)) return sendError(res, 404, 'the file is no longer there');
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Cache-Control', 'private, max-age=30');
    res.sendFile(path, { acceptRanges: true, cacheControl: false });
  });

  // Mutations -----------------------------------------------------------------
  const mutationRoute = (
    method: 'post' | 'patch',
    path: string,
    capability: VideoCapability,
    build: (req: express.Request, actorId: string) => CatalogMutation,
  ) => {
    router[method](path, async (req, res) => {
      const store = getVideoStore();
      if (!store) return sendError(res, 503, 'the video catalog is not configured on this server');
      try {
        const state = await store.read();
        const resolved = await resolveVideoActor(req, state);
        if (!resolved.actor) return sendError(res, resolved.status, resolved.reason);
        assertCapability(resolved.actor, capability);
        const actorId = resolved.actor.userId;
        await store.update((current) => {
          const next = applyMutation(current, build(req, actorId));
          return { state: next, value: null };
        });
        res.json({ ok: true });
      } catch (error) {
        if (error instanceof AuthorizedError) return sendError(res, error.status, error.message);
        if (error instanceof CatalogError) return sendError(res, error.status, error.message);
        console.error('[studio] mutation failed', error);
        return sendError(res, 500, 'the change could not be saved');
      }
    });
  };

  mutationRoute('post', '/api/studio/sketches/:id/review', 'review', (req, actorId) => ({
    kind: 'review',
    sketchId: req.params.id,
    takeId: optionalString(req.body?.takeId),
    decision: ['unreviewed', 'approved', 'rejected', 'needs-changes'].includes(req.body?.decision) ? req.body.decision : 'unreviewed',
    note: optionalString(req.body?.note),
    actorId,
    now: new Date().toISOString(),
  }));

  mutationRoute('post', '/api/studio/sketches/:id/select', 'select', (req, actorId) => ({
    kind: 'select',
    sketchId: req.params.id,
    takeId: asString(req.body?.takeId, 'takeId', 200),
    reason: optionalString(req.body?.reason),
    actorId,
    now: new Date().toISOString(),
  }));

  mutationRoute('post', '/api/studio/sketches/:id/publication', 'publish', (req, actorId) => {
    const state = req.body?.state;
    if (state !== 'published' && state !== 'unpublished') throw new CatalogError('state must be published or unpublished', 400);
    return { kind: 'publish', subjectType: 'sketch', subjectId: req.params.id, state, actorId, now: new Date().toISOString() };
  });

  mutationRoute('post', '/api/studio/collections/:id/publication', 'publish', (req, actorId) => {
    const state = req.body?.state;
    if (state !== 'published' && state !== 'unpublished') throw new CatalogError('state must be published or unpublished', 400);
    return { kind: 'publish', subjectType: 'collection', subjectId: req.params.id, state, actorId, now: new Date().toISOString() };
  });

  mutationRoute('patch', '/api/studio/sketches/:id', 'review', (req, actorId) => ({
    kind: 'correct',
    sketchId: req.params.id,
    ...(typeof req.body?.title === 'string' ? { title: req.body.title.slice(0, 160) } : {}),
    ...(req.body?.premise !== undefined ? { premise: optionalString(req.body.premise) } : {}),
    ...(req.body?.explanation !== undefined ? { explanation: optionalString(req.body.explanation) } : {}),
    ...(req.body?.needsReviewNote !== undefined ? { needsReviewNote: optionalString(req.body.needsReviewNote) } : {}),
    actorId,
    now: new Date().toISOString(),
  }));

  mutationRoute('post', '/api/studio/sketches/:id/patterns', 'review', (req, actorId) => ({
    kind: 'pattern',
    sketchId: req.params.id,
    label: asString(req.body?.label, 'label', 120),
    patternId: optionalString(req.body?.patternId),
    actorId,
    now: new Date().toISOString(),
  }));

  mutationRoute('post', '/api/studio/sketches/:id/characters', 'review', (req, actorId) => {
    const mascotState = ['requested', 'depicted-unconfirmed', 'visually-confirmed'].includes(req.body?.mascotState)
      ? req.body.mascotState
      : 'requested';
    const role = ['protagonist', 'antagonist', 'bystander'].includes(req.body?.role) ? req.body.role : 'protagonist';
    return {
      kind: 'character',
      sketchId: req.params.id,
      characterId: optionalString(req.body?.characterId),
      label: asString(req.body?.label, 'label', 160),
      role,
      depictedBehavior: optionalString(req.body?.depictedBehavior),
      mascotState,
      note: optionalString(req.body?.note),
      actorId,
      now: new Date().toISOString(),
    };
  });

  mutationRoute('post', '/api/studio/characters/:rowId/confirm', 'review', (req, actorId) => ({
    kind: 'confirm-character',
    characterRowId: req.params.rowId,
    actorId,
    now: new Date().toISOString(),
  }));

  // A submission whose prompt covered several sketches stays unresolved until a
  // human names the one it depicts. The note is required, and the decision is
  // recorded on every link rather than deleting the siblings.
  mutationRoute('post', '/api/studio/submissions/:id/assignment', 'review', (req, actorId) => ({
    kind: 'assign',
    submissionId: req.params.id,
    depictsSketchId: asString(req.body?.depictsSketchId, 'depictsSketchId', 200),
    note: optionalString(req.body?.note),
    actorId,
    now: new Date().toISOString(),
  }));

  // Asset registration --------------------------------------------------------
  //
  // Bytes never pass through this server. The operator uploads with the existing
  // CLI (rclone) and registers the object here; the server then HEADs the public
  // URL and records what the object actually is. A development fixture is the
  // same flow against a local file, and both are stored with a token that is not
  // derived from the task id.
  router.post('/api/studio/takes/:id/asset', async (req, res) => {
    const store = getVideoStore();
    if (!store) return sendError(res, 503, 'the video catalog is not configured on this server');
    try {
      const state = await store.read();
      const resolved = await resolveVideoActor(req, state);
      if (!resolved.actor) return sendError(res, resolved.status, resolved.reason);
      assertCapability(resolved.actor, 'register');

      const storage = req.body?.storage === 'local-fixture' ? 'local-fixture' : 'r2';
      const takeIdValue = req.params.id;
      if (!state.takes.some((take) => take.id === takeIdValue)) throw new CatalogError('unknown take', 404);
      const probe = req.body?.probe ?? {};
      const width = asNullableNumber(probe.width);
      const height = asNullableNumber(probe.height);
      const durationSeconds = asNullableNumber(probe.duration);
      const now = new Date().toISOString();

      if (storage === 'r2') {
        const url = asString(req.body?.url, 'url', 500);
        if (!/^https:\/\//.test(url)) throw new CatalogError('a hosted asset URL must be https', 400);
        const head = await fetch(url, { method: 'HEAD' }).catch(() => null);
        if (!head || !head.ok) throw new CatalogError(`the object could not be verified at that URL (${head?.status ?? 'no response'})`, 400);
        const mime = head.headers.get('content-type') ?? 'application/octet-stream';
        if (!mime.startsWith('video/')) throw new CatalogError(`the object at that URL is ${mime}, not a video`, 400);
        const bytes = Number(head.headers.get('content-length') ?? '0') || null;
        const sha = optionalString(req.body?.sha256);
        await store.update((current) => ({
          state: applyMutation(current, {
            kind: 'register-asset',
            takeId: takeIdValue,
            actorId: resolved.actor!.userId,
            now,
            asset: {
              id: `asset-${takeIdValue}`,
              takeId: takeIdValue,
              kind: 'original',
              storage: 'r2',
              key: new URL(url).pathname.replace(/^\//, ''),
              url,
              sha256: sha,
              // HEAD answered, but nothing read the object's bytes: the digest (if
              // one was pasted in) stays a claim, and `verifiedAt` records the URL
              // check only.
              hashSource: sha ? 'supplied' : null,
              bytes,
              mime,
              width,
              height,
              durationSeconds,
              verifiedAt: now,
            },
          }),
          value: null,
        }));
        return res.json({
          ok: true,
          verified: { mime, bytes, storage, sha256Checked: false, hashSource: sha ? 'supplied' : null },
        });
      }

      if (!developmentStudioArmed()) throw new CatalogError('local fixtures are a development-only storage option', 400);

      // Preferred: a file the folder scan already inventoried. The bytes stay
      // exactly where they are; only a pointer and the measured facts are stored.
      const inventoryId = optionalString(req.body?.localFileId);
      let key: string;
      let path: string;
      if (inventoryId) {
        const file = (state.localFiles ?? []).find((entry) => entry.id === inventoryId);
        if (!file) throw new CatalogError('no such scanned file', 404);
        const scan = (state.scans ?? []).find((entry) => entry.id === file.scanId);
        if (!scan) throw new CatalogError('the scan that found this file is no longer on record', 409);
        path = resolve(scan.root, file.relPath);
        if (!path.startsWith(`${scan.root}${sep}`) || !existsSync(path)) {
          throw new CatalogError('the file has moved since the scan; rescan the folder', 409);
        }
        key = `scan:${scan.id}:${file.relPath}`;
      } else {
        const mediaDir = process.env.VIDEO_STUDIO_MEDIA_DIR || '';
        if (!mediaDir) throw new CatalogError('VIDEO_STUDIO_MEDIA_DIR is not set on this server', 503);
        const fileName = asString(req.body?.key, 'key', 240);
        if (basename(fileName) !== fileName) throw new CatalogError('key must be a bare file name', 400);
        path = join(mediaDir, fileName);
        if (!existsSync(path)) throw new CatalogError(`no file named ${fileName} in the media directory`, 400);
        key = fileName;
      }
      const info = await stat(path);
      const sha = await hashFile(path);
      const token = sha.slice(0, 16);
      await store.update((current) => ({
        state: applyMutation(current, {
          kind: 'register-asset',
          takeId: takeIdValue,
          actorId: resolved.actor!.userId,
          now,
          asset: {
            id: `asset-${takeIdValue}`,
            takeId: takeIdValue,
            kind: 'original',
            storage: 'local-fixture',
            key,
            url: `/dev-media/${token}`,
            sha256: sha,
            // Computed here, from the file this server is about to serve.
            hashSource: 'measured',
            bytes: info.size,
            mime: 'video/mp4',
            width,
            height,
            durationSeconds,
            verifiedAt: now,
          },
        }),
        value: null,
      }));
      return res.json({ ok: true, verified: { bytes: info.size, sha256: sha, storage, sha256Checked: true, hashSource: 'measured' } });
    } catch (error) {
      if (error instanceof AuthorizedError) return sendError(res, error.status, error.message);
      if (error instanceof CatalogError) return sendError(res, error.status, error.message);
      console.error('[studio] asset registration failed', error);
      return sendError(res, 500, 'the asset could not be registered');
    }
  });

  return router;
}

// ---------------------------------------------------------------------------
// Development media
// ---------------------------------------------------------------------------

async function hashFile(path: string): Promise<string> {
  return new Promise((resolvePromise, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(path);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolvePromise(hash.digest('hex')));
  });
}

/**
 * Serves a registered local fixture by its opaque sha token. Only rows already
 * in the catalog can be served, so the directory is not browsable, and the whole
 * route is absent outside a development session.
 */
export function createDevMediaRouter(): express.Router {
  const router = express.Router();

  router.get('/dev-media/:token', async (req, res) => {
    if (!developmentStudioArmed()) return res.status(404).end();
    const store = getVideoStore();
    if (!store) return res.status(404).end();
    const state = await store.read();
    const token = String(req.params.token);
    const asset = state.assets.find(
      (entry) => entry.storage === 'local-fixture' && entry.sha256 && entry.sha256.startsWith(token),
    );
    if (!asset) return res.status(404).end();

    let path: string;
    if (asset.key.startsWith('scan:')) {
      // A registered folder-scan file: the bytes stayed put, so resolve through
      // the scan's own root and refuse anything that escapes it.
      const [, scanId, ...rest] = asset.key.split(':');
      const scan = (state.scans ?? []).find((entry) => entry.id === scanId);
      const relative = rest.join(':');
      if (!scan || relative.length === 0) return res.status(404).end();
      path = resolve(scan.root, relative);
      if (!path.startsWith(`${scan.root}${sep}`)) return res.status(404).end();
    } else {
      const mediaDir = process.env.VIDEO_STUDIO_MEDIA_DIR || '';
      path = join(mediaDir, asset.key);
    }
    if (!existsSync(path)) return res.status(404).end();
    res.setHeader('Content-Type', asset.mime || 'video/mp4');
    res.setHeader('Cache-Control', 'private, max-age=60');
    res.sendFile(path, { acceptRanges: true, cacheControl: false });
  });

  return router;
}

function readImportBody(body: unknown) {
  const value = (body ?? {}) as Record<string, unknown>;
  const exportText = asString(value.exportText, 'exportText', 1_500_000);
  const label = typeof value.label === 'string' && value.label.trim().length > 0 ? value.label.trim().slice(0, 80) : 'archive';
  const sourceName = typeof value.sourceName === 'string' ? value.sourceName.slice(0, 300) : label;
  if (!value.stateRaw || typeof value.stateRaw !== 'object') throw new CatalogError('stateRaw must be the parsed batch_state.json object', 400);
  return { label, sourceName, exportText, stateRaw: value.stateRaw };
}

export { takesForSketch };
