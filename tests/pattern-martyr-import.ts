/**
 * First real handbook import — "Look What I Did For You" / The Martyr.
 *
 * Proves the full real-source pipeline: file → parser → validator → record:
 *  - stable identity (guide id/slug, pattern link, animal link)
 *  - enforced draft + editorialReviewRequired + never-published state
 *  - FULL copy fidelity between the approved source file and the built record
 *    (order-preserving, whitespace-normalized content equality)
 *  - exact section count/order, epistemic voices, heading levels
 *  - no fake recovery guide, no diagnosis mappings, no assessment scoring
 *  - prohibited-claim scan of the real draft (import-path integrity)
 *  - complete-structure visibility: the unpublished draft is reachable in
 *    every build behind honest badges; only approval/publication stay gated
 *
 * The prose is the approved editorial artifact: if any check fails, the
 * code/test is wrong — never the prose.
 */
import { readFileSync } from 'node:fs';
import {
  buildImportManifest,
  parseHandbookFile,
  type HandbookImportContext,
} from '../src/lib/patterns/handbookImport';
import {
  BRUTAL_GUIDE_DISCLAIMER,
  MAX_BRUTAL_GUIDE_SECTIONS,
  isValidPatternDefinition,
  validateCatalog,
  type ContentBlock,
} from '../src/lib/patterns/canonicalPattern';
import {
  buildPatternDynamicsSearchIndex,
  filterPublishedPatterns,
  getAnimalById,
  getPatternBySlug,
  getPatternCatalogIntegrity,
  KNOWN_LEGACY_PATTERN_IDS,
  KNOWN_PRACTICE_IDS,
  SHARED_LEGACY_ID_EXEMPTIONS,
  listPublishedBrutalGuides,
  listPublishedPatterns,
  PATTERN_DYNAMICS_CATALOG,
} from '../src/lib/patterns/catalog';
import {
  findSatireIntegrityIssues,
  scanCatalogForProhibitedClaims,
  scanTextForProhibitedClaims,
} from '../src/lib/patterns/contentIntegrity';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

const SOURCE_PATH = 'content-import/pattern-handbooks/look-what-i-did-for-you.md';
const NOW = '2026-10-04T00:00:00.000Z';
const context: HandbookImportContext = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
  existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
};

const source = readFileSync(SOURCE_PATH, 'utf8');
const result = parseHandbookFile('look-what-i-did-for-you.md', source, context, NOW);
const guide = result.record?.guide && result.record.guide.contentStatus !== undefined ? result.record.guide : undefined;
const brutal = guide && 'disclaimer' in guide ? guide : undefined;

// ---------------------------------------------------------------------------
console.log('1. real source parses through the importer with zero errors');
{
  assert('1.1 import succeeds', result.status === 'valid' && brutal !== undefined, result.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
  assert('1.2 zero validation errors', result.errors.length === 0, result.errors.map((issue) => issue.code).join(', '));
  assert('1.3 the only warning is the deferred pairing backlink', result.warnings.length === 1 && result.warnings[0]?.code === 'pairing-backlink-unverified', result.warnings.map((issue) => issue.code).join(', '));
  assert('1.4 no preamble loss before the first heading', !result.warnings.some((issue) => issue.code === 'preamble-not-section'));
  assert('1.5 satire label present (no no-satire-label warning)', !result.warnings.some((issue) => issue.code === 'no-satire-label'));
  assert('1.6 guide id is unique and pattern id resolves', !result.errors.some((issue) => issue.code === 'duplicate-guide-id' || issue.code === 'unknown-pattern-id'));
  assert('1.7 provenance + content type valid', brutal?.provenance === 'bodysignal-satire' && result.record?.contentType === 'brutal-guide');
}

// ---------------------------------------------------------------------------
console.log('2. enforced draft state and identity');
{
  assert('2.1 guide id', brutal?.id === 'brutal-martyr-ledger');
  assert('2.2 guide slug', brutal?.slug === 'look-what-i-did-for-you');
  assert('2.3 title exact', brutal?.title === 'Look What I Did For You');
  assert('2.4 subtitle exact', brutal?.subtitle === 'The Ultimate Guide to Weaponized Martyrdom, Invisible Contracts, and Ending Up with a Shivering Hairless Cat');
  assert('2.5 pattern link is exactly the canonical martyr', JSON.stringify(brutal?.patternIds) === JSON.stringify(['martyr']));
  assert('2.6 animal link is Ledger', brutal?.animalId === 'ledger-sphynx');
  assert('2.7 contentStatus is draft (importer-enforced)', brutal?.contentStatus === 'draft');
  assert('2.8 published is false', brutal?.published === false);
  assert('2.9 editorialReviewRequired is true', brutal?.editorialReviewRequired === true);
  assert('2.10 version', brutal?.version === '1');
  assert('2.11 disclaimer is the exact canonical satire disclaimer', brutal?.disclaimer === BRUTAL_GUIDE_DISCLAIMER);
  assert('2.12 sourceNote present for reviewers', (result.record?.sourceNote ?? '').length > 20);
}

// ---------------------------------------------------------------------------
console.log('3. canonical Martyr pattern record');
{
  const martyr = getPatternBySlug('martyr');
  assert('3.1 martyr resolves by slug and exists once', martyr !== null && PATTERN_DYNAMICS_CATALOG.patterns.filter((pattern) => pattern.id === 'martyr').length === 1);
  assert('3.2 valid canonical record', martyr !== null && isValidPatternDefinition(martyr));
  assert('3.3 aliases', JSON.stringify(martyr?.aliases) === JSON.stringify(['over-giver', 'sacrificial caretaker', 'resentment-based giving', 'invisible-contract giver']));
  assert('3.4 multi-family membership in ONE record', JSON.stringify(martyr?.families) === JSON.stringify(['fawn-appeasement-self-erasure', 'relationship-dynamics', 'fight-power-control']) && martyr?.primaryFamily === 'fawn-appeasement-self-erasure');
  assert('3.5 survival strategies fawn + fight', JSON.stringify(martyr?.survivalStrategies) === JSON.stringify(['fawn', 'fight']));
  assert('3.6 attachment contexts are one optional lens among several', JSON.stringify(martyr?.attachmentContexts) === JSON.stringify(['attachment-anxiety', 'mixed', 'unknown']));
  assert('3.7 directions + expressions', JSON.stringify(martyr?.directions) === JSON.stringify(['toward', 'against']) && JSON.stringify(martyr?.expressions) === JSON.stringify(['relational', 'behavioral', 'cognitive', 'internal']));
  assert('3.8 themes use existing taxonomy ids only', (martyr?.themes ?? []).every((theme) => ['approval', 'control', 'self-worth', 'closeness', 'distance', 'overwhelm', 'responsibility', 'time-and-avoidance', 'comparison', 'communication'].includes(theme)));
  assert('3.9 animal linkage (displayName stays "Ledger" — the full phrase is unpublished handbook prose and must not ride into the bundle)', JSON.stringify(martyr?.animals) === JSON.stringify(['ledger-sphynx']) && getAnimalById('ledger-sphynx')?.displayName === 'Ledger' && (getAnimalById('ledger-sphynx')?.species ?? '').includes('Sphynx'));
  assert('3.10 framework provenance, needs-review, unpublished, review-required', martyr?.provenance === 'bodysignal-framework' && martyr?.status === 'needs-review' && martyr?.published === false && martyr?.editorialReviewRequired === true);
  assert('3.11 legacy link resolves', martyr?.legacyPatternId === 'martyr' && KNOWN_LEGACY_PATTERN_IDS.has('martyr'));
  assert('3.12 no diagnosis mappings and no recovery guide', (martyr?.clinicalOverlapIds.length ?? 1) === 0 && martyr?.recoveryGuideId === undefined);
  assert('3.13 related patterns are existing canonical records', (martyr?.relatedPatternIds ?? []).every((id) => PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.id === id)));
  assert('3.14 related practices exist in the Guided Practices library', (martyr?.relatedPracticeIds ?? []).every((id) => KNOWN_PRACTICE_IDS.has(id)));
  assert('3.15 observed editorial frame present and short', (martyr?.observed?.looksLike.length ?? 0) === 7 && (martyr?.observed?.commonContexts.length ?? 0) === 7 && (martyr?.observed?.possibleFunction.length ?? 999) < 400);
}

// ---------------------------------------------------------------------------
console.log('4. full copy fidelity: source file vs built record');
{
  /**
   * Flattens the approved source into a whitespace-normalized content stream:
   * frontmatter and `---` rules dropped (formatting), heading lines stripped
   * to their text (marker syntax removed), bullet markers removed (bullet
   * serialization). Every content line survives, in order.
   */
  const normalizedSource = (() => {
    const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    const kept: string[] = [];
    for (const rawLine of body.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line === '---') continue;
      let value = line;
      const heading = /^#{2,3}\s+(.+)$/.exec(value);
      if (heading) {
        value = heading[1];
        const marker = /\s*\[epistemic:[a-z0-9-]+\]\s*$/i.exec(value);
        if (marker) value = value.slice(0, marker.index).trimEnd();
      } else if (value.startsWith('- ')) {
        value = value.slice(2);
      }
      kept.push(value);
    }
    return kept.join(' ').replace(/\s+/g, ' ').trim();
  })();
  /** Same stream built from the record: heading, then ordered blocks. */
  const normalizedRecord = (() => {
    const units: string[] = [];
    for (const section of brutal?.sections ?? []) {
      units.push(section.heading);
      const blockItems = section.blocks ?? [
        ...(section.paragraphs ?? []).map((text): ContentBlock => ({ kind: 'paragraph', text })),
        ...(section.bullets ?? []).map((text): ContentBlock => ({ kind: 'bullet', text })),
      ];
      for (const block of blockItems) units.push(block.text);
    }
    return units.join(' ').replace(/\s+/g, ' ').trim();
  })();
  assert('4.1 FULL-CONTENT equality: every approved word survives, in order, unchanged', normalizedRecord === normalizedSource, `record ${normalizedRecord.length} chars vs source ${normalizedSource.length} chars; first diff: ${firstDifference(normalizedRecord, normalizedSource)}`);

  // Representative strings, asserted verbatim on top of the stream check.
  const flat = normalizedRecord;
  assert('4.2 opening sentence exact', flat.includes('This guide is satire.'));
  assert('4.3 satire notice boundary exact', flat.includes('recognizing yourself in parts of it does not mean you are manipulative, abusive, disordered, or secretly plotting to ruin everyone’s life.'));
  assert('4.4 possible-pathway sentence preserved (not rewritten)', flat.includes('Sometimes because somewhere along the line you learned that being useful felt safer than simply being loved.'));
  assert('4.5 Ledger joke exact', flat.includes('Ledger licks his leg.'));
  assert('4.6 “The bastard.” exact', flat.includes('The bastard.'));
  assert('4.7 bath-night imagery exact', flat.includes('a naked goblin launches itself onto the hallway carpet'));
  assert('4.8 numbered list items exact and unmerged', flat.includes('1. The task gets done without you. 2. You discover you are not the only competent mammal on Earth.'));
  assert('4.9 medical-boundary passage exact', flat.includes('This pattern does not prove every symptom comes from stress, sacrifice, or psychology. Bodies are complicated and medical problems deserve medical evaluation.'));
  assert('4.10 recovery-transition chapter heading exact', flat.includes('Chapter 14: Okay, Asshole. What Do I Do Instead?'));
  assert('4.11 conclusion exact', flat.includes('And for once, nobody owes anybody anything.'));
}

function firstDifference(a: string, b: string): string {
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    if (a[index] !== b[index]) return `at ${index}: record "${a.slice(Math.max(0, index - 30), index + 30)}" vs source "${b.slice(Math.max(0, index - 30), index + 30)}"`;
  }
  return 'none';
}

// ---------------------------------------------------------------------------
console.log('5. section count and exact order');
{
  const expectedHeadings = [
    'Satire notice',
    'Before We Roast You: What Martyrdom Is Not',
    'Chapter 1: The Art of the Unsolicited Sacrifice',
    'The Phantom Favor',
    'The Emergency Nobody Declared',
    'Chapter 2: Become Indispensable',
    'The Dishwasher Reclamation Project',
    'The Delegation Trap',
    'Chapter 3: The Mental Ledger',
    'Never Delete an Entry',
    'Deploy the Ledger Strategically',
    'Chapter 4: Never Ask for What You Need',
    'The Invisible Contract',
    'The Martyr’s Paradox',
    'Chapter 5: Suffer Visibly, Deny Everything',
    'The Heavy Sigh',
    'The Martyr Smile',
    'Refuse Help Correctly',
    'Chapter 6: Give With Hidden Strings',
    'The Receipt',
    'Front-Loading the Giving',
    'Chapter 7: Punish People for Having Boundaries',
    'The “Go Have Fun” Protocol',
    'The Brunch Boycott',
    'Chapter 8: The Relationship Martyr',
    'The Formula',
    'The Breakup Invoice',
    'Chapter 9: Family Martyrdom',
    'The Responsible One',
    'Important Reality Check',
    'Chapter 10: Professional Martyrdom',
    'The Martyr Manager',
    'Chapter 11: Your Body Would Like a Word',
    'Chapter 12: The Inevitable Exodus',
    'Chapter 13: Ledger the Sphynx',
    'The Sweater Industrial Complex',
    'Bath Night',
    'The Revelation',
    'Chapter 14: Okay, Asshole. What Do I Do Instead?',
    'Chapter 15: The First Tiny Rebellion',
    'Chapter 16: Put Down the Ledger',
    'Conclusion: Give Without a Receipt',
    'Reflection: How Many Made You Wince?',
  ];
  const headings = brutal?.sections.map((section) => section.heading) ?? [];
  assert('5.1 section count (43 headings incl. sub-headings)', headings.length === 43, `got ${headings.length}`);
  assert('5.2 exact heading order', JSON.stringify(headings) === JSON.stringify(expectedHeadings), headings.join(' | '));
  assert('5.3 section count within raised long-form cap', headings.length <= MAX_BRUTAL_GUIDE_SECTIONS);
  assert('5.4 unique section ids', new Set(brutal?.sections.map((section) => section.id) ?? []).size === headings.length);
  assert('5.5 chapter levels: 19 level-2 + 24 level-3', (brutal?.sections.filter((section) => section.level === 2).length ?? 0) === 19 && (brutal?.sections.filter((section) => section.level === 3).length ?? 0) === 24);
  assert('5.6 Ledger chapter present with its sub-chapters', headings.includes('Chapter 13: Ledger the Sphynx') && headings.includes('Bath Night') && headings.includes('The Revelation'));
}

// ---------------------------------------------------------------------------
console.log('6. epistemic voices and satire integrity');
{
  const sections = brutal?.sections ?? [];
  const labelOf = (heading: string) => sections.find((section) => section.heading === heading)?.epistemicLabel;
  assert('6.1 satire notice carries the framework voice', labelOf('Satire notice') === 'bodysignal-reflection-lens');
  assert('6.2 "What Martyrdom Is Not" carries the possible-function voice', labelOf('Before We Roast You: What Martyrdom Is Not') === 'possible-function');
  assert('6.3 satire chapters carry the satirical voice', ['Chapter 1: The Art of the Unsolicited Sacrifice', 'Chapter 7: Punish People for Having Boundaries', 'Chapter 13: Ledger the Sphynx'].every((heading) => labelOf(heading) === 'satirical-interpretation'));
  assert('6.4 the reality-check sub-heading carries the framework voice', labelOf('Important Reality Check') === 'bodysignal-reflection-lens');
  assert('6.5 the body/medical chapter is NOT labeled satire', labelOf('Chapter 11: Your Body Would Like a Word') === 'bodysignal-reflection-lens');
  assert('6.6 guidance chapters carry the framework voice', labelOf('Chapter 14: Okay, Asshole. What Do I Do Instead?') === 'bodysignal-reflection-lens' && labelOf('Reflection: How Many Made You Wince?') === 'bodysignal-reflection-lens');
  assert('6.7 every section carries an epistemic label', sections.every((section) => section.epistemicLabel !== undefined));
  assert('6.8 satire-integrity rules pass on the real record', brutal !== undefined && findSatireIntegrityIssues([brutal]).length === 0);
}

// ---------------------------------------------------------------------------
console.log('7. reflection is reflective, not an assessment');
{
  const expectedBullets = [
    'Saying yes when you want to say no',
    'Helping before anyone asks',
    'Rejecting help because it will not be done your way',
    'Feeling responsible for everybody',
    'Hoping people notice what you need',
    'Becoming resentful when they do not',
    'Keeping track of favors',
    'Bringing old sacrifices into new arguments',
    'Feeling guilty when you rest',
    'Feeling safer when people need you',
    'Struggling to receive without immediately giving back',
    'Treating boundaries as rejection',
    'Giving more when you actually need to ask for more',
    'Feeling unappreciated but rarely stating what appreciation would look like',
  ];
  const reflection = brutal?.sections.find((section) => section.heading === 'Reflection: How Many Made You Wince?');
  const reflectionBullets = (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet').map((block) => block.text);
  assert('7.1 reflection has exactly the 14 approved bullets in order', JSON.stringify(reflectionBullets) === JSON.stringify(expectedBullets));
  assert('7.2 reflection carries no score payload (bullets only, no thresholds)', reflectionBullets.every((bullet) => !/\d+\s*\/?\s*\d+/.test(bullet)) === true);
  assert('7.2a reflection closes with the approved paragraphs AFTER the list', (() => {
    const texts = (reflection?.blocks ?? []).map((block) => block.text);
    const lastBulletIndex = texts.lastIndexOf('Feeling unappreciated but rarely stating what appreciation would look like');
    return lastBulletIndex !== -1 && texts.slice(lastBulletIndex + 1).join(' ').includes('Not a verdict. A doorway.');
  })());
  const flat = (brutal?.sections ?? []).flatMap((section) => [section.heading, ...(section.blocks ?? []).map((block) => block.text), ...(section.paragraphs ?? []), ...(section.bullets ?? [])]).join(' ');
  assert('7.3 no severity thresholds anywhere', !/\b(mild|moderate|severe)\b/i.test(flat));
  assert('7.4 no points/cutoff scoring language', !/\bpoints?\b/i.test(flat) && !/clinical cutoff/i.test(flat));
  assert('7.5 no "you are a Martyr" classification result', !/you are a martyr/i.test(flat));
  assert('7.6 the only scoring words are the explicit negations', (flat.match(/\bscore\b/gi) ?? []).length === 2 && flat.includes('No score.') && flat.includes('Keep score.'));
}

// ---------------------------------------------------------------------------
console.log('8. safety scans over the real draft + canonical record');
{
  const martyr = getPatternBySlug('martyr');
  const hits = brutal && martyr ? scanCatalogForProhibitedClaims({ patterns: [martyr], brutalGuides: [brutal], recoveryGuides: [] }) : [{ phrase: 'missing', sectionIndex: -1, excerpt: '' }];
  assert('8.1 prohibited-claim scan (pattern + guide + all sections) finds zero hits', hits.length === 0, hits.map((hit) => `"${hit.phrase}" near "${hit.excerpt.slice(0, 60)}"`).join('; '));
  const guideText = (brutal?.sections ?? []).flatMap((section) => [section.heading, ...(section.blocks ?? []).map((block) => block.text), ...(section.paragraphs ?? []), ...(section.bullets ?? [])]).join('\n');
  assert('8.2 per-field scan of guide text finds zero hits', scanTextForProhibitedClaims(`${brutal?.title ?? ''}\n${brutal?.subtitle ?? ''}\n${guideText}`).length === 0);
  assert('8.3 no diagnosis progression or universal-cause phrasing', !/progresses into|will develop into|all mental illness is trauma/i.test(guideText));
  assert('8.4 no guaranteed-recovery phrasing', !/guaranteed (healing|recovery)|complete cure|cured forever|you will be healed|never struggle again/i.test(guideText));
  assert('8.5 no caregiver-burden-equals-martyrdom claim (the approved distinction survived)', guideText.includes('does not automatically make someone a martyr') && guideText.includes('That is not automatically martyrdom.'));
  assert('8.6 full shipped catalog integrity stays clean with martyr present', getPatternCatalogIntegrity().length === 0);
  assert('8.7 catalog validates with the real pattern included', validateCatalog({ patterns: PATTERN_DYNAMICS_CATALOG.patterns, brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides, recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides, animals: PATTERN_DYNAMICS_CATALOG.animals, knownPracticeIds: KNOWN_PRACTICE_IDS, knownLegacyPatternIds: KNOWN_LEGACY_PATTERN_IDS, sharedLegacyIdExemptions: SHARED_LEGACY_ID_EXEMPTIONS }).length === 0);
}

// ---------------------------------------------------------------------------
console.log('9. publication stays gated, reachability is universal, no fake recovery, manifest');
{
  // Publication approval is its own status: the published accessors still
  // exclude the draft, while the universal surfaces (library, search, page)
  // reach the same record behind honest badges.
  assert('9.1 martyr excluded from published pattern accessors', !listPublishedPatterns().some((pattern) => pattern.id === 'martyr') && !filterPublishedPatterns({}).some((pattern) => pattern.id === 'martyr'));
  assert('9.2 draft guide excluded from published guide accessors', !listPublishedBrutalGuides().some((entry) => entry.id === 'brutal-martyr-ledger' || entry.slug === 'look-what-i-did-for-you'));
  const index = buildPatternDynamicsSearchIndex();
  assert('9.3 search index excludes the draft guide prose but reaches the draft pattern', index.every((entry) => !entry.id.includes('look-what-i-did-for-you') && !entry.title.toLowerCase().includes('look what i did for you')) && index.some((entry) => entry.id === 'pattern-dynamics:martyr'));
  assert('9.4 no recovery guide exists for martyr anywhere', PATTERN_DYNAMICS_CATALOG.recoveryGuides.every((entry) => !entry.patternIds.includes('martyr')));
  const manifest = buildImportManifest([result], NOW);
  const entry = manifest.entries[0];
  assert('9.5 manifest is truthful about the real import', entry !== undefined && entry.guideId === 'brutal-martyr-ledger' && entry.contentType === 'brutal-guide' && JSON.stringify(entry.patternIds) === JSON.stringify(['martyr']) && entry.validationStatus === 'valid' && entry.editorialStatus === 'editorial-review-required' && entry.publishedStatus === 'not-published' && entry.errors.length === 0);
}

// ---------------------------------------------------------------------------
console.log('10. universal draft readability (every build reads the manuscript; badges state the stage)');
{
  const dynamicsSource = readFileSync('src/components/patterns/dynamics/PatternDynamics.tsx', 'utf8');
  // The review-preview section renders in every build wherever drafts exist;
  // honest badges (not a DEV gate) are what separate drafts from published.
  const draftSectionGate = /\{\s*\(draftsLoading \|\| draftsError !== null \|\| editorialDrafts\.length > 0\) && \(/.test(dynamicsSource);
  assert('10.1 the Editorial drafts section renders in every build', draftSectionGate && !/import\.meta\.env\.DEV && \(draftsLoading/.test(dynamicsSource));
  assert('10.2 the library view never computes draft data synchronously (hook owns the load)', !dynamicsSource.includes('listEditorialDrafts') && dynamicsSource.includes('useEditorialDrafts()'));
  const registrySource = readFileSync('src/lib/patterns/draftRegistry.ts', 'utf8');
  assert('10.3 draft lookups stay separate from published accessors', registrySource.includes('draft lookups resolve ONLY through this module') && registrySource.includes('`published: true`') && registrySource.includes('keeps exactly one meaning'));
  const readerSource = readFileSync('src/components/patterns/dynamics/BrutalGuideReader.tsx', 'utf8');
  assert('10.4 the reader resolves an unpublished manuscript with no preview gate and states its status', readerSource.includes('getBrutalGuideBySlug(slug) ?? draftGuide') && readerSource.includes('Not published') && !readerSource.includes('!guide.published && !preview'));
  const recoveryReaderSource = readFileSync('src/components/patterns/dynamics/RecoveryGuideReader.tsx', 'utf8');
  assert('10.4b the recovery reader resolves its own draft with no preview gate', recoveryReaderSource.includes('getRecoveryGuideBySlug(slug) ?? draftGuide') && recoveryReaderSource.includes('Not published') && !recoveryReaderSource.includes('!guide.published && !preview'));
  const detailSource = readFileSync('src/components/patterns/dynamics/PatternDynamicsDetail.tsx', 'utf8');
  assert('10.5 the pattern page resolves its draft pair unconditionally', detailSource.includes('const draftRecovery = getDraftRecoveryGuideForPattern(pattern.id);') && detailSource.includes('const draftSatire = getDraftBrutalGuideForPattern(pattern.id);') && !detailSource.includes('allowDraftGuides'));
  assert('10.6 the open guide\'s stage label is resolved regardless of how it was opened', !/&& view\.preview\s*\n?\s*\? editorialDrafts/.test(dynamicsSource));
  const catalogSource = readFileSync('src/lib/library/handbookCatalog.ts', 'utf8');
  assert('10.6b the unified catalog loads drafts in every build (no DEV branch)', catalogSource.includes('loadDraftHandbookRecords()') && !catalogSource.includes('import.meta.env.DEV'));

  // Bundle-exclusion architecture: every real ?raw IMPORT (not comment
  // mentions) lives in a domain draftSources module, and each is consumed
  // only through that domain's DEV-guarded dynamic import. (Genre 10/11
  // added relationshipDynamics + safetyConstructs draft sources on the same
  // idiom the pattern draftSources established.)
  const sourcesModule = readFileSync('src/lib/patterns/draftSources.ts', 'utf8');
  const { readdirSync } = await import('node:fs');
  const expectedRawModules = [
    'src/lib/patterns/draftSources.ts',
    'src/lib/relationshipDynamics/draftSources.ts',
    'src/lib/safetyConstructs/draftSources.ts',
  ];
  const draftRegistries = [
    'src/lib/patterns/draftRegistry.ts',
    'src/lib/relationshipDynamics/draftRegistry.ts',
    'src/lib/safetyConstructs/draftRegistry.ts',
  ];
  // Match actual import statements (`... from './x.md?raw'`), not prose in
  // comments that merely mentions the ?raw suffix.
  const rawImportingFiles = (await collectTsFiles('src')).filter((file) => /from ['"][^'"]+\?raw['"]/.test(readFileSync(file, 'utf8')));
  async function collectTsFiles(dir: string): Promise<string[]> {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = `${dir}/${entry.name}`;
      if (entry.isDirectory()) out.push(...await collectTsFiles(full));
      else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
    }
    return out;
  }
  assert('10.7 exactly the domain draftSources modules carry the ?raw imports', rawImportingFiles.length === expectedRawModules.length && expectedRawModules.every((file) => rawImportingFiles.includes(file)), rawImportingFiles.join(', '));
  // The guide id now resolves to ONE edition: the second edition the editorial
  // ledger records as approved. The earlier first edition stays in the
  // repository as editorial history but is not registered, so two manuscripts
  // can never answer to the same id (see handbookEditions.ts).
  assert(
    '10.7b the pattern draftSources serves the ledger-approved Martyr edition',
    sourcesModule.includes("the-complete-morons-handbook-to-behavioral-martyrdom.md?raw") &&
      !sourcesModule.includes("look-what-i-did-for-you.md?raw"),
  );
  const staticImportOfSources = rawImportingFiles.concat(draftRegistries).filter((file) => !expectedRawModules.includes(file) && /from '\.\/draftSources'|from '\.\.\/.*draftSources'/.test(readFileSync(file, 'utf8')));
  assert('10.8 nothing statically imports draftSources (only each guarded dynamic import)', staticImportOfSources.length === 0 && registrySource.includes("await import('./draftSources')") && readFileSync('src/lib/relationshipDynamics/draftRegistry.ts', 'utf8').includes("import('./draftSources')") && readFileSync('src/lib/safetyConstructs/draftRegistry.ts', 'utf8').includes("import('./draftSources')"), staticImportOfSources.join(', '));
  // Visibility + safety together: the loader is dynamic (lazy chunk) and has
  // no DEV gate, so the manuscript is readable in every build; the stage
  // labels, not exclusion, keep approval separate from readability.
  assert('10.9 the registry loads drafts in every build through a dynamic chunk', registrySource.includes("await import('./draftSources')") && !registrySource.includes('import.meta.env.DEV') && /readable/i.test(registrySource));
  const hookSource = readFileSync('src/hooks/useEditorialDrafts.ts', 'utf8');
  assert('10.10 a failed draft load surfaces a clean editorial error and never falls back silently', hookSource.includes('setError(loadError)') && dynamicsSource.includes('Editorial draft sources failed to load'));
  assert('10.11 the virtual ledger module ships stages-only to production (no history/reviewers/notes)', readFileSync('vite.config.ts', 'utf8').includes('STRIPPED') && readFileSync('vite.config.ts', 'utf8').includes('guide id plus stage only'));
}

// ---------------------------------------------------------------------------
console.log('11. production bundle availability (drafts ship as a lazy chunk, never the entry payload)');
{
  const { existsSync, readdirSync: readdir } = await import('node:fs');
  if (existsSync('dist/assets')) {
    const needles = ['The Complete Moron', 'The bastard.', 'Ledger the Sphynx'];
    const assets = readdir('dist/assets').map((name) => `dist/assets/${name}`);
    const carriers = assets.filter((asset) => {
      const text = readFileSync(asset, 'utf8');
      return needles.some((needle) => text.includes(needle));
    });
    assert('11.1 the production build carries the registered Martyr manuscript', carriers.length >= 1, 'no asset carries the manuscript');
    const entry = assets.filter((asset) => /\/index-[A-Za-z0-9_-]+\.js$/.test(asset));
    const entryCarriers = entry.filter((asset) => needles.some((needle) => readFileSync(asset, 'utf8').includes(needle)));
    assert('11.2 the manuscript rides a lazy chunk, not the entry bundle', entryCarriers.length === 0, entryCarriers.join(', '));
    const allText = assets.map((asset) => readFileSync(asset, 'utf8')).join('\n');
    for (const privateKey of ['reviewedBy', 'reviewedAt', 'reviewNotes', 'editorialNotes']) {
      assert(`11.3 no private review field (${privateKey}) ships in dist`, !allText.includes(`"${privateKey}"`), privateKey);
    }
  } else {
    console.log('  (dist/ not built yet — run npm run build; the post-build check is mandatory)');
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
}
if (failed > 0) process.exit(1);
