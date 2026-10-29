/**
 * Genre 10 (RELATIONSHIP DYNAMICS) import tests.
 *
 * AUTHORITATIVE ROSTER: content-import/pattern-library/handbook-production-plan.ts
 * genre 'relationship-dynamics' — 5 plan rows:
 *   IMPORTED (3): Demand-Withdraw, Drama Triangle, Pursuer-Distancer — approved
 *     packages in the Genre 10 dynamic-package format, imported verbatim by the
 *     mechanics-only importer (tmp-genre10-importer.ts) into
 *     content-import/relationship-dynamics/ — 27 reader modules (9 per dynamic:
 *     6 required + 3 optional), ALL needs-review, ALL published:false.
 *   NOT IMPORTED (2): Enabler/Martyr Combo (retired crossover-only — no
 *     record, no modules, no mascot) and Trauma Bond (safety-class, blocked on
 *     the Genre 11 human taxonomy ruling — no record, no modules).
 *
 * Fidelity contract (brief §13): the ONLY mechanical changes between a
 * package-marked module body and the stored reader module are the marker
 * removal + frontmatter + exactly one trailing newline. This suite re-extracts
 * every marked body from the package and requires BYTE-EQUALITY with the
 * stored file's body, plus sha256 pinning at package, module, and normalized
 * body level. No rewrite, no safety-prose addition, no profanity cleanup, no
 * punctuation rewriting, no invented headings can pass unnoticed.
 *
 * Node-side only (tsx). Reads no browser graph; the DEV ?raw sources are NOT
 * loaded here (Vite-only) — the fs-level sources are the same files.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { resolveEditorialPackage } from '../content-import/pattern-library/editorialPackageResolver';
import { RELATIONSHIP_DYNAMIC_DRAFT_RECORDS } from '../content-import/relationship-dynamics/dynamic-records';
import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { normalizedBodyHash } from '../src/lib/patterns/handbookHash';
import { extractMarkedModuleBody, stripModuleFrontmatter } from '../src/lib/relationshipDynamics/moduleFormat';
import { COERCION_CHECK_CONTEXT_PREFIX, COERCION_CHECK_NOTE, hasCoercionCheck } from '../src/lib/relationshipDynamics/safetyRules';
import { validateRelationshipDynamicRegistry } from '../src/lib/relationshipDynamics/validation';
import { moduleCompleteness } from '../src/lib/relationshipDynamics/editorial';
import { getRelationshipDynamics, getRelationshipDynamic } from '../src/lib/relationshipDynamics/registry';
import { buildRelationshipDynamicSearchIndex } from '../src/lib/relationshipDynamics/search';
import { RELATIONSHIP_DYNAMIC_DISPOSITIONS, getHandbookGenre } from '../content-import/pattern-library/handbook-production-plan';
import { SEED_PATTERN_ANIMALS } from '../src/lib/patterns/seed/catalog';
import { buildPatternDynamicsSearchIndex } from '../src/lib/patterns/catalog';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
const IMPORT_DIR = 'content-import/relationship-dynamics';

interface PackageSpec {
  dynamicId: string;
  packagePath: string;
  packageSha256: string;
  moduleCount: number;
  contentClass: string;
  provenance: string;
}

const SPECS: PackageSpec[] = [
  {
    dynamicId: 'demand-withdraw',
    packagePath: '/home/ni/Downloads/BodySignal_Demand_Withdraw_Relationship_Dynamic_Package.md',
    packageSha256: 'cea1c609117239d0834c7c0522d97e86d526609011749e9d52ab9986587c120f',
    moduleCount: 9,
    contentClass: 'interaction-loop',
    provenance: 'established-psychology',
  },
  {
    dynamicId: 'drama-triangle',
    packagePath: '/home/ni/Downloads/BodySignal_Drama_Triangle_Relationship_Dynamic_Package.md',
    packageSha256: 'dba48a7aae6766cd728f12152f04cbefc57ece2fa583bcdd7f656046e3449021',
    moduleCount: 9,
    contentClass: 'role-loop',
    provenance: 'named-model',
  },
  {
    dynamicId: 'pursuer-distancer',
    packagePath: '/home/ni/Downloads/BodySignal_Pursuer_Distancer_Relationship_Dynamic_Package.md',
    packageSha256: 'f40fb09d57168920d33cccd9276f398cea0c0abfe74010a67d313c4e1c2c7a93',
    moduleCount: 9,
    contentClass: 'interaction-loop',
    provenance: 'tradition-or-school',
  },
];

interface Manifest {
  packages: {
    dynamicId: string;
    packageSha256: string;
    modules: { kind: string; file: string; moduleBodySha256: string; normalizedBodySha256: string; contentStatus: string }[];
  }[];
}

console.log('1. packages exist and resolve exactly (no variant ambiguity)');
const manifest = JSON.parse(readFileSync(`${IMPORT_DIR}/import-manifest.json`, 'utf8')) as Manifest;
const packageRaw = new Map<string, string>();
for (const spec of SPECS) {
  const resolution = resolveEditorialPackage(spec.packagePath);
  assert(resolution.status === 'exact', `${spec.dynamicId}: package resolves 'exact' (got ${resolution.status}${resolution.detail ? ` — ${resolution.detail}` : ''})`);
  if (resolution.status === 'exact' && resolution.path) {
    const raw = readFileSync(resolution.path, 'utf8');
    packageRaw.set(spec.dynamicId, raw);
    assert(sha256(raw) === spec.packageSha256, `${spec.dynamicId}: package sha256 pinned (${sha256(raw)})`);
    const manifestEntry = manifest.packages.find((entry) => entry.dynamicId === spec.dynamicId);
    assert(manifestEntry?.packageSha256 === spec.packageSha256, `${spec.dynamicId}: manifest package sha256 agrees`);
  }
}

console.log('\n2. module markers, manifest hashes, and BYTE-EXACT module fidelity');
for (const spec of SPECS) {
  const raw = packageRaw.get(spec.dynamicId);
  if (!raw) continue;
  const manifestEntry = manifest.packages.find((entry) => entry.dynamicId === spec.dynamicId);
  assert(manifestEntry?.modules.length === spec.moduleCount, `${spec.dynamicId}: manifest lists ${spec.moduleCount} modules (got ${manifestEntry?.modules.length})`);
  for (const module of manifestEntry?.modules ?? []) {
    const filePath = `${IMPORT_DIR}/${module.file}`;
    assert(existsSync(filePath), `${spec.dynamicId}/${module.kind}: module file exists (${module.file})`);
    if (!existsSync(filePath)) continue;
    const fileContent = readFileSync(filePath, 'utf8');
    const stripped = stripModuleFrontmatter(fileContent);
    assert(stripped !== null, `${spec.dynamicId}/${module.kind}: module file has parseable frontmatter`);
    if (!stripped) continue;
    const packageBody = extractMarkedModuleBody(raw, module.kind as Parameters<typeof extractMarkedModuleBody>[1]);
    assert(packageBody !== null, `${spec.dynamicId}/${module.kind}: package carries the marked ${module.kind} body`);
    if (packageBody === null) continue;
    // THE fidelity check: stored body must equal the package-marked body byte-for-byte.
    assert(stripped.body === packageBody, `${spec.dynamicId}/${module.kind}: stored module body is BYTE-EQUAL to the package-marked body`);
    assert(sha256(stripped.body) === module.moduleBodySha256, `${spec.dynamicId}/${module.kind}: module body sha256 matches manifest`);
    assert(normalizedBodyHash(stripped.body) === module.normalizedBodySha256, `${spec.dynamicId}/${module.kind}: normalized body hash matches manifest`);
    assert(stripped.frontmatter.packageSha256 === spec.packageSha256, `${spec.dynamicId}/${module.kind}: frontmatter pins the package sha256`);
    assert(stripped.frontmatter.contentStatus === 'needs-review', `${spec.dynamicId}/${module.kind}: module contentStatus is needs-review`);
    assert(stripped.frontmatter.dynamicId === spec.dynamicId && stripped.frontmatter.moduleKind === module.kind, `${spec.dynamicId}/${module.kind}: frontmatter identity fields agree`);
    assert(!/<!-- (BEGIN|END)/.test(stripped.body), `${spec.dynamicId}/${module.kind}: no marker lines survive inside the stored body`);
  }
  // Every declared module in the package metadata has a stored file and vice versa.
  const jsonMatch = /```json\n([\s\S]*?)\n```/.exec(raw);
  const declared = jsonMatch ? ((JSON.parse(jsonMatch[1]) as { modules: { kind: string }[] }).modules.map((m) => m.kind)) : [];
  const storedKinds = (manifestEntry?.modules ?? []).map((m) => m.kind).sort();
  assert(JSON.stringify([...declared].sort()) === JSON.stringify(storedKinds), `${spec.dynamicId}: stored module kinds exactly match the package module plan`);
}

console.log('\n3. draft records: metadata fidelity vs the package Proposed metadata');
for (const spec of SPECS) {
  const raw = packageRaw.get(spec.dynamicId);
  if (!raw) continue;
  const record = RELATIONSHIP_DYNAMIC_DRAFT_RECORDS.find((entry) => entry.id === spec.dynamicId);
  assert(Boolean(record), `${spec.dynamicId}: draft record exists in dynamic-records.ts`);
  if (!record) continue;
  const jsonMatch = /```json\n([\s\S]*?)\n```/.exec(raw);
  const json = jsonMatch ? (JSON.parse(jsonMatch[1]) as Record<string, unknown>) : {};
  assert(record.contentClass === spec.contentClass, `${spec.dynamicId}: contentClass '${record.contentClass}' (expected '${spec.contentClass}')`);
  assert(record.provenance === spec.provenance, `${spec.dynamicId}: provenance '${record.provenance}' (expected '${spec.provenance}')`);
  assert(record.status === 'needs-review', `${spec.dynamicId}: status needs-review`);
  assert(record.published === false, `${spec.dynamicId}: published false`);
  assert(record.editorialReviewRequired === true, `${spec.dynamicId}: editorialReviewRequired true`);
  assert(record.sourceMaterialStatus === 'written', `${spec.dynamicId}: sourceMaterialStatus written`);
  // Fields the package JSON provides must be carried verbatim.
  for (const field of ['slug', 'title', 'summary', 'teachingCenter', 'provenanceNote', 'version'] as const) {
    assert(record[field] === (json[field] as string), `${spec.dynamicId}: field '${field}' carried verbatim from the package`);
  }
  for (const field of ['aliases', 'contextNotes', 'safetyNotes', 'notAutomatically', 'entryPoints', 'reinforcingMoves', 'deEscalatingMoves', 'reflectionPrompts', 'repairPrinciples', 'relatedAttachmentConcepts', 'loopSteps'] as const) {
    assert(JSON.stringify(record[field]) === JSON.stringify(json[field]), `${spec.dynamicId}: array field '${field}' carried verbatim`);
  }
  assert(JSON.stringify(record.positions) === JSON.stringify(json.positions), `${spec.dynamicId}: positions carried verbatim (incl. sourceName dual-labels where the package sets them)`);
  assert(JSON.stringify(record.modules) === JSON.stringify(json.modules), `${spec.dynamicId}: module plan carried verbatim`);
  assert((json.animal_name as unknown) === null, `${spec.dynamicId}: package sets animal_name null`);
  assert(!JSON.stringify(record).includes('"animal'), `${spec.dynamicId}: record carries no animal/mascot metadata`);
  // asymmetryNote derives from the package's own Asymmetry section (verbatim first paragraph).
  const asymSection = /^## Asymmetry and responsibility\n\n([^\n]+)/m.exec(raw);
  assert(Boolean(asymSection && record.asymmetryNote === asymSection[1]), `${spec.dynamicId}: asymmetryNote taken verbatim from the package's Asymmetry and responsibility section`);
  assert(record.asymmetryNote!.includes('not divided into equal shares'), `${spec.dynamicId}: asymmetry note preserves the non-equal-responsibility statement`);
  // relatedPersonPatternIds: package-supported (neighbor table) + catalog-resolvable only.
  for (const patternId of record.relatedPersonPatternIds) {
    assert(PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.id === patternId), `${spec.dynamicId}: related pattern '${patternId}' resolves in the catalog`);
  }
  const neighbors = /^## Neighbor distinctions\n\n([\s\S]*?)\n\n## /m.exec(raw)?.[1] ?? '';
  const patternNames: Record<string, string[]> = {
    'demand-withdraw': ['Stonewaller', 'Conflict-Avoidant', 'Chronic Withholder', 'Anxious Clinger', 'Chronic Interrupter', 'Defensive One'],
    'drama-triangle': ['Persecutor person pattern', 'Chronic Rescuer', 'White Knight', 'Martyr'],
    'pursuer-distancer': ['Anxious Clinger', 'Avoider', 'Fearful-Avoidant', 'Pendulum'],
  };
  assert(record.relatedPersonPatternIds.length === (patternNames[spec.dynamicId] ?? []).length, `${spec.dynamicId}: related pattern refs limited to the ${patternNames[spec.dynamicId]?.length} neighbor-table names (got ${record.relatedPersonPatternIds.length})`);
  assert((patternNames[spec.dynamicId] ?? []).every((name) => neighbors.toLowerCase().includes(name.toLowerCase().split(' ')[0])), `${spec.dynamicId}: every related pattern id traces to a package neighbor-table row`);
  assert(record.relatedPracticeIds.length === 0, `${spec.dynamicId}: relatedPracticeIds empty (no fabricated practice ids — package rule)`);
  assert(record.relatedToolIds.length === 0, `${spec.dynamicId}: relatedToolIds empty (package names tools as integration candidates only)`);
}

console.log('\n4. cross-references and registry validation');
const knownPatternIds = new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id));
const validationIssues = validateRelationshipDynamicRegistry(RELATIONSHIP_DYNAMIC_DRAFT_RECORDS, { knownPatternIds });
assert(validationIssues.length === 0, `registry validates clean (${validationIssues.map((issue) => `${issue.dynamicId}:${issue.code}:${issue.detail}`).join(' | ') || '0 issues'})`);
for (const record of RELATIONSHIP_DYNAMIC_DRAFT_RECORDS) {
  for (const relatedId of record.relatedDynamicIds) {
    assert(RELATIONSHIP_DYNAMIC_DRAFT_RECORDS.some((other) => other.id === relatedId), `${record.id}: relatedDynamicIds entry '${relatedId}' resolves`);
  }
  const completeness = moduleCompleteness(record);
  assert(completeness.complete && completeness.present.length === specFor(record.id)?.moduleCount, `${record.id}: module completeness 100% over required modules (${completeness.present.length} present)`);
  assert(completeness.allApproved === false, `${record.id}: NOT approved (all modules needs-review)`);
}
function specFor(id: string): PackageSpec | undefined {
  return SPECS.find((spec) => spec.dynamicId === id);
}

console.log('\n5. coercion check present in records');
for (const record of RELATIONSHIP_DYNAMIC_DRAFT_RECORDS) {
  assert(hasCoercionCheck(record), `${record.id}: contextNotes[0] carries the pinned coercionCheck`);
  assert(record.contextNotes[0] === `${COERCION_CHECK_CONTEXT_PREFIX}${COERCION_CHECK_NOTE}`, `${record.id}: coercionCheck is verbatim`);
}

console.log('\n6. production exclusion: registry empty, no public accessor, search excluded');
assert(getRelationshipDynamics().length === 0, 'published registry is EMPTY (all three dynamics are needs-review/unpublished)');
assert(getRelationshipDynamics({ publishedOnly: false }).length === 0, 'even the explicit unpublished view holds nothing in the shipped registry (drafts live behind the DEV loader only)');
assert(getRelationshipDynamic('demand-withdraw') === null, 'production accessor refuses demand-withdraw (unpublished)');
assert(getRelationshipDynamic('drama-triangle') === null, 'production accessor refuses drama-triangle (unpublished)');
assert(getRelationshipDynamic('pursuer-distancer') === null, 'production accessor refuses pursuer-distancer (unpublished)');
assert(buildRelationshipDynamicSearchIndex().length === 0, 'default (published-only) search index contains ZERO dynamics');

console.log('\n7. no Trauma Bond / Enabler-Martyr import artifacts');
const forbiddenFiles = ['trauma-bond', 'trauma-bonder', 'enabler-martyr', 'enabler/martyr'];
for (const spec of forbiddenFiles) {
  assert(!existsSync(`${IMPORT_DIR}/${spec}.understand.md`) && !existsSync(`${IMPORT_DIR}/${spec}.safety.md`), `no '${spec}' module files in the import directory`);
}
assert(!RELATIONSHIP_DYNAMIC_DRAFT_RECORDS.some((record) => record.id.includes('trauma') || record.id.includes('enabler')), 'no trauma-bond/enabler record in the draft registry');
assert(!RELATIONSHIP_DYNAMIC_DRAFT_RECORDS.some((record) => record.contentClass === 'safety-construct'), 'no safety-construct record ships in the Relationship Dynamic registry (safety constructs have their own registry)');

console.log('\n8. canonical safety: person-pattern registry untouched by Genre 10');
assert(PATTERN_DYNAMICS_CATALOG.patterns.length === 77, `canonical pattern count 77 after the Genre 11 retained-title batch (73 + 4) (got ${PATTERN_DYNAMICS_CATALOG.patterns.length})`);
assert(SEED_PATTERN_ANIMALS.length === 78, `animal registry 78 (72 + 4 Genre 11 retained-title mascots + 2 safety-construct narrators; Genre 10 dynamics still add none) (got ${SEED_PATTERN_ANIMALS.length})`);
for (const record of RELATIONSHIP_DYNAMIC_DRAFT_RECORDS) {
  assert(!PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.id === record.id), `${record.id}: never a person-pattern canonical`);
  assert(!buildPatternDynamicsSearchIndex().some((result) => result.title === record.title), `${record.id}: absent from the person-pattern search index`);
}

console.log('\n9. plan ↔ import consistency');
const genre = getHandbookGenre('relationship-dynamics');
assert(Boolean(genre), 'relationship-dynamics genre exists');
const dynamicRefs = genre?.refs.filter((ref) => ref.kind === 'relationship-dynamic') ?? [];
assert(dynamicRefs.length === 5, `5 plan rows retained (got ${dynamicRefs.length})`);
assert(dynamicRefs.every((ref) => ref.dynamicDisposition && (RELATIONSHIP_DYNAMIC_DISPOSITIONS as readonly string[]).includes(ref.dynamicDisposition)), 'every Genre 10 plan row carries a valid dynamicDisposition');
const importedRows = dynamicRefs.filter((ref) => ref.dynamicDisposition === 'imported-needs-review');
assert(importedRows.length === 3, `3 rows imported-needs-review (got ${importedRows.length})`);
assert(dynamicRefs.some((ref) => ref.dynamicDisposition === 'crossover-only'), 'Enabler/Martyr row is crossover-only');
assert(dynamicRefs.some((ref) => ref.dynamicDisposition === 'safety-construct-implemented'), 'Trauma Bond row now points at the implemented Safety Construct Trauma Bonder');
assert(!dynamicRefs.some((ref) => ref.dynamicDisposition === 'safety-class-await-rewrite'), 'no Genre 10 row still awaits the safety-module rewrite');
assert(dynamicRefs.every((ref) => !ref.targetPatternId), 'no Genre 10 plan row carries a person-pattern canonical id');

// §26 Bundle safety — editorial dynamic prose must never reach production JS.
console.log('\n10. §26 bundle safety');
{
  const assetsDir = join(process.cwd(), 'dist', 'assets');
  assert(existsSync(assetsDir), 'dist/assets exists for bundle scan');
  const bundleFiles = existsSync(assetsDir)
    ? readdirSync(assetsDir).filter((f) => f.endsWith('.js'))
    : [];
  assert(bundleFiles.length > 0, `dist JS assets present for scan (${bundleFiles.length})`);
  const markers = ['When the Issue Gets Lost in the Chase', 'The Three Chair Script Is Not Four People'];
  const leaked: string[] = [];
  for (const f of bundleFiles) {
    const text = readFileSync(join(assetsDir, f), 'utf8');
    if (markers.some((m) => text.includes(m))) leaked.push(f);
  }
  assert(leaked.length === 0, `dynamic prose absent from production bundle (leaked in: ${leaked.join(', ') || 'none'})`);
}

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL RELATIONSHIP DYNAMICS IMPORT TESTS PASSED');
process.exit(0);
