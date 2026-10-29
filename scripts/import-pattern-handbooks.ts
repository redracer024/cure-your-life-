// Development/editorial CLI: validates handbook source files in
// content-import/pattern-handbooks/ and can write a manifest.
//
// Usage:  npx tsx scripts/import-pattern-handbooks.ts [--write-manifest] [--manifest-path <path>]
//
// --write-manifest writes to content-import/pattern-handbooks/manifest.json by
// default. Pass --manifest-path to write the generated artifact somewhere else
// (e.g. a temp path) so no false approval/published manifest is ever committed.
//
// It never publishes anything and never edits the source files. Every imported
// record is draft + editorial-review-required + not-published by construction.

import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { buildImportManifest, parseHandbookFile, type HandbookImportContext, type HandbookParseResult } from '../src/lib/patterns/handbookImport';
import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS } from '../src/lib/patterns/catalog';

const FOLDER = join(process.cwd(), 'content-import', 'pattern-handbooks');
const FIXTURES_FOLDER = join(FOLDER, 'fixtures');
const WRITE_MANIFEST = process.argv.includes('--write-manifest');
const manifestPathArg = process.argv.indexOf('--manifest-path');
const MANIFEST_PATH = manifestPathArg !== -1 ? process.argv[manifestPathArg + 1] : undefined;
if (MANIFEST_PATH === undefined && manifestPathArg !== -1) {
  console.error('--manifest-path requires a path argument.');
  process.exit(1);
}

if (!existsSync(FOLDER)) {
  console.error(`Import folder not found: ${FOLDER}`);
  process.exit(1);
}

const context: HandbookImportContext = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
  existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
};

const results: HandbookParseResult[] = [];
for (const folder of [FOLDER, FIXTURES_FOLDER]) {
  if (!existsSync(folder)) continue;
  for (const fileName of readdirSync(folder).sort()) {
    if (!fileName.endsWith('.json') && !fileName.endsWith('.md') && !fileName.endsWith('.markdown')) continue;
    if (fileName === 'manifest.json') continue;
    const content = readFileSync(join(folder, fileName), 'utf8');
    results.push(parseHandbookFile(fileName, content, context));
  }
}

const manifest = buildImportManifest(results, new Date().toISOString());
for (const entry of manifest.entries) {
  console.log(`${entry.validationStatus === 'valid' ? 'OK  ' : 'FAIL'} ${entry.sourceFile} (${entry.contentType ?? '?'}) patterns: ${entry.patternIds.join(', ') || '—'}`);
  for (const error of entry.errors) console.log(`      ${error}`);
  for (const warning of results.find((result) => result.record?.sourceFile === entry.sourceFile)?.warnings ?? []) {
    console.log(`      warn ${warning.code}: ${warning.detail}`);
  }
}
console.log(`\n${manifest.validCount} valid, ${manifest.invalidCount} invalid. Imported records are always draft + not published.`);

if (WRITE_MANIFEST) {
  const manifestPath = MANIFEST_PATH ?? join(FOLDER, 'manifest.json');
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`Manifest written: ${manifestPath}`);
}

if (manifest.invalidCount > 0) process.exit(1);
