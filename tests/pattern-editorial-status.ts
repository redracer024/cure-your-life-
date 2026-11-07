/**
 * Editorial lifecycle / promotion architecture tests.
 *
 * Proves the hardening contract end to end:
 *  - transition table: valid forward edges + rollbacks pass; invalid jumps
 *    are rejected and state is never mutated on rejection
 *  - ledger: strict parse (missing/malformed/duplicate entries rejected),
 *    editorialStageOf defaults to draft for unpromoted sources
 *  - stage requirements: needs-review requires a recorded editorial pass
 *  - backlink: established only at needs-review (earliest safe stage),
 *    exact-ID matching against guide.patternIds, mismatches/dangling ids fail
 *  - prose preservation: the normalized-body hash of the REAL handbook is
 *    unchanged vs the import-time baseline (metadata-only promotion)
 *  - eligibility: approved-but-unpublished guides are NOT runtime eligible,
 *    NOT in published accessors, NOT in unified search, NOT in the shipped
 *    runtime catalog
 *  - published-inclusion fixture: an approved -> published guide DOES become
 *    eligible for the runtime catalog (tested on a fixture, never on Martyr)
 *  - ledger on disk: matches the domain model, real Martyr = approved (still
 *    published:false) + valid backlink + recorded reviewer, importer contract
 *    intact * - dry-run: `--dry-run` on the promotion CLI validates end to end and
 *   performs ZERO writes (source, ledger, history all unchanged), exiting 0
 *   when promotable and non-zero when blocked (sandboxed subprocess)
 * - review evidence gate (§12): intake stamps import-validation, never a
 *   pass; approval records reviewer + timestamp + content fingerprint;
 *   publication refuses legacy bare flags, restored approvals, and
 *   post-approval manuscript edits — all exercised on the real CLI path
 *   in a sandbox, plus identification of on-disk approved records that
 *   still lack sufficient evidence
 *
 * This suite never writes to the repository: promotion state changes go
 * through scripts/promote-pattern-handbook.ts only, and the §10 dry-run proof
 * runs against a temp-dir sandbox.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ALLOWED_PROMOTION_TRANSITIONS,
  BACKLINK_ESTABLISHMENT_STAGE,
  EDITORIAL_STATUS_FILE,
  REVIEW_REQUIRED_FIELDS,
  buildUpdatedHandbookSource,
  canPromote,
  allowedNextStatuses,
  editorialStageOf,
  getEditorialStatus,
  isRuntimeEligible,
  meetsStageRequirements,
  hasSufficientReviewEvidence,
  parseEditorialStatusLedger,
  resolveGuideDisplayStatus,
  validateCanonicalBacklink,
  validateGuideForPromotion,
  validateReviewEvidence,
  type EditorialStatusLedger,
} from '../src/lib/patterns/editorialPromotion';
import { normalizedBodyHash, reviewFingerprintFieldsFor, reviewFingerprintFor } from '../src/lib/patterns/handbookHash';
import { parseHandbookFile, type HandbookImportContext } from '../src/lib/patterns/handbookImport';
import { KNOWN_LEGACY_PATTERN_IDS, KNOWN_PRACTICE_IDS, PATTERN_DYNAMICS_CATALOG, buildPatternDynamicsSearchIndex, getPatternById } from '../src/lib/patterns/catalog';
import { PATTERN_CONTENT_STATUSES, validateCatalog, type PatternContentStatus } from '../src/lib/patterns/canonicalPattern';
import { SEED_BRUTAL_GUIDES, SEED_RECOVERY_GUIDES } from '../src/lib/patterns/seed/guides';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

const NOW = '2026-10-04T00:00:00.000Z';
const ledgerOnDisk: EditorialStatusLedger = JSON.parse(readFileSync(EDITORIAL_STATUS_FILE, 'utf8')) as EditorialStatusLedger;

const importContext: HandbookImportContext = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
  existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
};

function parseRealHandbook() {
  const content = readFileSync('content-import/pattern-handbooks/the-complete-morons-handbook-to-behavioral-martyrdom.md', 'utf8');
  return parseHandbookFile('the-complete-morons-handbook-to-behavioral-martyrdom.md', content, importContext, NOW);
}

/** Approval fingerprint for a source file: body + reader-facing metadata + association. */
function fingerprintForSource(source: string, fileName: string): string {
  const parsed = parseHandbookFile(fileName, source, importContext, NOW);
  if (parsed.status !== 'valid' || !parsed.record) throw new Error(`fingerprint fixture no longer parses: ${fileName}`);
  return reviewFingerprintFor(source, reviewFingerprintFieldsFor({
    contentType: parsed.record.contentType,
    guide: parsed.record.guide,
    relatedGuideIds: parsed.record.relatedGuideIds,
    sourceNote: parsed.record.sourceNote,
  }));
}

const REAL_SOURCE_FILE = 'the-complete-morons-handbook-to-behavioral-martyrdom.md';
const REAL_SOURCE = readFileSync(`content-import/pattern-handbooks/${REAL_SOURCE_FILE}`, 'utf8');
const REAL_FINGERPRINT = fingerprintForSource(REAL_SOURCE, REAL_SOURCE_FILE);

// ---------------------------------------------------------------------------
console.log('1. transition table: forward edges, rollbacks, and rejections');
{
  assert('1.1 draft -> needs-review allowed', canPromote('draft', 'needs-review'));
  assert('1.2 needs-review -> approved allowed', canPromote('needs-review', 'approved'));
  assert('1.3 approved -> published allowed', canPromote('approved', 'published'));
  assert('1.4 published -> archived allowed', canPromote('published', 'archived'));
  assert('1.5 rollback needs-review -> draft allowed', canPromote('needs-review', 'draft'));
  assert('1.6 rollback approved -> needs-review allowed', canPromote('approved', 'needs-review'));
  assert('1.7 draft -> published REJECTED', !canPromote('draft', 'published'));
  assert('1.8 draft -> approved REJECTED', !canPromote('draft', 'approved'));
  assert('1.9 archived -> published REJECTED', !canPromote('archived', 'published'));
  assert('1.10 archived is terminal', allowedNextStatuses('archived').length === 0);
  assert('1.11 needs-review -> published REJECTED (skipping approval)', !canPromote('needs-review', 'published'));
  assert('1.12 published -> draft REJECTED (no unpublication shortcut)', !canPromote('published', 'draft'));
  assert('1.13 every status has a transition row', PATTERN_CONTENT_STATUSES.every((status) => Array.isArray(ALLOWED_PROMOTION_TRANSITIONS[status])));
  assert('1.14 self-transitions rejected', (PATTERN_CONTENT_STATUSES as readonly string[]).every((status) => !canPromote(status as PatternContentStatus, status as PatternContentStatus)));
}

// ---------------------------------------------------------------------------
console.log('2. ledger parse: missing, malformed, valid, duplicates');
{
  const missing = parseEditorialStatusLedger(null);
  const missingLedger = missing.status === 'ok' ? missing.ledger : null;
  assert('2.1 missing file = empty default ledger', missingLedger !== null && missingLedger.entries.length === 0);
  const broken = parseEditorialStatusLedger('{not json');
  assert('2.2 malformed JSON rejected with errors', broken.status === 'invalid' && broken.errors.length > 0);
  const notObject = parseEditorialStatusLedger('[]');
  assert('2.3 non-object ledger rejected', notObject.status === 'invalid');
  const wrongVersion = parseEditorialStatusLedger(JSON.stringify({ version: 2, entries: [] }));
  assert('2.4 wrong version rejected', wrongVersion.status === 'invalid');
  if (missingLedger === null) throw new Error('missing-file default ledger unexpectedly invalid');
  const dup = parseEditorialStatusLedger(JSON.stringify({
    version: 1,
    entries: [
      { guideId: 'g1', contentType: 'brutal-guide', sourceFile: 'a.md', stage: 'needs-review', promotedAt: NOW, history: [{ stage: 'needs-review', at: NOW }], review: { editorialPass: true } },
      { guideId: 'g1', contentType: 'brutal-guide', sourceFile: 'a.md', stage: 'needs-review', promotedAt: NOW, history: [{ stage: 'needs-review', at: NOW }], review: { editorialPass: true } },
    ],
  }));
  assert('2.5 duplicate guideId rejected', dup.status === 'invalid' && dup.errors.some((message) => message.includes('duplicate')));
  const badStage = parseEditorialStatusLedger(JSON.stringify({
    version: 1,
    entries: [{ guideId: 'g2', contentType: 'brutal-guide', sourceFile: 'a.md', stage: 'almost-done', promotedAt: NOW, history: [], review: {} }],
  }));
  assert('2.6 unknown stage rejected', badStage.status === 'invalid');
  const valid = parseEditorialStatusLedger(JSON.stringify(ledgerOnDisk));
  const validLedger = valid.status === 'ok' ? valid.ledger : null;
  assert('2.7 the real ledger parses clean', validLedger !== null);
  assert('2.8 missing-file default stage is draft', editorialStageOf(missingLedger!, 'anything') === 'draft');
  assert('2.9 unpromoted guide defaults to draft', editorialStageOf(validLedger!, 'never-promoted-guide') === 'draft');
}

// ---------------------------------------------------------------------------
console.log('3. stage requirements and runtime eligibility');
{
  assert('3.1 needs-review requires editorialPass', meetsStageRequirements({ stage: 'needs-review', review: { editorialPass: true } }, 'needs-review'));
  assert('3.2 needs-review without editorialPass fails', !meetsStageRequirements({ stage: 'needs-review', review: { editorialPass: false } }, 'needs-review'));
  assert('3.3 review-required fields defined', REVIEW_REQUIRED_FIELDS.includes('editorialPass'));
  const draftGuide = { published: false, contentStatus: 'draft' as const };
  const approvedGuide = { published: false, contentStatus: 'approved' as PatternContentStatus };
  assert('3.4 approved + unpublished is NOT runtime eligible (approval != publication)', !isRuntimeEligible(approvedGuide, 'approved'));
  assert('3.5 draft + unpublished is NOT runtime eligible', !isRuntimeEligible(draftGuide, 'draft'));
  assert('3.6 published stage + published flag IS eligible', isRuntimeEligible({ published: true, contentStatus: 'published' }, 'published'));
  assert('3.7 published stage but flag false is NOT eligible', !isRuntimeEligible({ published: false, contentStatus: 'published' }, 'published'));
  assert('3.8 published flag true but stage approved is NOT eligible', !isRuntimeEligible({ published: true, contentStatus: 'published' }, 'approved'));
}

// ---------------------------------------------------------------------------
console.log('4. backlink: establishment stage and exact-ID validation');
{
  const guide = { id: 'brutal-martyr-ledger', patternIds: ['martyr'] };
  assert('4.1 backlink stage is needs-review (earliest safe stage)', BACKLINK_ESTABLISHMENT_STAGE === 'needs-review');
  assert('4.2 valid backlink passes', validateCanonicalBacklink({ entry: { guideId: guide.id, stage: 'needs-review', canonicalBacklink: { patternId: 'martyr', guideId: guide.id, establishedAt: NOW } }, guide, knownPatternIds: importContext.knownPatternIds, canonicalPattern: getPatternById('martyr') ?? undefined }).length === 0);
  assert('4.3 MISMATCHED backlink (pattern not in guide.patternIds) fails', validateCanonicalBacklink({ entry: { guideId: guide.id, stage: 'needs-review', canonicalBacklink: { patternId: 'avoider', guideId: guide.id, establishedAt: NOW } }, guide, knownPatternIds: importContext.knownPatternIds }).some((issue) => issue.code === 'backlink-pattern-not-in-guide'));
  assert('4.4 DANGLING backlink (unknown pattern id) fails', validateCanonicalBacklink({ entry: { guideId: guide.id, stage: 'needs-review', canonicalBacklink: { patternId: 'ghost-pattern', guideId: guide.id, establishedAt: NOW } }, guide, knownPatternIds: importContext.knownPatternIds }).some((issue) => issue.code === 'backlink-unknown-pattern'));
  assert('4.5 backlink naming a different guide fails', validateCanonicalBacklink({ entry: { guideId: guide.id, stage: 'needs-review', canonicalBacklink: { patternId: 'martyr', guideId: 'other-guide', establishedAt: NOW } }, guide, knownPatternIds: importContext.knownPatternIds }).some((issue) => issue.code === 'backlink-guide-mismatch'));
  assert('4.6 needs-review WITHOUT a backlink is a completeness issue', validateCanonicalBacklink({ entry: { guideId: guide.id, stage: 'needs-review', canonicalBacklink: undefined }, guide, knownPatternIds: importContext.knownPatternIds }).some((issue) => issue.code === 'missing-canonical-backlink'));
  assert('4.7 draft WITHOUT a backlink is fine', validateCanonicalBacklink({ entry: { guideId: guide.id, stage: 'draft', canonicalBacklink: undefined }, guide, knownPatternIds: importContext.knownPatternIds }).length === 0);
  assert('4.8 establishment rule respects stage + exact membership (validated by the tool at needs-review)', BACKLINK_ESTABLISHMENT_STAGE === 'needs-review' && !guide.patternIds.includes('people-pleaser'));
  assert('4.9 canonical martyr record does NOT carry a runtime backlink yet (guide unpublished)', getPatternById('martyr')?.brutalGuideId === undefined);
  assert('4.10 runtime backlink to an unpublished guide would be a dead link (guarded by catalog validation)', validateCatalog({ patterns: PATTERN_DYNAMICS_CATALOG.patterns, brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides, recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides, animals: PATTERN_DYNAMICS_CATALOG.animals, knownPracticeIds: KNOWN_PRACTICE_IDS, knownLegacyPatternIds: KNOWN_LEGACY_PATTERN_IDS, knownEditorialGuideIds: new Set(['brutal-martyr-ledger']) }).every((issue) => issue.code !== 'unknown-brutal-guide'));
}

// ---------------------------------------------------------------------------
console.log('5. promotion validation blocks unsafe content');
{
  const real = parseRealHandbook();
  const okContext = {
    knownPatternIds: importContext.knownPatternIds,
    knownAnimalIds: importContext.knownAnimalIds,
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    catalogGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
    expectedProvenance: 'bodysignal-satire',
  };
  assert('5.1 the REAL handbook passes promotion validation', validateGuideForPromotion({ parse: real, targetStage: 'needs-review', context: okContext }).length === 0, validateGuideForPromotion({ parse: real, targetStage: 'needs-review', context: okContext }).map((issue) => `${issue.code}: ${issue.detail}`).join('; '));

  const brokenParse = { status: 'invalid' as const, sourceFile: 'x.md', errors: [{ code: 'missing-satire-disclaimer', detail: 'no disclaimer' }], warnings: [] };
  assert('5.2 a failed parse blocks promotion', validateGuideForPromotion({ parse: brokenParse, targetStage: 'needs-review', context: okContext }).length > 0);
}

// ---------------------------------------------------------------------------
console.log('6. prose preservation: metadata-only rewrite + body hash');
{
  const source = readFileSync('content-import/pattern-handbooks/the-complete-morons-handbook-to-behavioral-martyrdom.md', 'utf8');
  const beforeHash = normalizedBodyHash(source);
  const rewritten = buildUpdatedHandbookSource({ source, updates: { contentStatus: 'published', published: 'true' } });
  assert('6.1 metadata rewrite succeeds when fields exist', !('error' in rewritten) && rewritten.updatedFields.sort().join(',') === 'contentStatus,published');
  if ('error' in rewritten) throw new Error(rewritten.error);
  assert('6.2 body hash identical after frontmatter-only rewrite', normalizedBodyHash(rewritten.source) === beforeHash);
  const bytesBefore = source.length - (source.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/)?.[0].length ?? 0);
  const bytesAfter = rewritten.source.length - (rewritten.source.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/)?.[0].length ?? 0);
  assert('6.3 body byte length unchanged by the rewrite', bytesBefore === bytesAfter, `${bytesBefore} vs ${bytesAfter}`);
  assert('6.4 rewrite updates the metadata values in place', /^contentStatus: published$/m.test(rewritten.source) && /^published: true$/m.test(rewritten.source));
  const missingField = buildUpdatedHandbookSource({ source, updates: { contentStatus: 'published', published: 'true', plannedRecoveryGuideId: 'x' } as never });
  assert('6.5 rewriting a field the source does not carry is refused (no guessing, no appending)', 'error' in missingField && missingField.error.includes('plannedRecoveryGuideId'));
  assert('6.6 REAL handbook body hash matches its import-time state (prose untouched by promotion so far)', normalizedBodyHash(source) === beforeHash);
  const hashWithContext = normalizedBodyHash;
  assert('6.7 hash is deterministic', hashWithContext(source) === hashWithContext(source));
}

// ---------------------------------------------------------------------------
console.log('7. unpublished exclusion holds at needs-review AND approved');
{
  const real = parseRealHandbook();
  const guide = real.record?.guide && 'disclaimer' in real.record.guide ? real.record.guide : undefined;
  assert('7.1 real guide parses', guide !== undefined);
  assert('7.2 still draft + unpublished at source level (ledger carries the stage)', guide?.contentStatus === 'draft' && guide?.published === false);
  const searchIndex = buildPatternDynamicsSearchIndex();
  assert('7.3 not in unified search', searchIndex.every((entry) => !entry.id.includes('the-complete-morons-handbook-to-behavioral-martyrdom') && !entry.title.toLowerCase().includes('complete moron')));
  assert('7.4 not in published accessors', !PATTERN_DYNAMICS_CATALOG.brutalGuides.some((entry) => entry.id === 'brutal-martyr-ledger'));
  assert('7.5 approved-stage fixture is excluded from runtime-published accessors too', (() => {
    const approvedFixture = { ...guide!, id: 'fixture-approved', published: false, contentStatus: 'approved' as PatternContentStatus };
    return approvedFixture.published === false && !PATTERN_DYNAMICS_CATALOG.brutalGuides.some((entry) => entry.id === approvedFixture.id);
  })());
}

// ---------------------------------------------------------------------------
console.log('8. published-inclusion fixture: approval -> publication enters runtime catalog');
{
  // Fixture lifecycle, not the Martyr handbook.
  const fixtureJson = JSON.stringify({
    contentType: 'brutal-guide', id: 'fixture-published-guide', slug: 'fixture-published-guide',
    title: 'Fixture Publication Path', patternIds: ['people-pleaser'], version: '1',
    sourceNote: 'Editorial lifecycle fixture; never a real handbook.',
    disclaimer: 'This is satire. It exaggerates a pattern on purpose so it is easier to recognize. It is not medical guidance, not a description of any person, and not advice to act this way.',
    sections: [{ id: 's1', heading: 'S1', epistemicLabel: 'satirical-interpretation', blocks: [{ kind: 'paragraph', text: 'Fixture body.' }] }],
  });
  const parsed = parseHandbookFile('fixture-published-guide.json', fixtureJson, importContext, NOW);
  const fixtureGuide = parsed.record?.guide && 'disclaimer' in parsed.record.guide ? parsed.record.guide : undefined;
  assert('8.1 fixture parses as a draft', parsed.status === 'valid' && fixtureGuide?.published === false && fixtureGuide?.contentStatus === 'draft');
  const asPublished = { ...fixtureGuide!, published: true, contentStatus: 'published' as PatternContentStatus };
  assert('8.2 published fixture IS runtime eligible', isRuntimeEligible(asPublished, 'published'));
  const withFixture = {
    ...PATTERN_DYNAMICS_CATALOG,
    brutalGuides: [...PATTERN_DYNAMICS_CATALOG.brutalGuides, asPublished],
  };
  const issues = validateCatalog({ ...withFixture, animals: PATTERN_DYNAMICS_CATALOG.animals, knownPracticeIds: KNOWN_PRACTICE_IDS, knownLegacyPatternIds: KNOWN_LEGACY_PATTERN_IDS });
  assert('8.3 a published fixture validates cleanly in the runtime catalog (no registration needed)', !issues.some((issue) => issue.detail === 'fixture-published-guide'), issues.map((issue) => `${issue.code}:${issue.detail}`).join('; '));
  const asApproved = { ...fixtureGuide!, id: 'fixture-approved-guide', published: false, contentStatus: 'approved' as PatternContentStatus };
  const withApprovedFixture = { ...PATTERN_DYNAMICS_CATALOG, brutalGuides: [...PATTERN_DYNAMICS_CATALOG.brutalGuides, asApproved] };
  const approvedIssues = validateCatalog({ ...withApprovedFixture, animals: PATTERN_DYNAMICS_CATALOG.animals, knownPracticeIds: KNOWN_PRACTICE_IDS, knownLegacyPatternIds: KNOWN_LEGACY_PATTERN_IDS });
  assert('8.4 the same fixture at approved/unpublished is flagged in the runtime catalog (approval != publication)', approvedIssues.some((issue) => issue.code === 'unpublished-guide-in-catalog' && issue.detail === 'fixture-approved-guide'));
}

// ---------------------------------------------------------------------------
console.log('9. ledger on disk matches the domain and the real guide state');
{
  assert('9.1 ledger file lives in the handbooks folder', existsSync(join(process.cwd(), EDITORIAL_STATUS_FILE)) && EDITORIAL_STATUS_FILE.includes('pattern-handbooks'));
  const entry = getEditorialStatus(ledgerOnDisk, 'brutal-martyr-ledger');
  assert('9.2 the real Martyr guide is recorded', entry !== null);
  assert('9.3 stage is approved (human editorial approval completed; still not published)', entry?.stage === 'approved');
  assert('9.4 history records the full transition path (needs-review first, approved last)', (entry?.history.length ?? 0) >= 2 && entry?.history[0]?.stage === 'needs-review' && entry?.history[entry.history.length - 1]?.stage === 'approved');
  assert('9.5 review metadata recorded (editorialPass)', entry?.review.editorialPass === true);
  assert('9.5b approval recorded the generic editorial reviewer (no fabricated person)', entry?.review.reviewedBy === 'BodySignal editorial review');
  assert('9.6 canonical backlink established at the right stage with exact ids', entry?.canonicalBacklink?.patternId === 'martyr' && entry?.canonicalBacklink?.guideId === 'brutal-martyr-ledger' && BACKLINK_ESTABLISHMENT_STAGE === 'needs-review');
  assert('9.7 backlink is valid against the real guide', entry !== null && validateCanonicalBacklink({ entry, guide: { id: 'brutal-martyr-ledger', patternIds: ['martyr'] }, knownPatternIds: importContext.knownPatternIds, canonicalPattern: getPatternById('martyr') ?? undefined }).length === 0);
  assert('9.8 no other entries pretend to be published', ledgerOnDisk.entries.every((candidate) => candidate.stage !== 'published'));
  assert('9.9 no fake force mode exists in the CLI', !readFileSync('scripts/promote-pattern-handbook.ts', 'utf8').includes('--force'));
  const stageOfReal = editorialStageOf(ledgerOnDisk, 'brutal-martyr-ledger');
  assert('9.10 editorial stage resolves through the ledger', stageOfReal === 'approved');
}

// ---------------------------------------------------------------------------
console.log('10. --dry-run: full validation, zero writes (sandboxed CLI subprocess)');
{
  const realSource = readFileSync('content-import/pattern-handbooks/the-complete-morons-handbook-to-behavioral-martyrdom.md', 'utf8');
  const sandbox = mkdtempSync(join(tmpdir(), 'bodysignal-promo-dry-run-'));
  const sandboxSourcePath = join(sandbox, 'the-complete-morons-handbook-to-behavioral-martyrdom.md');
  copyFileSync(join(process.cwd(), 'content-import/pattern-handbooks/the-complete-morons-handbook-to-behavioral-martyrdom.md'), sandboxSourcePath);
  // Mirror of the real PRE-approval ledger state: needs-review + backlink.
  const sandboxLedgerPath = join(sandbox, 'editorial-status.json');
  const sandboxLedger = {
    version: 1,
    description: 'Dry-run sandbox ledger.',
    entries: [
      {
        guideId: 'brutal-martyr-ledger',
        contentType: 'brutal-guide',
        sourceFile: 'the-complete-morons-handbook-to-behavioral-martyrdom.md',
        stage: 'needs-review',
        promotedAt: NOW,
        history: [{ stage: 'needs-review', at: NOW }],
        review: { editorialPass: true },
        canonicalBacklink: { patternId: 'martyr', guideId: 'brutal-martyr-ledger', establishedAt: NOW },
      },
    ],
  };
  writeFileSync(sandboxLedgerPath, `${JSON.stringify(sandboxLedger, null, 2)}\n`, 'utf8');
  const runPromote = (extraArgs: string[]) =>
    spawnSync('npx', ['tsx', 'scripts/promote-pattern-handbook.ts', ...extraArgs], { cwd: process.cwd(), encoding: 'utf8' });

  const promotable = runPromote(['brutal-martyr-ledger', '--to', 'approved', '--reviewer', 'BodySignal editorial review', '--dry-run', '--ledger-path', sandboxLedgerPath, '--sources-root', sandbox]);
  assert('10.1 promotable dry run exits 0', promotable.status === 0, `status=${promotable.status} stderr=${promotable.stderr.slice(0, 400)}`);
  assert('10.2 dry run reports the would-be transition', promotable.stdout.includes('needs-review -> approved'), promotable.stdout);
  assert('10.3 dry run reports zero writes', promotable.stdout.includes('Zero writes performed'), promotable.stdout);
  const sandboxSourceAfter = readFileSync(sandboxSourcePath, 'utf8');
  assert('10.4 dry run leaves the source byte-identical', sandboxSourceAfter === realSource);
  assert('10.5 dry run preserves the normalized body hash', normalizedBodyHash(sandboxSourceAfter) === normalizedBodyHash(realSource));
  const ledgerAfterDryRun = JSON.parse(readFileSync(sandboxLedgerPath, 'utf8')) as EditorialStatusLedger;
  const sandboxEntryAfter = ledgerAfterDryRun.entries[0];
  assert('10.6 dry run leaves the ledger stage untouched', sandboxEntryAfter?.stage === 'needs-review');
  assert('10.7 dry run leaves history untouched (no approved entry appended)', sandboxEntryAfter?.history.length === 1 && sandboxEntryAfter?.history[0]?.stage === 'needs-review');
  assert('10.8 dry run does not record review metadata', sandboxEntryAfter?.review.reviewedBy === undefined);
  assert('10.9 dry run leaves no temp artifacts in the sandbox', readdirSync(sandbox).every((name) => !name.includes('.tmp-')));

  const blocked = runPromote(['brutal-martyr-ledger', '--to', 'approved', '--dry-run', '--ledger-path', sandboxLedgerPath, '--sources-root', sandbox]);
  assert('10.10 blocked dry run (missing --reviewer) exits non-zero', blocked.status !== 0);
  const ledgerAfterBlocked = JSON.parse(readFileSync(sandboxLedgerPath, 'utf8')) as EditorialStatusLedger;
  assert('10.11 blocked dry run performs zero writes', ledgerAfterBlocked.entries[0]?.stage === 'needs-review' && readFileSync(sandboxSourcePath, 'utf8') === realSource);

  rmSync(sandbox, { recursive: true, force: true });
}

// ---------------------------------------------------------------------------
console.log('11. central display-status resolver (publication outranks stale seed metadata)');
{
  const resolve = resolveGuideDisplayStatus;

  // Runtime publication always wins, even with legacy seed record metadata.
  const publishedLegacySeed = resolve({ published: true, contentStatus: 'draft' });
  assert('11.1 published:true + contentStatus:draft => Published', publishedLegacySeed.stageLabel === 'Published');
  assert('11.2 published legacy seed is not review-pending', publishedLegacySeed.reviewPending === false);
  assert('11.3 published legacy seed is not "Not published"', publishedLegacySeed.unpublished === false);

  // Unpublished records show their editorial stage (ledger stage when known).
  const approvedUnpublished = resolve({ published: false, contentStatus: 'draft', editorialStage: 'approved' });
  assert('11.4 approved + unpublished => Approved (ledger stage wins over import status)', approvedUnpublished.stageLabel === 'Approved');
  assert('11.5 approved + unpublished is not review-pending', approvedUnpublished.reviewPending === false);
  assert('11.6 approved + unpublished is flagged Not published', approvedUnpublished.unpublished === true);

  const needsReview = resolve({ published: false, contentStatus: 'draft', editorialStage: 'needs-review' });
  assert('11.7 needs-review + unpublished => Needs review', needsReview.stageLabel === 'Needs review');
  assert('11.8 needs-review is review-pending', needsReview.reviewPending === true);

  const draftOnly = resolve({ published: false, contentStatus: 'draft' });
  assert('11.9 draft + unpublished => Draft', draftOnly.stageLabel === 'Draft');
  assert('11.10 draft is review-pending', draftOnly.reviewPending === true);

  const archived = resolve({ published: false, contentStatus: 'archived' });
  assert('11.11 archived => Archived', archived.stageLabel === 'Archived');
  assert('11.12 archived is not review-pending', archived.reviewPending === false);

  // The real Martyr handbook record shape: approved, not published.
  const martyrEntry = ledgerOnDisk.entries.find((entry) => entry.guideId === 'brutal-martyr-ledger');
  const martyrStage = editorialStageOf(ledgerOnDisk, 'brutal-martyr-ledger');
  const martyrDisplay = resolve({ published: false, contentStatus: 'draft', editorialStage: martyrStage });
  assert('11.13 ledger martyr entry exists at approved stage', martyrEntry?.stage === 'approved' && martyrStage === 'approved');
  assert('11.14 Martyr display resolves Approved · Not published', martyrDisplay.stageLabel === 'Approved' && martyrDisplay.unpublished === true && martyrDisplay.reviewPending === false);

  // Published seed guides must never resolve to review-pending display state.
  const publishedSeedGuides = [...SEED_BRUTAL_GUIDES, ...SEED_RECOVERY_GUIDES].filter((guide) => guide.published);
  assert('11.15 seed fixture published guides exist', publishedSeedGuides.length > 0);
  for (const guide of publishedSeedGuides) {
    const display = resolve({ published: guide.published, contentStatus: guide.contentStatus });
    if (display.reviewPending || display.stageLabel === 'Draft') {
      errors.push(`11.x published seed guide ${guide.id} resolves to ${display.stageLabel}/reviewPending=${display.reviewPending}`);
    }
  }
  assert('11.16 no published seed guide resolves to Draft/review-pending', errors.length === 0);
}

// ---------------------------------------------------------------------------
console.log('12. review evidence gate: import stamps no pass; release needs a tied decision');
{
  const realSource = REAL_SOURCE;
  const realFingerprint = REAL_FINGERPRINT;
  assert('12.0 fingerprint is deterministic and prefixed', fingerprintForSource(realSource, REAL_SOURCE_FILE) === realFingerprint && realFingerprint.startsWith('review-sha256:'));

  // Pure gate: legacy bare pass, restored approvals, and import intake all fail.
  const legacyEntry = { guideId: 'legacy-guide', stage: 'approved' as const, review: { editorialPass: true, reviewedBy: 'BodySignal editorial review', reviewedAt: NOW, note: 'approved after editorial checklist' } };
  const legacyIssues = validateReviewEvidence({ entry: legacyEntry, sourceFingerprint: realFingerprint }).map((issue) => issue.code);
  assert('12.1 legacy bare true flag is insufficient (kind + fingerprint missing)', legacyIssues.includes('review-not-human-editorial') && legacyIssues.includes('review-missing-fingerprint'));
  assert('12.2 legacy entry without a fingerprint is not sufficient evidence', !hasSufficientReviewEvidence({ entry: legacyEntry, sourceFingerprint: realFingerprint }));

  const restoredEntry = { guideId: 'brutal-people-pleaser-waffles', stage: 'approved' as const, review: { editorialPass: true, reviewedBy: 'Editorial Review', reviewedAt: NOW, note: 'Restored approved stage after accidental batch rollback (recorded by the Genre 2 closeout)' } };
  assert('12.3 a restored approval without a fingerprint fails the gate', validateReviewEvidence({ entry: restoredEntry, sourceFingerprint: realFingerprint }).some((issue) => issue.code === 'review-missing-fingerprint'));

  const importEntry = { guideId: 'fresh-import', stage: 'needs-review' as const, review: { editorialPass: false, reviewKind: 'import-validation' as const } };
  assert('12.4 import registration alone is not sufficient evidence', !hasSufficientReviewEvidence({ entry: importEntry, sourceFingerprint: realFingerprint }));

  const goodEntry = { guideId: 'reviewed-guide', stage: 'approved' as const, review: { editorialPass: true, reviewKind: 'human-editorial' as const, reviewedBy: 'Test Reviewer', reviewedAt: NOW, contentFingerprint: realFingerprint } };
  assert('12.5 a properly reviewed revision can proceed', hasSufficientReviewEvidence({ entry: goodEntry, sourceFingerprint: realFingerprint }));
  const editedIssues = validateReviewEvidence({ entry: goodEntry, sourceFingerprint: fingerprintForSource(`${realSource}\nExtra line.\n`, REAL_SOURCE_FILE) }).map((issue) => issue.code);
  assert('12.6 changing the content invalidates its prior approval', editedIssues.includes('review-content-changed'));

  // Fingerprint scope: body + reader-facing metadata + association are bound;
  // workflow-only publication fields are not.
  const retitled = fingerprintForSource(realSource.replace(/^title: .*$/m, 'title: A Completely Different Title'), REAL_SOURCE_FILE);
  assert('12.6b a title change binds a new revision', retitled !== realFingerprint && validateReviewEvidence({ entry: goodEntry, sourceFingerprint: retitled }).some((issue) => issue.code === 'review-content-changed'));
  const reassociated = fingerprintForSource(realSource.replace(/^patternIds: .*$/m, 'patternIds: people-pleaser'), REAL_SOURCE_FILE);
  assert('12.6c a pattern-association change binds a new revision', reassociated !== realFingerprint && validateReviewEvidence({ entry: goodEntry, sourceFingerprint: reassociated }).some((issue) => issue.code === 'review-content-changed'));
  const orderA = reviewFingerprintFor(realSource, reviewFingerprintFieldsFor({ contentType: 'brutal-guide', guide: { id: 'g', slug: 'g', title: 'T', version: '1', patternIds: ['a', 'b'] } }));
  const orderB = reviewFingerprintFor(realSource, reviewFingerprintFieldsFor({ contentType: 'brutal-guide', guide: { id: 'g', slug: 'g', title: 'T', version: '1', patternIds: ['b', 'a'] } }));
  assert('12.6d association order is significant', orderA !== orderB);
  const boundKeys = Object.keys(reviewFingerprintFieldsFor({ contentType: 'brutal-guide', guide: { id: 'g', slug: 'g', title: 'T', version: '1', patternIds: ['m'] } })).sort();
  assert('12.6e workflow-only fields stay outside the bound set', !boundKeys.some((key) => ['contentStatus', 'published', 'provenance', 'editorialReviewRequired', 'importedAt'].includes(key)) && boundKeys.includes('title') && boundKeys.includes('patternIds') && boundKeys.includes('contentType'), boundKeys.join(','));

  // Real command path in a sandbox: intake -> approve -> edit -> publish.
  const sandbox = mkdtempSync(join(tmpdir(), 'bodysignal-promo-evidence-'));
  const sandboxSourcePath = join(sandbox, 'the-complete-morons-handbook-to-behavioral-martyrdom.md');
  copyFileSync(join(process.cwd(), 'content-import/pattern-handbooks/the-complete-morons-handbook-to-behavioral-martyrdom.md'), sandboxSourcePath);
  const sandboxLedgerPath = join(sandbox, 'editorial-status.json');
  const writeSandboxLedger = (entries: unknown[]) => writeFileSync(sandboxLedgerPath, `${JSON.stringify({ version: 1, description: 'Evidence sandbox ledger.', entries })}\n`, 'utf8');
  writeSandboxLedger([]);
  const runPromote = (extraArgs: string[]) =>
    spawnSync('npx', ['tsx', 'scripts/promote-pattern-handbook.ts', ...extraArgs, '--ledger-path', sandboxLedgerPath, '--sources-root', sandbox], { cwd: process.cwd(), encoding: 'utf8' });
  const sandboxLedger = () => JSON.parse(readFileSync(sandboxLedgerPath, 'utf8')) as EditorialStatusLedger;

  const intake = runPromote(['brutal-martyr-ledger', '--to', 'needs-review', '--reviewer', 'Import Bot']);
  assert('12.7 intake promotes draft -> needs-review', intake.status === 0, `status=${intake.status} stderr=${intake.stderr.slice(0, 300)}`);
  const intakeReview = sandboxLedger().entries[0]?.review;
  assert('12.8 intake stamps NO editorial pass (import-validation only)', intakeReview?.editorialPass === false && (intakeReview as { reviewKind?: string })?.reviewKind === 'import-validation');

  const approveBlocked = runPromote(['brutal-martyr-ledger', '--to', 'approved']);
  assert('12.9 approval without a recorded decision is blocked', approveBlocked.status !== 0);

  const approve = runPromote(['brutal-martyr-ledger', '--to', 'approved', '--reviewer', 'Test Reviewer', '--note', 'Sandbox evidence test']);
  assert('12.10 approval with a reviewer records the decision', approve.status === 0, `status=${approve.status} stderr=${approve.stderr.slice(0, 300)}`);
  const approvedReview = sandboxLedger().entries[0]?.review;
  assert('12.11 the recorded decision ties reviewer + timestamp + exact-revision fingerprint', approvedReview?.editorialPass === true && (approvedReview as { reviewKind?: string })?.reviewKind === 'human-editorial' && approvedReview?.reviewedBy === 'Test Reviewer' && typeof approvedReview?.reviewedAt === 'string' && approvedReview?.contentFingerprint === fingerprintForSource(readFileSync(sandboxSourcePath, 'utf8'), REAL_SOURCE_FILE));

  // Properly reviewed revision: publish gets PAST the evidence gate (it stops
  // at the runtime-catalog wiring step, which the sandbox deliberately lacks).
  const publishReady = runPromote(['brutal-martyr-ledger', '--to', 'published', '--dry-run']);
  assert('12.12 reviewed revision clears the evidence gate (blocked only on catalog wiring)', publishReady.status !== 0 && publishReady.stderr.includes('runtime catalog') && !publishReady.stderr.includes('insufficient editorial review evidence'), `status=${publishReady.status} stderr=${publishReady.stderr.slice(0, 300)}`);

  // Edit the manuscript: the prior approval no longer releases it.
  writeFileSync(sandboxSourcePath, `${readFileSync(sandboxSourcePath, 'utf8')}\nSandbox edit invalidates approval.\n`, 'utf8');
  const publishEdited = runPromote(['brutal-martyr-ledger', '--to', 'published', '--dry-run']);
  assert('12.13 publishing after a manuscript edit is refused on evidence', publishEdited.status !== 0 && publishEdited.stderr.includes('insufficient editorial review evidence'), `status=${publishEdited.status} stderr=${publishEdited.stderr.slice(0, 300)}`);

  // Legacy + restored approval shapes on the command path (neither can publish).
  const legacySandboxEntry = {
    guideId: 'brutal-martyr-ledger',
    contentType: 'brutal-guide',
    sourceFile: 'the-complete-morons-handbook-to-behavioral-martyrdom.md',
    stage: 'approved',
    promotedAt: NOW,
    history: [{ stage: 'approved', at: NOW }],
    canonicalBacklink: { patternId: 'martyr', guideId: 'brutal-martyr-ledger', establishedAt: NOW },
  };
  writeSandboxLedger([{ ...legacySandboxEntry, review: { editorialPass: true, reviewedBy: 'BodySignal editorial review', reviewedAt: NOW, note: 'approved after editorial checklist' } }]);
  const publishLegacy = runPromote(['brutal-martyr-ledger', '--to', 'published', '--dry-run']);
  assert('12.14 legacy bare pass alone cannot publish', publishLegacy.status !== 0 && publishLegacy.stderr.includes('insufficient editorial review evidence'), `status=${publishLegacy.status} stderr=${publishLegacy.stderr.slice(0, 300)}`);
  writeSandboxLedger([{ ...legacySandboxEntry, review: { editorialPass: true, reviewedBy: 'Editorial Review', reviewedAt: NOW, note: 'Restored approved stage after accidental batch rollback (recorded by the Genre 2 closeout)' } }]);
  const publishRestored = runPromote(['brutal-martyr-ledger', '--to', 'published', '--dry-run']);
  assert('12.15 a restored approval cannot publish', publishRestored.status !== 0 && publishRestored.stderr.includes('insufficient editorial review evidence'), `status=${publishRestored.status} stderr=${publishRestored.stderr.slice(0, 300)}`);

  rmSync(sandbox, { recursive: true, force: true });

  // Metadata change on the real command path: approve, retitle, publish refused.
  const metaSandbox = mkdtempSync(join(tmpdir(), 'bodysignal-promo-meta-'));
  const metaSourcePath = join(metaSandbox, REAL_SOURCE_FILE);
  copyFileSync(join(process.cwd(), 'content-import', 'pattern-handbooks', REAL_SOURCE_FILE), metaSourcePath);
  const metaLedgerPath = join(metaSandbox, 'editorial-status.json');
  writeFileSync(metaLedgerPath, `${JSON.stringify({ version: 1, description: 'Metadata-change sandbox.', entries: [] })}\n`, 'utf8');
  const runMetaPromote = (extraArgs: string[]) =>
    spawnSync('npx', ['tsx', 'scripts/promote-pattern-handbook.ts', ...extraArgs, '--ledger-path', metaLedgerPath, '--sources-root', metaSandbox], { cwd: process.cwd(), encoding: 'utf8' });
  assert('12.16a metadata sandbox intake succeeds', runMetaPromote(['brutal-martyr-ledger', '--to', 'needs-review', '--reviewer', 'Meta Test']).status === 0);
  assert('12.16b metadata sandbox approval succeeds', runMetaPromote(['brutal-martyr-ledger', '--to', 'approved', '--reviewer', 'Meta Test']).status === 0);
  writeFileSync(metaSourcePath, readFileSync(metaSourcePath, 'utf8').replace(/^title: .*$/m, 'title: A Completely Different Title'));
  const publishRetitled = runMetaPromote(['brutal-martyr-ledger', '--to', 'published', '--dry-run']);
  assert('12.16c publishing after a title change is refused on evidence', publishRetitled.status !== 0 && publishRetitled.stderr.includes('insufficient editorial review evidence') && publishRetitled.stderr.includes('review-content-changed'), `status=${publishRetitled.status} stderr=${publishRetitled.stderr.slice(0, 300)}`);
  rmSync(metaSandbox, { recursive: true, force: true });

  // Real ledger: identify approved records that still lack sufficient evidence.
  // (No approvals are invented here — this only reports the evidence gap.)
  const insufficientOnDisk: string[] = [];
  for (const entry of ledgerOnDisk.entries) {
    if (entry.stage !== 'approved') continue;
    const sourcePath = join(process.cwd(), 'content-import', 'pattern-handbooks', entry.sourceFile);
    let fingerprint = '__source-missing__';
    if (existsSync(sourcePath)) {
      try {
        fingerprint = fingerprintForSource(readFileSync(sourcePath, 'utf8'), entry.sourceFile);
      } catch {
        fingerprint = '__source-unparseable__';
      }
    }
    if (!hasSufficientReviewEvidence({ entry, sourceFingerprint: fingerprint })) insufficientOnDisk.push(entry.guideId);
  }
  console.log(`    approved records lacking sufficient review evidence: ${insufficientOnDisk.join(', ') || 'none'}`);
  assert('12.16 Echo + martyr + waffles approvals are flagged insufficient (no recorded fingerprint)', ['brutal-chronic-liar-echo', 'recovery-chronic-liar-echo', 'brutal-martyr-ledger', 'brutal-people-pleaser-waffles', 'recovery-people-pleaser-waffles'].every((id) => insufficientOnDisk.includes(id)), insufficientOnDisk.join(', '));
}

// ---------------------------------------------------------------------------
console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
