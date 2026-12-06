// Collection review: evidence, confidence and the publish-ready queue.
//
// The importer guesses. This module says how well the guess is supported, in
// words a reviewer can check against the evidence itself:
//
//   * `named`  — the archive's own folder line uses words for this collection,
//                not just its code (`- THE LAST SUPPER`, not `FE`);
//   * `labels` — share of the collection's pattern labels that resolved to a
//                canonical record;
//   * `prompts`— share of sketches that have at least one prompt behind them;
//   * `mixed`  — more than one code prefix inside the collection, which is what
//                a wrongly grouped batch looks like;
//   * `kind`   — the event/handbook split was inferred from a chapter code.
//
// A tier is derived from those facts and nothing else. Nothing here watches a
// video, reads a filename or claims a match: a file with no evidence stays
// unmatched, and a collection with no words behind it stays `weak`.

import { sketchView } from './catalog';
import type { SeriesKind, VideoCatalogState, VideoCollection } from './types';

export type ConfidenceTier = 'confirmed' | 'strong' | 'probable' | 'weak';

export interface CollectionEvidence {
  sketchCount: number;
  submissionCount: number;
  takeCount: number;
  /** Scanned files that name a sketch in this collection (matched or proposed). */
  fileCount: number;
  registeredCount: number;
  sketchesWithFile: number;
  sketchesWithPrompt: number;
  /** Sketches whose every submission link has been decided by a human. */
  sketchesWithResolvedAssignment: number;
  /** Pattern links confirmed against a canonical record. */
  labelsConfirmed: number;
  labelsTotal: number;
  labelShare: number;
  /** The title is only the series token (`FE`, `NK`, `KSB`). */
  titleFromToken: boolean;
  /** The archive's own line uses these words. */
  namedInSource: boolean;
  /** The prompt text itself uses these words (a handbook's `Pattern:` line). */
  namedInPrompt: boolean;
  /** The event/handbook kind was inferred from a chapter code, not written down. */
  kindInferredFromCode: boolean;
  /** Distinct code prefixes, e.g. `['HOA', 'MEGACHURCH']`. */
  prefixes: string[];
  /** Another collection proposes the same title. */
  duplicateTitles: string[];
}

/** `FE`, `LSB`, `Avo`, `Perf` — a label that is a code or a truncation of one. */
const TOKEN = /^[A-Za-z0-9]{2,5}$/;

function codePrefix(code: string): string {
  return code.split(/[-_\s]/)[0]?.toUpperCase() ?? code.toUpperCase();
}

export function collectionEvidence(state: VideoCatalogState, collection: VideoCollection): CollectionEvidence {
  const sketches = state.sketches.filter((sketch) => sketch.collectionId === collection.id);
  const sketchIds = new Set(sketches.map((sketch) => sketch.id));
  const links = state.submissionSketches.filter((link) => sketchIds.has(link.sketchId));
  const submissionIds = new Set(links.map((link) => link.submissionId));
  const takes = state.takes.filter((take) => submissionIds.has(take.submissionId));
  const files = (state.localFiles ?? []).filter(
    (file) =>
      !file.duplicateOf &&
      (file.sketchCodes.some((code) => sketches.some((sketch) => sketch.code === code)) ||
        (file.submissionId !== null && submissionIds.has(file.submissionId))),
  );
  const codes = new Set(sketches.map((sketch) => sketch.code));
  const patterns = state.sketchPatterns.filter((pattern) => sketchIds.has(pattern.sketchId));
  const labelsConfirmed = patterns.filter((pattern) => pattern.matchState === 'confirmed').length;

  const words = (value: string) => value.toLowerCase().split(/[^a-z0-9']+/).filter(Boolean);
  // `The I’m Not Angry One` is named by `Pattern: I'm Not Angry`: the article
  // and the trailing `One` are the importer's polish, not different words.
  const titleWords = words(collection.title).filter(
    (word, index, all) => !(word === 'the' && index === 0) && !(word === 'one' && index === all.length - 1),
  );
  // Whole words only: `FE` is not named by a folder line that happens to
  // contain the letters in “folder”.
  const sourceLabel = collection.sourceLabel ?? '';
  const namedInSource =
    titleWords.length > 0 &&
    sourceLabel
      .split(/\r?\n/)
      .map((line) => new Set(words(line)))
      .some((lineWords) => titleWords.every((word) => lineWords.has(word)));
  // Handbook prompts carry their own `Pattern: The Avoider` line, which is just
  // as much written evidence as an event folder line.
  const promptBodies = new Set<string>();
  for (const link of links) {
    const submission = state.submissions.find((entry) => entry.id === link.submissionId);
    const prompt = submission?.promptRevisionId
      ? state.prompts.find((entry) => entry.id === submission.promptRevisionId)
      : undefined;
    if (prompt) promptBodies.add(prompt.body);
  }
  // The leading tag (`AVO-B01`, `[user-r01-v02]`) is the code again, not a name.
  // Matching it would make every truncated title look like written evidence.
  const withoutTag = (body: string) =>
    body
      .replace(/^\uFEFF?\[[^\]]*\]\s*/, '')
      // `AVO-B01\t…`, `FE-01 EDGE…`, `APP-B01A | …` — the reference, not a name.
      .replace(/^[A-Za-z][A-Za-z0-9_-]*-[A-Za-z0-9]+\s*[|\t]?\s*/, '');
  const namedInPrompt =
    titleWords.length > 0 &&
    [...promptBodies].some((body) => {
      const bodyWords = new Set(words(withoutTag(body)));
      return titleWords.every((word) => bodyWords.has(word));
    });
  const titleFromToken = TOKEN.test(collection.title.trim()) && !namedInSource && !namedInPrompt;

  return {
    sketchCount: sketches.length,
    submissionCount: submissionIds.size,
    takeCount: takes.length,
    fileCount: files.length,
    registeredCount: files.filter((file) => file.assetId !== null).length,
    sketchesWithFile: sketches.filter(
      (sketch) =>
        files.some((file) => file.sketchCodes.includes(sketch.code)) ||
        links.some((link) => link.sketchId === sketch.id && files.some((file) => file.submissionId === link.submissionId)),
    ).length,
    sketchesWithPrompt: new Set(links.map((link) => link.sketchId)).size,
    sketchesWithResolvedAssignment: sketches.filter((sketch) => {
      const own = links.filter((link) => link.sketchId === sketch.id);
      return own.length > 0 && own.every((link) => link.assignmentState !== 'unresolved');
    }).length,
    labelsConfirmed,
    labelsTotal: patterns.length,
    labelShare: patterns.length === 0 ? 0 : labelsConfirmed / patterns.length,
    titleFromToken,
    namedInSource,
    namedInPrompt,
    // Only a token title can make the kind look like a chapter-code inference;
    // a named handbook (`Pattern: User`) is not helped by the warning.
    kindInferredFromCode: titleFromToken && collection.kind === 'handbook',
    prefixes: [...new Set([...codes].map(codePrefix))].sort(),
    duplicateTitles: state.collections
      .filter(
        (other) =>
          other.id !== collection.id &&
          other.reviewState !== 'merged' &&
          other.title.trim().toLowerCase() === collection.title.trim().toLowerCase(),
      )
      .map((other) => other.title),
  };
}

export interface CollectionConfidence {
  tier: ConfidenceTier;
  /** One sentence a reviewer can check, in the order the facts matter. */
  reasons: string[];
}

export function collectionConfidence(
  collection: VideoCollection,
  evidence: CollectionEvidence,
): CollectionConfidence {
  if (collection.reviewState === 'confirmed') {
    return {
      tier: 'confirmed',
      reasons: [`confirmed by ${collection.confirmedBy ?? 'a reviewer'} on ${collection.confirmedAt?.slice(0, 10) ?? 'record'}`],
    };
  }

  const reasons: string[] = [];
  const promptShare = evidence.sketchCount === 0 ? 0 : evidence.sketchesWithPrompt / evidence.sketchCount;

  if (evidence.titleFromToken) reasons.push(`the title is only the series token “${collection.title}”`);
  else if (evidence.namedInSource) reasons.push('the archive line names this collection in words');
  else if (evidence.namedInPrompt) reasons.push('the prompt text names this collection in words');
  else reasons.push('the title is parsed, not written in the archive or the prompt');

  if (evidence.duplicateTitles.length > 0) reasons.push(`${evidence.duplicateTitles.length} other collection(s) propose the same title`);
  if (evidence.prefixes.length > 1) reasons.push(`${evidence.prefixes.length} code prefixes share this collection (${evidence.prefixes.join(', ')})`);
  if (evidence.kindInferredFromCode) reasons.push('event/handbook kind was inferred from a chapter code');
  if (promptShare < 1) reasons.push(`${Math.round((1 - promptShare) * 100)}% of sketches have no prompt`);
  reasons.push(`${evidence.labelsConfirmed}/${evidence.labelsTotal} labels resolve, ${evidence.fileCount} file(s) found`);

  if (evidence.titleFromToken || evidence.duplicateTitles.length > 0 || evidence.kindInferredFromCode) {
    return { tier: 'weak', reasons };
  }
  if (!evidence.namedInSource && !evidence.namedInPrompt) return { tier: 'weak', reasons };
  if (evidence.prefixes.length > 1) return { tier: 'weak', reasons };
  if (promptShare < 0.9) return { tier: 'probable', reasons };
  if (evidence.labelShare >= 0.5) return { tier: 'strong', reasons };
  return { tier: 'probable', reasons };
}

// ---------------------------------------------------------------------------
// Publish-ready queue
// ---------------------------------------------------------------------------

export interface EditorialSketch {
  id: string;
  code: string;
  title: string;
  readiness: 'ready' | 'published' | 'blocked';
  blockers: string[];
  availability: string;
}

export interface EditorialCollection {
  id: string;
  slug: string;
  title: string;
  kind: SeriesKind;
  reviewState: VideoCollection['reviewState'];
  confidence: ConfidenceTier;
  readyCount: number;
  publishedCount: number;
  blockedCount: number;
  /** Blockers in descending frequency, so one missing step reads as one row. */
  blockers: { blocker: string; count: number }[];
  sketches: EditorialSketch[];
}

export interface EditorialQueue {
  collections: EditorialCollection[];
  readySketchCount: number;
  blockedSketchCount: number;
  publishedSketchCount: number;
  collectionsReady: number;
  byBlocker: { blocker: string; count: number }[];
}

/**
 * Exactly what is publishable now. A sketch is ready only when `sketchView`
 * says `canPublish` — the same predicate the publish route enforces — so this
 * queue cannot drift from what the server will accept.
 */
export function editorialQueue(state: VideoCatalogState): EditorialQueue {
  const byBlocker = new Map<string, number>();
  const collections: EditorialCollection[] = [];
  let readySketchCount = 0;
  let blockedSketchCount = 0;
  let publishedSketchCount = 0;

  for (const collection of state.collections) {
    if (collection.reviewState === 'merged' || collection.reviewState === 'rejected') continue;
    const sketches = state.sketches
      .filter((sketch) => sketch.collectionId === collection.id)
      .sort((a, b) => a.orderIndex - b.orderIndex || a.code.localeCompare(b.code));
    const rows: EditorialSketch[] = sketches.map((sketch) => {
      const view = sketchView(state, sketch);
      const published = view.publication === 'published';
      const readiness: EditorialSketch['readiness'] = published ? 'published' : view.canPublish ? 'ready' : 'blocked';
      if (published) publishedSketchCount += 1;
      else if (readiness === 'ready') readySketchCount += 1;
      else {
        blockedSketchCount += 1;
        for (const blocker of view.publishBlockers) byBlocker.set(blocker, (byBlocker.get(blocker) ?? 0) + 1);
      }
      return {
        id: sketch.id,
        code: sketch.code,
        title: sketch.title,
        readiness,
        blockers: view.publishBlockers,
        availability: view.availability,
      };
    });
    const blockers = new Map<string, number>();
    for (const row of rows) for (const blocker of row.blockers) blockers.set(blocker, (blockers.get(blocker) ?? 0) + 1);
    const evidence = collectionEvidence(state, collection);
    collections.push({
      id: collection.id,
      slug: collection.slug,
      title: collection.title,
      kind: collection.kind,
      reviewState: collection.reviewState,
      confidence: collectionConfidence(collection, evidence).tier,
      readyCount: rows.filter((row) => row.readiness === 'ready').length,
      publishedCount: rows.filter((row) => row.readiness === 'published').length,
      blockedCount: rows.filter((row) => row.readiness === 'blocked').length,
      blockers: [...blockers.entries()]
        .map(([blocker, count]) => ({ blocker, count }))
        .sort((a, b) => b.count - a.count),
      sketches: rows,
    });
  }

  return {
    collections,
    readySketchCount,
    blockedSketchCount,
    publishedSketchCount,
    collectionsReady: collections.filter((entry) => entry.readyCount > 0 || entry.publishedCount > 0).length,
    byBlocker: [...byBlocker.entries()].map(([blocker, count]) => ({ blocker, count })).sort((a, b) => b.count - a.count),
  };
}
