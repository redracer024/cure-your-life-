/**
 * People-Pleaser vs Over-Responsible One — classic-library mapping audit.
 *
 * Root cause under test: tone-expansion Batch 1 initially treated the
 * classic-library record `over-responsible-one` as the People-Pleaser page and
 * wrote the approved People-Pleaser Witty/Brutal copy there. This suite proves
 * the corrected state:
 *
 *   - People-Pleaser exists as its own classic-library record (the expanded
 *     strategies/people-pleaser-classic.ts, same id), distinct from the
 *     Pattern Dynamics canonical `people-pleaser` seed record. The base
 *     strategies/people-pleaser.ts file is retained as documented history.
 *   - The Over-Responsible One is a DISTINCT pattern whose own Witty/Brutal
 *     copy was restored (pre-Batch-1 content, from repository truth).
 *   - The approved Batch-1 People-Pleaser anchors live ONLY in the
 *     People-Pleaser record.
 *   - Canonical centers differ; Martyr distinction remains intact.
 *   - Serious copy for ORO is untouched (pre-Batch-1 restore, byte-exact vs
 *     pre-task state).
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PATTERNS_DATA } from '../src/data/patterns';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

console.log('--- People-Pleaser vs Over-Responsible One mapping ---\n');

const peoplePleaser = PATTERNS_DATA.find((p) => p.id === 'people-pleaser' && p.name === 'The People-Pleaser');
const overResponsible = PATTERNS_DATA.find((p) => p.id === 'over-responsible-one');
const martyr = PATTERNS_DATA.find((p) => p.id === 'martyr');

// 1. both records exist and coexist
{
  assert(peoplePleaser !== undefined, 'a distinct classic-library People-Pleaser record exists (id people-pleaser, name The People-Pleaser)');
  assert(overResponsible !== undefined && overResponsible.name === 'The Over-Responsible One', 'the Over-Responsible One record exists with its own title');
  assert(peoplePleaser !== overResponsible, 'People-Pleaser and Over-Responsible One are separate records, not aliases');
  assert(PATTERNS_DATA.filter((p) => p.id === 'people-pleaser').length === 1, 'no duplicate classic-library people-pleaser ids');
}

// 2. canonical centers differ
{
  const oroText = JSON.stringify(overResponsible);
  assert(overResponsible.shortDescription.includes('responsibilities'), 'ORO center: excessive responsibility/ownership');
  assert(overResponsible.coreBelief.includes('responsible') || overResponsible.coreBelief.includes('fix it'), 'ORO core belief is about responsibility-for-others');
  assert(peoplePleaser.shortDescription.includes('approval') && peoplePleaser.shortDescription.includes('belonging'), 'PP center: approval/harmony/belonging');
  assert(peoplePleaser.coreBelief.includes('keep them happy'), 'PP core belief is the approval/harmony center');
  assert(!oroText.includes('keep them happy'), 'ORO record does not carry the PP core belief');
  const or = overResponsible as unknown as Record<string, unknown>;
  assert(!JSON.stringify(or.wittyProfile).includes('redesign my personality around your preferences'), 'ORO witty does not carry PP metaphor language');
}

// 3. Batch-1 anchors live ONLY in People-Pleaser
{
  const ppText = JSON.stringify(peoplePleaser);
  assert(ppText.includes('Human Customer Service, Open Twenty-Four Hours'), 'PP record contains the approved Witty metaphor');
  assert(ppText.includes('multinational intelligence operation'), 'PP record contains the approved Brutal anchor 1');
  assert(ppText.includes('hostage negotiation conducted entirely against yourself'), 'PP record contains the approved Brutal anchor 2');
  assert(!JSON.stringify(overResponsible).includes('Human Customer Service, Open Twenty-Four Hours'), 'ORO record does NOT contain the PP Witty metaphor');
  assert(!JSON.stringify(overResponsible).includes('multinational intelligence operation'), 'ORO record does NOT contain PP Brutal anchor 1');
  assert(!JSON.stringify(overResponsible).includes('hostage negotiation conducted entirely against yourself'), 'ORO record does NOT contain PP Brutal anchor 2');
}

// 4. restored ORO Witty/Brutal = pre-Batch-1 copy
{
  const oroSource = read('src/data/patterns/strategies/over-responsible-one.ts');
  assert(oroSource.includes("mainMetaphor: 'The Emotional Customer-Service Department'"), 'ORO Witty restored: The Emotional Customer-Service Department');
  assert(oroSource.includes('preparing store credit for an offense no one has identified'), 'ORO Witty restored: support-ticket analogy intact');
  assert(oroSource.includes('The goal is not innocence at all costs. It is accurate ownership'), 'ORO Brutal restored: accurate-ownership closing line');
  // the restored full file must byte-match the repo file once more (waive nothing):
  // obtain the pre-Batch-1 content from git (HEAD is the immediate pre-task state
  // for this file — the only diff was the Batch-1 tone-block overwrite, which we restored)
  const restore = execSync('git show HEAD:src/data/patterns/strategies/over-responsible-one.ts', { encoding: 'utf8', cwd: process.cwd() });
  assert(restore === oroSource, 'ORO source file restores byte-exact to pre-Batch-1 HEAD content');
}

// 5. Serious copy: ORO unchanged, PP is its own block
{
  const oroSource = read('src/data/patterns/strategies/over-responsible-one.ts');
  assert(oroSource.includes('The Over-Responsible One does not simply feel guilt. The pattern assigns ownership.'), 'ORO Serious unchanged (pre-Batch-1 text intact)');
  const ppSource = read('src/data/patterns/strategies/people-pleaser.ts');
  assert(ppSource.includes('The People-Pleaser does not simply accommodate. The pattern removes the self from the negotiation.'), 'PP Serious exists as its own ORO-distinct block');
  assert(!ppSource.includes('The Over-Responsible One does not simply feel guilt'), 'PP Serious does not reuse ORO prose');
}

// 6. Martyr distinction intact across all three records
{
  assert(martyr !== undefined, 'Martyr record present');
  assert(JSON.stringify(martyr).includes('over-giving') || martyr.shortDescription.includes('over-giving'), 'Martyr center: over-giving/sacrifice');
  assert(JSON.stringify(martyr.brutalProfile).includes('Chief Sacrifice Officer'), 'Martyr Batch-1 Brutal intact in martyr.ts');
  assert(JSON.stringify(martyr.wittyProfile).includes('The Emotional Accountant With an Unauthorized Ledger'), 'Martyr Batch-1 Witty intact in martyr.ts');
  const ppPairing = JSON.stringify(peoplePleaser.patternPairings);
  assert(ppPairing.includes('scorekeeping'), 'PP pairing notes the Martyr distinction (hidden expectations/scorekeeping)');
  assert(ppPairing.includes('They overlap; they are not aliases.'), 'PP pairing asserts the non-alias relationship with Martyr');
  const oroPairing = JSON.stringify(overResponsible.patternPairings);
  assert(oroPairing.includes('The Martyr sacrifices to preserve value, necessity, or moral standing'), 'ORO pairing keeps the Martyr distinction as authored');
}

// 7. registry wiring provenance (audit visible at the registry level)
{
  const registry = read('src/data/patterns/index.ts');
  // Complete-structure visibility: the registry ships the expanded
  // People-Pleaser Classic (same id, no duplicate) instead of the base
  // record — the base file stays on disk as documented history.
  assert(registry.includes("from './strategies/people-pleaser-classic'"), 'registry ships the expanded PP Classic record from its own file');
  assert(registry.includes("from './strategies/over-responsible-one'"), 'registry still imports ORO from its own file (no import redirection)');
  const ppSource = read('src/data/patterns/strategies/people-pleaser.ts');
  assert(ppSource.includes('AUDIT NOTE'), 'PP base file documents the Batch-1 mapping correction for future work');
}

// 8. pattern-index/count sanity: exactly one new record, nothing renamed
{
  const ids = PATTERNS_DATA.map((p) => p.id);
  assert(new Set(ids).size === ids.length, 'no duplicate pattern ids introduced in PATTERNS_DATA');
  assert(ids.includes('people-pleaser') && ids.includes('over-responsible-one'), 'both ids coexist');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
