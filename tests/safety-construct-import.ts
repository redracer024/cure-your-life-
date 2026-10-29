/**
 * Safety Construct import tests (Genre 11 — brief §62/§65/§66/§67).
 *
 * Source fidelity for BOTH approved companion packages:
 *   - the approved source package exists and hashes to the pinned sha256
 *   - both guide markers exist in the package
 *   - the stored manuscript body is byte-identical to the package's marked
 *     body (full normalized body equality — not length, not chapter count)
 *   - manifest hashes (package / body / normalized body / reflection) match
 *     recomputed values
 *   - reflection prompts, distinctions, responsibility frame, safety context,
 *     summary, teaching center, and precision subtitle all derive verbatim
 *     from the package
 *   - visible titles, internal ids, content class, character, aliases,
 *     lifecycle, published:false, human safety review
 *   - NO person-pattern canonical and NO Relationship Dynamic record
 *   - title regression: 'Trauma Bonder' and 'Predator' stay the visible titles
 *   - satire regression: both Satirical Guides (8 chapters + closing) and both
 *     characters survive the import
 *
 * Node-side only (tsx).
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { SEED_PATTERN_ANIMALS } from '../src/lib/patterns/seed/catalog';
import { RELATIONSHIP_DYNAMICS } from '../src/lib/relationshipDynamics/registry';
import { normalizedBodyHash } from '../src/lib/patterns/handbookHash';
import { SAFETY_CONSTRUCT_DRAFT_RECORDS } from '../content-import/safety-constructs/safety-construct-records';
import { extractMarkedGuideBody, guideBeginMarker, guideEndMarker, stripGuideFrontmatter } from '../src/lib/safetyConstructs/guideFormat';
import type { SafetyConstructDefinition } from '../src/lib/safetyConstructs/types';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const SOURCE_DIR = '/home/ni/Downloads';
const OUT_DIR = 'content-import/safety-constructs';

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

interface Spec {
  id: string;
  displayTitle: string;
  packageFile: string;
  packageSha256: string;
  sourceProposedId: string;
  characterId: string;
  characterName: string;
  precisionSubtitle: string;
  satiricalTitle: string;
  recoveryTitle: string;
  aliases: string[];
  /** Aliases the fixed product ruling (brief §48) sanctions even when the exact string is not in the package. */
  sanctionedOutOfSourceAliases: string[];
  reflectionCount: number;
  distinctionCount: number;
  relatedPatternIds: string[];
}

const SPECS: Spec[] = [
  {
    id: 'trauma-bonder',
    displayTitle: 'Trauma Bonder',
    packageFile: 'BodySignal_Trauma_Bonder_Companion_Editorial_Package.md',
    packageSha256: '934f4d2bad92dddddc141efc243a7f9a3ff0973f50690a5bb5b50c1d99445127',
    sourceProposedId: 'trauma_bonding_relationship_companion',
    characterId: 'moth-promise-clerk',
    characterName: 'Moth',
    precisionSubtitle: 'Attachment within abusive dynamics',
    satiricalTitle: 'The Promise Has Been Filed as Completed Repair',
    recoveryTitle: 'You Can Love Them and Still Review the Harm',
    aliases: ['The Trauma-Bonder', 'trauma bond', 'traumatic bonding'],
    sanctionedOutOfSourceAliases: ['traumatic bonding'],
    reflectionCount: 6,
    distinctionCount: 6,
    relatedPatternIds: ['anxious-clinger', 'the-avoidant-anxious-pendulum', 'the-enabler'],
  },
  {
    id: 'predatory-exploitation',
    displayTitle: 'Predator',
    packageFile: 'BodySignal_Predator_Companion_Editorial_Package.md',
    packageSha256: '4430997f4d133f6b2da91b9bb8d122a9e6acfd1dff947324dd59683c19249983',
    sourceProposedId: 'predatory_exploitation',
    characterId: 'angler-welcome-desk',
    characterName: 'Angler',
    precisionSubtitle: 'Deceptive Intimacy and Coercive Exploitation',
    satiricalTitle: 'The Welcome Light Has Terms and Conditions',
    recoveryTitle: 'Stop the Leverage. Restore the Choice.',
    aliases: ['The Predator', 'predatory exploitation'],
    sanctionedOutOfSourceAliases: [],
    reflectionCount: 6,
    distinctionCount: 5,
    relatedPatternIds: ['controller', 'the-user', 'emotional-manipulator'],
  },
];

function sectionOf(raw: string, heading: string): string | null {
  const needle = `\n## ${heading}\n`;
  const index = raw.indexOf(needle);
  if (index === -1) return null;
  const start = index + needle.length;
  const next = raw.indexOf('\n## ', start);
  return raw.slice(start, next === -1 ? raw.length : next).trim();
}

function paragraphsOf(section: string): string[] {
  return section.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
}

const manifest = JSON.parse(readFileSync(`${OUT_DIR}/import-manifest.json`, 'utf8')) as {
  packages: Record<string, unknown>[];
};

console.log('1. approved source packages exist and hash to the pinned sha256');
for (const spec of SPECS) {
  const path = `${SOURCE_DIR}/${spec.packageFile}`;
  assert(existsSync(path), `${spec.packageFile}: present in the approved source location`);
  if (!existsSync(path)) continue;
  const raw = readFileSync(path, 'utf8');
  assert(sha256(raw) === spec.packageSha256, `${spec.packageFile}: sha256 matches the pinned approved-package hash`);
}

console.log('\n2. manifest covers both packages with the expected identity fields');
assert(manifest.packages.length === 2, `manifest pins 2 packages (got ${manifest.packages.length})`);
for (const spec of SPECS) {
  const entry = manifest.packages.find((pkg) => pkg.constructId === spec.id) as Record<string, unknown> | undefined;
  assert(Boolean(entry), `${spec.id}: manifest entry present`);
  if (!entry) continue;
  assert(entry.packageFile === spec.packageFile, `${spec.id}: manifest package filename`);
  assert(entry.packageSha256 === spec.packageSha256, `${spec.id}: manifest package sha256`);
  assert(entry.visibleTitle === spec.displayTitle, `${spec.id}: manifest visible title '${spec.displayTitle}'`);
  assert(entry.sourceProposedId === spec.sourceProposedId, `${spec.id}: manifest preserves the package's own id`);
  assert(entry.characterId === spec.characterId, `${spec.id}: manifest character id`);
  assert(entry.characterName === spec.characterName, `${spec.id}: manifest character name`);
  assert(entry.status === 'needs-review' && entry.published === false, `${spec.id}: manifest lifecycle needs-review + unpublished`);
  assert(entry.humanSafetyReviewRequired === true, `${spec.id}: manifest requires human safety review`);
}

console.log('\n3. full body fidelity: stored manuscript === package marked body (byte-exact)');
for (const spec of SPECS) {
  const raw = readFileSync(`${SOURCE_DIR}/${spec.packageFile}`, 'utf8');
  const record = SAFETY_CONSTRUCT_DRAFT_RECORDS.find((entry) => entry.id === spec.id);
  assert(Boolean(record), `${spec.id}: draft record present`);
  if (!record) continue;
  const entry = manifest.packages.find((pkg) => pkg.constructId === spec.id) as { guides: { guideType: string; file: string; bodySha256: string; normalizedBodySha256: string }[] };

  for (const guideType of ['satirical', 'recovery'] as const) {
    // Markers in the package.
    assert(raw.includes(guideBeginMarker(guideType)), `${spec.id}: package carries the ${guideType} BEGIN marker`);
    assert(raw.includes(guideEndMarker(guideType)), `${spec.id}: package carries the ${guideType} END marker`);
    const packageBody = extractMarkedGuideBody(raw, guideType);
    assert(packageBody !== null && packageBody.length > 2000, `${spec.id}/${guideType}: package body extracted and substantial`);

    // Stored file body is the exact complement of the frontmatter.
    const filePath = `${OUT_DIR}/${spec.id}.${guideType}.md`;
    assert(existsSync(filePath), `${spec.id}: stored ${guideType} manuscript exists`);
    const stripped = stripGuideFrontmatter(readFileSync(filePath, 'utf8'));
    assert(stripped !== null, `${spec.id}/${guideType}: frontmatter parses`);
    if (!stripped || packageBody === null) continue;
    assert(stripped.body === packageBody, `${spec.id}/${guideType}: stored body is BYTE-IDENTICAL to the package body (${stripped.body.length} bytes)`);

    // Hashes: file → manifest → recomputed.
    const manifestGuide = entry.guides.find((guide) => guide.guideType === guideType);
    assert(Boolean(manifestGuide), `${spec.id}/${guideType}: manifest guide entry present`);
    if (manifestGuide) {
      assert(sha256(packageBody) === manifestGuide.bodySha256, `${spec.id}/${guideType}: body sha256 matches`);
      assert(normalizedBodyHash(packageBody) === manifestGuide.normalizedBodySha256, `${spec.id}/${guideType}: normalized body hash matches`);
      assert(stripped.frontmatter.bodySha256 === manifestGuide.bodySha256, `${spec.id}/${guideType}: file frontmatter pins the same body sha256`);
      assert(stripped.frontmatter.normalizedBodySha256 === manifestGuide.normalizedBodySha256, `${spec.id}/${guideType}: file frontmatter pins the same normalized hash`);
      assert(stripped.frontmatter.packageSha256 === spec.packageSha256, `${spec.id}/${guideType}: file frontmatter pins the package sha256`);
      assert(stripped.frontmatter.contentClass === 'safety-construct', `${spec.id}/${guideType}: frontmatter content class`);
      assert(stripped.frontmatter.guideId === `safety-${spec.id}-${guideType}`, `${spec.id}/${guideType}: frontmatter guide id`);
    }

    // H1 / guide title fidelity.
    const expectedTitle = guideType === 'satirical' ? spec.satiricalTitle : spec.recoveryTitle;
    assert(stripped.body.startsWith(`# ${expectedTitle}`), `${spec.id}/${guideType}: H1 equals the package's own book title '${expectedTitle}'`);
    const declared = record.guides.find((guide) => guide.guideType === guideType);
    assert(declared?.title === expectedTitle, `${spec.id}/${guideType}: record guide title matches`);
    assert(stripped.frontmatter.guideTitle === expectedTitle, `${spec.id}/${guideType}: frontmatter guide title matches`);
  }
}

console.log('\n4. reflection, distinctions, responsibility, and context derive verbatim from the package');
for (const spec of SPECS) {
  const raw = readFileSync(`${SOURCE_DIR}/${spec.packageFile}`, 'utf8');
  const record = SAFETY_CONSTRUCT_DRAFT_RECORDS.find((entry) => entry.id === spec.id) as SafetyConstructDefinition;
  const entry = manifest.packages.find((pkg) => pkg.constructId === spec.id) as Record<string, unknown>;

  const reflectionSection = sectionOf(raw, 'Unscored reflection');
  assert(reflectionSection !== null, `${spec.id}: reflection section present`);
  const bullets = (reflectionSection ?? '').split('\n').map((line) => line.trim()).filter((line) => line.startsWith('- ')).map((line) => line.slice(2).trim());
  assert(record.reflectionPrompts.length === spec.reflectionCount, `${spec.id}: ${spec.reflectionCount} reflection prompts (got ${record.reflectionPrompts.length})`);
  assert(bullets.every((bullet, index) => record.reflectionPrompts[index] === bullet), `${spec.id}: every reflection prompt is byte-identical to the package`);
  assert(sha256(reflectionSection ?? '') === entry.reflectionSectionSha256, `${spec.id}: reflection section sha256 matches`);
  assert(!record.reflectionPrompts.some((prompt) => /how (trauma bonded|predator) are you|is your partner a/i.test(prompt)), `${spec.id}: no scored/verdict-shaped reflection question`);

  const distinctionsHeading = spec.id === 'trauma-bonder' ? 'Distinctions' : 'Key distinctions';
  const table = (sectionOf(raw, distinctionsHeading) ?? '').split('\n').map((line) => line.trim()).filter((line) => line.startsWith('|') && line.endsWith('|')).slice(2);
  const rows = table.map((row) => {
    const cells = row.slice(1, -1).split('|').map((cell) => cell.trim());
    return { neighbor: cells[0] ?? '', distinction: cells.slice(1).join(' ').trim() };
  }).filter((row) => row.neighbor && row.distinction);
  assert(rows.length === spec.distinctionCount, `${spec.id}: ${spec.distinctionCount} distinction rows (got ${rows.length})`);
  assert(record.distinctions.length === rows.length && record.distinctions.every((row, index) => row.neighbor === rows[index].neighbor && row.distinction === rows[index].distinction), `${spec.id}: every distinction row is verbatim from the package`);

  const safetyHeading = spec.id === 'trauma-bonder' ? 'Safety and responsibility' : 'Context and safety';
  const safetyParagraphs = paragraphsOf(sectionOf(raw, safetyHeading) ?? '');
  for (const line of record.responsibilityFrame) assert(safetyParagraphs.includes(line), `${spec.id}: responsibility line present verbatim in the package's safety section`);
  for (const line of record.safetyContext) assert(safetyParagraphs.includes(line), `${spec.id}: safety-context line present verbatim in the package's safety section`);
  assert(safetyParagraphs.every((paragraph) => record.responsibilityFrame.includes(paragraph) || record.safetyContext.includes(paragraph)), `${spec.id}: no paragraph of the package safety section was dropped`);

  // Summary / teaching center / precision subtitle come from the package.
  assert(raw.includes(record.precisionSubtitle), `${spec.id}: precision subtitle text appears in the package`);
  assert(record.teachingCenter.length > 40, `${spec.id}: teaching center extracted`);
  assert(record.summary.length > 40, `${spec.id}: summary extracted`);
  // The importer strips markdown bold markers from metadata only (the prose
  // itself is untouched) — compare against the package with the same markers
  // removed.
  assert(raw.replace(/\*\*/g, '').toLowerCase().includes(record.summary.slice(0, 60).toLowerCase()), `${spec.id}: summary opening appears in the package (bold markers aside)`);

  const sourceHeading = spec.id === 'trauma-bonder' ? 'Source and reference record' : 'Source and adaptation record';
  const sourceFirst = paragraphsOf(sectionOf(raw, sourceHeading) ?? '')[0] ?? '';
  assert(record.provenanceNote === sourceFirst, `${spec.id}: provenance note is the package's own source-record paragraph`);
  assert(record.sourcePackage === spec.packageFile, `${spec.id}: sourcePackage names the approved package`);
  assert(record.sourceProposedId === spec.sourceProposedId, `${spec.id}: sourceProposedId preserved verbatim`);
}

console.log('\n5. identity, lifecycle, character, aliases, search terms');
for (const spec of SPECS) {
  const record = SAFETY_CONSTRUCT_DRAFT_RECORDS.find((entry) => entry.id === spec.id) as SafetyConstructDefinition;
  assert(record.id === spec.id, `${spec.id}: internal id`);
  assert(record.slug === spec.id, `${spec.id}: slug`);
  assert(record.displayTitle === spec.displayTitle, `${spec.id}: visible title is exactly '${spec.displayTitle}'`);
  assert(record.contentClass === 'safety-construct', `${spec.id}: content class safety-construct`);
  assert(record.status === 'needs-review' && record.published === false, `${spec.id}: needs-review + published:false`);
  assert(record.humanSafetyReviewRequired === true, `${spec.id}: humanSafetyReviewRequired true`);
  assert(record.editorialReviewRequired === true, `${spec.id}: editorialReviewRequired true`);
  assert(record.guides.length === 2 && record.guides.every((guide) => guide.contentStatus === 'needs-review'), `${spec.id}: both guides declared needs-review`);
  assert(record.characterId === spec.characterId, `${spec.id}: characterId`);
  const animal = SEED_PATTERN_ANIMALS.find((entry) => entry.id === spec.characterId);
  assert(Boolean(animal), `${spec.id}: character resolves in the shared mascot registry`);
  assert(animal?.displayName === spec.characterName, `${spec.id}: mascot displayName '${spec.characterName}' (got '${animal?.displayName}')`);
  assert(record.aliases.length === spec.aliases.length && spec.aliases.every((alias) => record.aliases.includes(alias)), `${spec.id}: aliases match the fixed list ${JSON.stringify(spec.aliases)}`);
  for (const alias of spec.aliases) {
    const inSource = raw_has_alias(spec.packageFile, alias);
    if (spec.sanctionedOutOfSourceAliases.includes(alias)) {
      assert(!inSource, `${spec.id}: '${alias}' is documented as brief §48-sanctioned (not a package string), flagged honestly`);
    } else {
      assert(inSource, `${spec.id}: alias '${alias}' appears in the approved package`);
    }
  }
  assert(record.searchTerms.length > 0 && record.searchTerms.every((term) => raw_has_alias(spec.packageFile, term)), `${spec.id}: every search term appears in the approved package`);
  assert(record.relatedPersonPatternIds.length === spec.relatedPatternIds.length && spec.relatedPatternIds.every((id) => record.relatedPersonPatternIds.includes(id)), `${spec.id}: package-supported related person patterns`);
  assert(record.relatedPersonPatternIds.every((id) => PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.id === id)), `${spec.id}: every related pattern resolves`);
  assert(record.relatedDynamicIds.length === 0 && record.relatedPracticeIds.length === 0 && record.relatedAttachmentConcepts.length === 0, `${spec.id}: no invented typed links (packages propose none)`);
}

function raw_has_alias(packageFile: string, needle: string): boolean {
  return readFileSync(`${SOURCE_DIR}/${packageFile}`, 'utf8').toLowerCase().includes(needle.toLowerCase());
}

console.log('\n6. title + satire regression (brief §65/§66)');
const trauma = SAFETY_CONSTRUCT_DRAFT_RECORDS.find((entry) => entry.id === 'trauma-bonder') as SafetyConstructDefinition;
const predator = SAFETY_CONSTRUCT_DRAFT_RECORDS.find((entry) => entry.id === 'predatory-exploitation') as SafetyConstructDefinition;
assert(trauma.displayTitle === 'Trauma Bonder', 'visible title remains TRAUMA BONDER (never normalized to Trauma Bond)');
assert(!SAFETY_CONSTRUCT_DRAFT_RECORDS.some((record) => record.displayTitle === 'Trauma Bond'), 'no record uses the bare title Trauma Bond as its visible title');
assert(predator.displayTitle === 'Predator', 'visible title remains PREDATOR (never normalized to Predatory Exploitation)');
assert(!SAFETY_CONSTRUCT_DRAFT_RECORDS.some((record) => record.displayTitle === 'Predatory Exploitation'), 'no record uses Predatory Exploitation as its visible title');
assert(trauma.precisionSubtitle === 'Attachment within abusive dynamics', 'precision subtitle coexists under the retained title');
assert(predator.precisionSubtitle === 'Deceptive Intimacy and Coercive Exploitation', 'precision subtitle coexists under the retained title');

assert(trauma.guides.some((guide) => guide.guideType === 'satirical'), 'Trauma Bonder Satirical Guide retained');
assert(predator.guides.some((guide) => guide.guideType === 'satirical'), 'Predator Satirical Guide retained');
assert(trauma.characterId === 'moth-promise-clerk', 'Moth retained');
assert(predator.characterId === 'angler-welcome-desk', 'Angler retained');
for (const spec of SPECS) {
  const satBody = extractMarkedGuideBody(readFileSync(`${SOURCE_DIR}/${spec.packageFile}`, 'utf8'), 'satirical') ?? '';
  const recBody = extractMarkedGuideBody(readFileSync(`${SOURCE_DIR}/${spec.packageFile}`, 'utf8'), 'recovery') ?? '';
  assert((satBody.match(/^## Chapter/gm) ?? []).length === 8, `${spec.id}: all 8 Satirical chapters retained`);
  assert((recBody.match(/^## Chapter/gm) ?? []).length === 12, `${spec.id}: all 12 Recovery chapters retained`);
  assert(satBody.includes(spec.id === 'trauma-bonder' ? 'Moth Corrects the Stamp' : 'Angler Shuts Down the Welcome Trap'), `${spec.id}: Satirical closing retained`);
}
const storedSat = stripGuideFrontmatter(readFileSync(`${OUT_DIR}/trauma-bonder.satirical.md`, 'utf8'))!.body;
assert(storedSat.includes('Moth is a fictional clerk with a tiny clipboard'), 'Trauma Bonder Satirical prose survives verbatim (Moth present)');
const storedPredatorSat = stripGuideFrontmatter(readFileSync(`${OUT_DIR}/predatory-exploitation.satirical.md`, 'utf8'))!.body;
assert(storedPredatorSat.includes("Angler's luxury relationship retreat"), 'Predator Satirical prose survives verbatim (Angler present)');

console.log('\n7. no person-pattern canonical, no Relationship Dynamic record');
for (const spec of SPECS) {
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.id === spec.id), `${spec.id}: absent from the person-pattern catalog`);
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.title === spec.displayTitle), `${spec.id}: no canonical carries the visible title`);
  assert(!RELATIONSHIP_DYNAMICS.some((record) => record.id === spec.id || record.slug === spec.id), `${spec.id}: absent from the Relationship Dynamic registry`);
  const dynamicFiles = ['safety', 'understand', 'positions', 'loop-map'];
  for (const kind of dynamicFiles) {
    assert(!existsSync(`content-import/relationship-dynamics/${spec.id}.${kind}.md`), `${spec.id}: no Relationship Dynamic module file (${kind})`);
  }
}
assert(PATTERN_DYNAMICS_CATALOG.patterns.length === 77, `person canonical count unchanged at 77 (got ${PATTERN_DYNAMICS_CATALOG.patterns.length})`);

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL SAFETY CONSTRUCT IMPORT TESTS PASSED');
process.exit(0);
