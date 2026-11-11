/**
 * Pattern Dynamics — authored copy integrity gate.
 *
 * A normal verification gate in the spirit of `verify:attachment-copy`: it scans
 * the ACTUAL authored Pattern Dynamics content (canonical patterns, Brutal
 * Guides, Recovery Guides) and fails non-zero when prohibited claims appear.
 * It never rewrites copy and never regenerates anything.
 *
 * Enforced categories (engine: src/lib/patterns/contentIntegrity.ts):
 *   - pattern causes a diagnosis ("causes BPD", "causes borderline", ...)
 *   - pattern progresses into a diagnosis ("progresses into", "will develop into",
 *     "becomes DID", ...)
 *   - all mental illness is trauma / all diagnoses are coping patterns
 *   - a pattern means the user has a disorder ("means you have BPD", including
 *     the non-inflected "mean you have ..." variants so that the negation
 *     window — not a phrase-mismatch technicality — allows disclaimers)
 *   - pattern + severity = diagnosis ("at clinical severity this is", ...)
 *   - guaranteed cure/healing claims (recovery-integrity phrase list + a
 *     gate-level regex across every authored field)
 *   - satire leaking into factual/clinical content (disclaimer text, satire
 *     titles, and satirical labels must stay inside Brutal Guides)
 *
 * Negation-aware: "This does not mean you have BPD" passes because the scanner
 * allows a narrow immediate-prefix negation window ("not", "never", "does not
 * mean", ...). The window is deliberately conservative: a wide net could mask
 * real claims.
 *
 * Unpublished import fixtures (content-import/pattern-handbooks/fixtures/) are
 * proven to be isolated: their ids/slugs are absent from the published catalog,
 * their marker prose appears nowhere in authored content, and running them
 * through the importer yields draft + review-required + never-published records.
 *
 * Nobody can skip this in normal validation: `npm run build` runs
 * `npm run verify:pattern-copy` through the `prebuild` script (alongside
 * `verify:attachment-copy`), and this gate performs no writes, so it can never
 * "fix" content to make itself pass.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  PATTERN_DYNAMICS_CATALOG,
  KNOWN_PRACTICE_IDS,
  getPatternCatalogIntegrity,
  buildPatternDynamicsSearchIndex,
  getPatternById,
  getPatternBySlug,
  listPublishedPatterns,
} from '../src/lib/patterns/catalog';
import { parseHandbookFile, buildImportManifest, type HandbookImportContext } from '../src/lib/patterns/handbookImport';
import { getEditorialStatus, parseEditorialStatusLedger } from '../src/lib/patterns/editorialPromotion';
import { BRUTAL_GUIDE_DISCLAIMER, CLINICAL_OVERLAP_GENERIC_COPY, type BrutalGuide } from '../src/lib/patterns/canonicalPattern';
import {
  findBrutalVoiceIssues,
  findRecoveryIntegrityIssues,
  findSatireIntegrityIssues,
  scanCatalogForProhibitedClaims,
  scanTextForProhibitedClaims,
} from '../src/lib/patterns/contentIntegrity';

let failures = 0;
function assert(condition: unknown, message: string, detail?: string) {
  if (condition) console.log('  ok  -', message);
  else {
    failures++;
    console.error('  FAIL -', message, detail ? `— ${detail}` : '');
  }
}

const catalog = PATTERN_DYNAMICS_CATALOG;

/** Every authored text field on a record, flattened for scanning. */
function authoredTextFields(record: unknown): { field: string; text: string }[] {
  const fields: { field: string; text: string }[] = [];
  const push = (field: string, value: unknown) => {
    if (typeof value === 'string' && value.trim().length > 0) fields.push({ field, text: value });
  };
  const pushList = (field: string, value: unknown) => {
    if (Array.isArray(value)) for (const entry of value) push(field, entry);
  };
  const source = record as Record<string, unknown>;
  push('title', source.title);
  push('shortTitle', source.shortTitle);
  push('subtitle', source.subtitle);
  push('description', source.description);
  push('coreTheme', source.coreTheme);
  pushList('aliases', source.aliases);
  const observed = source.observed as Record<string, unknown> | undefined;
  if (observed) {
    push('observed.possibleFunction', observed.possibleFunction);
    pushList('observed.looksLike', observed.looksLike);
    pushList('observed.commonContexts', observed.commonContexts);
  }
  const sections = source.sections as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(sections)) {
    for (const section of sections) {
      push(`section:${String(section.heading ?? section.id)}`, section.heading);
      pushList(`section:${String(section.heading ?? section.id)}`, section.paragraphs);
      pushList(`section:${String(section.heading ?? section.id)}`, section.bullets);
    }
  }
  return fields;
}

const allRecords: { kind: string; id: string; fields: { field: string; text: string }[] }[] = [
  ...catalog.patterns.map((pattern) => ({ kind: 'pattern', id: pattern.id, fields: authoredTextFields(pattern) })),
  ...catalog.brutalGuides.map((guide) => ({ kind: 'brutal-guide', id: guide.id, fields: authoredTextFields(guide) })),
  ...catalog.recoveryGuides.map((guide) => ({ kind: 'recovery-guide', id: guide.id, fields: authoredTextFields(guide) })),
];

console.log('--- Pattern Dynamics Copy Integrity ---\n');

// ---------------------------------------------------------------------------
console.log('1. catalog is healthy and fully covered by the gate');
{
  const integrity = getPatternCatalogIntegrity();
  assert(integrity.length === 0, 'cross-record catalog integrity is clean', integrity.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
  assert(catalog.patterns.length >= 10, `canonical seed patterns are present (${catalog.patterns.length})`);
  assert(catalog.brutalGuides.length >= 1 && catalog.recoveryGuides.length >= 1, `guide pairs exist (${catalog.brutalGuides.length} brutal / ${catalog.recoveryGuides.length} recovery)`);
  const covered = new Set(allRecords.map((record) => `${record.kind}:${record.id}`));
  const expected = catalog.patterns.length + catalog.brutalGuides.length + catalog.recoveryGuides.length;
  assert(covered.size === expected, 'every authored record participates in the scan', `${covered.size}/${expected}`);
  const draftPatterns = catalog.patterns.filter((pattern) => !pattern.published);
  assert(
    catalog.patterns.every((pattern) =>
      pattern.published ||
      // Registered editorial drafts (handbook imports): needs-review + review-required
      (pattern.status === 'needs-review' && pattern.editorialReviewRequired === true) ||
      // Pattern Library Expansion draft records: status draft + review-required + never published
      (pattern.status === 'draft' && pattern.editorialReviewRequired === true && pattern.provenance === 'draft-import'),
    ) &&
      catalog.brutalGuides.every((guide) => guide.published) &&
      catalog.recoveryGuides.every((guide) => guide.published),
    'every catalog record is published except registered editorial drafts (needs-review + review-required or draft-import expansion records; guides all published)',
    draftPatterns.map((pattern) => pattern.id).join(', '),
  );
  assert(
    draftPatterns.every((pattern) => !listPublishedPatterns().some((published) => published.id === pattern.id)),
    'registered draft patterns are excluded from published accessors',
    draftPatterns.map((pattern) => pattern.id).join(', '),
  );
  const draftGuideSlugs = ['the-complete-morons-handbook-to-behavioral-martyrdom', 'brutal-martyr-ledger'];
  const searchIndex = buildPatternDynamicsSearchIndex();
  assert(
    searchIndex.every((entry) => !draftGuideSlugs.some((slug) => entry.id.includes(slug) || entry.title.toLowerCase().includes('complete moron'))),
    'the unified search index never contains the unpublished draft guide (no unpublished handbook prose leaks)',
  );
  // Complete-structure visibility: every canonical pattern — published or
  // draft — is reachable from search. Publication stays a separate status the
  // destination page badges honestly (see the detail-page suite).
  assert(
    searchIndex.some((entry) => entry.id === 'pattern-dynamics:martyr') && getPatternBySlug('martyr') !== null,
    'the draft pattern (martyr) is reachable from the unified search index and resolves to its real page',
  );
}

// ---------------------------------------------------------------------------
console.log('2. no prohibited diagnosis/cause/progression claims in authored copy');
{
  const catalogHits = scanCatalogForProhibitedClaims(catalog);
  assert(catalogHits.length === 0, 'scanCatalogForProhibitedClaims finds zero hits in the catalog', catalogHits.map((hit) => `"${hit.phrase}"`).join(', '));

  const fieldHits: string[] = [];
  for (const record of allRecords) {
    for (const { field, text } of record.fields) {
      for (const hit of scanTextForProhibitedClaims(text)) {
        fieldHits.push(`${record.kind} ${record.id} [${field}]: "${hit.phrase}"`);
      }
    }
  }
  assert(fieldHits.length === 0, 'per-field scan (titles, aliases, subtitles, core themes, sections) finds zero hits', fieldHits.join('; '));
}

// ---------------------------------------------------------------------------
console.log('2a. no stray editor markup in authored copy');
{
  // Editor markup ("_DEFAULTING") is not prose: it leaks a working note into
  // the reader-facing definition. Reported here so it can never ship again.
  const MARKUP_RE = /_[A-Za-z]/;
  const markupHits: string[] = [];
  for (const record of allRecords) {
    for (const { field, text } of record.fields) {
      if (MARKUP_RE.test(text)) markupHits.push(`${record.kind} ${record.id} [${field}]: "${text.slice(0, 60)}"`);
    }
  }
  assert(markupHits.length === 0, 'no underscore markup token survives in any authored field', markupHits.join('; '));

  const pollyanna = catalog.patterns.find((pattern) => pattern.id === 'the-pollyanna');
  assert(pollyanna !== undefined, 'the Pollyanna record is present');
  assert(
    pollyanna?.description === 'A pattern of defaulting almost automatically to reframing — finding the positive so reliably that the negative never gets airtime.',
    'the Pollyanna description reads as plain prose (stray markup removed, no substantive rewrite)',
    pollyanna?.description ?? 'missing',
  );
  assert(!pollyanna?.description?.includes('DEFAULTING'), 'the Pollyanna description no longer carries the upper-cased working note');
}

// ---------------------------------------------------------------------------
console.log('3. no guaranteed cure/healing claims anywhere in authored copy');
{
  const CURE_CLAIM_RE = /\b(guaranteed (healing|recovery)|complete cure|cured forever|you will be healed|never struggle again)\b/i;
  const hits: string[] = [];
  for (const record of allRecords) {
    for (const { field, text } of record.fields) {
      if (CURE_CLAIM_RE.test(text)) hits.push(`${record.kind} ${record.id} [${field}]`);
    }
  }
  assert(hits.length === 0, 'no guaranteed cure/healing phrasing in any authored field', hits.join('; '));
  const recoveryIssues = findRecoveryIntegrityIssues(catalog.recoveryGuides);
  assert(recoveryIssues.length === 0, 'recovery-integrity rules pass (provenance, core theme, no cure claims, no linear-completion framing)', recoveryIssues.join('; '));
}

// ---------------------------------------------------------------------------
console.log('4. satire stays satire: no leak into factual or clinical content');
{
  const satireIssues = findSatireIntegrityIssues(catalog.brutalGuides);
  assert(satireIssues.length === 0, 'brutal guides pass satire-integrity rules (provenance, exact disclaimer, labeled sections)', satireIssues.join('; '));
  // Mixed-voice rule (Echo review): a Brutal Guide must be satire at the
  // guide level (provenance + exact disclaimer + at least one satirical
  // section, enforced by findSatireIntegrityIssues above), while each section
  // wears exactly one explicitly reviewed voice — satire, reflection,
  // observed behavior, or possible function. Missing or foreign labels fail.
  const brutalVoiceIssues = findBrutalVoiceIssues(catalog.brutalGuides);
  assert(brutalVoiceIssues.length === 0, 'every brutal-guide section carries a reviewed voice label (satire, reflection, observed behavior, or possible function)', brutalVoiceIssues.slice(0, 8).join('; '));
  {
    // Synthetic regression: a correctly labeled mixed-voice guide passes;
    // missing/invalid labels and a missing satire notice still fail.
    const section = (id: string, epistemicLabel?: string) => ({ id, heading: id, epistemicLabel: epistemicLabel as 'satirical-interpretation' });
    const base = {
      id: 'brutal-synthetic',
      slug: 'brutal-synthetic',
      title: 'Synthetic',
      patternIds: ['chronic-liar'],
      sections: [
        section('s1', 'satirical-interpretation'),
        section('s2', 'bodysignal-reflection-lens'),
        section('s3', 'observed-behavior'),
        section('s4', 'possible-function'),
      ],
      disclaimer: BRUTAL_GUIDE_DISCLAIMER,
      contentStatus: 'draft',
      provenance: 'bodysignal-satire',
      version: 'seed-1',
      published: false,
    } as unknown as BrutalGuide;
    const clone = (patch: (guide: BrutalGuide) => void): BrutalGuide => {
      const guide = JSON.parse(JSON.stringify(base)) as BrutalGuide;
      patch(guide);
      return guide;
    };
    assert(findBrutalVoiceIssues([base]).length === 0, 'mixed-voice guide with all four reviewed labels passes');
    assert(findSatireIntegrityIssues([base]).length === 0, 'mixed-voice guide keeps its satire notice and satirical anchor');
    assert(findBrutalVoiceIssues([clone((guide) => { delete (guide.sections[1] as { epistemicLabel?: string }).epistemicLabel; })]).length === 1, 'a section with a missing voice label fails');
    assert(findBrutalVoiceIssues([clone((guide) => { (guide.sections[2] as { epistemicLabel: string }).epistemicLabel = 'clinical-overlap'; })]).length === 1, 'a section with a foreign voice label fails');
    assert(findSatireIntegrityIssues([clone((guide) => { guide.sections = guide.sections.filter((s) => s.epistemicLabel !== 'satirical-interpretation'); })]).some((issue) => issue.includes('no section labeled satirical-interpretation')), 'a guide with no satirical section fails the satire-notice rule');
    assert(findSatireIntegrityIssues([clone((guide) => { (guide as { disclaimer: string }).disclaimer = 'No satire here.'; })]).some((issue) => issue.includes('satire disclaimer missing or altered')), 'a guide with an altered disclaimer fails the satire-notice rule');
  }
  assert(
    catalog.recoveryGuides.every((guide) => guide.sections.every((section) => section.epistemicLabel !== 'satirical-interpretation')),
    'no recovery-guide section is labeled satirical',
  );

  const satireMarkers = [BRUTAL_GUIDE_DISCLAIMER, 'This is satire', ...catalog.brutalGuides.map((guide) => guide.title)];
  const leaks: string[] = [];
  for (const pattern of catalog.patterns) {
    for (const { field, text } of authoredTextFields(pattern)) {
      for (const marker of satireMarkers) {
        if (text.includes(marker)) leaks.push(`pattern ${pattern.id} [${field}] contains "${marker.slice(0, 40)}"`);
      }
    }
  }
  assert(leaks.length === 0, 'no satire marker (disclaimer, satire notice, guide titles) appears in pattern factual copy', leaks.join('; '));
  assert(
    catalog.recoveryGuides.every((guide) => guide.sections.every((section) =>
      [...(section.paragraphs ?? []), ...(section.bullets ?? [])].every((text) => !text.includes(BRUTAL_GUIDE_DISCLAIMER) && !text.includes('This is satire')),
    )),
    'the satire disclaimer does not leak into recovery-guide sections',
  );

  // The clinical layer copy is pinned to the approved generic string and names
  // no condition (case-sensitive acronym scan; "did" as a word is ignored).
  assert(
    CLINICAL_OVERLAP_GENERIC_COPY ===
      'Some clinical conditions can involve experiences or behaviors that overlap with this pattern. Similar-looking behavior does not mean the same cause or diagnosis.',
    'the clinical-overlap layer still carries exactly the approved generic copy',
  );
  const CONDITION_RE = /\b(BPD|AvPD|OCPD|DID|NPD|PTSD)\b|\bborderline\b|\bavoidant personality\b|\bdissociative identity\b|\bnarcissistic\b/i;
  const clinicalLeaks: string[] = [];
  if (CONDITION_RE.test(CLINICAL_OVERLAP_GENERIC_COPY)) clinicalLeaks.push('CLINICAL_OVERLAP_GENERIC_COPY');
  for (const pattern of catalog.patterns) {
    for (const clinicalId of pattern.clinicalOverlapIds) {
      if (CONDITION_RE.test(clinicalId)) clinicalLeaks.push(`pattern ${pattern.id} clinicalOverlapId "${clinicalId}"`);
    }
  }
  assert(clinicalLeaks.length === 0, 'the clinical layer names no condition and no condition-shaped overlap id exists', clinicalLeaks.join('; '));
}

// ---------------------------------------------------------------------------
console.log('5. the scanner itself is negation-aware (disclaimers pass, claims fail)');
{
  const affirmative: [string, string][] = [
    ['causes a diagnosis', 'This pattern causes BPD.'],
    ['progresses into a diagnosis', 'Untreated, this eventually progresses into a dissociative identity disorder.'],
    ['all mental illness is trauma', 'All mental illness is trauma.'],
    ['all diagnoses are coping patterns', 'All diagnoses are coping patterns.'],
    ['means the user has a disorder (inflected)', 'This means you have BPD.'],
    ['means the user has a disorder (non-inflected)', 'Reaching this stage would mean you have a personality disorder.'],
    ['pattern + severity = diagnosis', 'At clinical severity this is a diagnosis.'],
  ];
  for (const [category, text] of affirmative) {
    assert(scanTextForProhibitedClaims(text).length > 0, `affirmative claim FAILS: ${category}`, text);
  }

  const negated: [string, string][] = [
    ['the exact disclaimer form from the editorial rules', 'This does not mean you have BPD.'],
    ['negated universal-cause claim', 'This does not mean all mental illness is trauma.'],
    ['negated progression claim', 'It never progresses into a dissociative identity disorder.'],
    ['negated universal-strategy claim', 'Not every disorder is a survival strategy.'],
    ['negated disorder-attribution', 'Reading this does not mean you have a disorder.'],
  ];
  for (const [category, text] of negated) {
    assert(scanTextForProhibitedClaims(text).length === 0, `negated/disclaimer usage PASSES: ${category}`, text);
  }
}

// ---------------------------------------------------------------------------
console.log('6. unpublished import fixtures stay out of production copy');
{
  const fixtureDir = 'content-import/pattern-handbooks/fixtures';
  const brutalPath = join(process.cwd(), fixtureDir, 'test-brutal-guide.md');
  const recoveryPath = join(process.cwd(), fixtureDir, 'test-recovery-guide.json');
  assert(existsSync(brutalPath) && existsSync(recoveryPath), 'both import fixtures exist on disk');

  const publishedIds = new Set([
    ...catalog.brutalGuides.map((guide) => guide.id),
    ...catalog.brutalGuides.map((guide) => guide.slug),
    ...catalog.recoveryGuides.map((guide) => guide.id),
    ...catalog.recoveryGuides.map((guide) => guide.slug),
  ]);
  assert(!publishedIds.has('test-brutal-guide') && !publishedIds.has('test-recovery-guide'), 'fixture ids/slugs are absent from the published catalog');

  const markers = ['Hand-authored fixture for the handbook import validator', 'Fixtures prove the pipeline. Real handbooks arrive later, through editorial review.'];
  const markerLeaks: string[] = [];
  for (const record of allRecords) {
    for (const { field, text } of record.fields) {
      for (const marker of markers) {
        if (text.includes(marker)) markerLeaks.push(`${record.kind} ${record.id} [${field}]`);
      }
    }
  }
  assert(markerLeaks.length === 0, 'fixture marker prose appears nowhere in authored production copy', markerLeaks.join('; '));

  const importContext: HandbookImportContext = {
    knownPatternIds: new Set(catalog.patterns.map((pattern) => pattern.id)),
    knownAnimalIds: new Set(catalog.animals.map((animal) => animal.id)),
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    existingGuideIds: new Set([...catalog.brutalGuides, ...catalog.recoveryGuides].map((guide) => guide.id)),
    existingGuideSlugs: new Set([...catalog.brutalGuides, ...catalog.recoveryGuides].map((guide) => guide.slug)),
  };
  const NOW = '2026-01-01T00:00:00.000Z';
  const brutalResult = parseHandbookFile('test-brutal-guide.md', readFileSync(brutalPath, 'utf8'), importContext, NOW);
  const recoveryResult = parseHandbookFile('test-recovery-guide.json', readFileSync(recoveryPath, 'utf8'), importContext, NOW);
  for (const [name, result] of [['brutal fixture', brutalResult], ['recovery fixture', recoveryResult]] as const) {
    const guide = result.record?.guide;
    assert(result.status === 'valid' && guide !== undefined, `${name} parses through the importer`, result.errors.map((issue) => issue.code).join(', '));
    assert(guide?.published === false && guide?.contentStatus === 'draft' && guide.editorialReviewRequired === true, `${name} can only ever enter as draft + review-required + never published`);
  }
}

// ---------------------------------------------------------------------------
console.log('7. the REAL imported handbook is scanner-checked on the import path (drafts are never invisible to integrity)');
{
  const NOW = '2026-01-01T00:00:00.000Z';
  const realHandbookPath = join(process.cwd(), 'content-import/pattern-handbooks/the-complete-morons-handbook-to-behavioral-martyrdom.md');
  assert(existsSync(realHandbookPath), 'the real editorial handbook source exists');
  const importContext: HandbookImportContext = {
    knownPatternIds: new Set(catalog.patterns.map((pattern) => pattern.id)),
    knownAnimalIds: new Set(catalog.animals.map((animal) => animal.id)),
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    existingGuideIds: new Set([...catalog.brutalGuides, ...catalog.recoveryGuides].map((guide) => guide.id)),
    existingGuideSlugs: new Set([...catalog.brutalGuides, ...catalog.recoveryGuides].map((guide) => guide.slug)),
  };
  const realResult = parseHandbookFile('the-complete-morons-handbook-to-behavioral-martyrdom.md', readFileSync(realHandbookPath, 'utf8'), importContext, NOW);
  const realGuideRecord = realResult.record?.guide;
  const realGuide = realGuideRecord && 'disclaimer' in realGuideRecord ? realGuideRecord : undefined;
  assert(realResult.status === 'valid' && realGuide !== undefined, 'the real handbook parses through the importer', realResult.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
  assert(
    realGuide?.published === false && realGuide?.contentStatus === 'draft' && realGuide.editorialReviewRequired === true,
    'the real handbook record is draft + review-required + never published',
  );
  assert(realGuide?.id === 'brutal-martyr-ledger' && realGuide.slug === 'the-complete-morons-handbook-to-behavioral-martyrdom', 'the real handbook keeps its stable ids');
  assert(
    !catalog.brutalGuides.some((guide) => guide.id === 'brutal-martyr-ledger') && !catalog.brutalGuides.some((guide) => guide.slug === 'the-complete-morons-handbook-to-behavioral-martyrdom'),
    'the real imported draft is not part of the published catalog',
  );

  // Full-integrity scan of the draft set: real imported guide + the martyr
  // canonical record it belongs to. Same engine the published gate uses.
  const martyrPattern = catalog.patterns.find((pattern) => pattern.id === 'martyr');
  assert(martyrPattern !== undefined, 'the martyr canonical record exists in the catalog for the import scan');
  const draftScanInput = {
    patterns: martyrPattern ? [martyrPattern] : [],
    brutalGuides: realGuide ? [realGuide] : [],
    recoveryGuides: [],
  };
  const draftHits = scanCatalogForProhibitedClaims(draftScanInput);
  assert(draftHits.length === 0, 'prohibited-claim scan of the REAL imported draft + martyr pattern finds zero hits', draftHits.map((hit) => `"${hit.phrase}" near "${hit.excerpt.slice(0, 60)}"`).join('; '));
  const draftFieldHits: string[] = [];
  if (realGuide) {
    for (const { field, text } of authoredTextFields(realGuide)) {
      for (const hit of scanTextForProhibitedClaims(text)) {
        draftFieldHits.push(`brutal-martyr-ledger [${field}]: "${hit.phrase}"`);
      }
    }
  }
  assert(draftFieldHits.length === 0, 'per-field scan of the REAL imported guide (title, subtitle, sections) finds zero hits', draftFieldHits.join('; '));
  const draftSatireIssues = realGuide ? findSatireIntegrityIssues([realGuide]) : ['guide missing'];
  assert(draftSatireIssues.length === 0, 'the REAL imported guide passes satire-integrity rules (provenance, exact disclaimer, labeled sections)', draftSatireIssues.join('; '));
  const draftCureHits: string[] = [];
  if (realGuide) {
    const CURE_CLAIM_RE = /\b(guaranteed (healing|recovery)|complete cure|cured forever|you will be healed|never struggle again)\b/i;
    for (const { field, text } of authoredTextFields(realGuide)) {
      if (CURE_CLAIM_RE.test(text)) draftCureHits.push(field);
    }
  }
  assert(draftCureHits.length === 0, 'no guaranteed cure/healing phrasing in the REAL imported guide', draftCureHits.join('; '));

  // The real-import manifest stays a generated artifact: the importer reports
  // truthfully and nothing here writes a manifest into the repo.
  const manifest = buildImportManifest([realResult], NOW);
  const realEntry = manifest.entries[0];
  assert(
    realEntry !== undefined && realEntry.validationStatus === 'valid' && realEntry.editorialStatus === 'editorial-review-required' && realEntry.publishedStatus === 'not-published' && realEntry.guideId === 'brutal-martyr-ledger',
    'the real-import manifest records validation/editorial/published status truthfully',
  );
}

// ---------------------------------------------------------------------------
console.log('7a. editorial ledger truthfulness (source-controlled promotion state)');
{
  const ledgerPath = join(process.cwd(), 'content-import/pattern-handbooks/editorial-status.json');
  assert(existsSync(ledgerPath), 'the editorial ledger exists in the handbooks folder');
  const parsed = parseEditorialStatusLedger(readFileSync(ledgerPath, 'utf8'));
  assert(parsed.status === 'ok', 'the ledger parses through the strict domain parser', parsed.status === 'invalid' ? parsed.errors.join('; ') : '');
  if (parsed.status === 'ok') {
    const entry = getEditorialStatus(parsed.ledger, 'brutal-martyr-ledger');
    assert(entry !== null, 'the real Martyr guide has a ledger entry');
    assert(entry?.stage === 'approved', 'the real Martyr guide is approved (reviewed and approved; still NOT published)');
    assert(entry?.canonicalBacklink?.patternId === 'martyr' && entry?.canonicalBacklink?.guideId === 'brutal-martyr-ledger', 'the canonical backlink is recorded with exact IDs');
    assert(getPatternById('martyr')?.brutalGuideId === undefined, 'the RUNTIME pattern record carries no backlink while the guide is unpublished (no dead links)');
    assert(
      entry !== null && entry.sourceFile === 'the-complete-morons-handbook-to-behavioral-martyrdom.md' && existsSync(join(process.cwd(), 'content-import/pattern-handbooks', entry.sourceFile)),
      'the ledger entry names its real source file and it exists',
    );
    // The ledger records stage, never publication: nothing in it may claim a
    // published runtime state, because publication only happens through the
    // authored runtime catalog.
    assert(
      parsed.ledger.entries.every((candidate) => candidate.stage !== 'published'),
      'no ledger entry claims published stage (approval != publication)',
    );
  }
  // Lazy-chunk source contract: exactly one module may import handbook prose,
  // and nothing statically imports it — every build reads the same prose, but
  // the library never rides the entry bundle.
  const sourcesModule = readFileSync(join(process.cwd(), 'src/lib/patterns/draftSources.ts'), 'utf8');
  assert(sourcesModule.includes('?raw'), 'draftSources.ts is the single ?raw import site');
  const registryModule = readFileSync(join(process.cwd(), 'src/lib/patterns/draftRegistry.ts'), 'utf8');
  assert(!registryModule.includes('?raw'), 'the draft registry carries no raw prose imports');
  assert(registrySourceGated(), 'the only draftSources reference is the dynamic import (readable in every build)');
  function registrySourceGated(): boolean {
    const dynamicImport = /await import\('\.\/draftSources'\)/.test(registryModule);
    const noStaticImport = !/from '\.\/draftSources'/.test(registryModule);
    const noDevGate = !/import\.meta\.env\.DEV/.test(registryModule);
    return dynamicImport && noStaticImport && noDevGate;
  }
}

// ---------------------------------------------------------------------------
console.log('8. wiring: the gate is a normal verification step and never writes');
{
  const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as { scripts: Record<string, string> };
  const verify = pkg.scripts['verify:pattern-copy'] ?? '';
  assert(verify.includes('pattern-copy-integrity.ts'), 'package.json exposes a dedicated verify:pattern-copy script');
  assert(/\btsx\b/.test(verify), 'the pattern-copy gate runs through the project test runner');
  assert(
    (pkg.scripts.prebuild ?? '').includes('verify:pattern-copy'),
    'npm run build runs the pattern-copy gate first via prebuild, so prohibited claims fail the build',
  );
  assert(
    (pkg.scripts.prebuild ?? '').includes('verify:attachment-copy'),
    'the existing attachment gate remains wired into prebuild',
  );
  const gateSource = readFileSync(join(process.cwd(), 'tests/pattern-copy-integrity.ts'), 'utf8');
  // Assemble probe strings so the source of this assert does not match itself.
  const writeCall = ['write', 'File', 'Sync'].join('');
  assert(!gateSource.includes(writeCall), 'the gate performs no writes: it can never rewrite copy or regenerate snapshots');
  const tokenProbe = new RegExp([['UPDATE', '_', 'ENV'].join(''), ['UPDATE', '_', 'CONFIRMATION'].join(''), ['INTEGRITY', '_', 'UPDATE'].join('')].join('|'));
  assert(!tokenProbe.test(gateSource), 'the gate has no regeneration token or update path to leak into build');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
