// Connected exploration integrity — BodySignal Connected Exploration (Part LI).
//
// Run: npx tsx tests/connected-exploration-integrity.ts
//
// Pins the structural promises the connected layer makes:
//   question ids unique · versions present · source refs valid · draft
//   questions excluded from production · journal source refs valid ·
//   connection target ids resolve · the AI cannot return unknown ids · a body
//   observation cannot express causation · origin back resolves · one active
//   symptom lens · the sticky selector is a real tablist · pattern guide mode
//   is preserved · Field Notes use the shared journal store.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { listReflectionQuestions, getQuestionsForSource } from '../src/lib/questions/registry';
import { QUESTION_SOURCE_TYPES, QUESTION_RESPONSE_TYPES } from '../src/lib/questions/types';
import { PATTERN_DYNAMICS_CATALOG, getPatternBySlug } from '../src/lib/patterns/catalog';
import { resolveConnectionTarget } from '../src/lib/connections/registry';
import { resolveSymptomByName } from '../src/lib/connections/pageConnections';
import {
  EXPLORATION_DOOR_TYPES,
  clearExplorationTrail,
  getCurrentDoor,
  getReturnDoor,
  getTrail,
  noteLeavingCurrentDoor,
  registerCurrentDoor,
  resetExplorationOriginForTests,
  returnToDoor,
} from '../src/lib/navigation/explorationOrigin';
import { getInitialSymptomLens, getSymptomLenses, SYMPTOM_LENS_IDS } from '../src/lib/ailments/symptomLenses';
import { getEnrichedAilment } from '../src/lib/ailments/enrichment';
import type { Ailment } from '../src/types';
import AILMENT_CORE from '../src/data/ailments-core.json';

let passed = 0;
let failed = 0;
function assert(label: string, condition: boolean) {
  if (condition) {
    passed++;
    console.log(`  ok - ${label}`);
  } else {
    failed++;
    console.error(`  FAIL - ${label}`);
  }
}

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

console.log('--- Connected Exploration Integrity ---\n');

// 1. Question identity + lifecycle.
{
  const all = listReflectionQuestions({ includeUnpublished: true });
  const publicList = listReflectionQuestions();
  const ids = all.map((q) => q.id);
  assert('question ids are unique', new Set(ids).size === ids.length);
  assert('every question carries a v-prefixed version', all.every((q) => /^v\d+$/.test(q.version)));
  assert('production accessor exposes only published/approved questions', publicList.every((q) => q.status === 'published' || q.status === 'approved'));
  assert('every response type is a journal response type', all.every((q) => (QUESTION_RESPONSE_TYPES as readonly string[]).includes(q.responseType)));
  assert('every source type is a known source type', all.every((q) => (QUESTION_SOURCE_TYPES as readonly string[]).includes(q.sourceType)));
}

// 2. Source references resolve against the real registries.
{
  const patternQuestions = getQuestionsForSource('pattern', 'people-pleaser');
  assert('people-pleaser carries runtime questions', patternQuestions.length >= 1);
  const unresolved = listReflectionQuestions({ includeUnpublished: true })
    .filter((q) => q.sourceType === 'pattern')
    .filter((q) => getPatternBySlug(q.sourceId) === null);
  assert(`every pattern question sourceId resolves to a real pattern (${unresolved.map((q) => q.sourceId).join(', ') || 'none'})`, unresolved.length === 0);
  const shared = listReflectionQuestions({ includeUnpublished: true }).filter((q) => q.sourceType === 'shared');
  assert('shared questions resolve against themselves, not a content registry', shared.length >= 1 && shared.every((q) => q.sourceId.length > 0));
}

// 3. Journal source refs: the question layer and the journal model agree.
{
  const journalTypes = ['symptom', 'pattern', 'attachment', 'relationship-dynamic', 'safety-construct', 'assessment', 'practice', 'script', 'tool', 'journal', 'search', 'daily-prompt'];
  const sourceTypes = read('src/types/journal.ts');
  assert('every journal source type is declared in the model', journalTypes.every((type) => sourceTypes.includes(`'${type}'`)));
  const sourceRefFile = read('src/types/journal.ts');
  assert('the question layer imports the journal response type (no drift)', read('src/lib/questions/types.ts').includes('JournalResponseType'));
  assert('sourceRefFile sanity', sourceRefFile.length > 0);
}

// 4. Connection targets resolve against real ids — and unknown ids never do.
{
  const symptom = (AILMENT_CORE as { id: string; name: string }[])[0];
  const pattern = PATTERN_DYNAMICS_CATALOG.patterns[0];
  assert('a real symptom id resolves with its title', resolveConnectionTarget('symptom', symptom.id).ok === true);
  assert('an unknown symptom id does NOT resolve', resolveConnectionTarget('symptom', 'definitely-not-a-symptom').ok === false);
  assert('a real pattern id resolves', resolveConnectionTarget('pattern', pattern.id).ok === true);
  assert('an unknown pattern id does NOT resolve', resolveConnectionTarget('pattern', 'not-a-pattern').ok === false);
  assert('an unknown target type does NOT resolve', resolveConnectionTarget('nonsense' as never, 'x').ok === false);
  // Unpublished content classes must resolve NOTHING (registry is empty).
  assert('an unpublished relationship dynamic resolves nothing', resolveConnectionTarget('relationship-dynamic', 'pursuer-distancer').ok === false);
  assert('an unpublished safety construct resolves nothing', resolveConnectionTarget('safety-context', 'trauma-bond').ok === false);
}

// 5. The AI cannot render an unresolvable chip (surfaced via page connections).
{
  assert('an exact symptom name resolves to a page', resolveSymptomByName('Tension Headaches')?.id === 'tension-headaches');
  assert('a case-insensitive exact match resolves', resolveSymptomByName('  tension headaches ')?.id === 'tension-headaches');
  assert('a fuzzy/nearby label does NOT resolve (never guessed)', resolveSymptomByName('Tension headaches and jaw clenching') === null);
  assert('an empty label does NOT resolve', resolveSymptomByName('') === null);
}

// 6. A body observation cannot express causation (Part V).
{
  const journalTypes = read('src/types/journal.ts');
  const bodyBlock = journalTypes.slice(journalTypes.indexOf('export interface BodySignalObservation'), journalTypes.indexOf('export interface JournalConnectionSnapshot'));
  for (const forbidden of ['causedBy', 'because', 'derivedFromPattern', 'causeId', 'diagnosis', 'attributedTo']) {
    assert(`BodySignalObservation has no "${forbidden}" field`, !new RegExp(`\\b${forbidden}\\b`).test(bodyBlock));
  }
  const model = read('src/lib/journal/observationModel.ts');
  assert('the observation model never assigns a causal field on a body signal', !/causedBy|derivedFromPattern/.test(model));
  assert('the model documents the observation-only invariant', /never a causal claim/i.test(model));
}

// 7. Origin back resolves — and the trail stays shallow.
{
  resetExplorationOriginForTests();
  registerCurrentDoor({ type: 'symptom', id: 'irritable-bowel', label: 'Irritable Bowel (IBS)' });
  noteLeavingCurrentDoor();
  registerCurrentDoor({ type: 'pattern', id: 'martyr', label: 'Martyr' });
  const back = getReturnDoor();
  assert('the trail remembers the door we came from', back?.type === 'symptom' && back?.id === 'irritable-bowel');
  assert('the back label is the door title', back?.label === 'Irritable Bowel (IBS)');
  const returned = returnToDoor();
  assert('returning pops exactly one hop', returned?.id === 'irritable-bowel');
  assert('the trail is empty after the hop', getReturnDoor() === null);
  assert('the returned door becomes the current subject', getCurrentDoor()?.id === 'irritable-bowel');

  clearExplorationTrail();
  assert('a new entry leaves no trail', getReturnDoor() === null && getCurrentDoor() === null);

  for (let i = 0; i < 20; i++) {
    registerCurrentDoor({ type: 'pattern', id: `p-${i}`, label: `P ${i}` });
    noteLeavingCurrentDoor();
  }
  assert('the trail is capped (never a giant breadcrumb)', getTrail().length <= 8);
  resetExplorationOriginForTests();
}

// 8. Every door type has a route.
{
  const nav = read('src/lib/navigation/doorNavigation.ts');
  for (const type of EXPLORATION_DOOR_TYPES) {
    assert(`door type "${type}" has a navigation route`, nav.includes(`'${type}'`));
  }
  assert('opening a door records the origin by default', /noteLeavingCurrentDoor\(\);/.test(nav));
  assert('a same-page anchor can opt out of origin recording', /recordOrigin !== false/.test(nav));
}

// 9. One active symptom lens (Part XX).
{
  const record = (AILMENT_CORE as { id: string }[]).find((a) => a.id === 'tension-headaches')!;
  const enriched = getEnrichedAilment(record as unknown as Ailment);
  const lenses = getSymptomLenses(enriched);
  assert('lenses come from the runtime registry only', lenses.every((lens) => (SYMPTOM_LENS_IDS as readonly string[]).includes(lens.id)));
  const initial = getInitialSymptomLens(lenses);
  assert('exactly one initial lens is chosen', typeof initial === 'string' && lenses.filter((lens) => lens.id === initial).length === 1);
  assert('clinical leads when it exists (Part XXI)', initial === 'clinical');
  assert('clinical and interpretive lenses are distinguished', lenses.some((lens) => lens.kind === 'clinical') && lenses.every((lens) => lens.kind === 'clinical' || lens.kind === 'interpretive'));
  const empty = getSymptomLenses({});
  assert('a record with no content offers no lenses', empty.length === 0 && getInitialSymptomLens(empty) === null);

  const page = read('src/components/ailments/AilmentAccordionItem.tsx');
  assert('the symptom page renders one lens body per branch', /activeLens\.id === 'clinical' && <ClinicalToneCard/.test(page));
  assert('the symptom page no longer stacks the comparison panel', !/<AilmentTonePanel/.test(page));
  assert('red flags are rendered outside the lens/tools sections', /Seek care promptly if you notice/.test(page));
}

// 10. Sticky lens selector state (Parts XXII–XXIII, LVII).
{
  const selector = read('src/components/common/StickyLensSelector.tsx');
  assert('the selector is sticky', /sticky top-0/.test(selector));
  assert('the selector is a tablist', /role="tablist"/.test(selector));
  assert('each lens exposes its selected state', /aria-selected=\{selected\}/.test(selector));
  assert('roving tabindex keeps keyboard focus on the active lens', /tabIndex=\{selected \? 0 : -1\}/.test(selector));
  assert('the chip row scrolls horizontally instead of stacking', /overflow-x-auto/.test(selector));
  assert('mobile safe-area padding is respected', /safe-area-inset-top/.test(selector));
  assert('the selector renders nothing with no lenses', /if \(lenses\.length === 0\) return null;/.test(selector));
}

// 11. Pattern guide mode is preserved (Part XXV).
//  // The two-position [ Satire | Recovery ] switch now lives ONLY where the two
// manuscripts are being read (the same request that produced the guide-mode
// audit): on the pattern page it sat above the Brutal/Recovery tabs and
// duplicated their choice, so the tabs are the way in and the readers own the
// switch. The reading surface itself is unchanged, so this asserts all three.
{
  const detail = read('src/components/patterns/dynamics/PatternDynamicsDetail.tsx');
  const brutalReader = read('src/components/patterns/dynamics/BrutalGuideReader.tsx');
  const recoveryReader = read('src/components/patterns/dynamics/RecoveryGuideReader.tsx');
  assert('the handbook readers keep the guide-mode switch', /GuideModeToggle/.test(brutalReader) && /GuideModeToggle/.test(recoveryReader));
  assert('the pattern page does not repeat the mode switch above its guide tabs', !/GuideModeToggle/.test(detail));
  assert('the pattern page keeps the satire handbook tab', /activeTab === 'satire'/.test(detail));
  assert('the pattern page keeps the recovery guide tab', /activeTab === 'recovery'/.test(detail));
  assert('the pattern page keeps the blunt-profile brutal tab', /activeTab === 'brutal'/.test(detail));
  assert('switching a guide tab still sets the global mode', /setGuideMode\('brutal', true\)/.test(detail) && /setGuideMode\('recovery', true\)/.test(detail));
  assert('the pattern page carries the shared origin back affordance', /OriginBackButton/.test(detail));
}

// 12. Field Notes share the journal observation store (Part XXXVIII).
{
  const fieldNotes = read('src/lib/guideMode/fieldNotesStorage.ts');
  assert('field notes write through the journal observation model', /saveFreeformObservation/.test(fieldNotes));
  assert('field notes read from the shared journal store', /loadJournalEntries/.test(fieldNotes));
  assert('the retired parallel key is no longer written', !/target\.setItem\(key, JSON\.stringify\(\{ schemaVersion: FIELD_NOTE_SCHEMA_VERSION/.test(fieldNotes));
  assert('the legacy key survives only as a read-only migration source', /readLegacyNotes/.test(fieldNotes));
}

console.log(failed === 0 ? `\nALL PASSED (${passed})` : `\n${failed} FAILURE(S)`);
process.exit(failed === 0 ? 0 : 1);
