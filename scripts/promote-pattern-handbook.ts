// Development/editorial CLI: explicit, validated lifecycle promotion for
// imported handbooks.
//
//   npx tsx scripts/promote-pattern-handbook.ts <guide-id> --to <status> [--reviewer <name>] [--note <text>] [--dry-run]
//
// Model (see src/lib/patterns/editorialPromotion.ts):
//   draft → needs-review → approved → published → archived
//   rollbacks: needs-review → draft, approved → needs-review
//   Everything else is rejected. No force mode. No silent mutation.
//
// What it writes (unless --dry-run, which performs ZERO writes):
//   1. the editorial ledger (content-import/pattern-handbooks/editorial-status.json)
//      — atomic temp-file + rename in the same directory
//   2. the handbook SOURCE FILE, only for transitions that change runtime
//      publication metadata (published, archived): ONLY the frontmatter
//      metadata lines it already carries are rewritten, and the normalized
//      body hash is verified byte-identical before anything is written.
//      needs-review / approved / rollbacks never touch the source at all.
//
// What it refuses (exit 1, nothing written):
//   - invalid transitions (draft → published, archived → anything, ...)
//   - any validation failure (parse, unknown ids, provenance, disclaimer,
//     prohibited claims, satire/recovery integrity, duplicates)
//   - a backlink whose patternId is not exactly in guide.patternIds
//   - --to published when the runtime catalog does not yet contain the guide
//     as published (the deliberate hand-wiring step comes FIRST, code review
//     included; the tool then stamps source + ledger)
//
// The .md frontmatter of unpromoted sources stays at import defaults forever;
// editorial stage lives in the ledger, so the importer contract is intact and
// prose is never rewritten.

import { existsSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  BACKLINK_ESTABLISHMENT_STAGE,
  EDITORIAL_STATUS_FILE,
  allowedNextStatuses,
  buildUpdatedHandbookSource,
  canPromote,
  getEditorialStatus,
  isPatternContentStatus,
  nextLedgerStage,
  parseEditorialStatusLedger,
  validateCanonicalBacklink,
  validateGuideForPromotion,
  validateReviewEvidence,
  type EditorialStatusEntry,
  type EditorialStatusLedger,
} from '../src/lib/patterns/editorialPromotion';
import { parseHandbookFile, type HandbookImportContext, type ParsedHandbookRecord } from '../src/lib/patterns/handbookImport';
import { KNOWN_LEGACY_PATTERN_IDS, KNOWN_PRACTICE_IDS, PATTERN_DYNAMICS_CATALOG, getPatternById } from '../src/lib/patterns/catalog';
import { PATTERN_CONTENT_STATUSES, PATTERN_TOOL_IDS, validateCatalog, type BrutalGuide, type PatternContentStatus, type RecoveryGuide } from '../src/lib/patterns/canonicalPattern';
import { findRecoveryIntegrityIssues, findSatireIntegrityIssues, scanCatalogForProhibitedClaims, scanTextForProhibitedClaims } from '../src/lib/patterns/contentIntegrity';
import { normalizedBodyHash, reviewFingerprintFieldsFor, reviewFingerprintFor } from '../src/lib/patterns/handbookHash';

const HANDBOOK_FOLDER = join(process.cwd(), 'content-import', 'pattern-handbooks');
const FIXTURES_FOLDER = join(HANDBOOK_FOLDER, 'fixtures');
const LEDGER_PATH = join(process.cwd(), EDITORIAL_STATUS_FILE);

const HELP_TEXT = `Editorial promotion for Pattern Dynamics handbooks.

Usage:
  npx tsx scripts/promote-pattern-handbook.ts <guide-id> --to <status> [--reviewer <name>] [--note <text>] [--dry-run]

Transitions:
  draft -> needs-review     registers the import for review (--reviewer required);
                            records import-validation only, NEVER an editorial
                            pass; establishes the canonical pattern<->guide
                            backlink after validating the exact-ID pairing
  needs-review -> approved  requires --reviewer; records a review DECISION
                            (reviewer + timestamp + fingerprint of the exact
                            source revision reviewed); still NOT published
  approved -> published     requires recorded human review evidence tied to
                            the CURRENT source revision (any manuscript edit
                            since approval invalidates it) plus the runtime
                            catalog already containing the guide as published
                            (hand-wired, code-reviewed first); stamps source
                            frontmatter + ledger
  published -> archived     stamps source frontmatter + ledger

Review evidence: only a human-editorial decision with reviewer, timestamp,
and matching content fingerprint releases a guide. The fingerprint binds the
body, reader-facing metadata (title, version, disclaimer, ...), and the
pattern association; workflow-only publication fields stay out. Import
registration, legacy bare editorialPass flags, and restored approvals
without a fingerprint are refused at publication. Editing the manuscript —
body, metadata, or association — after approval invalidates the approval;
re-approve the new revision before publishing.
Rollbacks: needs-review -> draft, approved -> needs-review.
Everything else is rejected. No force mode.

--dry-run  validate everything and report the outcome, but perform ZERO
           writes (ledger and source untouched). Exit 0 when promotion would
           succeed, non-zero when it is blocked.
--candidate-backlink
           ONLY for draft -> needs-review when the canonical's production
           slot is owned by an established published guide: register THIS
           promotion as the editorial candidate replacement (reviewable in
           ledger/board) WITHOUT touching the published pair, the slot
           wiring, or the source frontmatter. The candidate can never be
           approved past needs-review until the slot hand-off completes.`;

function fail(message: string, detail: string[] = []): never {
  console.error(`\nRefused: ${message}`);
  for (const line of detail) console.error(`  - ${line}`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Args
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
if (args.includes('--help') || args.length === 0) {
  console.log(HELP_TEXT);
  process.exit(args.length === 0 ? 1 : 0);
}

// --dry-run: run EVERY validation and write-plan computation below, report
// what would happen, and exit 0 WITHOUT touching the ledger or the source.
// A refusal (fail()) still exits 1 before any write, so a blocked dry run and
// a blocked real run behave identically up to the write boundary.
const dryRun = args.includes('--dry-run');

const VALUE_FLAGS = ['--to', '--reviewer', '--note', '--pattern-id', '--ledger-path', '--sources-root'];
const flagValue = (name: string): string | undefined => {
  const index = args.indexOf(name);
  return index !== -1 ? args[index + 1] : undefined;
};

// Test/isolation overrides: redirect where the tool reads sources and writes
// the ledger. They NEVER bypass validation — they only redirect IO so the
// full CLI flow can be exercised against fixtures. Defaults are the real
// content-import paths.
const SOURCES_ROOT = flagValue('--sources-root') ? resolve(process.cwd(), flagValue('--sources-root')) : HANDBOOK_FOLDER;
const FIXTURES_FOLDER_OVERRIDE = join(SOURCES_ROOT, 'fixtures');
const LEDGER_PATH_OVERRIDE = flagValue('--ledger-path') ? resolve(process.cwd(), flagValue('--ledger-path')) : LEDGER_PATH;

const targetStatus = flagValue('--to');
if (!targetStatus) fail('missing --to <status>');
if (!isPatternContentStatus(targetStatus)) {
  fail(`unknown status "${targetStatus}"`, [`Valid statuses: ${PATTERN_CONTENT_STATUSES.join(', ')}`]);
}

const positional = args.filter((arg, index) => !arg.startsWith('--') && !VALUE_FLAGS.includes(args[index - 1] ?? ''));
if (positional.length === 0) fail('missing <guide-id>');
if (positional.length > 1) fail(`unexpected extra argument(s): ${positional.slice(1).join(', ')}`);
const guideId = positional[0]!;

const reviewer = flagValue('--reviewer');
const note = flagValue('--note');

// ---------------------------------------------------------------------------
// Ledger
// ---------------------------------------------------------------------------

const ledgerRaw = existsSync(LEDGER_PATH_OVERRIDE) ? readFileSync(LEDGER_PATH_OVERRIDE, 'utf8') : null;
const ledgerParsed = parseEditorialStatusLedger(ledgerRaw);
if (ledgerParsed.status !== 'ok') fail('editorial-status.json is malformed; fix it before promoting', ledgerParsed.errors);
const ledger: EditorialStatusLedger = ledgerParsed.ledger;

const existingEntry = getEditorialStatus(ledger, guideId);
const currentStage: PatternContentStatus = existingEntry?.stage ?? 'draft';

if (!canPromote(currentStage, targetStatus)) {
  fail(
    `Cannot promote ${guideId} from ${currentStage} to ${targetStatus}.`,
    [`Allowed next statuses: ${allowedNextStatuses(currentStage).join(', ') || 'none (terminal stage)'}.`],
  );
}
if (existingEntry && existingEntry.stage === targetStatus) {
  fail(`${guideId} is already at stage ${targetStatus}; nothing to do.`);
}
// ---------------------------------------------------------------------------
// Locate + parse the source
// ---------------------------------------------------------------------------

function importContext(): HandbookImportContext {
  const existingGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id));
  const existingGuideSlugs = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug));
  if (targetStatus === 'published') {
    // The publish flow requires the wired catalog entry to exist already;
    // exempt exactly that entry (by the requested guide id) from the
    // duplicate check so the source scan can find its own manuscript. Any
    // OTHER file claiming the id still collides (scan finds two matches)
    // and any other slug collision still errors.
    const wired = [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].find((entry) => entry.id === guideId);
    if (wired) {
      existingGuideIds.delete(wired.id);
      existingGuideSlugs.delete(wired.slug);
    }
  }
  return {
    knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
    knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    existingGuideIds,
    existingGuideSlugs,
  };
}

// Self-resolution: the target guide may already be wired into the runtime
// catalog (publication requires prior wiring). Its own id/slug must not
// read as a duplicate of itself — otherwise no post-wiring transition could
// ever match its manuscript. The exclusion covers only this guide: a SECOND
// file claiming the id still produces multiple matches and is refused below,
// and every other validation (fingerprint, backlink owner, catalog
// agreement) still applies.
function importContextExcludingSelf(): HandbookImportContext {
  const base = importContext();
  const ownSlugs = new Set(
    [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides]
      .filter((entry) => entry.id === guideId)
      .map((entry) => entry.slug),
  );
  return {
    ...base,
    existingGuideIds: new Set([...base.existingGuideIds].filter((id) => id !== guideId)),
    existingGuideSlugs: new Set([...base.existingGuideSlugs].filter((slug) => !ownSlugs.has(slug))),
  };
}
const selfContext = importContextExcludingSelf();
const matches: { fileName: string; path: string; content: string; record: ParsedHandbookRecord }[] = [];
for (const folder of [SOURCES_ROOT, FIXTURES_FOLDER_OVERRIDE]) {
  if (!existsSync(folder)) continue;
  for (const fileName of readdirSync(folder).sort()) {
    if (!fileName.endsWith('.md') && !fileName.endsWith('.markdown') && !fileName.endsWith('.json')) continue;
    if (fileName === 'manifest.json' || fileName === 'editorial-status.json') continue;
    const path = join(folder, fileName);
    const content = readFileSync(path, 'utf8');
    const probe = parseHandbookFile(fileName, content, selfContext);
    if (probe.record?.guide.id === guideId && probe.status === 'valid' && probe.record) {
      matches.push({ fileName, path, content, record: probe.record });
    }
  }
}
if (matches.length === 0) {
  fail(`No handbook source with guide id "${guideId}" found in ${SOURCES_ROOT} (or its fixtures/).`);
}
if (matches.length > 1) {
  fail(`Multiple source files claim guide id "${guideId}"`, matches.map((match) => match.fileName));
}
const source = matches[0]!;

// Source agreement: when the ledger already names this guide's manuscript,
// the resolved file must be exactly that file — a same-id manuscript found
// elsewhere is a conflicting record, not this guide.
if (existingEntry?.sourceFile && source.fileName !== existingEntry.sourceFile) {
  fail(`ledger names "${existingEntry.sourceFile}" for ${guideId}, but the resolved manuscript is "${source.fileName}"`, [
    'Point the ledger at the reviewed manuscript or remove the conflicting file; the CLI never guesses between two claimants.',
  ]);
}

// ---------------------------------------------------------------------------
// Validation — every failure below exits BEFORE any write
// ---------------------------------------------------------------------------

const parse = parseHandbookFile(source.fileName, source.content, selfContext);
const guide = parse.record?.guide;
if (parse.status !== 'valid' || !guide || !parse.record) {
  fail(`${source.fileName} no longer parses as a valid handbook`, parse.errors.map((issue) => `${issue.code}: ${issue.detail}`));
}
if (guide.published !== false || guide.contentStatus !== 'draft') {
  fail(`${source.fileName} claims published/non-draft state; the source must stay at import defaults`, [
    `published: ${guide.published}, contentStatus: ${guide.contentStatus}`,
  ]);
}

// Review-evidence fingerprint of the exact revision being acted on: the body
// plus reader-facing metadata and the pattern association (workflow-only
// publication fields stay out, so the publish stamp itself never
// invalidates). Approval stores it in the ledger; publication refuses when
// the current source no longer matches, so any post-approval edit — body,
// metadata, or association — invalidates the approval.
const sourceFingerprint = reviewFingerprintFor(
  source.content,
  reviewFingerprintFieldsFor({
    contentType: parse.record.contentType,
    guide,
    relatedGuideIds: parse.record.relatedGuideIds,
    sourceNote: parse.record.sourceNote,
  }),
);

// Self-resolution (promotion validation): a re-transition on an already
// known guide (ledger entry exists) must not read the guide's own wired
// catalog entry as a duplicate — that would block every post-wiring
// rollback, re-approval, and correction. First registrations (no ledger
// entry) keep the full duplicate set, so a new manuscript colliding with a
// wired id is still refused here.
const promotionCatalogGuideIds = new Set(
  [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((entry) => entry.id),
);
if (existingEntry) promotionCatalogGuideIds.delete(guideId);
const issues = validateGuideForPromotion({
  parse,
  targetStage: targetStatus,
  context: {
    knownPatternIds: importContext().knownPatternIds,
    knownAnimalIds: importContext().knownAnimalIds,
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    catalogGuideIds: promotionCatalogGuideIds,
    expectedProvenance: parse.record.contentType === 'brutal-guide' ? 'bodysignal-satire' : 'bodysignal-recovery',
  },
});

// Prohibited-claim scan over the built record (parser already scanned the raw
// text; this scans the canonical shape, including every section).
const brutal = 'disclaimer' in guide ? (guide as BrutalGuide) : null;
const recovery = 'coreTheme' in guide ? (guide as RecoveryGuide) : null;
const claimHits = scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: brutal ? [brutal] : [], recoveryGuides: recovery ? [recovery] : [] });
for (const hit of claimHits) issues.push({ code: 'prohibited-claim', detail: `"${hit.phrase}" near: ${hit.excerpt.slice(0, 80)}` });
const claimFieldHits = scanTextForProhibitedClaims(`${guide.title}\n${guide.subtitle ?? ''}`);
for (const hit of claimFieldHits) issues.push({ code: 'prohibited-claim', detail: `title/subtitle: "${hit.phrase}"` });

// Satire / recovery integrity rules.
for (const issue of brutal ? findSatireIntegrityIssues([brutal]) : []) issues.push({ code: 'satire-integrity', detail: issue });
for (const issue of recovery ? findRecoveryIntegrityIssues([recovery]) : []) issues.push({ code: 'recovery-integrity', detail: issue });

// Recovery guides: related tool ids must be known Pattern Dynamics tools.
if (recovery) {
  for (const toolId of recovery.relatedToolIds) {
    if (!PATTERN_TOOL_IDS.includes(toolId as never)) issues.push({ code: 'unknown-tool-id', detail: toolId });
  }
}

if (issues.length > 0) {
  fail(`${source.fileName} failed promotion validation for stage ${targetStatus}`, issues.map((issue) => `${issue.code}: ${issue.detail}`));
}

// ---------------------------------------------------------------------------
// Stage-specific requirements
// ---------------------------------------------------------------------------

if ((targetStatus === 'needs-review' || targetStatus === 'approved') && (!reviewer || reviewer.trim().length === 0)) {
  fail(`--reviewer <name> is required to record the human editorial pass for ${targetStatus}.`);
}

// Canonical backlink: establish at needs-review (earliest safe stage), validate
// on every later transition.
let canonicalBacklink = existingEntry?.canonicalBacklink;
if (targetStatus === BACKLINK_ESTABLISHMENT_STAGE && !canonicalBacklink) {
  // The backlink is CONTENT-TYPE aware: a brutal guide and its recovery
  // counterpart both pair with the same canonical pattern, so each type has
  // its own slot on the canonical record (brutalGuideId / recoveryGuideId).
  // A guide may only be blocked by an existing OWNER of its own type.
  const guideIsBrutal = 'disclaimer' in guide;
  let patternId: string | undefined;
  if (guide.patternIds.length === 1) patternId = guide.patternIds[0];
  const patternFlagIndex = args.indexOf('--pattern-id');
  if (patternFlagIndex !== -1 && args[patternFlagIndex + 1]) patternId = args[patternFlagIndex + 1];
  if (!patternId) {
    fail('guide lists multiple patternIds; pass --pattern-id <id> to choose the canonical backlink owner', [`guide.patternIds: ${guide.patternIds.join(', ')}`]);
  }
  if (!guide.patternIds.includes(patternId)) {
    fail(`backlink refused: pattern "${patternId}" is not in guide.patternIds (${guide.patternIds.join(', ')}) — exact-ID matching only`);
  }
  const canonical = getPatternById(patternId);
  if (!canonical) fail(`backlink refused: no canonical pattern "${patternId}"`);
  const owner = guideIsBrutal ? canonical.brutalGuideId : canonical.recoveryGuideId;
  if (owner && owner !== guide.id) {
    // CANDIDATE BACKLINK escape (narrow, explicit): when the slot is owned by
    // an established published guide, a --candidate-backlink registration
    // records this promotion as the editorial CANDIDATE replacement pair
    // while production keeps serving the published owner. It never re-points
    // the slot, never removes published content, and (enforced in
    // validateCanonicalBacklink) can never carry the candidate past
    // needs-review. Without the flag the refusal below is unchanged.
    if (args.includes('--candidate-backlink')) {
      if (targetStatus !== BACKLINK_ESTABLISHMENT_STAGE) {
        fail('--candidate-backlink is only valid for a draft -> needs-review promotion', [`target: ${targetStatus}`]);
      }
      canonicalBacklink = { patternId, guideId: guide.id, establishedAt: new Date().toISOString(), candidate: true };
    } else {
      fail(`backlink refused: canonical pattern ${canonical.id} already points its ${guideIsBrutal ? 'brutal' : 'recovery'} guide slot at ${owner} (this guide is ${guideIsBrutal ? 'brutal' : 'recovery'}; the other type's slot is not in conflict). If this guide is the deliberate REPLACEMENT CANDIDATE for the published slot, re-run with --candidate-backlink to register it as a candidate for human review without touching the published pair.`, []);
    }
  }
  if (!canonicalBacklink) canonicalBacklink = { patternId, guideId: guide.id, establishedAt: new Date().toISOString() };
}

// Backlink completeness from needs-review upward (approval requires no
// unresolved required backlink).
if (targetStatus !== 'draft' && targetStatus !== 'archived') {
  const backlinkIssues = validateCanonicalBacklink({
    entry: { guideId: guide.id, stage: targetStatus, canonicalBacklink },
    guide: { id: guide.id, patternIds: guide.patternIds },
    knownPatternIds: importContext().knownPatternIds,
    canonicalPattern: canonicalBacklink ? getPatternById(canonicalBacklink.patternId) ?? undefined : undefined,
  });
  if (backlinkIssues.length > 0) {
    fail('canonical backlink validation failed', backlinkIssues.map((issue) => `${issue.code}: ${issue.detail}`));
  }
}

// Publication requires recorded human review evidence tied to THIS revision.
// Import registration, legacy bare flags, restored approvals without a
// fingerprint, and post-approval manuscript edits all fail here — before the
// runtime-catalog check, so a blocked release names the evidence gap first.
if (targetStatus === 'published') {
  const evidenceIssues = validateReviewEvidence({
    entry: { guideId: guide.id, stage: existingEntry?.stage ?? 'draft', review: existingEntry?.review ?? { editorialPass: false } },
    sourceFingerprint,
  });
  if (evidenceIssues.length > 0) {
    fail(
      `publication refused: insufficient editorial review evidence for ${guide.id}`,
      [...evidenceIssues.map((issue) => `${issue.code}: ${issue.detail}`), 'Re-record the approval decision against the exact current revision (needs-review -> approved with --reviewer), then re-run.'],
    );
  }
}

// Publish: runtime catalog must ALREADY contain the guide as published (the
// deliberate, code-reviewed wiring step), and the full catalog with the
// published guide must validate cleanly.
if (targetStatus === 'published') {
  const runtimeGuide = [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].find((entry) => entry.id === guide.id);
  if (!runtimeGuide || runtimeGuide.published !== true || runtimeGuide.contentStatus !== 'published') {
    fail(
      `the runtime catalog does not contain ${guide.id} as published yet`,
      [
        'Publication is a two-step: first wire the guide into src/lib/patterns/seed/guides.ts (published, status published) and set pattern.brutalGuideId in seed/catalog.ts — that change goes through normal code review — then re-run this command to stamp the source frontmatter and the ledger.',
      ],
    );
  }
  // Source/catalog agreement: the wired copy must BE the reviewed
  // manuscript — same addressing, same pattern association, same sections.
  // A stale or swapped wiring (right id, wrong revision) fails here even
  // when the fingerprint evidence is valid for the source alone.
  const agreement: string[] = [];
  if (runtimeGuide.slug !== guide.slug) agreement.push(`slug drift: catalog "${runtimeGuide.slug}" vs source "${guide.slug}"`);
  if (JSON.stringify(runtimeGuide.patternIds) !== JSON.stringify(guide.patternIds)) {
    agreement.push(`pattern association drift: catalog [${runtimeGuide.patternIds.join(', ')}] vs source [${guide.patternIds.join(', ')}]`);
  }
  if (runtimeGuide.title !== guide.title || runtimeGuide.version !== guide.version) {
    agreement.push(`reader metadata drift: catalog "${runtimeGuide.title}" v${runtimeGuide.version} vs source "${guide.title}" v${guide.version}`);
  }
  if (JSON.stringify(runtimeGuide.sections) !== JSON.stringify(parse.record!.guide.sections)) {
    agreement.push('wired sections do not match the reviewed manuscript sections (re-wire from the approved source, then re-run)');
  }
  if (agreement.length > 0) {
    fail(`the wired catalog copy of ${guide.id} disagrees with its reviewed manuscript`, agreement);
  }
  const catalogIssues = validateCatalog({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides,
    recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides,
    animals: PATTERN_DYNAMICS_CATALOG.animals,
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    knownLegacyPatternIds: KNOWN_LEGACY_PATTERN_IDS,
  });
  if (catalogIssues.length > 0) {
    fail('runtime catalog integrity is not clean', catalogIssues.map((issue) => `${issue.code}: ${issue.detail}`));
  }
}

// ---------------------------------------------------------------------------
// Plan writes (source metadata only for published/archived)
// ---------------------------------------------------------------------------

const now = new Date().toISOString();
/**
 * Review evidence written per target stage. Intake and rollbacks register
 * WITHOUT an editorial pass (import validation is not a review); only an
 * explicit approval records a human-editorial decision with the fingerprint
 * of the exact revision reviewed. Publication/archival carry the existing
 * decision forward (publication already verified it above).
 */
function reviewForTransition(): EditorialStatusEntry['review'] {
  if (targetStatus === 'approved') {
    return {
      editorialPass: true,
      reviewKind: 'human-editorial',
      reviewedBy: reviewer!,
      reviewedAt: now,
      contentFingerprint: sourceFingerprint,
      ...(note ? { note } : {}),
    };
  }
  if (targetStatus === 'published' || targetStatus === 'archived') {
    return existingEntry!.review;
  }
  const rollback = existingEntry != null && existingEntry.stage !== 'draft';
  return {
    editorialPass: false,
    reviewKind: rollback ? 'registration' : 'import-validation',
    ...(reviewer ? { reviewedBy: reviewer, reviewedAt: now } : {}),
    ...(note ? { note } : {}),
  };
}
const updatedEntry: EditorialStatusEntry = {
  guideId: guide.id,
  contentType: parse.record.contentType,
  sourceFile: source.fileName,
  // Publication keeps the approval stage (approval != publication): the
  // ledger never claims a published runtime state.
  stage: nextLedgerStage(existingEntry?.stage ?? 'draft', targetStatus),
  promotedAt: now,
  history: [...(existingEntry?.history ?? []), ...(note ? [{ stage: targetStatus, at: now, note }] : [{ stage: targetStatus, at: now }])],
  review: reviewForTransition(),
  ...(canonicalBacklink ? { canonicalBacklink } : {}),
};

const nextLedger: EditorialStatusLedger = {
  ...ledger,
  entries: existingEntry
    ? ledger.entries.map((entry) => (entry.guideId === guide.id ? updatedEntry : entry))
    : [...ledger.entries, updatedEntry],
};

let updatedSource: string | null = null;
if (targetStatus === 'published' || targetStatus === 'archived') {
  if (!source.fileName.endsWith('.md') && !source.fileName.endsWith('.markdown')) {
    fail(`source ${source.fileName} is not markdown; frontmatter publication stamps are only defined for markdown handbooks`);
  }
  const bodyHashBefore = normalizedBodyHash(source.content);
  const rewritten = buildUpdatedHandbookSource({
    source: source.content,
    updates:
      targetStatus === 'published'
        ? { contentStatus: 'published', published: 'true' }
        : { contentStatus: 'archived', published: 'false' },
  });
  if ('error' in rewritten) fail(`source metadata rewrite refused: ${rewritten.error}`);
  const bodyHashAfter = normalizedBodyHash(rewritten.source);
  if (bodyHashAfter !== bodyHashBefore) {
    fail('ABORT: source rewrite would change body content (hash mismatch); nothing was written');
  }
  // Defensive: the rewrite must have touched ONLY the publication metadata.
  // A full import re-parse cannot validate the stamped file — the importer
  // rightly rejects published/non-draft claims, and the built record always
  // carries import defaults — so the stamp and the preserved identity are
  // verified directly on the rewritten text. Body byte-identity is already
  // proven by the hash comparison above.
  const stampedStatus = /^contentStatus:\s*(.+?)\s*$/m.exec(rewritten.source)?.[1];
  const stampedPublished = /^published:\s*(.+?)\s*$/m.exec(rewritten.source)?.[1];
  const sourceId = /^id:\s*(.+?)\s*$/m.exec(source.content)?.[1];
  const rewrittenId = /^id:\s*(.+?)\s*$/m.exec(rewritten.source)?.[1];
  const expectStatus = targetStatus === 'published' ? 'published' : 'archived';
  const expectPublished = targetStatus === 'published' ? 'true' : 'false';
  if (stampedStatus !== expectStatus || stampedPublished !== expectPublished) {
    fail(`ABORT: rewritten source does not carry the ${targetStatus} stamp; nothing was written`, [
      `contentStatus: ${stampedStatus ?? '(missing)'}, published: ${stampedPublished ?? '(missing)'}`,
    ]);
  }
  if (!sourceId || sourceId !== rewrittenId || rewrittenId !== guide.id) {
    fail('ABORT: rewritten source changed guide identity; nothing was written', [
      `source id: ${sourceId ?? '(missing)'}, rewritten id: ${rewrittenId ?? '(missing)'}`,
    ]);
  }
  updatedSource = rewritten.source;
}

function atomicWrite(path: string, content: string): void {
  const tempPath = `${path}.tmp-${process.pid}`;
  try {
    writeFileSync(tempPath, content, 'utf8');
    renameSync(tempPath, path);
  } catch (error) {
    try {
      if (existsSync(tempPath)) unlinkSync(tempPath);
    } catch {
      // best effort cleanup
    }
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Write
// ---------------------------------------------------------------------------

if (dryRun) {
  console.log(`Dry run: ${guide.id} would be promoted ${currentStage} -> ${targetStatus}. Zero writes performed.`);
  console.log(`  ledger:    ${LEDGER_PATH_OVERRIDE} (unchanged)`);
  console.log(`  source:    ${source.fileName} (unchanged; needs-review/approved transitions never rewrite the source)`);
  if (updatedSource !== null) console.log('  planned:   source frontmatter metadata would be rewritten on the real run; body hash verified identical in this plan');
  console.log(`  history:   would append stage "${targetStatus}" to the ledger history`);
  if (canonicalBacklink && !existingEntry?.canonicalBacklink && targetStatus === BACKLINK_ESTABLISHMENT_STAGE) {
    console.log(`  backlink:  pattern "${canonicalBacklink.patternId}" <-> guide "${guide.id}" would be established (exact-ID match)`);
  }
  console.log('  result:    promotable — every validation passed. Re-run without --dry-run to apply.');
  process.exit(0);
}

try {
  if (updatedSource !== null) atomicWrite(source.path, updatedSource);
  atomicWrite(LEDGER_PATH_OVERRIDE, `${JSON.stringify(nextLedger, null, 2)}\n`);
} catch (error) {
  fail(`write failed (${error instanceof Error ? error.message : String(error)}); check the state of ${source.path} and editorial-status.json before retrying`);
}

console.log(`Promoted ${guide.id}: ${currentStage} -> ${targetStatus}`);
console.log(`  ledger:    ${LEDGER_PATH_OVERRIDE}`);
if (canonicalBacklink && !existingEntry?.canonicalBacklink && targetStatus === BACKLINK_ESTABLISHMENT_STAGE) {
  console.log(`  backlink:  pattern "${canonicalBacklink.patternId}" <-> guide "${guide.id}" established (exact-ID match)`);
}
if (updatedSource !== null) {
  console.log(`  source:    ${source.fileName} frontmatter metadata updated; body verified byte-identical (sha256 of normalized body unchanged)`);
}
if (targetStatus === 'needs-review') console.log('  next:      needs-review -> approved (with --reviewer) when review completes; approval is still NOT publication.');
if (targetStatus === 'approved') console.log('  next:      wire the runtime catalog (seed guides + pattern backlink), then promote to published.');
console.log('  published remains governed by the runtime catalog; approved != published.');
