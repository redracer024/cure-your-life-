/**
 * Genre 7 (IDENTITY / VISIBILITY) handbook import tests.
 *
 * AUTHORITATIVE ROSTER: content-import/pattern-library/handbook-production-plan.ts
 * genre 'identity-visibility' — 8 intended members.
 *
 *   NEW DEFINITIVE PAIR (2): The Naive One (BodySignal_Naive_One_Editorial_
 *     Package.md) and The Fantasy-Prone One (BodySignal_Fantasy_Prone_Companion_
 *     Editorial_Package.md — companion format: same BEGIN/END marked-body
 *     contract, canonical named in `source_title`). Both gate-verified and
 *     imported verbatim (4 manuscripts, needs-review, unpublished); both
 *     pre-existing canonicals were REUSED, not re-created, and their
 *     centers/distinctions/context were reconciled from the packages.
 *   EXISTING DEFINITIVE PAIR (6, audit-only): Invisible One, Self-Abandoner,
 *     Approval Seeker, Chronic Comparer, Mask, Performer — already imported
 *     in earlier batches. No re-import, no re-registration, no lifecycle
 *     change, no duplicate guide pairs.
 *
 * Source-variant safety (§5): each package resolves with exactly one
 * candidate, so no numbered-copy ambiguity exists to resolve; if a variant
 * ever appears the shared resolver verifies content before selecting.
 *
 * Prose is never rewritten; only mechanical transforms (frontmatter, H1 title
 * normalization to the opening ## section heading, epistemic markers) are
 * allowed and are recomputed in the expectations.
 *
 * Node-side only (tsx). No writes anywhere; no publication actions.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';

import { resolveEditorialPackage } from '../content-import/pattern-library/editorialPackageResolver';
import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS, getPatternById } from '../src/lib/patterns/catalog';
import { parseHandbookFile, type HandbookImportContext, type ParsedHandbookRecord } from '../src/lib/patterns/handbookImport';
import { parseEditorialStatusLedger, editorialStageOf, EDITORIAL_STATUS_FILE } from '../src/lib/patterns/editorialPromotion';
import { normalizedBodyHash } from '../src/lib/patterns/handbookHash';
import { buildHandbookBoard, validateHandbookPair, type BoardGuideInput } from '../content-import/pattern-library/handbookProductionBoard';
import { HANDBOOK_GENRES } from '../content-import/pattern-library/handbook-production-plan';
import { SEED_PATTERN_RELATIONS } from '../src/lib/patterns/relationshipGraph';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const HANDBOOK_DIR = 'content-import/pattern-handbooks';
const NAIVE_PKG = '/home/ni/Downloads/BodySignal_Naive_One_Editorial_Package.md';
const FANTASY_PKG = '/home/ni/Downloads/BodySignal_Fantasy_Prone_Companion_Editorial_Package.md';

type MemberState = 'NEW DEFINITIVE PAIR' | 'EXISTING DEFINITIVE PAIR';

interface GuideSpec {
  id: string;
  file: string;
  slug: string;
  title?: string;
  subtitle?: string;
  animalId: string;
  sha256?: string;
}

interface MemberSpec {
  name: string;
  canonicalId: string;
  state: MemberState;
  satirical?: GuideSpec;
  recovery?: GuideSpec;
  /** Exact approved package path for live body-fidelity resolution. */
  pkgPath?: string;
  /** Package opens with H1 + paragraph preamble → H1 reinserted as opening ##. */
  h1Convention?: boolean;
  satiricalAnchors?: string[];
  recoveryAnchors?: string[];
  /** Canonical-center phrase that must be present in the canonical description. */
  centerPhrase?: string;
  /** Neighbor concepts the canonical must explicitly distinguish itself from. */
  distinguishesFrom?: string[];
  /** Graph edge pairs the package establishes. */
  graphPairs?: [string, string][];
  /** Pre-existing pair imported by an earlier batch (audit-only). */
  preExisting?: {
    status: string;
    published: boolean;
    /** true when the imported pair records a candidate backlink (published seed slot untouched). */
    candidateBacklink: boolean;
  };
}

const SPECS: MemberSpec[] = [
  {
    name: 'The Invisible One',
    canonicalId: 'invisible-one',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: { id: 'brutal-invisible-one-claude', file: 'sorry-did-you-say-something.md', slug: 'sorry-did-you-say-something', animalId: '' },
    recovery: { id: 'recovery-invisible-one-claude', file: 'claudes-guide-to-taking-up-a-little-space.md', slug: 'claudes-guide-to-taking-up-a-little-space', animalId: '' },
    preExisting: { status: 'needs-review', published: false, candidateBacklink: false },
  },
  {
    name: 'The Self-Abandoner',
    canonicalId: 'self-abandoner',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: { id: 'brutal-self-abandoner-house-with-someone-elses-furniture', file: 'the-house-with-someone-elses-furniture.md', slug: 'the-house-with-someone-elses-furniture', animalId: '' },
    recovery: { id: 'recovery-self-abandoner-put-yourself-back-in-the-decision', file: 'put-yourself-back-in-the-decision.md', slug: 'put-yourself-back-in-the-decision', animalId: '' },
    preExisting: { status: 'draft', published: true, candidateBacklink: true },
  },
  {
    name: 'The Approval Seeker',
    canonicalId: 'approval-seeker',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: { id: 'brutal-approval-seeker-clapping-for-your-own-captivity', file: 'clapping-for-your-own-captivity.md', slug: 'clapping-for-your-own-captivity', animalId: '' },
    recovery: { id: 'recovery-approval-seeker-without-a-standing-ovation', file: 'a-life-that-does-not-need-a-standing-ovation.md', slug: 'a-life-that-does-not-need-a-standing-ovation', animalId: '' },
    preExisting: { status: 'draft', published: false, candidateBacklink: false },
  },
  {
    name: 'Chronic Comparer',
    canonicalId: 'chronic-comparer',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: { id: 'brutal-chronic-comparer-keeping-score', file: 'keeping-score-in-a-game-nobody-else-is-playing.md', slug: 'keeping-score-in-a-game-nobody-else-is-playing', animalId: '' },
    recovery: { id: 'recovery-chronic-comparer-your-life-your-measures', file: 'your-life-your-measures.md', slug: 'your-life-your-measures', animalId: '' },
    preExisting: { status: 'draft', published: true, candidateBacklink: false },
  },
  {
    name: 'The Naive One',
    canonicalId: 'the-naive-one',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: NAIVE_PKG,
    h1Convention: true,
    satirical: {
      id: 'brutal-naive-one-visitor-approved-access',
      file: 'the-visitor-has-approved-their-own-access.md',
      slug: 'the-visitor-has-approved-their-own-access',
      title: 'The Visitor Has Approved Their Own Access',
      subtitle: "The Naive One's guide to using a pleasant introduction as a complete background check",
      animalId: 'fawna-fawn',
      sha256: 'f0eae2faf1ab801066ebf57a7a47b1ee20136d4a0e6e88c4147c11e0827ad9ef',
    },
    recovery: {
      id: 'recovery-naive-one-keep-the-kindness',
      file: 'keep-the-kindness-check-the-terms.md',
      slug: 'keep-the-kindness-check-the-terms',
      title: 'Keep the Kindness. Check the Terms.',
      subtitle: 'Recovery for unexamined trust',
      animalId: 'fawna-fawn',
      sha256: 'd37c47f9ccb8835ad8f1c67aca01551984a22910f0e47d687541341cccf1d13d',
    },
    satiricalAnchors: [
      'Fawna, your fictional fawn, runs the visitor desk.',
      'their shoes have apparently completed an extensive certification program',
    ],
    recoveryAnchors: [
      'You can be warm without handing over what you cannot afford to lose.',
      'Hope does not require unlimited access.',
    ],
    centerPhrase: 'granting consequential trust or access on insufficient evidence, then discounting relevant contrary information rather than revising the specific decision',
    distinguishesFrom: ['Approval Seeker', 'Enabler', 'White Knight', 'Compulsive Forgiver', 'Boundary-Less One', 'Cynic'],
    graphPairs: [
      ['the-naive-one', 'approval-seeker'],
      ['the-naive-one', 'the-enabler'],
      ['the-naive-one', 'the-white-knight'],
      ['the-naive-one', 'the-boundary-less-one'],
      ['the-naive-one', 'cynic'],
      ['the-naive-one', 'hypervigilant-one'],
    ],
  },
  {
    name: 'The Fantasy-Prone One',
    canonicalId: 'the-fantasy-prone-one',
    state: 'NEW DEFINITIVE PAIR',
    pkgPath: FANTASY_PKG,
    h1Convention: false,
    satirical: {
      id: 'brutal-fantasy-prone-nobody-else-received-the-script',
      file: 'nobody-else-received-the-script.md',
      slug: 'nobody-else-received-the-script',
      title: 'Nobody Else Received the Script',
      subtitle: 'The Ultimate Guide to Running a Relationship With an Entirely Imaginary Cast',
      animalId: 'uma-unicorn',
      sha256: '83b9db8d0217e0b69c1d948c10ff6e5cc78a84debc9378b77f1049f8030dac1f',
    },
    recovery: {
      id: 'recovery-fantasy-prone-let-the-real-person-answer',
      file: 'let-the-real-person-answer.md',
      slug: 'let-the-real-person-answer',
      title: 'Let the Real Person Answer',
      subtitle: "Uma's Guide to Keeping Your Imagination Without Making Everybody Live Inside It",
      animalId: 'uma-unicorn',
      sha256: 'cdb706dfb8ff4fb6c1156fcf4868752762d54586ff8c961fcac097b1f82719a3',
    },
    satiricalAnchors: [
      'Uma, your fictional unicorn, runs the studio.',
      'Welcome to a production in which you write both sides, then resent the cast for improvising.',
    ],
    recoveryAnchors: [
      'You do not owe anyone an empty head.',
      'Uma keeps the studio. The door opens onto a conversation she cannot direct.',
    ],
    centerPhrase: 'imagined interpersonal script or idealized alternative to displace feasible participation',
    distinguishesFrom: ['Dreamer', 'Living by the Story', 'Silenced One', 'Serial Fixer', 'Chronic Comparer'],
    graphPairs: [
      ['the-fantasy-prone-one', 'the-self-silencer'],
      ['the-fantasy-prone-one', 'serial-fixer'],
      ['the-fantasy-prone-one', 'chronic-comparer'],
    ],
  },
  {
    name: 'The Mask',
    canonicalId: 'the-mask',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: { id: 'brutal-mask-fine-is-the-costume', file: 'fine-is-the-costume.md', slug: 'fine-is-the-costume', animalId: '' },
    recovery: { id: 'recovery-mask-let-the-relevant-truth-in', file: 'let-the-relevant-truth-into-the-room.md', slug: 'let-the-relevant-truth-into-the-room', animalId: '' },
    preExisting: { status: 'draft', published: false, candidateBacklink: false },
  },
  {
    name: 'The Performer',
    canonicalId: 'the-performer',
    state: 'EXISTING DEFINITIVE PAIR',
    satirical: { id: 'brutal-performer-the-show-is-excellent', file: 'the-show-is-excellent-the-answer-is-missing.md', slug: 'the-show-is-excellent-the-answer-is-missing', animalId: '' },
    recovery: { id: 'recovery-performer-give-an-accurate-answer', file: 'give-an-accurate-answer-even-if-it-does-not-land.md', slug: 'give-an-accurate-answer-even-if-it-does-not-land', animalId: '' },
    preExisting: { status: 'draft', published: false, candidateBacklink: false },
  },
];

const ROSTER_IDS = [
  'invisible-one', 'self-abandoner', 'approval-seeker', 'chronic-comparer',
  'the-naive-one', 'the-fantasy-prone-one', 'the-mask', 'the-performer',
];

// ---------------------------------------------------------------------------
// Authority: the production plan itself must carry the eight-member roster.
// ---------------------------------------------------------------------------

console.log('--- Production plan roster (8 members) ---\n');
const genre7 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'identity-visibility');
assert(genre7, 'Genre 7 (identity-visibility) exists in the production plan');
const planRefs = (genre7?.refs ?? []).map((ref) => ref.targetPatternId);
assert(planRefs.length === 8, `Genre 7 carries exactly 8 intended editorial members (${planRefs.length})`);
assert(new Set(planRefs).size === 8, 'no duplicate genre-7 refs');
assert(ROSTER_IDS.every((id) => planRefs.includes(id)), `all eight member ids present in the plan (missing: ${ROSTER_IDS.filter((id) => !planRefs.includes(id)).join(', ') || 'none'})`);
assert(planRefs.every((id) => typeof id === 'string'), 'every Genre 7 ref resolves to a canonical id (no planned refs remain)');
assert((genre7?.refs ?? []).every((ref) => ref.kind === 'canonical'), 'Genre 7 leaves no explicitly-planned refs');
{
  const notes = genre7?.notes ?? '';
  assert(notes.includes('EDITORIALLY COMPLETE'), 'Genre 7 plan note records the editorial closeout');
  assert(notes.includes('all 8 intended members accounted for'), 'Genre 7 plan note records the 8/8 accounting');
  assert(!notes.includes('Await source'), 'Genre 7 plan note no longer carries an Await-source blocker');
  const naiveRef = (genre7?.refs ?? []).find((ref) => ref.ref === 'Naive One');
  assert((naiveRef?.note ?? '').includes('imported verbatim'), 'Naive One plan note records the verbatim import');
  const fantasyRef = (genre7?.refs ?? []).find((ref) => ref.ref === 'Fantasy-Prone One');
  assert((fantasyRef?.note ?? '').includes('imported verbatim') && (fantasyRef?.note ?? '').includes('companion-format'), 'Fantasy-Prone plan note records the companion-format verbatim import');
}

// Eight-member accounting: every member classifies into a repository-supported
// state and the counts must add to 8.
const accounting: Record<string, number> = {};
for (const spec of SPECS) accounting[spec.state] = (accounting[spec.state] ?? 0) + 1;
assert(SPECS.length === 8, 'eight editorial members classified');
assert(accounting['NEW DEFINITIVE PAIR'] === 2 && accounting['EXISTING DEFINITIVE PAIR'] === 6,
  `accounting totals: 2 new pairs + 6 existing pairs = 8: ${JSON.stringify(accounting)}`);
for (const spec of SPECS) {
  assert(ROSTER_IDS.includes(spec.canonicalId), `${spec.name}: classified member resolves into the eight-member roster`);
}

// ---------------------------------------------------------------------------
// Load truth
// ---------------------------------------------------------------------------

const importContext: HandbookImportContext = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
  existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
};

const ledgerResult = parseEditorialStatusLedger(readFileSync(EDITORIAL_STATUS_FILE, 'utf8'));
if (ledgerResult.status !== 'ok') {
  console.error('FATAL: editorial ledger failed to parse:', ledgerResult.errors);
  process.exit(1);
}
const ledger = ledgerResult.ledger;

interface LoadedGuide {
  spec: MemberSpec;
  kind: 'satirical' | 'recovery';
  raw: string;
  sha256: string;
  bodyHash: string;
  parsed: ParsedHandbookRecord;
}

const loadedGuides: LoadedGuide[] = [];
for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    if (!guideSpec) continue;
    const path = `${HANDBOOK_DIR}/${guideSpec.file}`;
    assert(existsSync(path), `${guideSpec.file}: source file exists at exact path`);
    if (!existsSync(path)) continue;
    const raw = readFileSync(path, 'utf8');
    const sha256 = createHash('sha256').update(raw, 'utf8').digest('hex');
    const kind = guideSpec === spec.satirical ? 'satirical' as const : 'recovery' as const;
    const result = parseHandbookFile(guideSpec.file, raw, importContext);
    assert(result.status === 'valid' && result.record, `${guideSpec.file}: parses valid (${result.status === 'valid' ? '' : result.errors.map((e) => e.code).join('; ')})`);
    if (result.status !== 'valid' || !result.record) continue;
    loadedGuides.push({ spec, kind, raw, sha256, bodyHash: normalizedBodyHash(raw), parsed: result.record });
  }
}
assert(loadedGuides.length === 16, `16 manuscripts loaded — 6 existing pairs (12) + 2 new pairs (4) (${loadedGuides.length})`);

// Duplicate audit: no source file claims two guide ids; no guide id claimed by
// two source files; no collision with the runtime guide registry.
{
  const seenFiles = new Set<string>();
  for (const guide of loadedGuides) {
    const file = guide.kind === 'satirical' ? guide.spec.satirical!.file : guide.spec.recovery!.file;
    assert(!seenFiles.has(file), `${file}: claimed exactly once in this batch`);
    seenFiles.add(file);
  }
  const runtimeIds = [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id);
  for (const guide of loadedGuides) {
    assert(!runtimeIds.includes(guide.parsed.guide.id), `${guide.parsed.guide.id}: no collision with the runtime guide registry`);
  }
}

// ---------------------------------------------------------------------------
// Package gates — both new members (§4 gate + §5 variant safety)
// ---------------------------------------------------------------------------

console.log('\n--- Package gate (Naive One) ---\n');
{
  const resolution = resolveEditorialPackage(NAIVE_PKG);
  assert(resolution.status === 'exact' || resolution.status === 'variant', `Naive package resolves (${resolution.status}${resolution.detail ? `: ${resolution.detail}` : ''})`);
  assert(resolution.status === 'exact' && resolution.candidates.length === 1, `Naive package has exactly one candidate — no numbered-copy ambiguity to resolve (§5) (${resolution.candidates.length})`);
  const raw = readFileSync(NAIVE_PKG, 'utf8');
  for (const marker of [
    '<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->',
    '<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->',
  ]) {
    assert(raw.includes(marker), `package carries marker ${marker}`);
  }
  for (const section of ['## Editorial assessment', '### Canonical center and limits', '| Neighbor | Distinction |', '### Animal and accuracy', '```yaml', '### Change record']) {
    assert(raw.includes(section), `package section present: ${section}`);
  }
  assert(raw.includes('canonical_name: The Naive One'), 'package metadata names the canonical');
  assert(raw.includes('satire_title: The Visitor Has Approved Their Own Access'), 'package metadata carries the satirical title');
  assert(raw.includes('recovery_title: Keep the Kindness. Check the Terms.'), 'package metadata carries the recovery title');
  assert(raw.includes('animal_name: Fawna') && raw.includes('animal_character: fictional_fawn'), 'package metadata carries the mascot decision');
  assert(raw.includes('reflection_scoring: none'), 'package declares unscored reflection');
  assert(raw.includes('Granting consequential trust or access on insufficient evidence, then discounting relevant contrary information rather than revising the specific decision.'), 'package carries the canonical center verbatim');
  const bodyOf = (begin: string, end: string) => raw.slice(raw.indexOf(begin) + begin.length, raw.indexOf(end)).trim();
  const satBody = bodyOf('<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->');
  const recBody = bodyOf('<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->');
  assert((satBody.match(/^## Chapter \d+/gm) ?? []).length === 8, `satirical body carries its 8 chapters (${(satBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert((recBody.match(/^## Chapter \d+/gm) ?? []).length === 12, `recovery body carries its 12 chapters (${(recBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert(raw.includes('satire_chapters: 8') && raw.includes('recovery_chapters: 12'), 'package metadata chapter counts match the bodies');
}

console.log('\n--- Package gate (Fantasy-Prone One, companion format) ---\n');
{
  const resolution = resolveEditorialPackage(FANTASY_PKG);
  assert(resolution.status === 'exact' || resolution.status === 'variant', `Fantasy-Prone package resolves (${resolution.status}${resolution.detail ? `: ${resolution.detail}` : ''})`);
  assert(resolution.status === 'exact' && resolution.candidates.length === 1, `Fantasy-Prone package has exactly one candidate — no variant conflict (§5) (${resolution.candidates.length})`);
  const raw = readFileSync(FANTASY_PKG, 'utf8');
  for (const marker of [
    '<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->',
    '<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->',
  ]) {
    assert(raw.includes(marker), `package carries marker ${marker}`);
  }
  // Companion-format variant of the established package contract (§4): same
  // marked bodies and metadata roles, canonical named in source_title.
  assert(raw.includes('# BodySignal: The Fantasy-Prone One — Editorial Companion'), 'package names the exact canonical in its title');
  assert(raw.includes('source_title: The Fantasy-Prone One'), 'package metadata names the canonical');
  assert(raw.includes('proposed_id: fantasy_prone'), 'package metadata carries the proposed id');
  for (const section of ['## Editorial assessment', '**Teaching center:**', '| Neighbor | Distinction |', '## Context and accuracy', '```yaml', '## Source adaptation record']) {
    assert(raw.includes(section), `package section present: ${section}`);
  }
  assert(raw.includes('name: Uma') && raw.includes('animal: fictional_unicorn') && raw.includes('distinct_from: Una_in_Living_by_the_Story'), 'package metadata carries the mascot decision and its distinctness');
  assert(raw.includes('scored: false'), 'package declares unscored reflection');
  assert(raw.includes('Repeatedly allowing an imagined interpersonal script or idealized alternative to displace feasible participation'), 'package carries the teaching center verbatim');
  assert(raw.includes('not a clinical finding of fantasy proneness') && raw.includes('diagnosis of maladaptive daydreaming'), 'package keeps the not-a-diagnosis framing');
  assert(!raw.includes('canonical_name:'), 'companion-format package is recorded as the compatible variant (no package-standard canonical_name field)');
  const bodyOf = (begin: string, end: string) => raw.slice(raw.indexOf(begin) + begin.length, raw.indexOf(end)).trim();
  const satBody = bodyOf('<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->');
  const recBody = bodyOf('<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->');
  assert((satBody.match(/^## Chapter \d+/gm) ?? []).length === 8, `satirical body carries its 8 chapters (${(satBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert((recBody.match(/^## Chapter \d+/gm) ?? []).length === 12, `recovery body carries its 12 chapters (${(recBody.match(/^## Chapter \d+/gm) ?? []).length})`);
  assert(raw.includes('chapters: 8') && raw.includes('chapters: 12'), 'package metadata chapter counts match the bodies');
}

// ---------------------------------------------------------------------------
// Canonical resolution, lifecycle, duplicate audit
// ---------------------------------------------------------------------------

console.log('\n--- Canonical resolution + lifecycle + duplicate audit ---\n');
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId);
  assert(pattern, `${spec.name}: canonical '${spec.canonicalId}' resolves`);
  const byId = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.id === spec.canonicalId);
  assert(byId.length === 1, `${spec.name}: exactly one canonical record with id '${spec.canonicalId}'`);
}
for (const id of ['the-naive-one', 'the-fantasy-prone-one']) {
  const pattern = getPatternById(id)!;
  assert(pattern.status === 'draft' && pattern.published === false && pattern.editorialReviewRequired === true, `${id}: reused canonical keeps draft/unpublished/review-required lifecycle`);
  assert(pattern.sourceMaterialStatus === 'written', `${id}: sourceMaterialStatus is written now that the definitive package exists`);
  assert(pattern.sourceNote.includes('Genre 7'), `${id}: sourceNote records the Genre 7 batch`);
  assert((pattern.brutalGuideId ?? '') === '' && (pattern.recoveryGuideId ?? '') === '', `${id}: canonical record does not production-link the imported pair (pairing lives in the ledger until review completes)`);
}
// No duplicate canonical under package-proposed alternative ids.
{
  const forbiddenAlternativeIds = ['naive-one', 'the-naive', 'naive', 'unexamined-trust', 'fantasy-prone-one', 'fantasy-prone', 'the-fantasy-prone', 'fantasy-prone-companion', 'daydreamer'];
  assert(forbiddenAlternativeIds.every((id) => !getPatternById(id)), 'no duplicate canonicals under package-proposed alternative ids');
}
// Clinical mappings: none anywhere in the roster.
for (const id of ROSTER_IDS) {
  const pattern = getPatternById(id)!;
  assert(pattern.clinicalOverlapIds.length === 0, `${id}: clinicalOverlapIds still []`);
}

// ---------------------------------------------------------------------------
// Fidelity — titles, subtitles, hashes, anchors, full body equality
// ---------------------------------------------------------------------------

console.log('\n--- Manuscript fidelity (new pairs) ---\n');

function packageBody(pkgPath: string, kind: 'satirical' | 'recovery'): string {
  const raw = readFileSync(pkgPath, 'utf8');
  const begin = kind === 'satirical' ? '<!-- BEGIN BRUTAL GUIDE BODY -->' : '<!-- BEGIN RECOVERY GUIDE BODY -->';
  const end = kind === 'satirical' ? '<!-- END BRUTAL GUIDE BODY -->' : '<!-- END RECOVERY GUIDE BODY -->';
  return raw.slice(raw.indexOf(begin) + begin.length, raw.indexOf(end)).trim();
}

function normalizePackageBody(body: string): string {
  return body
    .split('\n')
    .filter((line) => !/^#\s+/.test(line.trim()))
    .map((line) => line.replace(/\s*\[epistemic:[a-z0-9-]+\]\s*$/i, ''))
    .join('\n');
}

function flattenRecord(record: ParsedHandbookRecord): string {
  const lines: string[] = [];
  for (const section of record.guide.sections) {
    lines.push(`${'#'.repeat(section.level)} ${section.heading}`);
    for (const block of section.blocks) {
      lines.push(block.kind === 'bullet' ? `- ${block.text}` : block.text);
    }
  }
  return lines.join('\n');
}

function collapse(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * H1 title normalization, recomputed exactly as the import convention applies
 * it: the H1 is re-inserted as the opening ## section only when the body
 * follows it with reader-meaningful prose. Both Fantasy-Prone bodies instead
 * follow the H1 with a level-3 strapline heading, so the H1 stays dropped and
 * the strapline becomes the opening section — no re-insertion.
 */
function h1Reinserted(pkgBody: string): boolean {
  const nonEmpty = pkgBody.split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  const first = nonEmpty[0] ?? '';
  const second = nonEmpty[1] ?? '';
  return /^#\s+/.test(first) && !/^#{2,4}\s+/.test(second);
}

function expectedNormalizedBody(pkgBody: string): string {
  const lines = normalizePackageBody(pkgBody).split('\n');
  if (h1Reinserted(pkgBody)) {
    const pkgTitle = pkgBody.split('\n').find((line) => /^#\s+/.test(line.trim()))?.trim().replace(/^#\s+/, '') ?? '';
    lines.unshift(`## ${pkgTitle}`);
  }
  return collapse(lines.join('\n'));
}

const fidelityRuns: { name: string; kind: string; path: string; equal: boolean }[] = [];
const h1ConventionByMember = new Map<string, number>();

for (const guide of loadedGuides) {
  const g = guide.parsed.guide;
  const guideSpec = guide.kind === 'satirical' ? guide.spec.satirical! : guide.spec.recovery!;
  assert(g.id === guideSpec.id, `${guideSpec.file}: guide id ${g.id}`);
  assert(g.slug === guideSpec.slug, `${guideSpec.file}: slug ${g.slug}`);
  if (guideSpec.title) assert(g.title === guideSpec.title, `${guideSpec.file}: title '${g.title}'`);
  if (guideSpec.subtitle) assert(g.subtitle === guideSpec.subtitle, `${guideSpec.file}: subtitle '${g.subtitle}'`);
  assert(g.patternIds.length === 1 && g.patternIds[0] === guide.spec.canonicalId, `${guideSpec.file}: targets exactly ${guide.spec.canonicalId} (no cross-pairing)`);
  assert(g.published === false, `${guideSpec.file}: published:false`);
  assert(g.editorialReviewRequired === true, `${guideSpec.file}: editorialReviewRequired`);
  assert(g.contentStatus === 'draft', `${guideSpec.file}: source stays at import default 'draft' (ledger carries stage)`);
  if (guideSpec.animalId) assert((g as { animalId?: string }).animalId === guideSpec.animalId, `${guideSpec.file}: guide mascot animalId ${guideSpec.animalId}`);
  if (guideSpec.sha256) assert(guide.sha256 === guideSpec.sha256, `${guideSpec.file}: source sha256 matches registered hash (${guide.sha256})`);
  assert(guide.bodyHash.length === 64, `${guideSpec.file}: normalized body hash computed`);
  const sourceNote = guide.raw.match(/^sourceNote: (.+)$/m)?.[1] ?? '';
  if (guide.spec.state === 'NEW DEFINITIVE PAIR') {
    assert(sourceNote.includes('Genre 7'), `${guideSpec.file}: sourceNote records the Genre 7 batch`);
  }
  for (const anchor of (guide.kind === 'satirical' ? guide.spec.satiricalAnchors : guide.spec.recoveryAnchors) ?? []) {
    assert(guide.raw.includes(anchor), `${guideSpec.file}: anchor present — "${anchor.slice(0, 48)}${anchor.length > 48 ? '…' : ''}"`);
  }
  assert(/This is satire\. It exaggerates a pattern on purpose/.test(guide.raw) === (guide.kind === 'satirical'), `${guideSpec.file}: satirical disclaimer on satirical guides only`);
}

// Live package fidelity for both new pairs — no source-missing bypass: the
// comparison must EXECUTE for all four manuscripts.
for (const spec of SPECS.filter((entry) => entry.state === 'NEW DEFINITIVE PAIR')) {
  const resolution = resolveEditorialPackage(spec.pkgPath!);
  const resolved = resolution.status === 'exact' || resolution.status === 'variant';
  assert(resolved, `${spec.name}: live package resolution — ${resolution.status}${resolution.path ? ` → ${basename(resolution.path)}` : resolution.detail ? ` (${resolution.detail})` : ''}`);
  if (!resolved) continue;
  let conventionCount = 0;
  for (const guide of loadedGuides.filter((loaded) => loaded.spec.canonicalId === spec.canonicalId)) {
    const pkgRaw = packageBody(resolution.path!, guide.kind);
    if (h1Reinserted(pkgRaw)) conventionCount += 1;
    const expected = expectedNormalizedBody(pkgRaw);
    const actual = collapse(flattenRecord(guide.parsed));
    assert(expected === actual, `${guide.parsed.sourceFile}: full normalized body fidelity vs package (${expected.length} vs ${actual.length} chars)`);
    fidelityRuns.push({ name: spec.name, kind: guide.kind, path: resolution.path!, equal: expected === actual });
  }
  h1ConventionByMember.set(spec.name, conventionCount);
  assert(conventionCount === (spec.h1Convention ? 2 : 0),
    `${spec.name}: H1 convention recomputed from the package bodies (${conventionCount}, expected ${spec.h1Convention ? 2 : 0})`);
}
assert(fidelityRuns.length === 4, `live package fidelity executed for all four new manuscripts (${fidelityRuns.length}/4)`);

// ---------------------------------------------------------------------------
// Lifecycle, register, ledger
// ---------------------------------------------------------------------------

console.log('\n--- Lifecycle, register, ledger ---\n');

for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    if (!guideSpec) continue;
    const entry = ledger.entries.find((e) => e.guideId === guideSpec.id);
    if (!entry) {
      assert(false, `${guideSpec.id}: ledger entry exists`);
      continue;
    }
    assert(entry.stage === 'needs-review', `${guideSpec.id}: ledger stage needs-review (got ${entry.stage})`);
    assert(entry.contentType === (guideSpec === spec.satirical ? 'brutal-guide' : 'recovery-guide'), `${guideSpec.id}: ledger contentType`);
    assert(entry.sourceFile === guideSpec.file, `${guideSpec.id}: ledger sourceFile ${entry.sourceFile}`);
    assert(entry.canonicalBacklink?.patternId === spec.canonicalId, `${guideSpec.id}: canonical backlink → ${spec.canonicalId}`);
    assert((entry.canonicalBacklink?.candidate ?? false) === (spec.preExisting?.candidateBacklink ?? false),
      `${guideSpec.id}: candidate backlink flag preserved (${entry.canonicalBacklink?.candidate ?? false})`);
    assert(editorialStageOf(ledger, guideSpec.id) === 'needs-review', `${guideSpec.id}: editorialStageOf needs-review`);
    if (spec.preExisting) {
      assert(entry.history.filter((h) => h.stage === 'needs-review').length >= 1, `${guideSpec.id}: pre-existing needs-review history intact`);
    }
  }
}

// Exactly one ledger entry per source file in this batch.
{
  const allFiles = new Set<string>();
  for (const spec of SPECS) {
    for (const g of [spec.satirical, spec.recovery]) if (g) allFiles.add(g.file);
  }
  for (const file of allFiles) {
    const sameFile = ledger.entries.filter((e) => e.sourceFile === file);
    assert(sameFile.length === 1, `exactly one ledger entry for ${file} (${sameFile.length})`);
  }
  const fantasyEntries = ledger.entries.filter((e) => e.canonicalBacklink?.patternId === 'the-fantasy-prone-one');
  assert(fantasyEntries.length === 2, `exactly two ledger entries for the Fantasy-Prone One (${fantasyEntries.length})`);
}

// Publication states: nothing flipped to published by this batch.
const shippedGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id));
for (const guide of loadedGuides) {
  assert(!shippedGuideIds.has(guide.parsed.guide.id), `${guide.spec.name}: ${guide.parsed.guide.id} absent from the shipped runtime catalog (production exclusion)`);
}
// Canonical lifecycle preservation for the six pre-existing members.
for (const spec of SPECS) {
  if (!spec.preExisting) continue;
  const pattern = getPatternById(spec.canonicalId)!;
  assert(pattern.published === spec.preExisting.published, `${spec.name}: canonical published state preserved (${pattern.published})`);
  assert(pattern.status === spec.preExisting.status, `${spec.name}: canonical status preserved (${pattern.status})`);
  assert(pattern.editorialReviewRequired === true, `${spec.name}: editorialReviewRequired stays on`);
}

// ---------------------------------------------------------------------------
// Animal reconciliation
// ---------------------------------------------------------------------------

console.log('\n--- Animal reconciliation ---\n');
for (const guide of loadedGuides) {
  const animalId = (guide.parsed.guide as { animalId?: string }).animalId;
  if (!animalId) continue;
  const animal = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === animalId);
  assert(animal, `${animalId}: registered in the animal registry (guide ${guide.parsed.sourceFile})`);
  assert(animal?.status === 'needs-review', `${animalId}: guide-level needs-review status`);
  assert((animal?.description ?? '').toLowerCase().includes('fictional'), `${animalId}: fictional narrative metaphor framing`);
  assert(!!animal?.species && animal.species.length > 0, `${animalId}: species metadata present`);
}
const FORBIDDEN_ANIMAL_CLAIMS = /husbandry|enclosure|pet advice|species psychology|breed psych|venom|toxin|handling|acquisition|care guide|fawn response|unicorn biology/;
for (const mascotId of ['fawna-fawn', 'uma-unicorn']) {
  const mascot = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === mascotId);
  assert(!!mascot, `${mascotId}: the package mascot is registered in the actual animal/mascot registry`);
  assert(!FORBIDDEN_ANIMAL_CLAIMS.test((mascot?.description ?? '').toLowerCase()), `${mascotId}: no animal-biology, care, or trauma-response claims`);
}
{
  const fawna = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'fawna-fawn');
  assert(fawna?.displayName === 'Fawna the Fawn' && fawna?.species === 'fawn', 'fawna-fawn: display name and species metadata');
  const uma = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'uma-unicorn');
  assert(uma?.displayName === 'Uma the Unicorn' && uma?.species === 'unicorn', 'uma-unicorn: display name and species metadata');
  // §15: mascots live in the animal registry, never in the pattern array.
  for (const id of ['the-naive-one', 'the-fantasy-prone-one']) {
    assert((getPatternById(id)?.animals ?? []).length === 0, `${id}: pattern-definition animals array stays empty (mascot registered in the animal registry only)`);
  }
}

// ---------------------------------------------------------------------------
// Canonical metadata safety
// ---------------------------------------------------------------------------

console.log('\n--- Canonical metadata safety ---\n');
const FAMILY_IDS = new Set<string>(['fight-power-control', 'relationship-dynamics', 'self-regulation', 'identity', 'meta-intellectualization-observer', 'fawn-appeasement-self-erasure', 'flight-escape-avoidance', 'freeze-shutdown-withdrawal', 'attachment-pursuit', 'attachment-push-pull', 'trauma-response-related']);
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  if (spec.centerPhrase) {
    assert(pattern.description.includes(spec.centerPhrase), `${spec.name}: canonical center preserved in description`);
  }
  if (spec.distinguishesFrom) {
    const na = (pattern.notAutomatically ?? []).join(' ').toLowerCase();
    for (const neighbor of spec.distinguishesFrom) {
      assert(na.includes(neighbor.toLowerCase()), `${spec.name}: notAutomatically distinguishes '${neighbor}'`);
    }
  }
  const prompts = (pattern.reflectionPrompts ?? []).join(' ').toLowerCase();
  assert(!/score|severity|cutoff|diagnos|type \d|category \d/.test(prompts), `${spec.name}: reflection prompts carry no scoring/diagnostic vocabulary`);
  const metaText = [pattern.description, ...(pattern.notAutomatically ?? []), ...(pattern.contextNotes ?? []), ...(pattern.observed?.looksLike ?? []), pattern.observed?.possibleFunction ?? ''].join(' ').toLowerCase();
  assert(!/means (the|he|she|you|they) (is|are|have|has) (bpd|a disorder|a personality disorder)/.test(metaText), `${spec.name}: no diagnostic mapping in metadata`);
  assert(!/tension proves|body proves|posture proves|tone proves|symptom proves|heartbeat proves/.test(metaText), `${spec.name}: no body-reading inference in metadata`);
  assert(!/universal(ly)? (childhood|trauma)|core wound|everyone (was|has) trauma|caused by childhood|stored in/.test(metaText), `${spec.name}: no universal trauma/childhood claims in metadata`);
  assert(!/narcissistic personality|borderline personality|anger disorder|conduct disorder|psychosis|delusional|mania|adhd|autism/.test(metaText), `${spec.name}: no diagnostic identity in metadata`);
  assert(pattern.families.length > 0 && pattern.families.every((f) => FAMILY_IDS.has(f)), `${spec.name}: family memberships use existing runtime family ids (${pattern.families.join(',')})`);
}
assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((p) => ROSTER_IDS.includes(p.id) && p.families.some((f) => f.toLowerCase().startsWith('genre7'))), 'no invented Genre 7 synthetic family');
assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((p) => (p.families as string[]).includes('identity-visibility')), 'the editorial genre is never used as a runtime family id');

// Reality/context guardrails from the packages survive in the records.
{
  const naiveContext = (getPatternById('the-naive-one')?.contextNotes ?? []).join(' ').toLowerCase();
  assert(naiveContext.includes('deception') || naiveContext.includes('deceived'), 'Naive contextNotes keep the deception-victimization guardrail');
  assert(naiveContext.includes('unexamined trust'), 'Naive contextNotes record the neutral name option pending review');
  const naiveNa = (getPatternById('the-naive-one')?.notAutomatically ?? []).join(' ').toLowerCase();
  assert(naiveNa.includes('warmth, generosity, disclosure, inexperience') && naiveNa.includes('hopeful temperament'), 'Naive distinctions keep the warmth/hope/inexperience guardrail');
  assert(naiveNa.includes('coercion and practical dependency'), 'Naive distinctions keep the coercion/dependency guardrail');
  const fantasyContext = (getPatternById('the-fantasy-prone-one')?.contextNotes ?? []).join(' ').toLowerCase();
  assert(fantasyContext.includes('quiet, distracted, or tongue-tied'), 'Fantasy-Prone contextNotes keep the not-proof guardrail');
  assert(fantasyContext.includes('safe timing, communication access, fatigue, health'), 'Fantasy-Prone contextNotes keep the access/timing/safety guardrail');
  assert(fantasyContext.includes('private rehearsal can remain private'), 'Fantasy-Prone contextNotes keep the unwanted-contact/privacy guardrail');
  assert(fantasyContext.includes('qualified assessment'), 'Fantasy-Prone contextNotes keep the qualified-assessment escalation guardrail');
  const fantasyNa = (getPatternById('the-fantasy-prone-one')?.notAutomatically ?? []).join(' ').toLowerCase();
  assert(fantasyNa.includes('ordinary imagination') && fantasyNa.includes('daydreaming, rehearsal, and regret are not problems'), 'Fantasy-Prone distinctions keep the imagination-is-not-a-problem guardrail');
  assert(fantasyNa.includes('genuine grief and constrained opportunity'), 'Fantasy-Prone distinctions keep the genuine-grief guardrail');
}

// ---------------------------------------------------------------------------
// Distinction integrity — Naive vs Fantasy-Prone (never collapse)
// ---------------------------------------------------------------------------

console.log('\n--- Naive vs Fantasy-Prone separation ---\n');
{
  const naive = getPatternById('the-naive-one')!;
  const fantasy = getPatternById('the-fantasy-prone-one')!;
  assert(naive.description !== fantasy.description, 'the two canonicals keep distinct centers');
  assert(naive.description.includes('trust') && naive.description.includes('access'), 'Naive One centers granted trust/access on insufficient evidence');
  assert(/imagin(ed|ary)/i.test(fantasy.description) && fantasy.description.includes('displace'), 'Fantasy-Prone One centers an imagined script displacing available participation');
  assert(!fantasy.description.includes('believes things too easily'), 'Fantasy-Prone is not reduced to credulity');
  assert(!/daydream/i.test(naive.description), 'Naive One is not reduced to daydreaming');
  assert(!naive.description.includes('imagined interpersonal script'), 'Naive One does not absorb the Fantasy-Prone center');
  assert(!/trust|access/.test(fantasy.description.replace(/feasible participation/g, '')) || fantasy.description.includes('terms they never actually offered'), 'Fantasy-Prone does not absorb the Naive trust/access center');
  assert(fantasy.families.includes('flight-escape-avoidance'), 'Fantasy-Prone keeps its escape/flight family membership');
  assert(naive.families.length === 1 && naive.families[0] === 'identity', 'Naive One keeps identity as its only runtime family');
}

// ---------------------------------------------------------------------------
// Recovery practice/tool wiring
// ---------------------------------------------------------------------------

console.log('\n--- Recovery practice/tool wiring ---\n');
for (const guide of loadedGuides) {
  if (guide.kind !== 'recovery') continue;
  const g = guide.parsed.guide as Extract<ParsedHandbookRecord['guide'], { coreTheme: string }>;
  const file = guide.spec.recovery!.file;
  assert('coreTheme' in g && g.coreTheme.length > 0, `${file}: coreTheme present`);
  assert(g.relatedPracticeIds.every((id) => KNOWN_PRACTICE_IDS.has(id)), `${file}: all relatedPracticeIds are known published practices`);
  assert(g.relatedPracticeIds.length > 0 && g.relatedPracticeIds.length <= 6, `${file}: relatedPracticeIds within schema cap`);
}

// ---------------------------------------------------------------------------
// Pair validation + production board
// ---------------------------------------------------------------------------

console.log('\n--- Pair validation + production board ---\n');
const boardInputs: BoardGuideInput[] = loadedGuides.map((guide) => ({
  contentType: guide.parsed.contentType,
  origin: 'imported',
  id: guide.parsed.guide.id,
  slug: guide.parsed.guide.slug,
  title: guide.parsed.guide.title,
  published: guide.parsed.guide.published,
  patternIds: guide.parsed.guide.patternIds,
  animalId: (guide.parsed.guide as { animalId?: string }).animalId,
  sourceFile: guide.parsed.sourceFile,
}));

for (const spec of SPECS) {
  if (!spec.satirical || !spec.recovery) continue;
  const pattern = getPatternById(spec.canonicalId)!;
  const sat = boardInputs.find((g) => g.id === spec.satirical!.id);
  const rec = boardInputs.find((g) => g.id === spec.recovery!.id);
  if (!sat || !rec) {
    assert(false, `${spec.name}: both board inputs present`);
    continue;
  }
  const validation = validateHandbookPair({
    pattern,
    satirical: { ...sat, stage: 'needs-review', kind: 'satirical', origin: 'imported', contentType: 'brutal-guide', canonicalBacklink: { patternId: spec.canonicalId, guideId: spec.satirical!.id } } as never,
    recovery: { ...rec, stage: 'needs-review', kind: 'recovery', origin: 'imported', contentType: 'recovery-guide', canonicalBacklink: { patternId: spec.canonicalId, guideId: spec.recovery!.id } } as never,
    knownAnimalIds: importContext.knownAnimalIds!,
    allImported: boardInputs,
  });
  assert(validation.issues.length === 0, `${spec.name}: pair validation clean (${validation.issues.join('; ') || 'no issues'})`);
  assert(validation.complete, `${spec.name}: pair complete`);
}

const board = buildHandbookBoard({
  patterns: PATTERN_DYNAMICS_CATALOG.patterns,
  seedGuides: [
    ...PATTERN_DYNAMICS_CATALOG.brutalGuides.map((g) => ({ contentType: 'brutal-guide' as const, origin: 'seed' as const, id: g.id, slug: g.slug, title: g.title, published: g.published, patternIds: g.patternIds, animalId: g.animalId, seedContentStatus: g.contentStatus })),
    ...PATTERN_DYNAMICS_CATALOG.recoveryGuides.map((g) => ({ contentType: 'recovery-guide' as const, origin: 'seed' as const, id: g.id, slug: g.slug, title: g.title, published: g.published, patternIds: g.patternIds, animalId: g.animalId, seedContentStatus: g.contentStatus })),
  ],
  importedGuides: boardInputs,
  ledger,
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((a) => a.id)),
});
const boardRow = (patternId: string): { productionStatus?: string } | undefined =>
  ((board.rows ?? []) as { patternId?: string; productionStatus?: string }[]).find((row) => row.patternId === patternId);
let importedRows = 0;
let notStartedRows = 0;
for (const spec of SPECS) {
  const row = boardRow(spec.canonicalId);
  assert(!!row, `${spec.name}: production board carries a row`);
  assert(!!row && row.productionStatus !== 'not-started', `${spec.name}: production board derives a registered imported state (${row?.productionStatus})`);
  if (row?.productionStatus === 'imported-needs-review') importedRows += 1;
  else notStartedRows += 1;
}
assert(importedRows === 8, `board shows 8 imported-needs-review members (${importedRows})`);
assert(notStartedRows === 0, `board shows no not-started member (${notStartedRows})`);

// ---------------------------------------------------------------------------
// Relationship graph
// ---------------------------------------------------------------------------

console.log('\n--- Relationship graph ---\n');
const graphLinks = SEED_PATTERN_RELATIONS;
const edgePairs = new Set(graphLinks.map((l) => [l.fromPatternId, l.toPatternId].sort().join('|')));
for (const spec of SPECS) {
  for (const [a, b] of spec.graphPairs ?? []) {
    assert(edgePairs.has([a, b].sort().join('|')), `graph: ${a} ↔ ${b} relation present`);
  }
}
assert(edgePairs.has(['the-naive-one', 'the-fantasy-prone-one'].sort().join('|')) === false, 'no invented Naive ↔ Fantasy-Prone edge (the packages establish no such relation)');
const graphText = JSON.stringify(graphLinks).toLowerCase();
for (const forbidden of ['same-wound', 'same-trauma', 'progresses-into', 'caused-by', 'clinical-stage', 'inevitably-becomes', 'heals-into']) {
  assert(!graphText.includes(`"${forbidden}"`), `graph: no '${forbidden}' edges`);
}
assert(edgePairs.size < 400, `no full mesh (${edgePairs.size} undirected pairs remains curated)`);
{
  const known = new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id));
  for (const link of graphLinks) {
    assert(known.has(link.fromPatternId) && known.has(link.toPatternId), `graph: ${link.id} endpoints resolve (${link.fromPatternId} ↔ ${link.toPatternId})`);
  }
  // Package-mentioned neighbors with no canonical record seed nothing (§12).
  assert(!edgePairs.has(['the-naive-one', 'compulsive-forgiver'].sort().join('|')) && !edgePairs.has(['the-naive-one', 'the-compulsive-forgiver'].sort().join('|')), 'no Naive edge for the Compulsive Forgiver (no canonical record exists)');
  assert(!edgePairs.has(['the-fantasy-prone-one', 'dreamer'].sort().join('|')) && !edgePairs.has(['the-fantasy-prone-one', 'living-by-the-story'].sort().join('|')), 'no Fantasy-Prone edge for Dreamer or Living by the Story (no canonical records exist)');
}

// ---------------------------------------------------------------------------
// Draft-source registration (structural — the module is Vite-only)
// ---------------------------------------------------------------------------

console.log('\n--- Draft source registration ---\n');
{
  const draftSources = readFileSync('src/lib/patterns/draftSources.ts', 'utf8');
  const registered = [
    'the-visitor-has-approved-their-own-access.md',
    'keep-the-kindness-check-the-terms.md',
    'nobody-else-received-the-script.md',
    'let-the-real-person-answer.md',
  ];
  for (const file of registered) {
    const occurrences = draftSources.split(file).length - 1;
    assert(occurrences === 2, `${file}: registered exactly once as an import and once as an array entry (${occurrences} occurrences)`);
  }
}

// ---------------------------------------------------------------------------
// Closeout accounting
// ---------------------------------------------------------------------------

console.log('\n--- Genre 7 CLOSEOUT: 8/8 accounted for ---\n');
for (const spec of SPECS) console.log(' ', `${spec.name}: ${spec.state}`);
assert(SPECS.length === 8, `accounted-for members = ${SPECS.length}/8`);
assert(accounting['NEW DEFINITIVE PAIR'] + accounting['EXISTING DEFINITIVE PAIR'] === 8, 'all eight members classify into a repository-supported state');
for (const spec of SPECS.filter((entry) => entry.state === 'NEW DEFINITIVE PAIR')) {
  assert(!!spec.pkgPath && existsSync(spec.pkgPath), `${spec.name}: definitive package present at the approved location`);
}

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
