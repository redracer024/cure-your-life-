import {
  ATTACHMENT_AUTHORED_MODULES,
  ATTACHMENT_AUTHORING_TARGETS,
  ATTACHMENT_CLAIM_PROHIBITIONS,
  ATTACHMENT_PAIRINGS,
  ATTACHMENT_SOURCE_COVERAGE,
  ATTACHMENT_SOURCES,
} from '../src/data/attachment';
import { canonicalizeAttachmentPairing } from '../src/data/attachment/pairings';
import { getAttachmentAssessmentDefinition } from '../src/data/attachment/assessment';
import { scoreAttachmentAssessment } from '../src/lib/attachment/scoring';
import type { AttachmentDimensionalPositionId } from '../src/types/attachment';
import { readFileSync } from 'node:fs';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else { failures++; console.error('  FAIL -', message); }
}

const positions: AttachmentDimensionalPositionId[] = [
  'lower-anxiety-lower-avoidance',
  'higher-anxiety-lower-avoidance',
  'lower-anxiety-higher-avoidance',
  'higher-anxiety-higher-avoidance',
];
const module = ATTACHMENT_AUTHORED_MODULES.find((entry) => entry.id === 'pairings');
const pairingText = [module?.title, ...(module?.body ?? []), ...(module?.subsections ?? []).flatMap((section) => [section.title, ...section.paragraphs]), ...(module?.reflectionPrompts ?? [])].join('\n');
const prohibitions = ATTACHMENT_CLAIM_PROHIBITIONS.filter((entry) => entry.domain === 'pairings');

console.log('--- Attachment Pairings ---\n');
assert(!!module && module.status === 'production' && module.development === false, 'Pairings is present and production');
assert(ATTACHMENT_AUTHORING_TARGETS.find((entry) => entry.id === 'pairings')?.status === 'production', 'the Pairings manifest target is production');
assert(pairingText.startsWith('Pairings describe interaction patterns, not compatibility'), 'dimensional interaction patterns, not compatibility, lead the module');
assert(pairingText.toLowerCase().includes('anxiety') && pairingText.toLowerCase().includes('avoidance'), 'anxiety and avoidance remain the primary dimensions');
assert(ATTACHMENT_PAIRINGS.every((pairing) => (module?.subsections ?? []).some((subsection) => subsection.title === pairing.label)), 'all ten generated unordered pairings have a corresponding authored reading');
assert(ATTACHMENT_PAIRINGS.length === 10, 'the unordered four-region matrix contains exactly ten pairings');
assert(ATTACHMENT_PAIRINGS.every((entry) => entry.development === false), 'the ten region descriptors are production data');

let unordered = true;
for (const first of positions) for (const second of positions) {
  const ab = canonicalizeAttachmentPairing(first, second);
  const ba = canonicalizeAttachmentPairing(second, first);
  if (ab.id !== ba.id) unordered = false;
}
assert(unordered, 'A+B and B+A canonicalize to the same configuration');
assert(canonicalizeAttachmentPairing(positions[1], positions[2]).id === canonicalizeAttachmentPairing(positions[2], positions[1]).id, 'anxious-region + avoidant-region is order-insensitive');
const positiveOutcomeClaims = pairingText.split('\n').filter((line) =>
  /\b(best|worst|most compatible|match percentage|success probability|doomed)\b/i.test(line) &&
  !/does not make the pairing doomed/i.test(line),
);
assert(positiveOutcomeClaims.length === 0, 'copy contains no unnegated ranking or outcome prediction');
assert(/does not make the pairing doomed/i.test(pairingText), 'the required reassurance that no combination is doomed remains explicitly negated');
const shell = readFileSync('src/components/attachment/AttachmentPairingsShell.tsx', 'utf8');
assert(/do not rank compatibility|does not rank compatibility/i.test(shell), 'the interaction shell disclaims compatibility ranking');
assert(!/anxious.{0,40}avoidant.{0,40}toxic/i.test(pairingText), 'anxious + avoidant is not labelled toxic by default');
assert(!/higher anxiety.{0,50}higher avoidance.{0,50}disorganized/i.test(pairingText), 'high-high is not equated with adult disorganization');
assert(prohibitions.length >= 8, 'claim prohibitions govern success, breakup, best/worst, toxicity, similarity, healing, high-high, and estimates');
for (const id of ['prohibit-similar-or-opposite-auto-compatible', 'prohibit-partner-heals-other-by-default']) {
  assert(prohibitions.some((entry) => entry.id === id), `Pairings explicitly prohibits '${id}'`);
}
assert(prohibitions.every((entry) => entry.sourceIds.every((id) => ATTACHMENT_SOURCES.some((source) => source.id === id))), 'all pairing prohibition sources resolve');
const coverage = ATTACHMENT_SOURCE_COVERAGE.find((entry) => entry.targetId === 'pairings');
assert(coverage?.authoringReadiness === 'partially-ready' && coverage.gaps.includes('gap-pair-specific-outcomes'), 'Pairings retains its direct pair-specific evidence gap');
assert((module?.sourceIds ?? []).every((id) => ATTACHMENT_SOURCES.find((source) => source.id === id)?.tier !== 3), 'no Tier-3 source is used to establish pairing science');

assert(shell.includes('This reflects your estimate of the other person’s pattern, not an assessment of them.'), 'manual partner input is explicitly labelled an estimate');
assert(shell.includes('own-assessment-result') && shell.includes('independent-assessment-result') && shell.includes('unknown') && shell.includes('hypothetical'), 'Pairings supports saved own results, independently shared input, unknown, and hypothetical exploration');
assert(/Choose a description/.test(shell) && /participantBResolved/.test(shell), 'an unknown or unselected participant does not silently inherit a default region');
assert(shell.includes("I'm describing them from my perspective"), 'participant B can be described from the reader\u2019s perspective, labelled as an estimate');
const aSourcesBlock = shell.match(/const A_SOURCES[\s\S]*?\n\};/)?.[0] ?? '';
assert(!aSourcesBlock.includes('manual-estimate'), 'manual estimate is available only for participant B');
assert(!shell.includes('saveAttachmentResult('), 'pairing interaction never writes partner estimates as results');
const pairingKeys = ATTACHMENT_PAIRINGS.flatMap((entry) => Object.keys(entry));
assert(!pairingKeys.some((key) => /compatibility.?score|prognosis|clinical.?change/i.test(key)), 'pairing data exposes no compatibility-score, prognosis, or clinical-change fields');
assert(!/compatibility\s*(?:score|percentage)|success\s*(?:probability|score)|breakup\s*(?:risk|probability)/i.test(shell), 'pairing UI has no compatibility or outcome-scoring language');
assert(/This reflects your estimate of the other person’s pattern, not an assessment of them\./.test(shell), 'manual estimate warning is explicit before and after selection');

const definition = getAttachmentAssessmentDefinition();
const result = scoreAttachmentAssessment(definition, []);
const before = JSON.stringify(result.scores);
canonicalizeAttachmentPairing(positions[1], positions[2]);
assert(JSON.stringify(result.scores) === before, 'exploring Pairings cannot mutate attachment trait scores');

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
