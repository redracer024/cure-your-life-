// tests/attachment-shell-interaction.ts
//
// Interaction-shell contract tests for the Attachment Dynamics tools.
// Source invariants plus small behavioural checks:
//  1. Assessment restart returns to the Quick/Deep chooser (never forces Quick)
//     and never touches saved Journey records.
//  2. The optional recent-interaction step keeps Back and gates Review.
//  3. The Event shell covers create / resume / edit / delete branches safely.
//  4. Journey filters reset comparison state; version/scope mismatches withhold
//     the numeric comparison, never the stored data.
//  5. Pairings canonicalize participant order and never rank compatibility.

import { readFileSync } from 'node:fs';
import { ATTACHMENT_PAIRINGS, canonicalizeAttachmentPairing } from '../src/data/attachment/pairings';
import { getAttachmentAssessmentItems } from '../src/data/attachment/assessment';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else { failures++; console.error('  FAIL -', message); }
}
const read = (path: string) => readFileSync(path, 'utf8');

const assessmentShell = read('src/components/attachment/AttachmentAssessmentShell.tsx');
const eventShell = read('src/components/attachment/AttachmentEventShell.tsx');
const journeyShell = read('src/components/attachment/AttachmentJourneyShell.tsx');
const pairingsShell = read('src/components/attachment/AttachmentPairingsShell.tsx');

// 1. Restart returns to the mode chooser
{
  const restartLine = assessmentShell.split('\n').find((line) => line.includes('Start a new reflection')) ?? '';
  assert(restartLine.includes('clearCurrentResult()'), 'restart clears the current result first');
  assert(!restartLine.includes('setMode('), 'restart never forces a mode; the chooser is shown instead');
  assert(/{!result && !mode &&/.test(assessmentShell), 'the Quick/Deep chooser renders whenever there is no mode and no result');
  assert(assessmentShell.includes("'Quick reflection'") && assessmentShell.includes("'Deep reflection'"), 'both chooser options are offered');
  assert(/clearCurrentResult = \(\) => \{[\s\S]*?setMode\(null\)/.test(assessmentShell), 'clearCurrentResult returns to the chooser state (mode null)');
  assert(/clearCurrentResult = \(\) => \{[\s\S]*?setStepIndex\(-1\)/.test(assessmentShell), 'restart resets the step index');
  assert(/clearCurrentResult = \(\) => \{[\s\S]*?clearAttachmentResult\(owner\)/.test(assessmentShell), 'restart clears only the current result record');
  assert(!/clearAttachmentSnapshots/.test(assessmentShell), 'saved Journey snapshots are never cleared by the assessment shell');
  assert(/onClick=\{saveToJourney\}/.test(assessmentShell), 'snapshots are only written through the explicit Save result and snapshot action');
}

// 2. Recent-interaction step: Back stays, Review stays gated
{
  const recentChunk = assessmentShell.slice(assessmentShell.indexOf('Optional · One recent interaction'));
  assert(recentChunk.length > 0, 'the optional recent-interaction step exists');
  assert(recentChunk.includes('Math.max(0, index - 1)'), 'the recent-interaction step keeps a Back control');
  assert(recentChunk.includes('Review results'), 'the recent-interaction step offers Review results');
  assert(assessmentShell.includes('disabled={!requiredStepsComplete || !stateReady}'), 'Review stays disabled until required sections and context checks are complete');
  assert(/if \(!mode \|\| !requiredStepsComplete \|\| !stateReady\)/.test(assessmentShell), 'showResults re-checks completion even if a button is somehow reached');
  assert(assessmentShell.includes('It never changes dimensional scores.'), 'the recent-interaction step states it never changes scores');
  const recentItems = getAttachmentAssessmentItems('deep', true).filter((item) => item.band === 'recent-interaction');
  assert(recentItems.length > 0 && recentItems.every((item) => item.scored === false), 'recent-interaction prompts are unscored and never change dimensional scores');
}

// 3. Event shell: create / resume / edit / delete branches
{
  assert(/const startNew = \(\) => \{[\s\S]*?clearAttachmentEventDraft\(owner\)[\s\S]*?setDraft\(emptyEvent\(\)\);[\s\S]*?setStatus\(null\);\s*\};/.test(eventShell), 'New clears the old draft and starts a fresh reflection');
  assert(/const resume = \(event: AttachmentEventRecord\) => \{ setDraft\(\{ \.\.\.event \}\)/.test(eventShell), 'resume copies the saved record into the draft instead of mutating the stored one');
  assert(/setDraft\(\(current\) => \(\{ \.\.\.current, \[key\]: value \}\)\)/.test(eventShell), 'field edits are immutable draft updates');
  assert(/window\.confirm\('Delete this saved attachment event reflection\?'\)/.test(eventShell), 'delete asks for confirmation first');
  assert(/result === 'deleted' \|\| result === 'missing'/.test(eventShell), 'delete handles both deleted and already-missing records');
  assert(eventShell.includes('Resolve sign-in before saving locally.'), 'saving without a resolved owner is refused with a clear message');
  assert(eventShell.includes('Could not save this reflection'), 'save failures surface a status message instead of failing silently');
  assert(eventShell.includes('It does not change an attachment score.'), 'saving states that event reflections never change attachment scores');
}

// 4. Journey: filters reset comparison state; mismatches withhold comparison only
{
  assert(/setRelationship\(event\.target\.value[\s\S]{0,160}?setSelectedForCompare\(\[\]\)/.test(journeyShell), 'changing the relationship filter clears any pending comparison selection');
  assert(/setScope\(event\.target\.value[\s\S]{0,160}?setSelectedForCompare\(\[\]\)/.test(journeyShell), 'changing the scope filter clears any pending comparison selection');
  assert(journeyShell.includes('const pairCompatible = comparisonPair.length === 2 && matchingContext(comparisonPair[0], comparisonPair[1]);'), 'comparison compatibility is checked before any numeric delta is shown');
  assert(journeyShell.includes('a direct numeric comparison is withheld'), 'scope/target/version mismatches withhold the numeric comparison');
  assert(journeyShell.includes('They are shown, but a direct numeric comparison is withheld.'), 'mismatched snapshots stay visible instead of being hidden');
  assert(journeyShell.includes('areAttachmentSnapshotsComparable'), 'comparability is decided by the shared scoring helper, not ad hoc in the UI');
  assert(journeyShell.includes('not evidence of improvement, deterioration, or cause'), 'comparisons are labelled descriptive, never progress verdicts');
}

// 5. Pairings: canonical order, no ranking, no partner-result writes
{
  const forward = canonicalizeAttachmentPairing('higher-anxiety-lower-avoidance', 'lower-anxiety-higher-avoidance');
  const reverse = canonicalizeAttachmentPairing('lower-anxiety-higher-avoidance', 'higher-anxiety-lower-avoidance');
  assert(forward.id === reverse.id, 'the same region pair canonicalizes to one id regardless of participant order');
  assert(forward.participantAIsCanonicalA === true && reverse.participantAIsCanonicalA === false, 'canonicalization records which participant sits at canonical A');
  assert(ATTACHMENT_PAIRINGS.some((pairing) => pairing.id === forward.id), 'the canonical id resolves to a stored pairing profile');
  assert(pairingsShell.includes('canonicalizeAttachmentPairing('), 'the shell resolves pairings through the canonicalizer');
  assert(!/saveAttachmentResult|saveAttachmentSnapshot|saveCurrentSignal/.test(pairingsShell), 'Pairings never writes an estimated partner result into assessment storage');
  assert(pairingsShell.includes('They do not rank compatibility, predict relationship success'), 'the shell explicitly disclaims ranking and outcome prediction');
  assert(pairingsShell.includes('A participant is unknown.'), 'unknown participants gate the pairing view instead of inventing a region');
  assert(pairingsShell.includes('not an assessment of them'), 'manual estimates are labelled as estimates, never assessments');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
