/**
 * Shared pattern page — model contracts.
 *
 * Proves the ONE renderer is data-driven, not Chronic-Procrastinator-shaped:
 *   1. the pilot resolves four primary tabs and every section from data;
 *   2. a second, well-populated pattern resolves through the SAME function with
 *      no config entry (carry-over only);
 *   3. a sparse pattern resolves to an honest minimal page (no invented
 *      sections; every planned tab renders, empty ones naming what is missing);
 *   4. gates hold: verified-only cross-links, hidden empty panels, revised tone
 *      copy separated from the original.
 */

import { chronicProcrastinatorPattern } from '../src/data/patterns/strategies/chronic-procrastinator';
import { chronicInterrupterPattern } from '../src/data/patterns/strategies/chronic-interrupter';
import { stonewallerPattern } from '../src/data/patterns/strategies/stonewaller';
import { getPatternById } from '../src/lib/patterns/catalog';
import { buildSharedPageModel, hasSubstantiveBodyPanel } from '../src/lib/patterns/sharedPage';
import { getPatternPageConfig, isSharedPageConfigured, listConfiguredPatternIds } from '../src/data/patterns/pageConfig';
import { getRevisedTones, hasRevisedTones } from '../src/data/patterns/pageRevisions';
import { getBrutalGuideBySlug, getRecoveryGuideBySlug } from '../src/lib/patterns/catalog';
import { readFileSync } from 'node:fs';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) {
    passed++;
    return;
  }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

const cp = getPatternById('chronic-procrastinator')!;
const cpSatire = getBrutalGuideBySlug('tomorrow-has-an-excellent-business-plan');
const cpRecovery = getRecoveryGuideBySlug('name-the-next-action-do-that-part');

// Stand-ins for the DEV-gated draft handbooks: the model only cares about
// whether a guide resolves, and the published seed pair is what a production
// viewer sees.
const publishedSatire = { ...(cpSatire ?? { id: 'x', slug: 'x', title: 'T', patternIds: ['chronic-procrastinator'], sections: [], disclaimer: '', contentStatus: 'draft', provenance: 'bodysignal-satire', version: '1', published: true }) } as never;
const publishedRecovery = { ...(cpRecovery ?? { id: 'y', slug: 'y', title: 'R', patternIds: ['chronic-procrastinator'], coreTheme: 'c', sections: [], relatedPracticeIds: [], relatedToolIds: [], contentStatus: 'draft', provenance: 'bodysignal-recovery', version: '1', published: true }) } as never;

// ---------------------------------------------------------------------------
console.log('1. Chronic Procrastinator: four primary tabs + every section from data');
{
  const model = buildSharedPageModel({
    pattern: cp,
    classic: chronicProcrastinatorPattern,
    satire: publishedSatire,
    recovery: publishedRecovery,
    familyLabels: ['Flight / Escape / Avoidance', 'Self-regulation'],
    genreTitles: ['Escape & Regulation'],
  });
  assert('1.1 four primary tabs in order', model.tabs.join(',') === 'understand,satire,recovery,media', model.tabs.join(','));
  assert('1.2 hero line is the configured per-pattern line', model.heroLine === 'READY TO START. ANY DAY NOW.');
  assert('1.3 definition rendered once, from the canonical record', model.definition === cp.description);
  assert('1.4 context note sits near the top', Boolean(model.contextNote && /Not every delay is procrastination/.test(model.contextNote)));
  assert('1.5 overview carries core belief + protective strategy + signature', Boolean(model.overview.coreBelief && model.overview.protectiveStrategy && model.overview.emotionalSignature.length > 0));
  assert('1.6 strengths live in Overview', model.overview.strengths.length === chronicProcrastinatorPattern.strengths.length);
  assert('1.7 lookalikes live in Overview', model.overview.lookalikes.length === chronicProcrastinatorPattern.whatItIsNot!.length);
  assert('1.8 behavioral observations preserved', model.overview.behavioralObservations.length === (cp.observed?.looksLike?.length ?? 0) && model.overview.behavioralObservations.length > 0);
  assert('1.9 loop is a numbered list of 8', model.loopStages.length === 8);
  assert('1.9b CP first loop step renamed to Situation via the per-pattern override', model.loopStages[0].label === 'Situation' && model.loopStages[0].value.length > 0, model.loopStages[0].label);
  assert('1.9c CP remaining loop labels untouched', model.loopStages[1].label === 'Core Belief' && model.loopStages[2].label === 'Trigger');
  assert('1.10 triggers separated from developmental origins', model.triggers.length > 0 && model.developmentalOrigins.length > 0);
  assert('1.11 triggers are situational, origins are developmental', /First contact with the task/.test(model.triggers[0]) && /long practice|monuments|Environments|Imposed/i.test(model.developmentalOrigins[0]));
  assert('1.12 Common Forms replaces Sub-Patterns (4 forms)', model.forms.length === 4 && model.forms[0].name === 'The Researcher');
  assert('1.13 Common Forms label, never Sub-Patterns', model.sections.some((s) => s.title === 'Common Forms') && !model.sections.some((s) => s.title === 'Sub-Patterns'));
  assert('1.14 every relationship lens has example, impact, repair', model.lenses.length === 4 && model.lenses.every((l) => Boolean(l.example && l.impact && l.repair)), JSON.stringify(model.lenses.map((l) => [l.context, Boolean(l.example), Boolean(l.impact), Boolean(l.repair)])));
  assert('1.15 journal prompts de-quoted', model.journalPrompts.length === 7 && !model.journalPrompts[0].startsWith('"'));
  assert('1.16 pairings only where the catalog resolves', model.pairings.every((p) => getPatternById(p.id) !== null) && model.pairings.length > 0);
  assert('1.17 no self-pairing', model.pairings.every((p) => p.id !== cp.id));
  assert('1.18 empty body panel hidden', model.hiddenSections.includes('body') && !hasSubstantiveBodyPanel(chronicProcrastinatorPattern.bodyThemes));
  assert('1.19 generic clinical panel hidden, educational note kept', model.hiddenSections.includes('clinical') && Boolean(model.educationalNote));
  assert('1.20 Serious copy present (Classic verbatim by default)', model.tones.serious.length > 0);
}

// ---------------------------------------------------------------------------
console.log('2. Second, well-populated pattern: same renderer, minimal config entry');
{
  const ci = getPatternById('the-chronic-interrupter')!;
  assert('2.1 interrupter has a page config (hero + notes only)', isSharedPageConfigured('the-chronic-interrupter'));
  const ciConfig = getPatternPageConfig('the-chronic-interrupter');
  assert('2.1b config maps only chrome, not content', Boolean(ciConfig.heroLine && ciConfig.contextNote && ciConfig.educationalNote) && !ciConfig.triggers && !ciConfig.lensDetails);
  const model = buildSharedPageModel({ pattern: ci, classic: chronicInterrupterPattern, satire: null, recovery: null });
  assert('2.2 renders all four tabs even when no guide resolves (empty tabs name what is missing)', model.tabs.join(',') === 'understand,satire,recovery,media', model.tabs.join(','));
  assert('2.3 hero line comes from config', model.heroLine === 'FINISHING YOUR SENTENCE BEFORE YOU DO.');
  assert('2.4 overview resolves from the Classic record', Boolean(model.overview.coreBelief && model.overview.emotionalSignature.length > 0));
  assert('2.5 loop resolves automatically', model.loopStages.length === 8);
  assert('2.5b first loop step renamed to Situation for this pattern only', model.loopStages[0].label === 'Situation' && model.loopStages[0].value.length > 0, model.loopStages[0].label);
  assert('2.5c remaining loop labels untouched', model.loopStages[1].label === 'Core Belief' && model.loopStages[2].label === 'Trigger');
  assert('2.6 forms resolve automatically', model.forms.length > 0);
  assert('2.7 relationship lenses resolve automatically', model.lenses.length === 4 && model.lenses.every((l) => l.example === null));
  assert('2.8 pairings verified only', model.pairings.every((p) => getPatternById(p.id) !== null));
  assert('2.9 journal prompts resolve automatically', model.journalPrompts.length === 7);
  assert('2.10 origins fall back to the Classic contexts (no invented triggers)', model.developmentalOrigins.length === (chronicInterrupterPattern.whereItOftenStarts ?? []).length && model.triggers.length === 0);
}

// ---------------------------------------------------------------------------
console.log('3. Sparse pattern: honest minimal page, nothing invented');
{
  // The People-Pleaser is a seed record with a canonical description and no
  // classic entry / handbooks resolved here: the sparse case.
  const sparse = getPatternById('people-pleaser');
  assert('3.1 sparse pattern exists in the catalog', sparse !== null);
  const model = buildSharedPageModel({ pattern: sparse!, classic: null, satire: null, recovery: null });
  assert('3.2 no Classic => no understand sections invented', model.sections.length === 0, model.sections.map((s) => s.id).join(','));
  assert('3.3 all four tabs render even for the sparse page (definition exists)', model.tabs.join(',') === 'understand,satire,recovery,media', model.tabs.join(','));
  assert('3.4 hero + notes come from config even with no classic', model.heroLine === 'KEEP THEM HAPPY, STAY OKAY.' && Boolean(model.contextNote));
  assert('3.5 no tones, no strengths, no pairings', model.tones.serious.length === 0 && model.overview.strengths.length === 0 && model.pairings.length === 0);
  assert('3.6 body + clinical panels hidden when content is absent', model.hiddenSections.includes('body') && model.hiddenSections.includes('clinical'));
}

// ---------------------------------------------------------------------------
console.log('4. Config is data, keyed by canonical pattern id');
{
  assert('4.1 all three configured ids are listed', ['chronic-procrastinator', 'the-chronic-interrupter', 'people-pleaser'].every((id) => listConfiguredPatternIds().includes(id)), listConfiguredPatternIds().join(','));
  assert('4.2 unknown id yields an empty, valid config', Object.keys(getPatternPageConfig('no-such-pattern')).length === 0);
  assert('4.3 hero line lives in config, not the renderer', getPatternPageConfig('chronic-procrastinator').heroLine === 'READY TO START. ANY DAY NOW.');
  const shared = readFileSync('src/components/patterns/dynamics/SharedPatternPage.tsx', 'utf8');
  // Strip comments: the file's header explains it is not pattern-specific,
  // which would otherwise trip a naive needle check.
  const sharedCode = shared.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert('4.4 renderer has no pattern-specific copy', !/ANY DAY NOW|'chronic-procrastinator'|Ready to start/i.test(sharedCode));
}

// ---------------------------------------------------------------------------
console.log('5. Revised tone copy stays editorial-preview only');
{
  assert('5.1 CP has revised copy available for preview', hasRevisedTones('chronic-procrastinator'));
  const revised = getRevisedTones('chronic-procrastinator')!;
  assert('5.2 revised Serious exists and is not empty', (revised.serious?.length ?? 0) > 0);
  assert('5.3 revised copy is labelled as a preview', /Editorial preview/.test(revised.note ?? ''));
  assert('5.4 original Classic copy is untouched by the revision', chronicProcrastinatorPattern.seriousProfile.length > 0 && chronicProcrastinatorPattern.seriousProfile[0].includes('The to-do list is a work of literature'));
  assert('5.5 supplied serious draft present verbatim', (revised.serious ?? []).some((p) => p.startsWith('You sit down to do your taxes and get as far as the first screen.')));
  assert('5.6 supplied witty draft present verbatim', (revised.witty ?? []).some((p) => p.startsWith('The car still makes that noise.')) && (revised.witty ?? []).some((p) => p === 'Dennis can bring a sweater.'));
  assert('5.7 supplied brutal draft present verbatim', (revised.brutal ?? []).some((p) => p.startsWith('You said you\u2019d book the appointment.')) && (revised.brutal ?? []).some((p) => p === 'Yeah, because they fucking did it.'));
  assert('5.8 unrevised patterns return null', getRevisedTones('the-chronic-interrupter') === null && getRevisedTones('people-pleaser') === null);
}

// ---------------------------------------------------------------------------
console.log('6. Content map exists and covers the moved ideas');
{
  const map = readFileSync('docs/content-qa/pattern-page-content-map.md', 'utf8');
  for (const needle of ['Overview → Core belief', 'Common Forms', 'Origins & triggers', 'repair agreement', 'What this is not', 'Journal prompts']) {
    assert(`6.x map names ${needle}`, map.toLowerCase().includes(needle.toLowerCase()));
  }
  assert('6.y map written before the rewrite is stated', /before\**\s*rewriting Serious/i.test(map));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  errors.forEach((error) => console.error('  -', error));
  process.exit(1);
}
process.exit(0);
