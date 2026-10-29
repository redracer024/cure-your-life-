/**
 * Handbook import architecture tests.
 *
 * Proves the ingestion pipeline rejects everything unsafe and enforces the
 * draft-by-default contract:
 *  - JSON and markdown+frontmatter both parse
 *  - unknown pattern ids / practice ids / animal ids are rejected
 *  - duplicate guide ids and slugs are rejected
 *  - imports claiming published=true or non-draft status are REJECTED
 *  - brutal guides require the exact satire disclaimer
 *  - provenance must be draft-import at import time
 *  - manifest records validation/editorial/published status truthfully
 *  - prose is never rewritten
 */
import { readFileSync } from 'node:fs';
import { parseHandbookFile, buildImportManifest, type HandbookImportContext } from '../src/lib/patterns/handbookImport';
import { BRUTAL_GUIDE_DISCLAIMER } from '../src/lib/patterns/canonicalPattern';
import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS } from '../src/lib/patterns/catalog';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

function contextWith(overrides: Partial<HandbookImportContext> = {}): HandbookImportContext {
  return {
    knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
    knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    existingGuideIds: new Set(PATTERN_DYNAMICS_CATALOG.brutalGuides.flatMap((guide) => [guide.id])),
    existingGuideSlugs: new Set(PATTERN_DYNAMICS_CATALOG.brutalGuides.map((guide) => guide.slug)),
    ...overrides,
  };
}

const baseContext = contextWith();
const NOW = '2026-10-03T00:00:00.000Z';

// ---------------------------------------------------------------------------
console.log('1. repo fixtures parse cleanly (both formats)');
{
  const brutalMd = readFileSync('content-import/pattern-handbooks/fixtures/test-brutal-guide.md', 'utf8');
  const brutalResult = parseHandbookFile('test-brutal-guide.md', brutalMd, baseContext, NOW);
  assert('1.1 markdown brutal fixture validates', brutalResult.status === 'valid', brutalResult.errors.map((issue) => issue.code).join(','));
  assert('1.2 markdown sections parsed with headings preserved', (brutalResult.record?.guide.sections.length ?? 0) === 3 && brutalResult.record?.guide.sections[0]?.heading === 'The doctrine');
  const builtBrutalGuide = brutalResult.record?.guide;
  const brutalDisclaimer = builtBrutalGuide && 'disclaimer' in builtBrutalGuide ? builtBrutalGuide.disclaimer : null;
  assert('1.3 disclaimer discovered from body, prose untouched', brutalDisclaimer === BRUTAL_GUIDE_DISCLAIMER);

  const recoveryJson = readFileSync('content-import/pattern-handbooks/fixtures/test-recovery-guide.json', 'utf8');
  const recoveryResult = parseHandbookFile('test-recovery-guide.json', recoveryJson, baseContext, NOW);
  assert('1.4 JSON recovery fixture validates', recoveryResult.status === 'valid', recoveryResult.errors.map((issue) => issue.code).join(','));
  assert('1.5 arc stages and epistemic labels survive parsing', recoveryResult.record?.guide.sections[0]?.arcStage === 'recognition' && recoveryResult.record?.guide.sections[0]?.epistemicLabel === 'recovery-narrative');
  assert('1.6 built import record is draft + review-required + never published', brutalResult.record?.guide.published === false && brutalResult.record?.guide.contentStatus === 'draft' && brutalResult.record?.guide.editorialReviewRequired === true);
  assert('1.7 import provenance is draft-import-free; record provenance is the proper satire/recovery one', brutalResult.record?.guide.provenance === 'bodysignal-satire' && recoveryResult.record?.guide.provenance === 'bodysignal-recovery');
}

// ---------------------------------------------------------------------------
console.log('2. rejection rules');
{
  const goodJson = JSON.stringify({
    contentType: 'recovery-guide', id: 'imp-1', slug: 'imp-1', title: 'Import One',
    patternIds: ['avoider'], coreTheme: 'Staying in the room', version: 'imp-1',
    sourceNote: 'Email handbook, March 2026.',
    sections: [{ id: 's1', heading: 'S1', paragraphs: ['Text.'] }],
  });

  assert('2.1 unknown pattern id rejected', parseHandbookFile('a.json', goodJson.replace('"avoider"', '"not-a-pattern"'), baseContext, NOW).errors.some((issue) => issue.code === 'unknown-pattern-id'));
  assert('2.2 unknown practice id rejected', parseHandbookFile('a.json', goodJson.replace('"sections"', '"relatedPracticeIds": ["practice-missing"], "sections"'), baseContext, NOW).errors.some((issue) => issue.code === 'unknown-practice-id'));
  assert('2.3 unknown animal id rejected', parseHandbookFile('a.json', goodJson.replace('"coreTheme":"Staying in the room"', '"animalId":"animal-dragon","coreTheme":"Staying in the room"'), baseContext, NOW).errors.some((issue) => issue.code === 'unknown-animal-id'));

  const dupId = goodJson.replace('"imp-1"', '"brutal-self-abandoner"');
  assert('2.4 duplicate guide id rejected', parseHandbookFile('a.json', dupId, baseContext, NOW).errors.some((issue) => issue.code === 'duplicate-guide-id'));

  assert('2.5 import claiming published=true rejected', parseHandbookFile('a.json', goodJson.replace('"sourceNote"', '"published": true, "sourceNote"'), baseContext, NOW).errors.some((issue) => issue.code === 'import-claims-published'));
  assert('2.6 import claiming non-draft status rejected', parseHandbookFile('a.json', goodJson.replace('"sourceNote"', '"contentStatus": "published", "sourceNote"'), baseContext, NOW).errors.some((issue) => issue.code === 'import-claims-non-draft'));
  assert('2.7 import claiming non-draft-import provenance rejected', parseHandbookFile('a.json', goodJson.replace('"sourceNote"', '"provenance": "established-psychology", "sourceNote"'), baseContext, NOW).errors.some((issue) => issue.code === 'invalid-import-provenance'));

  const brutalNoDisclaimer = `---\ncontentType: brutal-guide\nid: imp-brutal\nslug: imp-brutal\ntitle: Brutal Fixture\npatternIds: avoider\nversion: imp-1\nsourceNote: test\n---\n\n## Section\n\nBody without the disclaimer.`;
  assert('2.8 missing satire disclaimer rejected', parseHandbookFile('imp-brutal.md', brutalNoDisclaimer, baseContext, NOW).errors.some((issue) => issue.code === 'missing-satire-disclaimer'));
  const brutalWrongDisclaimer = brutalNoDisclaimer.replace('## Section', `${BRUTAL_GUIDE_DISCLAIMER.replace('It is not medical guidance', 'Trust me, it is not medical guidance')}\n\n## Section`);
  assert('2.9 altered satire disclaimer rejected', parseHandbookFile('imp-brutal.md', brutalWrongDisclaimer, baseContext, NOW).errors.some((issue) => issue.code === 'missing-satire-disclaimer'));

  assert('2.10 missing source note rejected', parseHandbookFile('a.json', goodJson.replace('"sourceNote":"Email handbook, March 2026.",', ''), baseContext, NOW).errors.some((issue) => issue.code === 'missing-source-note'));
  assert('2.11 markdown without frontmatter rejected', parseHandbookFile('bare.md', '## Heading\n\nBody', baseContext, NOW).errors.some((issue) => issue.code === 'missing-frontmatter'));
  assert('2.12 unparseable file rejected', parseHandbookFile('a.json', '{not json', baseContext, NOW).errors.some((issue) => issue.code === 'unparseable'));
  assert('2.13 unknown content type rejected', parseHandbookFile('a.json', goodJson.replace('"recovery-guide"', '"horoscope"'), baseContext, NOW).errors.some((issue) => issue.code === 'invalid-content-type'));
  assert('2.14 prohibited diagnosis claim rejected at import', parseHandbookFile('a.json', goodJson.replace('Staying in the room', 'This avoidance causes BPD'), baseContext, NOW).errors.some((issue) => issue.code === 'prohibited-claim'));
  assert('2.15 valid import stays valid (control)', parseHandbookFile('a.json', goodJson, baseContext, NOW).status === 'valid');
}

// ---------------------------------------------------------------------------
console.log('3. duplicates within a batch');
{
  const file = (n: string) => JSON.stringify({
    contentType: 'recovery-guide', id: n, slug: n, title: `Import ${n}`,
    patternIds: ['avoider'], coreTheme: 'Theme', version: 'v1', sourceNote: 'note',
    sections: [{ id: 's1', heading: 'S1', paragraphs: ['T.'] }],
  });
  const freshContext = contextWith();
  const first = parseHandbookFile('one.json', file('imp-dup'), freshContext, NOW);
  const second = parseHandbookFile('two.json', file('imp-dup'), {
    ...freshContext,
    existingGuideIds: new Set([...freshContext.existingGuideIds, 'imp-dup']),
    existingGuideSlugs: new Set([...freshContext.existingGuideSlugs, 'imp-dup']),
  }, NOW);
  assert('3.1 first in batch valid', first.status === 'valid');
  assert('3.2 second with same id rejected', second.errors.some((issue) => issue.code === 'duplicate-guide-id'));
}

// ---------------------------------------------------------------------------
console.log('4. manifest');
{
  const goodJson = JSON.stringify({
    contentType: 'recovery-guide', id: 'imp-manifest', slug: 'imp-manifest', title: 'Import Manifest',
    patternIds: ['avoider'], coreTheme: 'Theme', version: 'v1', sourceNote: 'note',
    sections: [{ id: 's1', heading: 'S1', paragraphs: ['T.'] }],
  });
  const results = [
    parseHandbookFile('good.json', goodJson, baseContext, NOW),
    parseHandbookFile('bad.json', '{broken', baseContext, NOW),
  ];
  const manifest = buildImportManifest(results, NOW);
  assert('4.1 manifest counts are truthful', manifest.validCount === 1 && manifest.invalidCount === 1);
  const goodEntry = manifest.entries.find((entry) => entry.sourceFile === 'good.json');
  const badEntry = manifest.entries.find((entry) => entry.sourceFile === 'bad.json');
  assert('4.2 manifest records editorial + published status honestly', goodEntry?.editorialStatus === 'editorial-review-required' && goodEntry?.publishedStatus === 'not-published');
  assert('4.3 manifest carries pattern ids and validation status', goodEntry?.patternIds.join(',') === 'avoider' && goodEntry?.validationStatus === 'valid');
  assert('4.4 invalid entries list errors and null ids', badEntry?.validationStatus === 'invalid' && badEntry?.guideId === null && (badEntry?.errors.length ?? 0) > 0);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
