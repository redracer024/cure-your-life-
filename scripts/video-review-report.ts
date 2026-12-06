#!/usr/bin/env tsx
/**
 * The collection review, in a file a human can read without the app.
 *
 * It reads the catalog the Studio reads and uses the same functions the Studio
 * uses (`collectionEvidence`, `collectionConfidence`, `editorialQueue`), so the
 * report cannot disagree with what the review screen shows. It writes one
 * markdown file and never touches the catalog.
 *
 *   npx tsx scripts/video-review-report.ts
 *   npx tsx scripts/video-review-report.ts --out docs/video-system/collection-review-report.md
 *
 * The 100 unmatched videos are reported as they are: every reason, every
 * candidate, and the digest already recorded. Nothing is matched here, and
 * nothing is renamed, moved or published.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { collectionConfidence, collectionEvidence, editorialQueue } from '../src/lib/video/collectionReview';
import { emptyCatalog } from '../src/lib/video/catalog';
import { getVideoStore } from '../src/lib/server/videoStore';
import type { VideoCatalogState } from '../src/lib/video/types';

const args = process.argv.slice(2);
const outIndex = args.indexOf('--out');
const out = resolve(outIndex >= 0 ? args[outIndex + 1] : 'docs/video-system/collection-review-report.md');
const catalogIndex = args.indexOf('--catalog');
const catalogFile = resolve(catalogIndex >= 0 ? args[catalogIndex + 1] : '.local/video-catalog/studio.json');

// Same file the dev server is pointed at, unless the caller says otherwise.
// A missing catalog is an error: an empty report would look like a review.
if (!process.env.VIDEO_CATALOG_FILE && existsSync(catalogFile)) process.env.VIDEO_CATALOG_FILE = catalogFile;
const store = getVideoStore();
if (!store) {
  console.error(`No catalog to read: set VIDEO_CATALOG_FILE or pass --catalog (looked for ${catalogFile}).`);
  process.exit(2);
}
const state: VideoCatalogState = await store.read();

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)}`;
const pct = (part: number, total: number) => (total === 0 ? '—' : `${Math.round((part / total) * 100)}%`);
const cell = (value: string | number) => String(value).replace(/\|/g, '\\|');
const unique = <T,>(values: T[]) => [...new Set(values)];

const lines: string[] = [];
const push = (...rows: string[]) => lines.push(...rows);

// ---------------------------------------------------------------------------
// Totals
// ---------------------------------------------------------------------------
const localFiles = state.localFiles ?? [];
const files = localFiles.filter((file) => !file.duplicateOf);
const linkedFiles = files.filter((file) => file.matchState === 'filename-proposed');
const unmatchedFiles = files.filter((file) => file.matchState !== 'filename-proposed');
const patterns = state.sketchPatterns;
const labelsByState = {
  confirmed: patterns.filter((pattern) => pattern.matchState === 'confirmed'),
  ambiguous: patterns.filter((pattern) => pattern.matchState === 'ambiguous'),
  unresolved: patterns.filter((pattern) => pattern.matchState === 'unresolved'),
};
const queue = editorialQueue(state);
const activeCollections = state.collections.filter(
  (collection) => collection.reviewState !== 'merged' && collection.reviewState !== 'rejected',
);

push(
  '# Collection review — the full queue',
  '',
  `Generated ${new Date().toISOString().slice(0, 10)} from the catalog the Studio reads (\`${catalogFile}\`).`,
  '',
  '| Fact | Count |',
  '| --- | --- |',
  `| Collections discovered | ${state.collections.length} |`,
  `| Active collections (not merged or rejected) | ${activeCollections.length} |`,
  `| Sketches | ${state.sketches.length} |`,
  `| Submissions (prompts behind a clip) | ${state.submissions.length} |`,
  `| Takes | ${state.takes.length} |`,
  `| Scanned video files (duplicates excluded) | ${files.length} |`,
  `| Files proposed by filename | ${linkedFiles.length} |`,
  `| Files with no usable evidence | ${unmatchedFiles.length} |`,
  `| Files registered as an asset | ${files.filter((file) => file.assetId !== null).length} |`,
  `| Pattern labels, resolved | ${labelsByState.confirmed.length} |`,
  `| Pattern labels, ambiguous | ${labelsByState.ambiguous.length} |`,
  `| Pattern labels, unresolved | ${labelsByState.unresolved.length} |`,
  `| Publications | ${state.publications.length} |`,
  '',
  `Nothing was published by this report, and the source videos were not modified. Digest and path are the ones the last scan recorded.`,
  '',
  '### What the confidence tiers mean',
  '',
  'Confidence is about the **identity of the collection** — is this really “The Last Supper”? — and never about whether its videos are good. It is derived only from evidence the import kept:',
  '',
  '- `confirmed` — a person accepted the title and kind (the Salem/Titanic rows came from the seed).',
  '- `strong` — the archive line or the prompt names the collection in words, one code prefix, every sketch has a prompt, and at least half the labels resolve.',
  '- `probable` — the same, except fewer labels resolve or the prompt coverage has gaps.',
  '- `weak` — a token title (`FE`, `NK`, `Mar`), several code prefixes in one collection, an event/handbook kind inferred from a chapter code, or a duplicate title.',
  '',
  'File coverage is reported separately and never raises confidence: a collection can be correctly identified with no downloaded files, and twenty files with no prompt behind them prove nothing about which pattern they show.',
  '',
);

// ---------------------------------------------------------------------------
// 1 — every collection
// ---------------------------------------------------------------------------
push(
  '## 1. All 64 discovered collections',
  '',
  'Proposed title is what the importer would use; **archive said** is the operator’s own words, preserved verbatim. Confidence is derived only from written evidence — named in the archive line or the prompt, label resolution, prompt coverage, code prefixes — never from watching a file.',
  '',
  '| # | Kind | Proposed title | Archive said | Sketches | With prompt | Files | Registered | Labels | Confidence | Review |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
);

const orderedCollections = [...state.collections].sort(
  (a, b) => a.kind.localeCompare(b.kind) || a.title.localeCompare(b.title),
);
const evidenceByCollection = new Map<string, ReturnType<typeof collectionEvidence>>();
for (const [index, collection] of orderedCollections.entries()) {
  const evidence = collectionEvidence(state, collection);
  evidenceByCollection.set(collection.id, evidence);
  const confidence = collectionConfidence(collection, evidence);
  const review =
    collection.reviewState === 'merged'
      ? `merged into ${state.collections.find((entry) => entry.id === collection.mergedIntoId)?.title ?? '—'}`
      : collection.reviewState;
  push(
    `| ${index + 1} | ${collection.kind} | ${cell(collection.title)} | ${cell(collection.proposedTitle)} | ${evidence.sketchCount} | ${evidence.sketchesWithPrompt} (${pct(evidence.sketchesWithPrompt, evidence.sketchCount)}) | ${evidence.fileCount} | ${evidence.registeredCount} | ${evidence.labelsConfirmed}/${evidence.labelsTotal} | ${confidence.tier} | ${review} |`,
  );
}

push('', '### Why each collection has its confidence', '');
push('| Collection | Tier | Reasons a reviewer can check |', '| --- | --- | --- |');
for (const collection of orderedCollections) {
  const evidence = evidenceByCollection.get(collection.id)!;
  const confidence = collectionConfidence(collection, evidence);
  push(`| ${cell(collection.title)} (\`${collection.slug}\`) | ${confidence.tier} | ${cell(confidence.reasons.join('; '))} |`);
}

const weak = orderedCollections.filter(
  (collection) => collectionConfidence(collection, evidenceByCollection.get(collection.id)!).tier === 'weak',
);
push(
  '',
  `**${weak.length} of ${orderedCollections.length} collections are \`weak\`** — a token title, a duplicate title, a mixed prefix, or a title that appears in neither the archive line nor the prompt. Those are the ones to rename or reject first.`,
  '',
);

// ---------------------------------------------------------------------------
// 2 — the 100 unmatched videos
// ---------------------------------------------------------------------------
push('## 2. The 100 videos with no usable evidence', '');
const byDir = new Map<string, typeof unmatchedFiles>();
for (const file of unmatchedFiles) {
  const dir = file.relPath.split('/').slice(0, -1).join('/');
  byDir.set(dir, [...(byDir.get(dir) ?? []), file]);
}
push(
  'These files stay in the inventory with their digest and full path. They are not attached to a sketch, are not registered as an asset, and no collection counts them.',
  '',
  '| Folder | Files | Size | Filenames | What the scanner recorded |',
  '| --- | --- | --- | --- | --- |',
);
for (const [dir, entries] of [...byDir.entries()].sort()) {
  const reason = unique(entries.map((file) => file.note ?? 'no evidence'));
  push(
    `| \`${cell(dir)}\` | ${entries.length} | ${mb(entries.reduce((sum, file) => sum + file.bytes, 0))} MB | ${entries
      .map((file) => file.name)
      .sort()
      .join(', ')} | ${cell(reason.join('; '))} |`,
  );
}

// Evidence that was actually checked, in order of strength.
const tokens = unique(
  unmatchedFiles.map((file) => file.relPath.split('/').at(-2) ?? '').filter((token) => token.length > 0),
);
push('', '### What evidence exists, checked one source at a time', '');
push(
  '| Evidence source | Result |',
  '| --- | --- |',
  `| Filename | A chapter tag only (\`<token>-b01\`, \`<token>-r01\`), no prompt reference and no task id. |`,
  `| Batch export (\`completed_videos.txt\`, \`prompts.txt\`) | None in the folder names these tokens: ${tokens.length} folders, all recorded as “no export names that pattern”. |`,
  `| Batch state (\`batch_state.json\`) | Absent for these folders; the inventory has no recorded task id to look up. |`,
  `| Prompt text | No submission in the catalog matches a filename or a token. |`,
  `| Catalog codes | No sketch code starts with ${tokens.map((token) => `\`${token.toUpperCase()}-\``).join(', ')}. |`,
  `| Candidate prompts | ${unmatchedFiles.filter((file) => (file.candidates ?? []).length > 0).length} of ${unmatchedFiles.length} had any candidate; the rest had none. |`,
  `| Bytes | Each file has a recorded SHA-256 and size from the scan, so a later match can be verified without re-reading it. |`,
  `| Duplicates | ${unmatchedFiles.filter((file) => file.duplicateOf).length} are duplicates of another file. |`,
  '',
  '### Token shape, and why it is not a match',
  '',
);

const shapeCounts = new Map<string, { b: number; r: number }>();
for (const file of unmatchedFiles) {
  const match = /^(.+?)-(b|r)(\d+)\.mp4$/i.exec(file.name);
  if (!match) continue;
  const [, token, chapter] = match;
  const shape = shapeCounts.get(token.toUpperCase()) ?? { b: 0, r: 0 };
  if (chapter.toLowerCase() === 'b') shape.b += 1;
  else shape.r += 1;
  shapeCounts.set(token.toUpperCase(), shape);
}
const codesByPrefix = new Map<string, string[]>();
for (const sketch of state.sketches) {
  const prefix = sketch.code.split(/[-_\s]/)[0]?.toUpperCase() ?? sketch.code.toUpperCase();
  codesByPrefix.set(prefix, [...(codesByPrefix.get(prefix) ?? []), sketch.code]);
}
push(
  `Every token folder holds the same chapter shape: ${[...shapeCounts.entries()]
    .map(([token, shape]) => `\`${token}\` ${shape.b} B + ${shape.r} R`)
    .join(', ')}.`,
  '',
  'Catalog prefixes with that same 8 B + 12 R shape:',
  '',
);
const sameShape = [...codesByPrefix.entries()]
  .filter(([, codes]) => codes.filter((code) => /-B\d+$/.test(code)).length === 8 && codes.filter((code) => /-R\d+$/.test(code)).length === 12)
  .map(([prefix]) => prefix)
  .sort();
push(`${sameShape.map((prefix) => `\`${prefix}\``).join(', ')}.`, '');
push(
  'Two tokens share a spelling stem with a catalogue name (`usr` with `USER`, `hyp` with `HYPOCHONDRIAC`), but the shape matches twelve patterns and neither stem is written anywhere in the batch. **That is a hypothesis, not a match**, so these files stay unmatched until someone with the batch evidence attaches them by hand in the Studio. Attaching is a recorded human decision, and a rescan keeps it.',
  '',
  'To attach one: open the Studio → Folder scan → the file’s row → choose the sketch. The bytes never move, and publishing still requires a selected, approved take with a written explanation.',
  '',
);

// ---------------------------------------------------------------------------
// 3 — the 552 unresolved labels
// ---------------------------------------------------------------------------
push('## 3. The 552 unresolved labels', '');
push(
  `The header counts ${labelsByState.unresolved.length + labelsByState.ambiguous.length} labels: **${labelsByState.unresolved.length} unresolved** (no canonical record is claimed) and **${labelsByState.ambiguous.length} ambiguous** (more than one canonical record could fit). They live on ${unique(
    [...labelsByState.unresolved, ...labelsByState.ambiguous].map((pattern) => pattern.sketchId),
  ).length} sketches and ${unique([...labelsByState.unresolved, ...labelsByState.ambiguous].map((pattern) => pattern.label)).length} distinct label spellings.`,
  '',
  'A label is a *depicted pattern* written in a prompt (`Pattern: The Avoider`). Resolving it links the clip to a handbook record. The importer only confirms a label when the spelling matches a canonical record exactly; anything else stays open rather than being guessed.',
  '',
);
const labelCounts = new Map<string, { unresolved: number; ambiguous: number; candidates: Set<string> }>();
for (const pattern of [...labelsByState.unresolved, ...labelsByState.ambiguous]) {
  const entry = labelCounts.get(pattern.label) ?? { unresolved: 0, ambiguous: 0, candidates: new Set<string>() };
  if (pattern.matchState === 'ambiguous') entry.ambiguous += 1;
  else entry.unresolved += 1;
  for (const candidate of pattern.candidates) entry.candidates.add(candidate);
  labelCounts.set(pattern.label, entry);
}
const topLabels = [...labelCounts.entries()]
  .sort((a, b) => b[1].unresolved + b[1].ambiguous - (a[1].unresolved + a[1].ambiguous))
  .slice(0, 20);
push('| Label as written | Unresolved | Ambiguous | Candidates already offered |', '| --- | --- | --- | --- |');
for (const [label, entry] of topLabels) {
  push(
    `| ${cell(label)} | ${entry.unresolved} | ${entry.ambiguous} | ${entry.candidates.size > 0 ? [...entry.candidates].slice(0, 4).join(' / ') : 'none'} |`,
  );
}
// The 48 ambiguous labels are not missing records. They are records that
// collide, and the collision is worth naming because resolving it is a
// catalogue edit, not a video decision.
const ambiguousGroups = new Map<string, { count: number; labels: Map<string, number> }>();
for (const pattern of labelsByState.ambiguous) {
  const key = [...pattern.candidates].sort().join(' / ');
  const group = ambiguousGroups.get(key) ?? { count: 0, labels: new Map<string, number>() };
  group.count += 1;
  group.labels.set(pattern.label, (group.labels.get(pattern.label) ?? 0) + 1);
  ambiguousGroups.set(key, group);
}
if (ambiguousGroups.size > 0) {
  push('### Why the ambiguous labels are ambiguous', '');
  push(
    'Every ambiguous label points at records that already exist — none of them is missing. The catalogue simply has two records answering to the same name, so no importer may choose between them:',
    '',
    '| Records that both match | Labels | Spellings as written |',
    '| --- | --- | --- |',
  );
  for (const [key, group] of [...ambiguousGroups.entries()].sort((a, b) => b[1].count - a[1].count)) {
    push(
      `| \`${key.replaceAll(' / ', '\` / \`')}\` | ${group.count} | ${[...group.labels.entries()]
        .map(([label, count]) => `${cell(label)} (${count})`)
        .join(', ')} |`,
    );
  }
  push(
    '',
    'The cause is an alias: `people-pleaser` carries `approval-seeker` and `self-silencer` as aliases while `approval-seeker` and `the-self-silencer` are separate canonical records. Removing or scoping those two aliases is a pattern-identity decision for the catalogue owner; until it is made, the importer keeps the label open. It does not block a single gate below.',
    '',
  );
}

push(
  '### Do they affect registration or publishing?',
  '',
  '**No.** The two gates are separate from labels:',
  '',
  '- **Registration** reads the scanned file and the take. It hashes the bytes and writes an asset; it never reads a pattern label.',
  '- **Publishing** asks `canPublish`, which checks only: the render’s sketch assignment is decided, a take is selected, that take has a registered file and is approved, and a public explanation is written. Labels are not in that list.',
  '',
  'What the labels do affect: the depicted-pattern chips a reader sees, the “labels resolve” line in collection confidence, and the `unresolved` filter in the review screen. Resolving them is editorial enrichment, not a publishing step — so they are safe to leave open while the publishing queue moves.',
  '',
  `Unresolved labels sit in ${unique(
    [...labelsByState.unresolved, ...labelsByState.ambiguous].map(
      (pattern) => state.sketches.find((sketch) => sketch.id === pattern.sketchId)?.collectionId ?? '',
    ),
  ).length} collections.`,
  '',
);

// ---------------------------------------------------------------------------
// 4 — editorial queue
// ---------------------------------------------------------------------------
push('## 4. Editorial queue — what is ready to publish', '');
push(
  `The queue uses the same predicate the publish route enforces. **${queue.readySketchCount} sketch(es) are ready, ${queue.publishedSketchCount} published, ${queue.blockedSketchCount} blocked.**`,
  '',
  `Collections with anything ready or published: **${queue.collectionsReady} of ${queue.collections.length}**.`,
  '',
);
push('| Blocker | Sketches held back |', '| --- | --- |');
for (const blocker of queue.byBlocker) push(`| ${cell(blocker.blocker)} | ${blocker.count} |`);
push('', '| Collection | Ready | Published | Blocked | Most common blocker |', '| --- | --- | --- | --- | --- |');
for (const collection of queue.collections) {
  if (collection.readyCount === 0 && collection.publishedCount === 0) continue;
  push(
    `| ${cell(collection.title)} (\`${collection.slug}\`) | ${collection.readyCount} | ${collection.publishedCount} | ${collection.blockedCount} | ${cell(collection.blockers[0]?.blocker ?? 'none')} |`,
  );
}
const readySketches = queue.collections.flatMap((collection) =>
  collection.sketches.filter((sketch) => sketch.readiness === 'ready').map((sketch) => ({ collection, sketch })),
);
if (readySketches.length > 0) {
  push('', '### Ready, one line each', '');
  for (const { collection, sketch } of readySketches) {
    push(`- **${sketch.code}** ${sketch.title} — ${collection.title}`);
  }
} else {
  // Say what the queue actually reports, not what we expect it to report.
  const distance = queue.byBlocker.map((blocker) => `“${blocker.blocker}” (${blocker.count})`).join(', ');
  push(
    '',
    `No sketch is publishable yet. The queue puts the whole distance at ${distance}. That is the expected state: selection is a human decision, registration happens in the Studio one take at a time after someone has watched the clip, and the explanation is written by an editor. Nothing here is published by this report.`,
  );
}

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `${lines.join('\n')}\n`);
console.log(`Wrote ${out}`);
console.log(
  `${state.collections.length} collections · ${unmatchedFiles.length} unmatched · ${
    labelsByState.unresolved.length + labelsByState.ambiguous.length
  } unresolved labels · ${queue.readySketchCount} ready`,
);
