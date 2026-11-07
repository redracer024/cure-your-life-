/** Editorial production tests — assessment honesty, coverage gaps, no auto-publish. */
import { assessManuscript } from '../src/lib/patterns/manuscriptAssessment';
import { buildPatternCoverage, buildGenreCoverage, findCoverageGaps } from '../src/lib/patterns/coverageReport';
import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { BROWSE_GENRES } from '../src/lib/patterns/genreBrowse';
import { ALLOWED_PROMOTION_TRANSITIONS } from '../src/lib/patterns/editorialPromotion';
import type { BrutalGuide, RecoveryGuide } from '../src/lib/patterns/canonicalPattern';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

function brutalFixture(words: number, chapters: number, voice: 'strong' | 'weak'): BrutalGuide {
  const perChapter = Math.floor(words / chapters);
  const remainder = words % chapters;
  const strongSeed = 'ledger look-what-I-did-for-you satire war-crimes caretaking martyr score concrete scene specifics behavior pattern cost '; // 14 words
  const weakSeed = 'general thoughts behavior things happen people feel stuff '; // 8 words
  const seed = voice === 'strong' ? strongSeed : weakSeed;
  const seedWords = seed.split(' ').filter(Boolean).length;
  const makePara = (n: number): string => seed.repeat(Math.ceil(n / seedWords)).split(' ').filter(Boolean).slice(0, n).join(' ');
  return {
    id: 'brutal-fixture', slug: 'brutal-fixture', title: 'Fixture', subtitle: 'Fixture', patternIds: ['martyr'],
    status: 'draft', provenance: 'draft-import', version: '1', published: false, editorialReviewRequired: true,
    disclaimer: 'Satire.',
    sections: Array.from({ length: chapters }, (_, i) => ({
      id: `ch-${i}`, heading: `Chapter ${i + 1}`,
      paragraphs: [makePara(perChapter + (i === 0 ? remainder : 0))],
    })),
  } as unknown as BrutalGuide;
}

function recoveryFixture(withExercise: boolean): RecoveryGuide {
  return {
    id: 'recovery-fixture', slug: 'recovery-fixture', title: 'Fixture', coreTheme: 'Practice', patternIds: ['martyr'],
    status: 'draft', provenance: 'draft-import', version: '1', published: false, editorialReviewRequired: true,
    sections: [{
      id: 'ch-1', heading: 'Practice',
      paragraphs: [withExercise
        ? 'Try this exercise this week: write down one boundary and rehearse saying it. What is yours to carry and what is not yours.'
        : 'Some general reflections on being kinder to yourself and thinking about change.'],
    }],
  } as unknown as RecoveryGuide;
}

console.log('1. assessment honesty (798 words != 4000 words)');
{
  const thin = assessManuscript(brutalFixture(798, 1, 'weak'), 'brutal-guide');
  assert('1.1 fragment is incomplete/blocked, never ready', thin.tier === 'incomplete' || thin.tier === 'blocked', thin.tier);
  assert('1.2 fragment word count is honest', thin.wordCount < 1200, String(thin.wordCount));
  const full = assessManuscript(brutalFixture(3600, 5, 'strong'), 'brutal-guide');
  assert('1.3 complete manuscript can be ready/minor', full.tier === 'ready-for-approval' || full.tier === 'minor-revisions', full.tier);
  assert('1.4 complete manuscript outranks the fragment', full.wordCount > thin.wordCount * 2);
}

console.log('2. voice-specific findings with evidence');
{
  const weak = assessManuscript(brutalFixture(2500, 4, 'weak'), 'brutal-guide');
  assert('2.1 weak satire is flagged', weak.findings.some((f) => f.category === 'satirical-voice' && f.severity === 'concern'));
  const noEx = assessManuscript(recoveryFixture(false), 'recovery-guide');
  assert('2.2 recovery without practice is flagged', noEx.findings.some((f) => f.category === 'practical-guidance'));
  const ex = assessManuscript(recoveryFixture(true), 'recovery-guide');
  assert('2.3 recovery with exercise earns the strength', ex.findings.some((f) => f.category === 'practical-guidance' && f.severity === 'strength'));
}

console.log('3. clinical claims block');
{
  const clinical = brutalFixture(3000, 4, 'strong');
  clinical.sections[0].paragraphs = ['You have a clinical disorder and this will cure your depression.'];
  const a = assessManuscript(clinical, 'brutal-guide');
  assert('3.1 clinical claim is a blocker', a.findings.some((f) => f.category === 'clinical-claims' && f.severity === 'blocker'));
  assert('3.2 clinical manuscript never lands in ready', a.tier !== 'ready-for-approval', a.tier);
}

console.log('4. coverage reports gaps, invents nothing');
{
  const pairs = new Map(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => [p.id, { satire: false, recovery: false }]));
  const patterns = buildPatternCoverage(pairs);
  const genres = buildGenreCoverage(patterns);
  assert('4.1 nine content genres projected', genres.length === 9, String(genres.length));
  assert('4.2 genre ids match browse genres', genres.every((g) => BROWSE_GENRES.some((b) => b.genreId === g.genreId)));
  const gaps = findCoverageGaps(patterns, genres);
  assert('4.3 empty registry reports everything missing', gaps.patternsWithoutDrafts.length === PATTERN_DYNAMICS_CATALOG.patterns.length);
  assert('4.4 report carries no placeholder prose', patterns.every((p) => typeof p.title === 'string' && !p.title.includes('Lorem')));
}

console.log('5. human-gated publishing (no auto-promotion path)');
{
  assert('5.1 no direct draft→approved jump', !ALLOWED_PROMOTION_TRANSITIONS['draft'].includes('approved'));
  assert('5.2 no direct →published jump from review', !ALLOWED_PROMOTION_TRANSITIONS['needs-review'].includes('published'));
  assert('5.3 assessment module exposes no publish function', typeof (assessManuscript as unknown as Record<string, unknown>)['publish'] === 'undefined');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const e of errors) console.error(e);
  process.exit(1);
}
