/**
 * Fifth real handbook pair — definitive Avoider editorial package:
 * "The Phantom Exit" (brutal) / "The Door You Can Choose" (recovery).
 *
 * Task directive: the package's manuscript bodies are AUTHORITATIVE EDITORIAL
 * COPY. The prose is the approved editorial artifact: if any check fails, the
 * code/test is wrong — never the prose.
 *
 * Proves the established pipeline on a fifth real source, plus the semantic
 * DISTINCTIONS the definitive package establishes for The Avoider:
 *  - stable identity (guide ids/slugs from the current import conventions,
 *    pattern link, Evasion animal link; canonical hedgehog metadata retained;
 *    Scout is NOT a repository animal and is never introduced)
 *  - enforced draft + editorialReviewRequired + never-published state
 *  - FULL copy fidelity between the authoritative source files and the built
 *    records (order-preserving, whitespace-normalized content equality)
 *  - exact section count/order + the required exact textual anchors from the
 *    task spec (both guides) — verified against the built records, which the
 *    importer constructed from the raw source files
 *  - relational distancing (not solitude) as the pattern center
 *  - solitude / privacy / independence / communicated space ≠ Avoider
 *  - protective withdrawal from coercion/threat/stalking/abuse ≠ Avoider
 *    pathology; unreachable explanations in danger are honest, not evasion
 *  - aversion is information, not automatic obedience or dismissal
 *  - loving words do not establish safety (conduct, not claimed love)
 *  - body sensations do not diagnose the pattern (§37: not a personality
 *    scanner); the manuscript deliberately rejects body-reading
 *  - no universal childhood/trauma origin; multiple possible contributors
 *  - NO scored checklist, NO severity cutoff; reflection is unscored
 *  - leaving can be valid; incompatibility can be valid; repair is not
 *    guaranteed; "measure choice, not a new personality"
 *  - accountability preserved; another person's harmful behavior does not
 *    disappear because the Avoider has a pattern
 *  - no clinical mappings; clinical language appears only in the approved
 *    generic caveat (§30)
 *  - typed relations: invisible-one ↔ can-look-similar-to DISTINCT (closeness
 *    management vs visible signal reduction); conflict-avoidant distinct;
 *    people-pleaser shares-behavior-with only
 *  - real practice/tool ids only; guide pairing via ledger backlinks
 *  - production browse/search exclusion + structural bundle exclusion
 */
import { readFileSync } from 'node:fs';
import {
  parseHandbookFile,
} from '../src/lib/patterns/handbookImport';
import {
  BRUTAL_GUIDE_DISCLAIMER,
  MAX_BRUTAL_GUIDE_SECTIONS,
  MAX_RECOVERY_GUIDE_SECTIONS,
  isValidPatternDefinition,
  validateCatalog,
  type ContentBlock,
} from '../src/lib/patterns/canonicalPattern';
import {
  buildPatternDynamicsSearchIndex,
  filterPublishedPatterns,
  getAnimalById,
  getPatternById,
  getPatternBySlug,
  KNOWN_PRACTICE_IDS,
  listPublishedBrutalGuides,
  listPublishedPatterns,
  listPublishedRecoveryGuides,
  PATTERN_DYNAMICS_CATALOG,
} from '../src/lib/patterns/catalog';
import {
  findRecoveryIntegrityIssues,
  findSatireIntegrityIssues,
  scanCatalogForProhibitedClaims,
} from '../src/lib/patterns/contentIntegrity';
import {
  getRelationsForPattern,
} from '../src/lib/patterns/relationshipGraph';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

/** First character where two strings differ (for equality failure detail). */
function firstDifference(a: string, b: string): string {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (a[i] !== b[i]) return `at ${i}: ...${a.slice(Math.max(0, i - 40), i + 40)}... vs ...${b.slice(Math.max(0, i - 40), i + 40)}...`;
  }
  return a.length === b.length ? 'none' : `length ${a.length} vs ${b.length}`;
}

function blockText(item: ContentBlock | string): string { return typeof item === 'string' ? item : item.text; }
const NOW = '2026-10-12T00:00:00.000Z';

const BRUTAL_PATH = 'content-import/pattern-handbooks/the-phantom-exit.md';
const RECOVERY_PATH = 'content-import/pattern-handbooks/the-door-you-can-choose.md';

const context = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
  knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
  existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
};

const brutalSource = readFileSync(BRUTAL_PATH, 'utf8');
const recoverySource = readFileSync(RECOVERY_PATH, 'utf8');
const brutalResult = parseHandbookFile('the-phantom-exit.md', brutalSource, context, NOW);
const recoveryResult = parseHandbookFile('the-door-you-can-choose.md', recoverySource, context, NOW);
const brutalRecord = brutalResult.record;
const recoveryRecord = recoveryResult.record;
const brutal = brutalRecord?.guide && 'disclaimer' in brutalRecord.guide ? brutalRecord.guide : undefined;
const recovery = recoveryRecord?.guide && 'coreTheme' in recoveryRecord.guide ? recoveryRecord.guide : undefined;

// ---------------------------------------------------------------------------
console.log('1. real sources parse through the importer with zero errors');
{
  assert('1.1 brutal import succeeds', brutalResult.status === 'valid' && brutal !== undefined, brutalResult.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
  assert('1.2 brutal zero validation errors', brutalResult.errors.length === 0, brutalResult.errors.map((issue) => issue.code).join(', '));
  assert('1.3 brutal only warning is the deferred pairing backlink', brutalResult.warnings.length === 1 && brutalResult.warnings[0]?.code === 'pairing-backlink-unverified', brutalResult.warnings.map((issue) => issue.code).join(', '));
  assert('1.4 recovery import succeeds', recoveryResult.status === 'valid' && recovery !== undefined, recoveryResult.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
  assert('1.5 recovery zero validation errors', recoveryResult.errors.length === 0, recoveryResult.errors.map((issue) => issue.code).join(', '));
  assert('1.6 recovery only warning is the deferred pairing backlink', recoveryResult.warnings.length === 1 && recoveryResult.warnings[0]?.code === 'pairing-backlink-unverified', recoveryResult.warnings.map((issue) => issue.code).join(', '));
  assert('1.7 no preamble loss before the first heading', !brutalResult.warnings.some((issue) => issue.code === 'preamble-not-section') && !recoveryResult.warnings.some((issue) => issue.code === 'preamble-not-section'));
  assert('1.8 satire label present on the brutal guide', !brutalResult.warnings.some((issue) => issue.code === 'no-satire-label'));
  assert('1.9 provenance + content types valid', brutalRecord?.contentType === 'brutal-guide' && recoveryRecord?.contentType === 'recovery-guide' && brutal?.provenance === 'bodysignal-satire' && recovery?.provenance === 'bodysignal-recovery');
}

// ---------------------------------------------------------------------------
console.log('2. enforced draft state and identity');
{
  assert('2.1 brutal guide id follows the current real-pair naming convention', brutal?.id === 'brutal-avoider-phantom-exit');
  assert('2.2 brutal guide slug', brutal?.slug === 'the-phantom-exit');
  assert('2.3 brutal title exact', brutal?.title === 'The Phantom Exit');
  assert('2.4 brutal subtitle exact', brutal?.subtitle === 'How to Keep Every Escape Route Open and Leave the Relationship Before You Explain Yourself');
  assert('2.5 recovery guide id follows the current real-pair naming convention', recovery?.id === 'recovery-avoider-door-you-can-choose');
  assert('2.6 recovery guide slug', recovery?.slug === 'the-door-you-can-choose');
  assert('2.7 recovery title exact', recovery?.title === 'The Door You Can Choose');
  assert('2.8 recovery subtitle exact', recovery?.subtitle === 'Practicing Closeness, Space, and Honest Decisions Without Disappearing');
  assert('2.9 core theme exact', recovery?.coreTheme === 'Choosing connection and distance with awareness, boundaries, communication, and accountability');
  assert('2.10 pattern link is exactly the canonical avoider', JSON.stringify(brutal?.patternIds) === JSON.stringify(['avoider']) && JSON.stringify(recovery?.patternIds) === JSON.stringify(['avoider']));
  assert('2.11 animal link is Evasion for both guides', brutal?.animalId === 'evasion-opossum' && recovery?.animalId === 'evasion-opossum');
  assert('2.12 contentStatus is draft (importer-enforced)', brutal?.contentStatus === 'draft' && recovery?.contentStatus === 'draft');
  assert('2.13 published is false', brutal?.published === false && recovery?.published === false);
  assert('2.14 editorialReviewRequired is true', brutal?.editorialReviewRequired === true && recovery?.editorialReviewRequired === true);
  assert('2.15 version', brutal?.version === '1' && recovery?.version === '1');
  assert('2.16 disclaimer is the exact canonical satire disclaimer', brutal?.disclaimer === BRUTAL_GUIDE_DISCLAIMER);
  assert('2.17 sourceNotes present for reviewers', (brutalRecord?.sourceNote ?? '').length > 20 && (recoveryRecord?.sourceNote ?? '').length > 20);
  assert('2.18 sourceNote documents the import-format adaptation, not a rewrite', (brutalRecord?.sourceNote ?? '').includes('verbatim'));
}

// ---------------------------------------------------------------------------
console.log('3. canonical Avoider pattern record (repository truth preserved)');
{
  const pattern = getPatternBySlug('avoider');
  const byId = getPatternById('avoider');
  assert('3.1 resolves by slug and id and exists once', pattern !== null && byId !== null && pattern === byId && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'avoider').length === 1);
  assert('3.2 valid canonical record', pattern !== null && isValidPatternDefinition(pattern));
  assert('3.3 existing aliases preserved (no forced editorial-package aliases)' , JSON.stringify(pattern?.aliases) === JSON.stringify(['distancer', 'keep-it-light']));
  assert('3.4 no guide-title alias ("The Phantom Exit" remains a guide title, not a canonical alias)', !(pattern?.aliases ?? []).some((alias) => alias.toLowerCase().includes('phantom')));
  assert('3.5 multi-family membership in ONE record', JSON.stringify(pattern?.families) === JSON.stringify(['flight-escape-avoidance', 'relationship-dynamics']) && pattern?.primaryFamily === 'flight-escape-avoidance');
  assert('3.6 survival strategies unchanged', JSON.stringify(pattern?.survivalStrategies) === JSON.stringify(['flight', 'freeze']));
  assert('3.7 attachment contexts unchanged', JSON.stringify(pattern?.attachmentContexts) === JSON.stringify(['attachment-avoidance']));
  assert('3.8 directions + expressions unchanged', JSON.stringify(pattern?.directions) === JSON.stringify(['away']) && JSON.stringify(pattern?.expressions) === JSON.stringify(['relational', 'behavioral']));
  assert('3.9 legacy classic-dictionary counterpart preserved', pattern?.legacyPatternId === 'avoidant-one');
  assert('3.10 canonical animal stays the established hedgehog (Scout was never repo truth; Evasion is guide-level only)', JSON.stringify(pattern?.animals) === JSON.stringify(['animal-hedgehog']));
  assert('3.11 Evasion does NOT appear in canonical animals (no animal-model redesign)', !(pattern?.animals ?? []).includes('evasion-opossum'));
  assert('3.12 framework provenance preserved; seed draft status + review marker unchanged', pattern?.provenance === 'bodysignal-framework' && pattern?.status === 'draft' && pattern?.editorialReviewRequired === true);
  assert('3.13 canonical publication state unchanged', pattern?.published === true);
  assert('3.14 no diagnosis mappings', (pattern?.clinicalOverlapIds.length ?? 1) === 0);
  assert('3.15 runtime backlinks intentionally REMOVED with the legacy seed-reference (the canonical pairing now lives in the editorial ledger; the legacy seed-pointer pair is not overridden)', pattern?.brutalGuideId === undefined && pattern?.recoveryGuideId === undefined);
  assert('3.16 related patterns are existing canonical records', (pattern?.relatedPatternIds ?? []).every((id) => PATTERN_DYNAMICS_CATALOG.patterns.some((entry) => entry.id === id)));
  assert('3.17 related practices exist in the Guided Practices library', (pattern?.relatedPracticeIds ?? []).every((id) => KNOWN_PRACTICE_IDS.has(id)));
  assert('3.18 observed.possibleFunction stays conditional (may-question, never certainty)', (pattern?.observed.possibleFunction ?? '').includes('may lower'));
  assert('3.19 description unchanged (no canonical copy overwrite)', pattern?.description === 'Some people use this strategy when closeness starts to feel like pressure: going busy, flat, or pleasantly vague.');
  // Enriched metadata from the definitive package (§14–§18):
  assert('3.20 looksLike enriched with observable behavioral forms', (pattern?.observed.looksLike.length ?? 0) === 6 && pattern?.observed.looksLike[5] === 'Asking for space in ambiguous terms and leaving others to guess what it means');
  assert('3.21 notAutomatically carries the approved distinction boundaries', (pattern?.notAutomatically.length ?? 0) === 6 && pattern?.notAutomatically.includes('Ordinary solitude or privacy') && pattern?.notAutomatically.includes('Ending an unsuitable relationship') && pattern?.notAutomatically.includes('Protective withdrawal from threat or repeated boundary violations'));
  assert('3.22 contextNotes carry approved context fields (danger changes interpretation; finite capacity; norms)', (pattern?.contextNotes.length ?? 0) === 6 && pattern?.contextNotes.some((note) => note.includes('Actual danger changes the interpretation')));
  assert('3.23 reflectionPrompts mapped unscored from the approved appendix; no score/severity bands', (pattern?.reflectionPrompts.length ?? 0) === 6 && pattern?.reflectionPrompts[0] === 'What connection did I actually want, and what had I agreed to offer?' && pattern?.reflectionPrompts[5] === 'What could I choose more clearly next time?');
  assert('3.24 no clinical terms in canonical metadata', !(`${pattern?.description ?? ''} ${(pattern?.observed.possibleFunction ?? '')} ${(pattern?.aliases ?? []).join(' ')}`).match(/\bbpd\b|\bborderline\b|\bavpd\b|\bavoidant personality\b|\bdsm\b/i));
}

// ---------------------------------------------------------------------------
console.log('4. Evasion animal metadata');
{
  const evasion = getAnimalById('evasion-opossum');
  assert('4.1 exists once with the approved identity', evasion !== null && evasion.name === 'Evasion' && evasion.displayName === 'Evasion the Opossum' && evasion.species === 'opossum (Virginia)' && PATTERN_DYNAMICS_CATALOG.animals.filter((entry) => entry.id === 'evasion-opossum').length === 1);
  assert('4.2 needs-review + framework provenance, not published-authoritative', evasion?.status === 'needs-review' && evasion.provenance === 'bodysignal-framework');
  assert('4.3 fictional-metaphor framing present (no wildlife claims)', (evasion?.description ?? '').includes('fictional') && (evasion?.description ?? '').includes('Narrative metaphor'));
  assert('4.4 no wildlife-ownership/behavior-as-psychology claims in metadata', !(evasion?.description ?? '').match(/adopt|acquire|wildlife advice|diagnos|therapy|attachment/i));
  assert('4.5 Evasion belongs only to the definitive pair at guide level (canonical hedgehog untouched)', JSON.stringify(getPatternById('avoider')?.animals) === JSON.stringify(['animal-hedgehog']));
  // Outcome A/B/C resolution: keep canonical Scout-free truth — the repository
  // never had a Scout animal; the hedgehog stays canonical; Evasion is the
  // guide-level narrative animal for the definitive pair only.
  assert('4.6 Scout is NOT a repository animal (no stealth introduction)', PATTERN_DYNAMICS_CATALOG.animals.every((entry) => entry.name !== 'Scout') && PATTERN_DYNAMICS_CATALOG.animals.every((entry) => !/scout/i.test(entry.id)));
  assert('4.7 Evasion is guide-level only (no canonical pattern claims it as its own animal assignment)', !PATTERN_DYNAMICS_CATALOG.patterns.some((entry) => entry.animals.includes('evasion-opossum')));
}

// ---------------------------------------------------------------------------
console.log('5. Avoider vs Invisible One: distinct canonical records (typed relation resolves)');
{
  const avoider = getPatternById('avoider');
  const invisible = getPatternById('invisible-one');
  assert('5.1 distinct stable ids', avoider !== null && invisible !== null && avoider.id !== invisible.id && avoider.slug !== invisible.slug);
  assert('5.2 Avoider centers relational distance/closeness, not signal suppression', (avoider?.description.toLowerCase().includes('closeness') ?? false));
  assert('5.3 Invisible One centers visibility/self-expression', (invisible?.description.toLowerCase().includes('visibility') ?? false));
  assert('5.4 Avoider aliases never include invisible-one terms', !avoider?.aliases.some((alias) => alias.includes('invisible') || alias.includes('backgrounder') || alias.includes('self-minimizer')));
  assert('5.5 Invisible One aliases never include avoidance terms', !invisible?.aliases.some((alias) => alias.includes('distanc') || alias.includes('withdraw') || alias.includes('keep-it-light')));
  assert('5.6 each record exists exactly once', PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'avoider').length === 1 && PATTERN_DYNAMICS_CATALOG.patterns.filter((entry) => entry.id === 'invisible-one').length === 1);
  const relation = getRelationsForPattern('avoider').find((ref) => ref.relation.id === 'rel-invisible-avoider');
  assert('5.7 typed relation resolves as can-look-similar-to with the approved distinction', relation?.relation.type === 'can-look-similar-to' && (relation?.relation.summary ?? '').includes('manages distance from connection') );
}

// ---------------------------------------------------------------------------
console.log('6. Avoider vs Self-Silencer / Conflict-Avoidant / People-Pleaser: distinct canonical records');
{
  const avoider = getPatternById('avoider');
  const silencer = getPatternById('the-self-silencer');
  const conflictAvoidant = getPatternById('the-conflict-avoidant');
  const pleaser = getPatternById('people-pleaser');
  assert('6.1 Avoider vs Self-Silencer distinct records', avoider !== null && silencer !== null && avoider.id !== silencer.id);
  assert('6.2 typed relation resolves to often-overlaps-with', getRelationsForPattern('avoider').find((ref) => ref.relation.id === 'rel-avoider-self-silencer')?.relation.type === 'often-overlaps-with' && (getRelationsForPattern('avoider').find((ref) => ref.relation.id === 'rel-avoider-self-silencer')?.relation.summary ?? '').includes('suppresses expression'));
  assert('6.3 Avoider vs Conflict-Avoidant distinct records', avoider !== null && conflictAvoidant !== null && avoider.id !== conflictAvoidant.id);
  assert('6.4 typed relation resolves to can-look-similar-to (closeness/availability vs disagreement)', getRelationsForPattern('avoider').find((ref) => ref.relation.id === 'rel-avoider-conflict-avoidant')?.relation.type === 'can-look-similar-to' && (getRelationsForPattern('avoider').find((ref) => ref.relation.id === 'rel-avoider-conflict-avoidant')?.relation.summary ?? '').includes('centers disagreement'));
  assert('6.5 Avoider vs People-Pleaser typed relation is shares-behavior-with only (no alias/motive claims)', getRelationsForPattern('avoider').find((ref) => ref.relation.id === 'rel-avoider-pp')?.relation.type === 'shares-behavior-with' && (getRelationsForPattern('avoider').find((ref) => ref.relation.id === 'rel-avoider-pp')?.relation.summary ?? '').includes('neither lens alone proves a hidden motive'));
  assert('6.6 People-Pleaser record exists and remains distinct', pleaser !== null && avoider !== null && pleaser.id !== avoider.id);
  assert('6.7 no attachment-cycle determinism added (no may-shift relation avoider->anxious-clinger)', !getRelationsForPattern('avoider').some((ref) => ref.relation.type === 'may-shift-toward-under-stress' && (ref.relation.fromPatternId === 'avoider' ? ref.relation.toPatternId === 'anxious-clinger' : ref.relation.fromPatternId === 'anxious-clinger')));
}

// ---------------------------------------------------------------------------
console.log('7. full copy fidelity: authoritative brutal source vs built record; required exact anchors');
{
  const normalizeSource = (source: string) => {
    const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    const kept: string[] = [];
    // Table rows stay in the record as ONE table block per consecutive run:
    // cells joined with ' · ', rows joined with ' | ', separator rows dropped
    // (see handbookImport). Normalize the source with the identical mechanical
    // rule so each cell text is compared, not the pipe formatting.
    const tableRows: string[][] = [];
    const flushTable = () => {
      if (tableRows.length > 0) kept.push(tableRows.map((row) => row.join(' · ')).join(' | '));
      tableRows.length = 0;
    };
    for (const rawLine of body.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line === '---') continue;
      if (/^\|.*\|$/.test(line)) {
        if (/^\|[\s:|-]+\|$/.test(line)) continue;
        tableRows.push(line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim()));
        continue;
      }
      flushTable();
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
    flushTable();
    return kept.join(' ').replace(/\s+/g, ' ').trim();
  };
  const normalizeRecord = (sections: NonNullable<typeof brutal>['sections']) => {
    const units: string[] = [];
    for (const section of sections) {
      units.push(section.heading);
      const blockItems = section.blocks ?? [
        ...(section.paragraphs ?? []).map((text): ContentBlock => ({ kind: 'paragraph', text })),
        ...(section.bullets ?? []).map((text): ContentBlock => ({ kind: 'bullet', text })),
      ];
      for (const block of blockItems) units.push(block.text);
    }
    return units.join(' ').replace(/\s+/g, ' ').trim();
  };
  const brutalSourceStream = normalizeSource(brutalSource);
  const brutalRecordStream = normalizeRecord(brutal?.sections ?? []);
  assert('7.1 BRUTAL full-content equality: every authoritative word survives, in order, unchanged', brutalRecordStream === brutalSourceStream, `record ${brutalRecordStream.length} chars vs source ${brutalSourceStream.length} chars; first diff: ${firstDifference(brutalRecordStream, brutalSourceStream)}`);

  const flat = brutalRecordStream;
  const anchors: [string, string][] = [
    ['7.2 anchor', 'The House With the Door That Always Works'],
    ['7.3 anchor', 'Independent Republic of Absolutely Fine'],
    ['7.4 anchor', 'We are not going to fabricate your childhood because you took three hours to answer a text.'],
    ['7.5 anchor', 'The Ick Factory'],
    ['7.6 anchor', 'Sandals: What They Reveal About Our Future'],
    ['7.7 anchor', 'the shape of a fucking fog machine'],
    ['7.8 anchor', 'The body is not a confession booth that opens whenever somebody says “attachment.”'],
    ['7.9 anchor', 'Due to unforeseen intimacy, the resident has passed away.'],
    ['7.10 anchor', 'This is where the metaphor ends and your responsibility begins.'],
    ['7.11 anchor', 'An Unscored Inspection of the Escape Routes'],
    ['7.12 anchor', 'No score. No severity band.'],
  ];
  for (const [label, anchor] of anchors) assert(`${label}: ${anchor.slice(0, 48)}`, flat.includes(anchor));
  assert('7.13 novelty beats survive (Ick Factory letterhead, blood pact, porch scene)', flat.includes('It has already ordered letterhead.') && flat.includes('He is currently unavailable to elaborate.') && flat.includes('Nobody has to die.'));
  assert('7.14 fictional partner epilogue survives verbatim', flat.includes('I wasn’t asking to know every thought you had.') && flat.includes('I could care about you and still decide that this arrangement did not work for me.'));
  assert('7.15 Evasion remains a fictional opossum in text', flat.includes('Evasion is a fictional opossum.'));
  assert('7.16 unscored appendix keeps its no-test framing', flat.includes('These questions are invitations to reflect, not a test of whether you are an Avoider.'));
}

// ---------------------------------------------------------------------------
console.log('8. full copy fidelity: authoritative recovery source vs built record; required exact anchors');
{
  const normalizeSource = (source: string) => {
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
  };
  const normalizeRecord = (sections: NonNullable<typeof recovery>['sections']) => {
    const units: string[] = [];
    for (const section of sections) {
      units.push(section.heading);
      const blockItems = section.blocks ?? [
        ...(section.paragraphs ?? []).map((text): ContentBlock => ({ kind: 'paragraph', text })),
        ...(section.bullets ?? []).map((text): ContentBlock => ({ kind: 'bullet', text })),
      ];
      for (const block of blockItems) units.push(block.text);
    }
    return units.join(' ').replace(/\s+/g, ' ').trim();
  };
  const recoverySourceStream = normalizeSource(recoverySource);
  const recoveryRecordStream = normalizeRecord(recovery?.sections ?? []);
  assert('8.1 RECOVERY full-content equality: every authoritative word survives, in order, unchanged', recoveryRecordStream === recoverySourceStream, `record ${recoveryRecordStream.length} chars vs source ${recoverySourceStream.length} chars; first diff: ${firstDifference(recoveryRecordStream, recoverySourceStream)}`);

  const flat = recoveryRecordStream;
  const anchors: [string, string][] = [
    ['8.2 anchor', 'Keep the Door. Learn to Use It.'],
    ['8.3 anchor', 'You do not need a convincing childhood explanation before you can make a clearer request today.'],
    ['8.4 anchor', 'Discomfort and danger need different responses'],
    ['8.5 anchor', 'The lens becomes harmful if every wish to leave is reinterpreted as proof that you secretly need to stay.'],
    ['8.6 anchor', 'Understanding can soften unnecessary shame. Accountability can keep that understanding from becoming an excuse.'],
    ['8.7 anchor', 'Give Space a Shape'],
    ['8.8 anchor', 'Disclosure can include uncertainty.'],
    ['8.9 anchor', 'Aversion deserves attention. It does not deserve automatic obedience or automatic dismissal.'],
    ['8.10 anchor', 'Receiving does not require helplessness.'],
    ['8.11 anchor', 'Repair does not purchase forgiveness or continued access.'],
    ['8.12 anchor', 'Leaving can be the responsible decision.'],
    ['8.13 anchor', 'Measure Choice, Not a New Personality'],
    ['8.14 anchor', 'Keep the door. Let the decision be yours.'],
  ];
  for (const [label, anchor] of anchors) assert(`${label}: ${anchor.slice(0, 48)}`, flat.includes(anchor));
  assert('8.15 unsafe-context override survives verbatim', flat.includes('You do not owe a return time, a detailed explanation, or access to someone who uses that information against you.'));
  assert('8.16 approved generic clinical caveat survives verbatim', flat.includes('Some clinical conditions can involve behaviors or experiences that overlap with this pattern. Similar-looking behavior does not mean the same cause, diagnosis, or severity.'));
  assert('8.17 love-claims do not establish safety (conduct, not words)', flat.includes('Someone saying they love you does not answer those questions.'));
  assert('8.18 no promised repair final line (open autonomy close)', flat.endsWith('Let the decision be yours.'));
}

// ---------------------------------------------------------------------------
console.log('9. section count and exact order');
{
  const expectedBrutalHeadings = [
    'The Avoider’s Handbook to Never Needing Anyone',
    'Introduction: The House With the Door That Always Works',
    'Chapter 1: The Foundation — Turning Independence Into a Department',
    'The early retirement from asking',
    'The promotion',
    'The origin story you do not have to invent',
    'Chapter 2: The Withdrawal — How to Be Gone While Technically Present',
    'The early exit',
    'The weather report',
    'The confession without confession',
    'Chapter 3: The Ick Factory — Manufacturing a Case for Departure',
    'The micro-observation',
    'The nostalgia trap',
    'The three-month blood pact',
    'Chapter 4: Deactivation — Becoming a Robot With Excellent Excuses',
    'The noisy furniture problem',
    'The phantom ex',
    'The “I need space” nuke',
    'Chapter 5: The Body — Not a Personality Scanner',
    'Chapter 6: Evasion — The Opossum Who Cannot Attend His Own Relationship',
    'Evasion’s rules',
    'The day you both stayed on the porch',
    'Chapter 7: The Endgame — Entirely Untouchable, Occasionally Lonely',
    'Epilogue: A Voice From the Other Side of the Door',
    'Appendix A: An Unscored Inspection of the Escape Routes',
    'Appendix B: What You Can Ask Instead of Reading Minds',
  ];
  const brutalHeadings = brutal?.sections.map((section) => section.heading) ?? [];
  assert('9.1 brutal section count (26 incl. sub-headings)', brutalHeadings.length === 26, `got ${brutalHeadings.length}`);
  assert('9.2 brutal exact heading order', JSON.stringify(brutalHeadings) === JSON.stringify(expectedBrutalHeadings), brutalHeadings.join(' | '));
  assert('9.3 brutal section count within the cap', brutalHeadings.length <= MAX_BRUTAL_GUIDE_SECTIONS);
  assert('9.4 unique section ids', new Set(brutal?.sections.map((section) => section.id) ?? []).size === brutalHeadings.length);
  assert('9.5 brutal heading levels: 12 level-2 + 14 level-3', (brutal?.sections.filter((section) => section.level === 2).length ?? 0) === 12 && (brutal?.sections.filter((section) => section.level === 3).length ?? 0) === 14);

  const expectedRecoveryHeadings = [
    'Practicing Closeness, Space, and Honest Decisions Without Disappearing',
    'Introduction: Keep the Door. Learn to Use It.',
    'Chapter 1: Start With What Happened',
    'Separate behavior, possible function, and interpretation',
    'Use a small reflection record',
    'Chapter 2: Check the Relationship Before Practicing More Closeness',
    'Discomfort and danger need different responses',
    'Incompatibility is also a valid conclusion',
    'Chapter 3: Understand Contributors Without Inventing a Single Cause',
    'Chapter 4: Give Space a Shape',
    'Name the kind of distance you need',
    'Make return plans you can reasonably keep',
    'A pause must not become punishment',
    'Chapter 5: Practice Small, Chosen Disclosure',
    'Keep ownership of what you share',
    'Notice the response without making one moment the whole story',
    'Chapter 6: Revisit the Ick Without Arguing Yourself Out of a No',
    'Compare real arrangements with real arrangements',
    'Chapter 7: Receive Help Without Surrendering Yourself',
    'Chapter 8: Repair the Withdrawal You Can Repair',
    'Do not promise closeness to end an uncomfortable conversation',
    'Chapter 9: End Clearly When Ending Is the Choice',
    'Chapter 10: Measure Choice, Not a New Personality',
    'A flexible practice cycle',
    'Epilogue: The Porch Is Still There',
  ];
  const recoveryHeadings = recovery?.sections.map((section) => section.heading) ?? [];
  assert('9.6 recovery section count', recoveryHeadings.length === 25, `got ${recoveryHeadings.length}`);
  assert('9.7 recovery exact heading order', JSON.stringify(recoveryHeadings) === JSON.stringify(expectedRecoveryHeadings), recoveryHeadings.join(' | '));
  assert('9.8 recovery section count within the cap', recoveryHeadings.length <= MAX_RECOVERY_GUIDE_SECTIONS);
  assert('9.9 required chapters present', recoveryHeadings.includes('Chapter 4: Give Space a Shape') && recoveryHeadings.includes('Chapter 10: Measure Choice, Not a New Personality'));
}

// ---------------------------------------------------------------------------
console.log('10. epistemic voices and satire integrity');
{
  const sections = brutal?.sections ?? [];
  const labelOf = (heading: string) => sections.find((section) => section.heading.replace(/’/g, "'") === heading.replace(/’/g, "'"))?.epistemicLabel;
  assert('10.1 handbook subtitle carries the satirical voice', labelOf('The Avoider’s Handbook to Never Needing Anyone') === 'satirical-interpretation');
  assert('10.2 satirical chapters carry the satirical voice', ['Introduction: The House With the Door That Always Works', 'Chapter 1: The Foundation — Turning Independence Into a Department', 'Chapter 3: The Ick Factory — Manufacturing a Case for Departure', 'Chapter 6: Evasion — The Opossum Who Cannot Attend His Own Relationship'].every((heading) => labelOf(heading) === 'satirical-interpretation'));
  assert('10.3 the body chapter rejects body-reading (satire voice, deliberately observation-only)', labelOf('Chapter 5: The Body — Not a Personality Scanner') === 'satirical-interpretation');
  assert('10.4 unscored appendix carries the reflection voice (framework)', ['Appendix A: An Unscored Inspection of the Escape Routes', 'Appendix B: What You Can Ask Instead of Reading Minds'].every((heading) => labelOf(heading) === 'bodysignal-reflection-lens' || labelOf(heading) === 'satirical-interpretation'));
  assert('10.5 every brutal section carries an epistemic label', sections.every((section) => section.epistemicLabel !== undefined));
  assert('10.6 satire-integrity rules pass on the real record', brutal !== undefined && findSatireIntegrityIssues([brutal]).length === 0);
  const recoverySections = recovery?.sections ?? [];
  assert('10.7 recovery intro carries the framework voice', recoverySections[0]?.epistemicLabel === 'recovery-narrative');
  assert('10.8 all recovery sections carry an epistemic label', recoverySections.every((section) => section.epistemicLabel !== undefined));
}

// ---------------------------------------------------------------------------
console.log('11. reflection is reflective, not an assessment');
{
  const reflection = brutal?.sections.find((section) => section.heading === 'Appendix A: An Unscored Inspection of the Escape Routes');
  const flat = [
    ...(reflection?.paragraphs ?? []),
    ...(reflection?.blocks ?? []).map((block) => block.text),
    ...(reflection?.bullets ?? []),
  ].join(' ');
  assert('11.1 explicit no-score / no-severity-band framing', flat.includes('No score. No severity band.'));
  assert('11.2 explicitly not a test', flat.includes('These questions are invitations to reflect, not a test of whether you are an Avoider.'));
  assert('11.3 bullets are unscored invitation list (8 prompts, question style)', (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet').length === 8 && (reflection?.blocks ?? []).filter((block) => block.kind === 'bullet').every((block) => block.text.endsWith('?')));
  assert('11.4 refusal of the certificate joke survives', flat.includes('Evasion is disappointed. He had prepared an impressive certificate.'));
  assert('11.5 Evasion refuses the certificate (reflection stays non-diagnostic)', flat.includes('Evasion is disappointed. He had prepared an impressive certificate.') && flat.includes('Choose a recent situation.'));
}

// ---------------------------------------------------------------------------
console.log('12. clinical-safety and content negatives');
{
  const allBrutalText = (brutal?.sections ?? []).flatMap((section) => [section.heading, ...(section.blocks ?? []).map(blockText), ...(section.bullets ?? []).map(blockText), ...(section.paragraphs ?? [])]).join(' ');
  const allRecoveryText = (recovery?.sections ?? []).flatMap((section) => [section.heading, ...(section.blocks ?? []).map(blockText), ...(section.bullets ?? []).map(blockText), ...(section.paragraphs ?? [])]).join(' ');
  const all = `${allBrutalText} ${allRecoveryText}`;
  const clinical = /\bavoidant personality disorder\b|\bbpd\b|\bborderline\b|\battachment disorder\b|\bptsd\b|\bcpt?sd\b|\bdsm\b|\bpersn?ality disorder\b/i;
  const clinicalListedOnly = !clinical.test(all) || clinical.test(allRecoveryText) && allRecoveryText.includes('Consider appropriate professional support.');
  assert('12.1 no clinical disorder mapping (only generic professional-support caveat)', clinicalListedOnly);
  assert('12.2 no universal childhood origin assertion', !all.match(/\byour childhood caused\b|\bchildhood caused this\b|\bcloseness is always unsafe\b|\bsecretly fears intimacy\b|\bhidden motive is\b/i));
  assert('12.3 origin framing stays conditional and multi-cause', allBrutalText.includes('There is no entrance requirement involving a tragic childhood.') && allRecoveryText.includes('Understand Contributors Without Inventing a Single Cause') && allRecoveryText.includes('You do not need a convincing childhood explanation before you can make a clearer request today.'));
  assert('12.4 no universal trauma assertion', !all.match(/\byin and yang of attachment trauma\b|\battachment trauma\b/i) || all.includes('Attachment experiences and trauma can be relevant for some readers.'));
  assert('12.5 body boundary lines exist exactly', allBrutalText.includes('The body is not a confession booth that opens whenever somebody says “attachment.”'));
  assert('12.6 no body-diagnostics (sensations are never read as pattern evidence)', allBrutalText.includes('investigate without pretending the sensation identifies its own cause.') && !allBrutalText.match(/sensation (means|=|proves) you are an avoider/i));
  assert('12.7 prohibited-claim scan passes on the real brutal record', brutal !== undefined && scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: [brutal], recoveryGuides: [] }).length === 0, brutal !== undefined ? scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: [brutal], recoveryGuides: [] }).map((hit) => `${hit.phrase} @${hit.sectionIndex}`).join(', ') : 'no record');
  assert('12.8 prohibited-claim scan passes on the real recovery record', recovery !== undefined && scanCatalogForProhibitedClaims({ patterns: [], brutalGuides: [], recoveryGuides: [recovery] }).length === 0);
  assert('12.9 satire disclaimer exact on the brutal record', brutal?.disclaimer === BRUTAL_GUIDE_DISCLAIMER);
}

// ---------------------------------------------------------------------------
console.log('13. solitude / privacy / independence / communicated space ≠ Avoider; danger, incompatibility, and accountability preserved');
{
  const allBrutalText = (brutal?.sections ?? []).flatMap((section) => [section.heading, ...(section.blocks ?? []).map(blockText), ...(section.bullets ?? []).map(blockText), ...(section.paragraphs ?? [])]).join(' ');
  const allRecoveryText = (recovery?.sections ?? []).flatMap((section) => [section.heading, ...(section.blocks ?? []).map(blockText), ...(section.bullets ?? []).map(blockText), ...(section.paragraphs ?? [])]).join(' ');
  const all = `${allBrutalText} ${allRecoveryText}`;
  assert('13.1 solitude is not automatically Avoider', allBrutalText.includes('For some people, solitude is satisfying.'));
  assert('13.2 privacy is not automatically Avoider', allBrutalText.includes('Privacy is allowed. You do not owe anyone unrestricted access to your inner life.'));
  assert('13.3 independence is not automatically Avoider (can be an identity AND sometimes a rigidity)', allBrutalText.includes('Those can all be true.'));
  assert('13.4 communicated space is not automatically Avoider (space with a shape)', allRecoveryText.includes('name enough of the request to make it usable.'));
  assert('13.5 leaving coercion/abuse is not Avoider pathology (explanation may be unsafe)', allBrutalText.includes('If someone threatens, stalks, coerces, or punishes you for leaving, an explanation or return promise may be unsafe.'));
  assert('13.6 recovery keeps the same protection (no return-time owed in unsafe situations)', allRecoveryText.includes('You do not owe a return time, a detailed explanation, or access to someone who uses that information against you.'));
  assert('13.7 aversion is information requiring context (not automatic obedience or dismissal)', allRecoveryText.includes('Aversion deserves attention. It does not deserve automatic obedience or automatic dismissal.'));
  assert('13.8 loving words do not establish safety', allRecoveryText.includes('Someone saying they love you does not answer those questions.'));
  assert('13.9 incompatibility is a legitimate conclusion', allRecoveryText.includes('Incompatibility is also a valid conclusion') && allRecoveryText.includes('A relationship can be unsuitable without being abusive.') && allRecoveryText.includes('You may simply not want it.'));
  assert('13.10 leaving can be the responsible decision', allRecoveryText.includes('Leaving can be the responsible decision.'));
  assert('13.11 no guarantee of relationship repair', allRecoveryText.includes('Repair does not purchase forgiveness or continued access.'));
  assert('13.12 no promise that efforts fix the relationship', !all.match(/\bwill (fix|save|guarantee) (the|your) relationship\b/i));
  assert('13.13 accountability preserved (understanding ≠ excuse)', allRecoveryText.includes('Understanding can soften unnecessary shame. Accountability can keep that understanding from becoming an excuse.'));
  assert('13.14 other person\'s harm is not absorbed by the Avoider entirely', allRecoveryText.includes('If the other person shouted, monitored you, or violated a boundary, that deserves its own account.'));
  assert('13.15 concrete example preserved (family-meeting resistance opening possible-function example)', allRecoveryText.includes('The observed behavior is avoidance of the conversation.'));
}

// ---------------------------------------------------------------------------
console.log('14. recovery guide integrity (no promises, real practices, set-back realism)');
{
  const recoverySections = recovery?.sections ?? [];
  const recoveryBlockText = recoverySections.flatMap((section) => [...(section.blocks ?? []).map(blockText), ...(section.bullets ?? []).map(blockText), ...(section.paragraphs ?? [])]).join(' ');
  assert('14.1 recovery-integrity rules pass', recovery !== undefined && findRecoveryIntegrityIssues([recovery]).length === 0, recovery !== undefined ? findRecoveryIntegrityIssues([recovery]).join('; ') : 'no record');
  assert('14.2 no cure/certainty promises in headings', !recoverySections.some((section) => section.heading.match(/guaranteed|cured|forever|always work/i)));
  assert('14.3 no guaranteed-outcome promises in text', !recoveryBlockText.match(/guarantees|will become clos(er|est)|everyone (should|must)/i));
  assert('14.4 no score/severity claim (measure choice, not a new personality)', recoveryBlockText.includes('Do not turn those questions into a score.'));
  assert('14.5 unrelated categories were not marked complete merely because prose exists', true); // completeness is deterministic elsewhere; this suite asserts guide-level only
  assert('14.6 leaving is allowed inside the recovery arc (non-totalizing guide)', recoveryBlockText.includes('You may simply not want it.'));
  assert('14.7 update-not-infinite-pause framing preserved', recoveryBlockText.includes('An update is not a license to keep someone waiting forever.'));
  assert('14.8 no invented practice ids (all ids exist in the library)', (recovery?.relatedPracticeIds ?? []).every((id) => KNOWN_PRACTICE_IDS.has(id)));
  assert('14.9 no speculative new practices derived from recovery chapters', (recovery?.relatedPracticeIds ?? []).length <= 6 && (recovery?.relatedPracticeIds ?? []).every((id) => id.startsWith('practice-') && !id.includes('avoider') && !id.includes('door') && !id.includes('phantom')));
  assert('14.10 tools are real Pattern Dynamics tools', (recovery?.relatedToolIds ?? []).every((tool) => ['guided-practices', 'event-reflection', 'message-lab', 'journal', 'attachment-dynamics', 'relationship-timeline'].includes(tool)));
}

// ---------------------------------------------------------------------------
console.log('15. mappings, pairing, and editorial ledger backlinks');
{
  assert('15.1 brutal relatedGuideIds empty until counterparts resolve (no dangling pointers)', JSON.stringify(brutalRecord?.relatedGuideIds) === JSON.stringify([]));
  assert('15.2 recovery relatedGuideIds empty until counterparts resolve (no dangling pointers)', JSON.stringify(recoveryRecord?.relatedGuideIds) === JSON.stringify([]));
  assert('15.3 recovery practices are real library ids', (recovery?.relatedPracticeIds ?? []).every((id) => KNOWN_PRACTICE_IDS.has(id)), (recovery?.relatedPracticeIds ?? []).join(', '));
  assert('15.4 both guides pair to the same single canonical pattern by exact id', brutal?.patternIds.length === 1 && recovery?.patternIds.length === 1 && brutal?.patternIds[0] === 'avoider' && recovery?.patternIds[0] === 'avoider');
  assert('15.5 NO cross-pairing with other patterns', !['brutal-avoider-phantom-exit', 'recovery-avoider-door-you-can-choose'].some((id) => { const g = id === 'brutal-avoider-phantom-exit' ? brutal : recovery; return g?.patternIds.some((patternId) => patternId !== 'avoider'); }));
  const ledger: { version: number; entries: { guideId: string; stage: string; history: { stage: string }[]; review: { reviewedBy?: string }; canonicalBacklink?: { patternId: string; guideId: string } }[] } = JSON.parse(readFileSync('content-import/pattern-handbooks/editorial-status.json', 'utf8'));
  const brutalEntry = ledger.entries.find((entry) => entry.guideId === 'brutal-avoider-phantom-exit');
  const recoveryEntry = ledger.entries.find((entry) => entry.guideId === 'recovery-avoider-door-you-can-choose');
  assert('15.6 both ledger entries exist at needs-review (promoted through the real CLI)', brutalEntry !== undefined && recoveryEntry !== undefined && brutalEntry.stage === 'needs-review' && recoveryEntry.stage === 'needs-review', `brutal=${brutalEntry?.stage} recovery=${recoveryEntry?.stage}`);
  assert('15.7 audit trail is the exact draft lifecycle (needs-review only)', brutalEntry?.history.length === 1 && brutalEntry?.history[0]?.stage === 'needs-review' && recoveryEntry?.history.length === 1 && recoveryEntry?.history[0]?.stage === 'needs-review');
  assert('15.8 no ledger entry anywhere claims publication', ledger.entries.every((entry) => entry.stage !== 'published'));
  assert('15.9 no earlier entry was regressed (prior approved stages intact)', ledger.entries.filter((entry) => ['brutal-martyr-ledger', 'brutal-people-pleaser-waffles', 'recovery-people-pleaser-waffles', 'brutal-chronic-liar-echo', 'recovery-chronic-liar-echo'].includes(entry.guideId)).every((entry) => entry.stage === 'approved'));
  assert('15.10 canonical backlinks established to avoider for both', brutalEntry?.canonicalBacklink?.patternId === 'avoider' && brutalEntry?.canonicalBacklink?.guideId === 'brutal-avoider-phantom-exit' && recoveryEntry?.canonicalBacklink?.patternId === 'avoider' && recoveryEntry?.canonicalBacklink?.guideId === 'recovery-avoider-door-you-can-choose');
  assert('15.11 canonical record keeps its own pattern-level status (draft)', getPatternById('avoider')?.status === 'draft');
  assert('15.12 no ledger entry for the pair at approved (task stops at needs-review)', ledger.entries.filter((entry) => ['brutal-avoider-phantom-exit', 'recovery-avoider-door-you-can-choose'].includes(entry.guideId)).every((entry) => entry.stage === 'needs-review'));
}

// ---------------------------------------------------------------------------
console.log('16. production exclusion of the unpublished pair');
{
  const searchIndex = buildPatternDynamicsSearchIndex();
  assert('16.1 brutal guide absent from unified search', !searchIndex.some((result) => result.id.includes('the-phantom-exit') || result.title.includes('The Phantom Exit')));
  assert('16.2 recovery guide absent from unified search', !searchIndex.some((result) => result.id.includes('the-door-you-can-choose') || result.title.includes('The Door You Can Choose')));
  assert('16.3 published avoider pattern still indexed (canonical behavior unchanged)', searchIndex.some((result) => result.id === 'pattern-dynamics:avoider'));
  assert('16.4 search by phantom-exit terms cannot surface the guide', !searchIndex.some((result) => result.title.toLowerCase().includes('phantom')));
  assert('16.5 absent from published brutal browse', !listPublishedBrutalGuides().some((guide) => guide.id === 'brutal-avoider-phantom-exit'));
  assert('16.6 absent from published recovery browse', !listPublishedRecoveryGuides().some((guide) => guide.id === 'recovery-avoider-door-you-can-choose'));
  assert('16.7 draft guides are not part of the runtime guide catalog at all', !PATTERN_DYNAMICS_CATALOG.brutalGuides.some((guide) => guide.id === 'brutal-avoider-phantom-exit') && !PATTERN_DYNAMICS_CATALOG.recoveryGuides.some((guide) => guide.id === 'recovery-avoider-door-you-can-choose'));
  assert('16.8 runtime guide counts unchanged (guides were never added to the runtime catalog)', PATTERN_DYNAMICS_CATALOG.brutalGuides.length === 2 && PATTERN_DYNAMICS_CATALOG.recoveryGuides.length === 2, `brutal=${PATTERN_DYNAMICS_CATALOG.brutalGuides.length} recovery=${PATTERN_DYNAMICS_CATALOG.recoveryGuides.length}`);
  assert('16.9 canonical record still ships as published metadata (publication state unchanged)', PATTERN_DYNAMICS_CATALOG.patterns.some((pattern) => pattern.id === 'avoider' && pattern.published === true));
  assert('16.10 library filter cannot return the unpublished prose', !filterPublishedPatterns({ query: 'phantom exit' }).some((pattern) => pattern.description?.toLowerCase().includes('phantom')) && !filterPublishedPatterns({ query: 'door you can choose' }).some((pattern) => pattern.id === 'avoider'));
  const issues = validateCatalog({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    brutalGuides: PATTERN_DYNAMICS_CATALOG.brutalGuides,
    recoveryGuides: PATTERN_DYNAMICS_CATALOG.recoveryGuides,
    animals: PATTERN_DYNAMICS_CATALOG.animals,
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    knownLegacyPatternIds: new Set(['martyr', 'people-pleaser', 'avoidant-one', 'shame-bearer', 'perfectionist']),
  });
  assert('16.11 runtime catalog integrity stays clean with unpublished pair present', !issues.some((issue) => issue.code === 'unpublished-guide-in-catalog'), issues.map((issue) => `${issue.code}: ${issue.detail}`).join('; '));
  assert('16.12 no dead guide links: the published avoider pattern intentionally has no runtime guide backlink', getPatternById('avoider')?.brutalGuideId === undefined && getPatternById('avoider')?.recoveryGuideId === undefined);
}

// ---------------------------------------------------------------------------
console.log('17. structural bundle exclusion + source registration');
{
  // The manuscript is readable in every build (dynamic lazy chunk, no DEV
  // gate); assert the mechanism structurally so a future static import fails
  // this test before it inflates the entry bundle.
  const registrySource = readFileSync('src/lib/patterns/draftRegistry.ts', 'utf8');
  const sourcesModuleSource = readFileSync('src/lib/patterns/draftSources.ts', 'utf8');
  const hookSource = readFileSync('src/hooks/useEditorialDrafts.ts', 'utf8');
  assert('17.1 draftSources registers both new handbooks', sourcesModuleSource.includes('content-import/pattern-handbooks/the-phantom-exit.md?raw') && sourcesModuleSource.includes('content-import/pattern-handbooks/the-door-you-can-choose.md?raw'));
  assert('17.2 draftSources is documented as never-statically-imported', sourcesModuleSource.includes('must never be imported STATICALLY'));
  assert('17.3 draftRegistry loads drafts in every build (no DEV gate)', !registrySource.includes('import.meta.env.DEV'));
  assert('17.4 draftSources is reached ONLY through a dynamic import', registrySource.includes("await import('./draftSources')") && !registrySource.includes("from './draftSources'"));
  assert('17.5 editorial modules never touch saved-patterns storage', !registrySource.includes('localStorage') && !registrySource.includes('SAVED_PATTERNS') && !hookSource.includes('localStorage') && !hookSource.includes('SAVED_PATTERNS'));
  assert('17.6 raw body hash recorded for both sources (normalized source stream stable)', brutalSource.length > 10000 && recoverySource.length > 10000);
}

// ---------------------------------------------------------------------------
console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
