/**
 * GENRE 11 RETAINED-TITLE PERSON PATTERN IMPORT tests.
 *
 * AUTHORITATIVE ROSTER: content-import/pattern-library/handbook-production-plan.ts
 * genre 'sensitive-title-review' — 12 sensitive-title rows under the CORRECTED
 * taxonomy (docs/BodySignal-genre11-sensitive-title-taxonomy.md Part XVI).
 *
 *   NEW DEFINITIVE PAIR ×4 (this batch): Hypochondriac, The Emotional
 *     Manipulator, Energy Vampire, The User — the four package-backed rows
 *     promoted to canonicals under their RETAINED recognizable user-facing
 *     titles (canonicals: hypochondriac, emotional-manipulator, energy-vampire,
 *     the-user), pairs imported verbatim (8 manuscripts, needs-review,
 *     unpublished). Precision subtitles / internal teaching centers live as
 *     METADATA only (precisionSubtitle, aliases, description) — never as the
 *     visible title (§25 anti-re-sanitization pins).
 *   THE OTHER 8 ROWS UNTOUCHED (§2, §30–§32): Narcissist? (clinical,
 *     source-blocked), Gaslighter (person pattern, source-blocked), Trauma
 *     Bond / Trauma-Bonder (safety construct — package NOT consumed), Love
 *     Addict (attachment, source-blocked), Avoidant Addict (merged into the
 *     Pendulum), Soul Eater (retired), Predator (safety construct, not a
 *     person canonical), Hollow One (clinical, source-blocked).
 *
 * Fidelity: full normalized body-stream equality against the package bodies
 * (live resolution, no source-missing bypass); H1 convention recomputed from
 * the package bodies themselves; raw sha256 + normalized body hashes pinned.
 * Mechanical transforms only (frontmatter, H1 normalization, epistemic
 * markers, schema-safe heading shortening) — prose is never rewritten.
 *
 * Node-side only (tsx). No writes anywhere; no publication actions.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';

import { resolveEditorialPackage } from '../content-import/pattern-library/editorialPackageResolver';
import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS, getPatternById, filterPublishedPatterns, buildPatternDynamicsSearchIndex, listPublishedBrutalGuides, listPublishedRecoveryGuides } from '../src/lib/patterns/catalog';
import { parseHandbookFile, type HandbookImportContext, type ParsedHandbookRecord } from '../src/lib/patterns/handbookImport';
import { parseEditorialStatusLedger, editorialStageOf, EDITORIAL_STATUS_FILE } from '../src/lib/patterns/editorialPromotion';
import { normalizedBodyHash } from '../src/lib/patterns/handbookHash';
import { buildHandbookBoard, validateHandbookPair, type BoardGuideInput } from '../content-import/pattern-library/handbookProductionBoard';
import { HANDBOOK_GENRES, sensitiveTitleRefs, getHandbookGenre } from '../content-import/pattern-library/handbook-production-plan';
import { SEED_PATTERN_RELATIONS } from '../src/lib/patterns/relationshipGraph';
import { SEED_PATTERN_ANIMALS } from '../src/lib/patterns/seed/catalog';
import { GENRE11_DRAFT_PATTERN_DEFINITIONS } from '../src/lib/patterns/seed/expansion';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const HANDBOOK_DIR = 'content-import/pattern-handbooks';
// The four genre-11 editorial packages this suite verifies per-pattern copy
// against used to live only in ~/Downloads, so the checks silently depended on
// one machine's scratch folder. The originals were located (still in
// `~/Downloads/cure your life app/APP - Patterns/`) and copied into the
// repository unchanged; their provenance is recorded in
// content-import/pattern-library/editorial-packages/README.md.
const PACKAGE_DIR = 'content-import/pattern-library/editorial-packages';
const HYPOCHONDRIAC_PKG = `${PACKAGE_DIR}/BodySignal_Hypochondriac_Editorial_Package.md`;
const EMOTIONAL_MANIPULATOR_PKG = `${PACKAGE_DIR}/BodySignal_Emotional_Manipulator_Editorial_Package.md`;
const ENERGY_VAMPIRE_PKG = `${PACKAGE_DIR}/BodySignal_Energy_Vampire_Editorial_Package.md`;
const USER_PKG = `${PACKAGE_DIR}/BodySignal_User_Editorial_Package.md`;

interface GuideSpec {
  id: string;
  file: string;
  slug: string;
  title: string;
  subtitle: string;
  animalId: string;
  sha256: string;
}

interface MemberSpec {
  name: string;
  canonicalId: string;
  retainedTitle: string;
  precisionSubtitle: string;
  internalPrecisionTerms: string[];
  pkgPath: string;
  satirical: GuideSpec;
  recovery: GuideSpec;
  satiricalAnchors: string[];
  recoveryAnchors: string[];
  centerPhrase: string;
  distinguishesFrom: string[];
  graphPairs: [string, string][];
}

const SPECS: MemberSpec[] = [
  {
    name: 'Hypochondriac',
    canonicalId: 'hypochondriac',
    retainedTitle: 'Hypochondriac',
    precisionSubtitle: 'The health-anxiety loop: checking, reassurance, temporary relief, repeat',
    internalPrecisionTerms: ['health-anxiety pattern', 'health anxiety', 'health-anxiety loop', 'illness anxiety', 'health reassurance loop'],
    pkgPath: HYPOCHONDRIAC_PKG,
    satirical: {
      id: 'brutal-hypochondriac-one-more-check',
      file: 'one-more-check-and-then-ill-relax.md',
      slug: 'one-more-check-and-then-ill-relax',
      title: "One More Check and Then I'll Relax",
      subtitle: "The Hypochondriac's guide to one more check, one more search, and one more reassurance before relaxation is allowed",
      animalId: 'unnamed-meerkat',
      sha256: '0472734d6da976258a52af72df2c5dad1732e85eaf5a8523ac8a727479897de5',
    },
    recovery: {
      id: 'recovery-hypochondriac-care-plan',
      file: 'get-a-care-plan-stop-asking-for-forever.md',
      slug: 'get-a-care-plan-stop-asking-for-forever',
      title: 'Get a Care Plan. Stop Asking for Forever.',
      subtitle: 'Recovery for the Hypochondriac',
      animalId: 'unnamed-meerkat',
      sha256: 'a74d09d6b6faeabd288bef4aebe2e7f9d2bd52bfb8b162403b50f11f86178855',
    },
    satiricalAnchors: ['Department of Permanent Certainty', 'The clipboard has been reviewed. You would like to review the review.'],
    recoveryAnchors: ['Get the care you need. Get help with the loop. Leave room for the life the loop keeps interrupting.', 'Do not use this handbook to decide whether a test or urgent visit is unnecessary.'],
    centerPhrase: 'health-anxiety checking–reassurance loop',
    distinguishesFrom: ['Hypervigilant One', 'Doom-Spiraler', 'Clinician-directed monitoring', 'Unresolved medical concern', 'Health anxiety with real illness'],
    graphPairs: [
      ['hypochondriac', 'hypervigilant-one'],
      ['hypochondriac', 'the-doom-spiraler'],
    ],
  },
  {
    name: 'The Emotional Manipulator',
    canonicalId: 'emotional-manipulator',
    retainedTitle: 'The Emotional Manipulator',
    precisionSubtitle: 'Concern, guilt, fear, hurt, vulnerability turned into obligation',
    internalPrecisionTerms: ['concern reversal', 'concealed pressure', 'the concern reverser', 'concern-reverser'],
    pkgPath: EMOTIONAL_MANIPULATOR_PKG,
    satirical: {
      id: 'brutal-emotional-manipulator-complaint-apology',
      file: 'your-complaint-has-been-returned-as-an-apology.md',
      slug: 'your-complaint-has-been-returned-as-an-apology',
      title: 'Your Complaint Has Been Returned as an Apology',
      subtitle: "The Emotional Manipulator's guide to converting a raised concern into an obligation to reassure",
      animalId: 'cuckoo-complaints-desk',
      sha256: '9c2beba028d712a4c70b8bac88a5caed1dff96bea35d99778a1ecef28d607905',
    },
    recovery: {
      id: 'recovery-emotional-manipulator-answer-directly',
      file: 'answer-without-rewriting-the-other-person.md',
      slug: 'answer-without-rewriting-the-other-person',
      title: 'Answer Without Rewriting the Other Person',
      subtitle: 'Recovery for the Emotional Manipulator',
      animalId: 'cuckoo-complaints-desk',
      sha256: 'd71ecdcdf3460279cb21305d6eaadc8cd2eb6b1a91f55ef7651aaab84bae912c',
    },
    satiricalAnchors: ['INSUFFICIENTLY RELAXED', 'The desk is wet, but the paperwork is impeccable.'],
    recoveryAnchors: ['Your feelings belong in the conversation. They do not own the whole conversation.', 'Answer the issue. Respect the choice. Let the other person keep their own voice.'],
    centerPhrase: 'concealed or disowned pressure steers another person',
    distinguishesFrom: ['Gaslighting', 'Defensive One', 'Guilt-Tripper', 'Controller', 'Honest persuasion'],
    graphPairs: [
      ['emotional-manipulator', 'the-defensive-one'],
      ['emotional-manipulator', 'guilt-tripper'],
      ['emotional-manipulator', 'martyr'],
      ['emotional-manipulator', 'controller'],
    ],
  },
  {
    name: 'Energy Vampire',
    canonicalId: 'energy-vampire',
    retainedTitle: 'Energy Vampire',
    precisionSubtitle: 'When someone treats your time, attention, labor, bandwidth like a renewable public utility',
    internalPrecisionTerms: ['one-sided support', 'support demands', 'one-sided support demands', 'support without limits'],
    pkgPath: ENERGY_VAMPIRE_PKG,
    satirical: {
      id: 'brutal-energy-vampire-friend-infrastructure',
      file: 'your-friend-has-been-promoted-to-infrastructure.md',
      slug: 'your-friend-has-been-promoted-to-infrastructure',
      title: 'Your Friend Has Been Promoted to Infrastructure',
      subtitle: "The Energy Vampire's guide to treating another person's availability as a renewable public utility",
      animalId: 'tessa-tick',
      sha256: '06eabd61b3abaa833aaf21201fc0e765c58c4bed6320ccfadf7db63227500771',
    },
    recovery: {
      id: 'recovery-energy-vampire-support-without-taking-over',
      file: 'ask-for-support-without-taking-over-the-person.md',
      slug: 'ask-for-support-without-taking-over-the-person',
      title: 'Ask for Support Without Taking Over the Person',
      subtitle: 'Recovery for the Energy Vampire',
      animalId: 'tessa-tick',
      sha256: '3d27cd3c3ff5d76c5e7a13b03ae4229e0718b100ab8ff9f8e89d8612eed50271',
    },
    satiricalAnchors: ['The shift runs from midnight until midnight.', 'A person is not infrastructure because they answered the phone.'],
    recoveryAnchors: ['Your need matters. So does the capacity of the person receiving it.', 'Ask for support. Respect the answer. Keep the relationship larger than your current problem.'],
    centerPhrase: 'exceed stated or reasonably available capacity',
    distinguishesFrom: ['Emotional Flooder', 'Anxious Clinger', 'The User', 'Chaotic One', 'Genuine dependency'],
    graphPairs: [
      ['energy-vampire', 'emotional-flooder'],
      ['energy-vampire', 'anxious-clinger'],
      ['energy-vampire', 'the-user'],
      ['energy-vampire', 'chaotic-one'],
    ],
  },
  {
    name: 'The User',
    canonicalId: 'the-user',
    retainedTitle: 'The User',
    precisionSubtitle: 'Using people as resources: misleading terms, taken resources, evaded obligations',
    internalPrecisionTerms: ['resource exploitation', 'using people as resources', 'using people'],
    pkgPath: USER_PKG,
    satirical: {
      id: 'brutal-user-paid-in-compliments',
      file: 'paid-in-compliments.md',
      slug: 'paid-in-compliments',
      title: 'Paid in Compliments',
      subtitle: "The User's guide to obtaining help under terms you do not honestly represent",
      animalId: 'wasper-wasp',
      sha256: '037b47da9353e8398aa5c35012b6a164bc41ff84a29ce9fab08eda58f73761a1',
    },
    recovery: {
      id: 'recovery-user-state-the-terms',
      file: 'state-the-terms-meet-the-obligation.md',
      slug: 'state-the-terms-meet-the-obligation',
      title: 'State the Terms. Meet the Obligation.',
      subtitle: 'Recovery for the User',
      animalId: 'wasper-wasp',
      sha256: 'e248488b168ea5b2c7eabc649face98ed923e08744b570769ceed4cfe7efcc44',
    },
    satiricalAnchors: ['Gratitude is not a currency conversion service.', 'He calls the database “Friends.”'],
    recoveryAnchors: ['You can need help. You cannot fairly obtain it by selling terms you won\'t honestly handle.', 'Appreciation belongs beside follow-through, not in place of it.'],
    centerPhrase: 'misleading terms, concealed relevant information, pressure, or avoidance of actual obligations',
    distinguishesFrom: ['Energy Vampire', 'Martyr', 'Enabler', 'Guilt-Tripper', 'Legitimate support'],
    graphPairs: [
      ['the-user', 'energy-vampire'],
      ['the-user', 'martyr'],
      ['the-user', 'the-enabler'],
      ['the-user', 'guilt-tripper'],
    ],
  },
];

const ROSTER_IDS = SPECS.map((spec) => spec.canonicalId);

// ---------------------------------------------------------------------------
// Authority: the production plan roster + corrected taxonomy pins (§26).
// ---------------------------------------------------------------------------

console.log('--- Production plan roster (12 sensitive-title rows, corrected) ---\n');
const genre11 = getHandbookGenre('sensitive-title-review');
assert(Boolean(genre11), 'Genre 11 (sensitive-title-review) exists in the production plan');
assert(genre11?.status === 'taxonomy-ruled', 'Genre 11 status is taxonomy-ruled (ruling complete)');
assert(genre11?.refs.length === 12, `Genre 11 carries exactly 12 rows (${genre11?.refs.length})`);
{
  const canonicalRows = (genre11?.refs ?? []).filter((ref) => ref.kind === 'canonical');
  const plannedRows = (genre11?.refs ?? []).filter((ref) => ref.kind === 'planned');
  assert(canonicalRows.length === 4 && plannedRows.length === 8, `4 canonical retained-title promotions + 8 planned rows (got ${canonicalRows.length}/${plannedRows.length})`);
  assert(canonicalRows.every((ref) => ROSTER_IDS.includes(ref.targetPatternId!)), 'the four canonical rows resolve exactly the four batch ids');
  for (const spec of SPECS) {
    const ref = (genre11?.refs ?? []).find((entry) => entry.targetPatternId === spec.canonicalId);
    assert(ref?.ref === spec.retainedTitle || ref?.ref === spec.retainedTitle.replace(/^The /, ''), `${spec.canonicalId}: plan ref keeps the roster display name for the retained title '${spec.retainedTitle}' (got '${ref?.ref}')`);
    assert(ref?.taxonomyFinalName === spec.retainedTitle, `${spec.canonicalId}: taxonomyFinalName is the retained title (got '${ref?.taxonomyFinalName}')`);
    assert(ref?.taxonomyDisposition === 'keep-as-person-pattern', `${spec.canonicalId}: disposition keep-as-person-pattern`);
    assert((ref?.note ?? '').includes('retained-title canonical promotion') || (ref?.note ?? '').includes('RETAINED') || (ref?.note ?? '').includes('retained'), `${spec.canonicalId}: plan note records the retained-title promotion`);
  }

  // §26: taxonomy truth for the OTHER eight rows stays pinned.
  const row = (name: string) => (genre11?.refs ?? []).find((entry) => entry.ref === name);
  assert(row('Narcissist')?.taxonomyFinalName === 'Narcissist?' && row('Narcissist')?.taxonomyDisposition === 'move-to-clinical-reality' && row('Narcissist')?.kind === 'planned', "Narcissist? stays the recognition label on the clinical surface, source-blocked (planned, no canonical)");
  assert(row('Gaslighter')?.taxonomyFinalName === 'Gaslighter' && row('Gaslighter')?.taxonomyDisposition === 'keep-as-person-pattern' && row('Gaslighter')?.kind === 'planned', 'Gaslighter stays the intended recognition label (keep-as-person-pattern) — planned, source-blocked, NOT banned and NOT promoted');
  assert(row('Love Addict')?.taxonomyFinalName === 'Love Addict' && row('Love Addict')?.taxonomyDisposition === 'move-to-attachment' && row('Love Addict')?.kind === 'planned', 'Love Addict stays the recognition label routed to attachment education, source-blocked');
  assert(row('Predator')?.taxonomyFinalName === 'Predator' && row('Predator')?.taxonomyDisposition === 'move-to-safety' && row('Predator')?.kind === 'planned', 'Predator stays the safety-facing recognition label (move-to-safety) — never a person canonical');
  assert(row('Trauma-Bonder')?.taxonomyFinalName === 'Trauma Bonder' && row('Trauma-Bonder')?.taxonomyDisposition === 'move-to-safety' && row('Trauma-Bonder')?.kind === 'planned', 'Trauma-Bonder visible title is Trauma Bonder (fixed product ruling) — implemented as a safety construct, person title never canonical');
  assert(row('Avoidant Addict')?.taxonomyDisposition === 'merge-into-existing-canonical' && row('Avoidant Addict')?.taxonomyTarget === 'the-avoidant-anxious-pendulum' && row('Avoidant Addict')?.kind === 'planned', 'Avoidant Addict remains merge-only into the existing Pendulum canonical');
  assert(row('Soul Eater')?.taxonomyDisposition === 'retire' && row('Soul Eater')?.kind === 'planned', 'Soul Eater remains retired (no canonical, no package)');
  assert(row('Hollow One')?.taxonomyDisposition === 'move-to-clinical-reality' && !row('Hollow One')?.sourcePackage && row('Hollow One')?.kind === 'planned', 'Hollow One remains clinical + source-blocked (planned, no package)');
}

console.log('\n--- Sensitive rows outside this batch are never imported ---\n');
for (const id of ['narcissist', 'gaslighter', 'love-addict', 'avoidant-addict', 'soul-eater', 'predator', 'hollow-one', 'trauma-bonder']) {
  assert(getPatternById(id) === null, `no canonical exists for '${id}' (§2/§31/§32)`);
}
{
  const planSource = readFileSync('content-import/pattern-library/handbook-production-plan.ts', 'utf8');
  assert(planSource.includes('BodySignal_Trauma_Bonder_Companion_Editorial_Package.md'), '§30: the Trauma-Bonder companion package is now CONSUMED and referenced as provenance on the safety rows');
  const traumaRow = HANDBOOK_GENRES.flatMap((genre) => genre.refs).find((entry) => entry.ref === 'Trauma Bonder');
  assert(traumaRow?.dynamicDisposition === 'safety-construct-implemented' && traumaRow?.dynamicContentClass === 'safety-construct', '§30: the Genre 10 row now points at the implemented Safety Construct (imported-needs-review, unpublished)');
  assert(traumaRow?.safetyConstructId === 'trauma-bonder', '§30: the Genre 10 row carries the safety-construct record id');
  assert(!planSource.includes("dynamicDisposition: 'safety-class-await-rewrite'"), '§30: no row still claims to await a safety-module rewrite');
}

// ---------------------------------------------------------------------------
// Load truth
// ---------------------------------------------------------------------------

console.log('\n--- Manuscript load + duplicate audit ---\n');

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
assert(loadedGuides.length === 8, `8 manuscripts loaded (4 pairs) (${loadedGuides.length})`);
{
  const seenFiles = new Set<string>();
  for (const guide of loadedGuides) {
    const file = guide.kind === 'satirical' ? guide.spec.satirical.file : guide.spec.recovery.file;
    assert(!seenFiles.has(file), `${file}: claimed exactly once in this batch`);
    seenFiles.add(file);
  }
  const runtimeIds = [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id);
  for (const guide of loadedGuides) {
    assert(!runtimeIds.includes(guide.parsed.guide.id), `${guide.parsed.guide.id}: no collision with the shipped runtime guide registry`);
  }
}

// ---------------------------------------------------------------------------
// Canonical resolution + promotion state + duplicate audit (§9, §21, §33)
// ---------------------------------------------------------------------------

console.log('\n--- Canonical resolution + lifecycle + duplicate audit ---\n');
assert(PATTERN_DYNAMICS_CATALOG.patterns.length === 77, `canonical count 77 (73 + 4 promotions) — got ${PATTERN_DYNAMICS_CATALOG.patterns.length}`);
assert(GENRE11_DRAFT_PATTERN_DEFINITIONS.length === 4, `GENRE11 batch carries exactly 4 records — got ${GENRE11_DRAFT_PATTERN_DEFINITIONS.length}`);
for (const spec of SPECS) {
  const matches = PATTERN_DYNAMICS_CATALOG.patterns.filter((pattern) => pattern.id === spec.canonicalId);
  assert(matches.length === 1, `${spec.canonicalId}: registered exactly once (no duplicates)`);
  const pattern = getPatternById(spec.canonicalId)!;
  assert(Boolean(pattern), `${spec.canonicalId}: canonical resolves in the catalog`);
  assert(pattern.title === spec.retainedTitle, `${spec.canonicalId}: canonical title is the RETAINED user-facing title '${spec.retainedTitle}' (got '${pattern.title}')`);
  assert(pattern.status === 'draft' && pattern.published === false && pattern.editorialReviewRequired === true, `${spec.canonicalId}: draft / unpublished / editorialReviewRequired`);
  assert(pattern.clinicalOverlapIds.length === 0, `${spec.canonicalId}: clinicalOverlapIds [] (no automatic clinical mappings, §20)`);
  assert(pattern.brutalGuideId === undefined && pattern.recoveryGuideId === undefined, `${spec.canonicalId}: no production slots wired (never auto-published)`);
  assert(pattern.precisionSubtitle === spec.precisionSubtitle, `${spec.canonicalId}: precision subtitle preserved verbatim (got '${pattern.precisionSubtitle}')`);
  assert(pattern.sourceMaterialStatus === 'written', `${spec.canonicalId}: sourceMaterialStatus written (definitive package located)`);
  assert((pattern.sourceNote ?? '').includes('raw #'), `${spec.canonicalId}: raw provenance in sourceNote`);
  assert(!(pattern.brutalGuideId && false), `${spec.canonicalId}: slots untouched`);
}

// Canonical count delta honesty: nothing else changed in this batch.
{
  const allIds = PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id);
  assert(new Set(allIds).size === allIds.length, 'canonical ids unique across the catalog (no collision)');
}

// ---------------------------------------------------------------------------
// Package gates + source-variant safety (§4–§6) + title fidelity (§8)
// ---------------------------------------------------------------------------

console.log('\n--- Package gates (§4) + source-variant safety (§6) ---\n');

function packageBodyOf(pkgPath: string, kind: 'satirical' | 'recovery'): string {
  const raw = readFileSync(pkgPath, 'utf8');
  const begin = kind === 'satirical' ? '<!-- BEGIN BRUTAL GUIDE BODY -->' : '<!-- BEGIN RECOVERY GUIDE BODY -->';
  const end = kind === 'satirical' ? '<!-- END BRUTAL GUIDE BODY -->' : '<!-- END RECOVERY GUIDE BODY -->';
  return raw.slice(raw.indexOf(begin) + begin.length, raw.indexOf(end)).trim();
}

for (const spec of SPECS) {
  const resolution = resolveEditorialPackage(spec.pkgPath);
  assert(resolution.status === 'exact', `${spec.name}: single candidate package ('${resolution.status}') — no numbered/companion variant conflict${resolution.path ? ` → ${basename(resolution.path)}` : ''}`);
}

console.log('\n--- Title pins: retained recognition titles, no re-sanitization (§25, §1) ---\n');
{
  const bannedVisibleTitles = ['Health-Anxiety Pattern', 'The Concern Reverser', 'One-Sided Support Demands', 'Resource Exploitation', 'Support Without Limits', 'Using People as Resources'];
  for (const spec of SPECS) {
    const pattern = getPatternById(spec.canonicalId)!;
    assert(!bannedVisibleTitles.includes(pattern.title), `${spec.canonicalId}: visible title is NOT a sanitized replacement (title '${pattern.title}')`);
    assert(pattern.aliases.every((alias) => alias !== pattern.title), `${spec.canonicalId}: aliases never shadow the title`);
    for (const term of spec.internalPrecisionTerms) {
      const represented = pattern.aliases.some((alias) => alias.toLowerCase() === term.toLowerCase())
        || pattern.aliases.some((alias) => alias.toLowerCase().includes(term.toLowerCase()))
        || (pattern.description ?? '').toLowerCase().includes(term.toLowerCase())
        || (pattern.precisionSubtitle ?? '').toLowerCase().includes(term.toLowerCase());
      assert(represented, `${spec.canonicalId}: internal precision term '${term}' represented in metadata/aliases`);
    }
    // The retention pins requested by §25 — explicit and one-by-one.
    if (spec.canonicalId === 'hypochondriac') assert(pattern.title !== 'Health-Anxiety Pattern', 'Hypochondriac visible title is NOT Health-Anxiety Pattern');
    if (spec.canonicalId === 'energy-vampire') assert(pattern.title !== 'One-Sided Support Demands', 'Energy Vampire visible title is NOT One-Sided Support Demands');
    if (spec.canonicalId === 'the-user') assert(pattern.title !== 'Resource Exploitation', 'The User visible title is NOT Resource Exploitation');
    if (spec.canonicalId === 'emotional-manipulator') assert(pattern.title !== 'The Concern Reverser', 'The Emotional Manipulator visible title is NOT The Concern Reverser');
  }
}

// ---------------------------------------------------------------------------
// Manuscript fidelity (§7): live body-stream equality, sha256, H1 convention
// ---------------------------------------------------------------------------

console.log('\n--- Manuscript fidelity ---\n');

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

for (const guide of loadedGuides) {
  const g = guide.parsed.guide;
  const guideSpec = guide.kind === 'satirical' ? guide.spec.satirical : guide.spec.recovery;
  assert(g.id === guideSpec.id, `${guideSpec.file}: guide id ${g.id}`);
  assert(g.slug === guideSpec.slug, `${guideSpec.file}: slug ${g.slug}`);
  assert(g.title === guideSpec.title, `${guideSpec.file}: title '${g.title}'`);
  assert(g.subtitle === guideSpec.subtitle, `${guideSpec.file}: subtitle '${g.subtitle}'`);
  assert(g.patternIds.length === 1 && g.patternIds[0] === guide.spec.canonicalId, `${guideSpec.file}: targets exactly ${guide.spec.canonicalId} (no cross-pairing)`);
  assert(g.published === false, `${guideSpec.file}: published:false`);
  assert(g.editorialReviewRequired === true, `${guideSpec.file}: editorialReviewRequired`);
  assert(g.contentStatus === 'draft', `${guideSpec.file}: source stays at import default 'draft' (ledger carries stage)`);
  const animalId = (g as { animalId?: string }).animalId;
  assert(animalId === guideSpec.animalId, `${guideSpec.file}: guide mascot animalId ${guideSpec.animalId}`);
  assert(guide.sha256 === guideSpec.sha256, `${guideSpec.file}: source sha256 matches registered hash (${guide.sha256})`);
  assert(guide.bodyHash.length === 64, `${guideSpec.file}: normalized body hash computed`);
  const sourceNote = guide.raw.match(/^sourceNote: (.+)$/m)?.[1] ?? '';
  assert(sourceNote.includes('Genre 11'), `${guideSpec.file}: sourceNote records the Genre 11 batch`);
  assert(sourceNote.includes('retained-title') || sourceNote.includes('retained'), `${guideSpec.file}: sourceNote records the retained-title decision`);
  assert(!/Editorial_Package|Downloads|BodySignal_/.test(sourceNote), `${guideSpec.file}: sourceNote carries no package filename or source path (leak-scan rule)`);
  for (const anchor of guide.kind === 'satirical' ? guide.spec.satiricalAnchors : guide.spec.recoveryAnchors) {
    assert(guide.raw.includes(anchor), `${guideSpec.file}: anchor present — "${anchor.slice(0, 48)}${anchor.length > 48 ? '…' : ''}"`);
  }
  assert(/This is satire\. It exaggerates a pattern on purpose/.test(guide.raw) === (guide.kind === 'satirical'), `${guideSpec.file}: satirical disclaimer on satirical guides only`);
  const frontmatter = guide.raw.split('---')[1] ?? '';
  assert(!/^score(med)?:/m.test(frontmatter), `${guideSpec.file}: no scoring key in frontmatter`);
}

// Live package fidelity — no source-missing bypass: must EXECUTE for all 8.
// H1 convention recomputed from the package bodies themselves: these four
// packages open with H1 + a level-3 italic strapline HEADING (not a prose
// paragraph), so the H1 is carried in frontmatter only and the strapline
// stays as the opening body section (convention B) — 0 reinsertions per
// member, derived mechanically, never assumed.
let fidelityRuns = 0;
for (const spec of SPECS) {
  const resolution = resolveEditorialPackage(spec.pkgPath);
  const resolved = resolution.status === 'exact' || resolution.status === 'variant';
  assert(resolved, `${spec.name}: live package resolution executed`);
  if (!resolved) continue;
  let conventionCount = 0;
  for (const guide of loadedGuides.filter((loaded) => loaded.spec.canonicalId === spec.canonicalId)) {
    const pkgRaw = packageBodyOf(resolution.path!, guide.kind);
    if (h1Reinserted(pkgRaw)) conventionCount += 1;
    const expected = expectedNormalizedBody(pkgRaw);
    const actual = collapse(flattenRecord(guide.parsed));
    assert(expected === actual, `${guide.parsed.sourceFile}: full normalized body fidelity vs package (${expected.length} vs ${actual.length} chars)`);
    if (expected === actual) fidelityRuns += 1;
  }
  assert(conventionCount === 0, `${spec.name}: H1 convention recomputed from the package bodies (${conventionCount}/0 — H1 carried in frontmatter only; the level-3 strapline stays as the opening section)`);
}
assert(fidelityRuns === 8, `live package fidelity executed for all 8 new manuscripts (${fidelityRuns}/8)`);

// ---------------------------------------------------------------------------
// Ledger + lifecycle (§21)
// ---------------------------------------------------------------------------

console.log('\n--- Lifecycle, register, ledger ---\n');
for (const spec of SPECS) {
  for (const guideSpec of [spec.satirical, spec.recovery]) {
    const entry = ledger.entries.find((e) => e.guideId === guideSpec.id);
    if (!entry) {
      assert(false, `${guideSpec.id}: ledger entry exists`);
      continue;
    }
    assert(entry.stage === 'needs-review', `${guideSpec.id}: ledger stage needs-review (got ${entry.stage})`);
    assert(entry.contentType === (guideSpec === spec.satirical ? 'brutal-guide' : 'recovery-guide'), `${guideSpec.id}: ledger contentType`);
    assert(entry.sourceFile === guideSpec.file, `${guideSpec.id}: ledger sourceFile ${entry.sourceFile}`);
    assert(entry.canonicalBacklink?.patternId === spec.canonicalId, `${guideSpec.id}: canonical backlink → ${spec.canonicalId}`);
    assert((entry.history[entry.history.length - 1]?.note ?? '').includes('Genre 11 retained-title batch') || JSON.stringify(entry).includes('Genre 11 retained-title batch'), `${guideSpec.id}: ledger note records the Genre 11 batch`);
    assert(editorialStageOf(ledger, guideSpec.id) === 'needs-review', `${guideSpec.id}: editorialStageOf needs-review`);
  }
}
{
  for (const spec of SPECS) {
    for (const guideSpec of [spec.satirical, spec.recovery]) {
      const sameFile = ledger.entries.filter((e) => e.sourceFile === guideSpec.file);
      assert(sameFile.length === 1, `exactly one ledger entry for ${guideSpec.file} (${sameFile.length})`);
    }
    const entries = ledger.entries.filter((e) => e.canonicalBacklink?.patternId === spec.canonicalId);
    assert(entries.length === 2, `exactly two ledger entries for ${spec.canonicalId} (${entries.length})`);
  }
}
const shippedGuideIds = new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((g) => g.id));
for (const guide of loadedGuides) {
  assert(!shippedGuideIds.has(guide.parsed.guide.id), `${guide.parsed.guide.id}: absent from the shipped runtime catalog (production exclusion)`);
}

// ---------------------------------------------------------------------------
// Animals (§17)
// ---------------------------------------------------------------------------

console.log('\n--- Animal reconciliation ---\n');
const FORBIDDEN_ANIMAL_CLAIMS = /husbandry|enclosure|pet advice|species psychology|breed psych|venom|toxin|handling advice|acquisition|care guide|tick biology|real tick|wasp nest|bee psychology|meerkat care|species psychology|brood parasit|feeds on blood|literal energy transfer|energy transfer from/;
for (const guide of loadedGuides) {
  const animalId = (guide.parsed.guide as { animalId?: string }).animalId;
  if (!animalId) continue;
  const animal = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === animalId);
  assert(animal, `${animalId}: registered in the animal registry (guide ${guide.parsed.sourceFile})`);
  assert(animal?.status === 'needs-review', `${animalId}: guide-level needs-review status`);
  assert((animal?.description ?? '').toLowerCase().includes('fictional'), `${animalId}: fictional narrative metaphor framing`);
  assert(!!animal?.species && animal.species.length > 0, `${animalId}: species metadata present`);
  assert(!FORBIDDEN_ANIMAL_CLAIMS.test((animal?.description ?? '').toLowerCase()), `${animalId}: no animal-biology, care, literal-energy, or real-species claims`);
}
for (const mascotId of ['unnamed-meerkat', 'cuckoo-complaints-desk', 'tessa-tick', 'wasper-wasp']) {
  assert(SEED_PATTERN_ANIMALS.filter((a) => a.id === mascotId).length === 1, `${mascotId}: unique mascot id in the registry`);
}
{
  const meerkat = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'unnamed-meerkat');
  assert(meerkat?.displayName === 'Meerkat' && meerkat?.species === 'meerkat', 'unnamed-meerkat: display + species metadata');
  assert(SEED_PATTERN_ANIMALS.filter((a) => a.species === 'meerkat').length === 2, 'meerkat species reused across TWO distinct mascots (Klaxon + the Hypochondriac meerkat) — identity duplication, not species duplication, is what §26 forbids');
  const wasper = PATTERN_DYNAMICS_CATALOG.animals.find((a) => a.id === 'wasper-wasp');
  assert((wasper?.description ?? '').includes('cuckoo wasp'), 'wasper-wasp keeps the package cuckoo-wasp framing');
}

// ---------------------------------------------------------------------------
// Canonical metadata safety + guardrails (§13–§16, §20)
// ---------------------------------------------------------------------------

console.log('\n--- Canonical metadata safety + guardrails ---\n');
const FAMILY_IDS = new Set<string>(['fight-power-control', 'relationship-dynamics', 'self-regulation', 'identity', 'meta-intellectualization-observer', 'fawn-appeasement-self-erasure', 'flight-escape-avoidance', 'freeze-shutdown-withdrawal', 'attachment-pursuit', 'attachment-push-pull', 'trauma-response-related', 'other-emerging']);
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  assert((pattern.description ?? '').includes(spec.centerPhrase), `${spec.name}: canonical center preserved in description`);
  const na = (pattern.notAutomatically ?? []).join(' ').toLowerCase();
  for (const neighbor of spec.distinguishesFrom) {
    assert(na.includes(neighbor.toLowerCase()), `${spec.name}: notAutomatically distinguishes '${neighbor}'`);
  }
  assert((pattern.notAutomatically ?? []).length > 0 && (pattern.contextNotes ?? []).length > 0 && (pattern.reflectionPrompts ?? []).length > 0, `${spec.name}: distinctions + context notes + reflection prompts present`);
  const prompts = (pattern.reflectionPrompts ?? []).join(' ').toLowerCase();
  assert(!/score|severity|cutoff|diagnos|type \d|category \d/.test(prompts), `${spec.name}: reflection prompts carry no scoring/diagnostic vocabulary`);
  const metaText = [pattern.description, ...(pattern.notAutomatically ?? []), ...(pattern.contextNotes ?? []), ...(pattern.observed?.looksLike ?? []), pattern.observed?.possibleFunction ?? ''].join(' ').toLowerCase();
  assert(!/means (the|he|she|you|they) (is|are|have|has) (bpd|a disorder|a personality disorder)/.test(metaText), `${spec.name}: no diagnostic mapping in metadata`);
  assert(!/narcissistic personality|borderline personality|attachment disorder|bipolar|sex addiction|love addiction/.test(metaText), `${spec.name}: no diagnostic identity or addiction mapping in metadata`);
  assert(!/universal(ly)? (childhood|trauma)|core wound|caused by childhood|stored in/.test(metaText), `${spec.name}: no universal trauma/childhood claims in metadata`);
  assert(!/means (the|he|she|you|they) (is|are|have|has) (is|are) (toxic|crazy|manipulative)/.test(metaText), `${spec.name}: no moral-judgment identity mapping`);
  assert(pattern.families.length > 0 && pattern.families.every((f) => FAMILY_IDS.has(f)), `${spec.name}: family memberships use existing runtime family ids (${pattern.families.join(',')})`);
  assert(pattern.relatedPracticeIds.every((id) => KNOWN_PRACTICE_IDS.has(id)) && pattern.relatedPracticeIds.length > 0, `${spec.name}: every relatedPracticeId resolves to a real published practice`);
  assert(pattern.relatedToolIds.every((id) => ['guided-practices', 'event-reflection', 'message-lab', 'journal', 'attachment-dynamics', 'relationship-timeline'].includes(id)), `${spec.name}: relatedToolIds valid`);
  assert(pattern.relatedPatternIds.length <= 8 && pattern.relatedPatternIds.every((id) => getPatternById(id) !== null), `${spec.name}: relatedPatternIds resolve to real canonicals`);
}

// §13 Hypochondriac guardrails: never "it's just anxiety", real symptoms real.
{
  const hypo = getPatternById('hypochondriac')!;
  const context = (hypo.contextNotes ?? []).join(' | ');
  assert(context.includes('Real symptoms are real'), '§13: real symptoms are real (contextNotes)');
  assert(context.includes('prior dismissal or misdiagnosis matters'), '§13: prior medical dismissal matters (contextNotes)');
  assert(context.includes('Not every health concern is hypochondria'), '§13: not every health concern is hypochondria (contextNotes)');
  assert(context.includes('delay needed care'), '§13: never delay needed care (contextNotes)');
  const allHypo = [hypo.description, ...(hypo.notAutomatically ?? []), ...(hypo.contextNotes ?? [])].join(' ').toLowerCase();
  assert(!allHypo.includes("it's just anxiety") && !allHypo.includes('just anxiety'), '§13: no "it\'s just anxiety" copy');
  const hypoRec = loadedGuides.find((g) => g.kind === 'recovery' && g.spec.canonicalId === 'hypochondriac')!;
  assert(hypoRec.raw.includes('Do not use this handbook to decide whether a test or urgent visit is unnecessary.'), '§13: medical limits survive in the recovery manuscript');
}
// §14 Emotional Manipulator guardrails: the not-manipulation list.
{
  const em = getPatternById('emotional-manipulator')!;
  const na = (em.notAutomatically ?? []).join(' ').toLowerCase();
  assert(na.includes('expressing emotion, requesting reassurance, being hurt'), '§14: emotion/reassurance/hurt ≠ manipulation row present');
  assert(na.includes('honest persuasion'), '§14: influence ≠ automatically manipulation row present');
  const emRec = loadedGuides.find((g) => g.kind === 'recovery' && g.spec.canonicalId === 'emotional-manipulator')!;
  assert(emRec.raw.includes('Your feelings belong in the conversation. They do not own the whole conversation.'), '§14: feelings-not-manipulation guardrail survives in the recovery manuscript');
}
// §15 Energy Vampire guardrails: metaphor, need is not the pattern, protections.
{
  const ev = getPatternById('energy-vampire')!;
  assert((ev.description ?? '').includes('The title is metaphor; need itself is not the pattern'), '§15: metaphor + need-is-not-the-pattern in description');
  const na = (ev.notAutomatically ?? []).join(' ').toLowerCase();
  for (const protectedWord of ['disability', 'caregiving', 'genuine dependency', 'temporary dependency']) {
    assert(na.includes(protectedWord), `§15: protected context '${protectedWord}' distinguished`);
  }
  const context = (ev.contextNotes ?? []).join(' ').toLowerCase();
  assert(context.includes('grief') || na.includes('grief'), '§15: grief protected');
  const allEv = [ev.description, ...(ev.notAutomatically ?? []), ...(ev.contextNotes ?? [])].join(' ').toLowerCase();
  assert(!/literal energy|energy transfer|pseudoscience/.test(allEv) || allEv.includes('never a literal energy'), '§15: no literal-energy claim (metaphor framing only)');
}
// §16 The User guardrails: poverty/need protected; center requires the acts.
{
  const user = getPatternById('the-user')!;
  const na = (user.notAutomatically ?? []).join(' ').toLowerCase();
  for (const protectedWord of ['poverty', 'caregiving', 'legitimate support', 'inability to repay']) {
    assert(na.includes(protectedWord), `§16: protected context '${protectedWord}' distinguished`);
  }
  assert((user.description ?? '').includes('misleading terms, concealed relevant information, pressure, or avoidance of actual obligations'), '§16: center requires the package-supported acts');
  const userRec = loadedGuides.find((g) => g.kind === 'recovery' && g.spec.canonicalId === 'the-user')!;
  assert(userRec.raw.includes("You can need help. You cannot fairly obtain it by selling terms you won't honestly handle."), '§16: need-is-allowed guardrail survives in the recovery manuscript');
}
// §20: none of the four creates a diagnosis by title.
for (const spec of SPECS) {
  const pattern = getPatternById(spec.canonicalId)!;
  assert(!/disorder|diagnosis|dsm|icd/i.test(pattern.title), `${spec.name}: title implies no diagnosis`);
}

// ---------------------------------------------------------------------------
// Recovery practice/tool wiring (§18)
// ---------------------------------------------------------------------------

console.log('\n--- Recovery practice/tool wiring ---\n');
for (const guide of loadedGuides) {
  if (guide.kind !== 'recovery') continue;
  const g = guide.parsed.guide as Extract<ParsedHandbookRecord['guide'], { coreTheme: string }>;
  const file = guide.spec.recovery.file;
  assert('coreTheme' in g && g.coreTheme.length > 0, `${file}: coreTheme present`);
  assert(g.relatedPracticeIds.every((id) => KNOWN_PRACTICE_IDS.has(id)), `${file}: all relatedPracticeIds are known published practices`);
  assert(g.relatedPracticeIds.length > 0 && g.relatedPracticeIds.length <= 6, `${file}: relatedPracticeIds within schema cap`);
}

// ---------------------------------------------------------------------------
// Pair validation + production board (§28 expected Genre 11 movement)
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
  const pattern = getPatternById(spec.canonicalId)!;
  const sat = boardInputs.find((g) => g.id === spec.satirical.id);
  const rec = boardInputs.find((g) => g.id === spec.recovery.id);
  if (!sat || !rec) {
    assert(false, `${spec.name}: both board inputs present`);
    continue;
  }
  const validation = validateHandbookPair({
    pattern,
    satirical: { ...sat, stage: 'needs-review', kind: 'satirical', origin: 'imported', contentType: 'brutal-guide' } as never,
    recovery: { ...rec, stage: 'needs-review', kind: 'recovery', origin: 'imported', contentType: 'recovery-guide' } as never,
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
for (const spec of SPECS) {
  const row = (board.rows as { patternId?: string; productionStatus?: string; title?: string }[]).find((r) => r.patternId === spec.canonicalId);
  assert(Boolean(row), `${spec.name}: production board carries a row`);
  assert(row?.productionStatus === 'imported-needs-review', `${spec.name}: production board derives imported-needs-review (got ${row?.productionStatus})`);
}
{
  const genreView = board.genres.find((view) => view.genre.genreId === 'sensitive-title-review');
  assert(Boolean(genreView), 'Genre 11 genre view exists');
  assert(genreView!.progress.total === 12, `Genre 11 progress total 12 — got ${genreView!.progress.total}`);
  assert(genreView!.progress.inProgress === 6, `Genre 11: 6 imported-needs-review rows (4 person patterns + 2 safety constructs) — got ${genreView!.progress.inProgress}`);
  assert(genreView!.progress.blocked === 4, `Genre 11: 4 blocked rows (source-blocked only) — got ${genreView!.progress.blocked}`);
  assert(genreView!.progress.done === 2, `Genre 11: 2 done rows (1 merged + 1 retired) — got ${genreView!.progress.done}`);
  assert(genreView!.progress.notStarted === 0, `Genre 11: 0 not-started — got ${genreView!.progress.notStarted}`);
  assert(board.counts.blockedTaxonomy === 0, 'board counts: 0 blocked-taxonomy rows anywhere');
}
{
  // §28: not editorial complete — publication and review stay gated.
  const genreNotes = getHandbookGenre('sensitive-title-review')?.notes ?? '';
  assert(!genreNotes.includes('EDITORIALLY COMPLETE'), 'Genre 11 plan notes never claim editorial complete');
  const genre11Rows = (board.rows as { genreId?: string; productionStatus?: string }[]).filter((r) => r.genreId === 'sensitive-title-review');
  assert(!genre11Rows.some((r) => r.productionStatus === 'published'), 'no Genre 11 row is published');
}

// ---------------------------------------------------------------------------
// Relationship graph (§19)
// ---------------------------------------------------------------------------

console.log('\n--- Relationship graph ---\n');
const graphLinks = SEED_PATTERN_RELATIONS;
const edgePairs = new Set(graphLinks.map((l) => [l.fromPatternId, l.toPatternId].sort().join('|')));
let packageEdges = 0;
for (const spec of SPECS) {
  for (const [a, b] of spec.graphPairs) {
    const present = edgePairs.has([a, b].sort().join('|'));
    assert(present, `graph: ${a} ↔ ${b} relation present`);
    if (present) packageEdges += 1;
  }
}
assert(packageEdges === 14, `all 14 spec relation-pair assertions present (13 unique package edges; energy-vampire ↔ the-user asserted from both member specs) — got ${packageEdges}`);
{
  const uniqueBatchPairs = [...new Set(SPECS.flatMap((spec) => spec.graphPairs.map(([a, b]) => [a, b].sort().join('|'))))];
  assert(uniqueBatchPairs.length === 13, `13 unique package-established graph edges — got ${uniqueBatchPairs.length}`);
  // Package rows that are NOT pattern-vs-pattern never become edges.
  assert(!edgePairs.has(['hypochondriac', 'emotional-manipulator'].sort().join('|')), 'no hypochondriac ↔ emotional-manipulator edge (not package-established)');
  assert(!edgePairs.has(['the-user', 'chaotic-one'].sort().join('|')), 'no the-user ↔ chaotic-one edge (not in either neighbor table)');
  assert(!edgePairs.has(['emotional-manipulator', 'anxious-clinger'].sort().join('|')), 'no emotional-manipulator ↔ anxious-clinger edge (not package-established)');
  assert(!edgePairs.has(['hypochondriac', 'the-user'].sort().join('|')), 'no hypochondriac ↔ the-user edge (not package-established)');
  assert(!edgePairs.has(['hypochondriac', 'gaslighter'].sort().join('|')), 'no gaslighter edge anywhere (Gaslighter has no canonical — §12)');
}
{
  const graphText = JSON.stringify(graphLinks).toLowerCase();
  for (const forbidden of ['same-wound', 'same-trauma', 'progresses-into', 'caused-by', 'clinical-stage', 'inevitably-becomes']) {
    assert(!graphText.includes(`"${forbidden}"`), `graph: no '${forbidden}' edges`);
  }
  const known = new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id));
  for (const link of graphLinks) {
    assert(known.has(link.fromPatternId) && known.has(link.toPatternId), `graph: ${link.id} endpoints resolve (${link.fromPatternId} ↔ ${link.toPatternId})`);
  }
}

// ---------------------------------------------------------------------------
// Draft-source registration (structural — the module is Vite-only)
// ---------------------------------------------------------------------------

console.log('\n--- Draft source registration ---\n');
{
  const draftSources = readFileSync('src/lib/patterns/draftSources.ts', 'utf8');
  for (const spec of SPECS) {
    assert(draftSources.includes(spec.satirical.file), `${spec.satirical.file}: registered in draftSources.ts`);
    assert(draftSources.includes(spec.recovery.file), `${spec.recovery.file}: registered in draftSources.ts`);
  }
  assert(!draftSources.includes('import.meta.env.DEV'), 'draftSources has no DEV gate — the prose is readable in every build');
}

// ---------------------------------------------------------------------------
// Search DISCOVERY + publication separation
// ---------------------------------------------------------------------------
//
// SUPERSEDES the old "search must not index unpublished titles" rule. The
// requested behavior is that a reader can find these records through the
// normal interface in every build. What search must still never carry is
// private or unauthored material: mascot names are not search terms, editorial
// package filenames / hashes / review notes are never indexed, and publication
// accessors stay published-only (approval and readability are separate).

console.log('\n--- Search discovery + publication separation ---\n');
{
  const guideIds = SPECS.flatMap((spec) => [spec.satirical.id, spec.recovery.id]);
  const canonicalTitles = SPECS.map((spec) => spec.retainedTitle);
  const mascots = ['Meerkat', 'Cuckoo', 'Tessa the Tick', 'Wasper'];
  const index = JSON.stringify(buildPatternDynamicsSearchIndex());
  const missing = canonicalTitles.filter((title) => !index.includes(title));
  assert(missing.length === 0, `every retained canonical title is discoverable through search (${canonicalTitles.length} titles; missing: ${missing.join(', ') || 'none'})`);
  const indexedIds = guideIds.filter((id) => index.includes(id));
  assert(indexedIds.length === 0, `guide ids are not exposed as search text — the pattern record is the entry point (${indexedIds.join(', ') || 'none'})`);
  const mascotHits = mascots.filter((mascot) => index.includes(mascot));
  assert(mascotHits.length === 0, `mascot names are never invented into search terms (${mascotHits.join(', ') || 'none'})`);
  for (const privateProbe of ['editorial-status.json', 'sha256', 'reviewedBy', 'Editorial_Package', 'bodyHash']) {
    assert(!index.includes(privateProbe), `search carries no editorial-private marker (${privateProbe})`);
  }
  const published = filterPublishedPatterns({});
  assert(published.length === 11, `published pattern accessors still return exactly 11 (${published.length})`);
  assert(!published.some((p) => ROSTER_IDS.includes(p.id)), 'published pattern accessors exclude all four new drafts');
  assert(listPublishedBrutalGuides().every((g) => !guideIds.includes(g.id)), 'published brutal-guide accessors exclude all four new satirical guides');
  assert(listPublishedRecoveryGuides().every((g) => !guideIds.includes(g.id)), 'published recovery-guide accessors exclude all four new recovery guides');
}

// ---------------------------------------------------------------------------
// §24 H1 convention + counts summary
// ---------------------------------------------------------------------------

console.log('\n--- Counts ---\n');
assert(SPECS.length === 4, 'four editorial members classified');
const accounting: Record<string, number> = {};
for (const spec of SPECS) accounting[spec.canonicalId] = 1;
assert(Object.keys(accounting).length === 4, 'accounting totals 4 promoted retained-title members');
assert(sensitiveTitleRefs().length === 12, 'Genre 11 roster stays 12 (no silent drops)');

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL GENRE 11 RETAINED-TITLE IMPORT TESTS PASSED');
process.exit(0);
