/**
 * Attachment Dynamics — Reflection / Change cluster content.
 *
 * The Batch 5 modules teach security as a capacity, how it can grow, a
 * structured reflection on one event, journaling across time, and separated
 * (non-scientific) perspectives. This suite guards that intent in the authored
 * copy and in the governance around it, plus the renderer rule that production
 * content no longer sits above a redundant generic "Section scaffold" panel.
 *
 *  SECURE FUNCTIONING (secure-functioning)
 *   1. all nine security capacities are represented
 *   2. security is flexibility, not perfection
 *   3. reassurance is not prohibited
 *   4. space is not prohibited
 *   5. receiving care stays distinct from asking
 *   6. return / re-engagement is explicit
 *   7. the security composites stay BodySignal-created, not validated subscales
 *  CHANGE (toward-greater-security)
 *   8. attachment can change without deterministic claims
 *   9. repeated new experience is the change mechanism, without guaranteed outcome
 *  10. greater security does not mean tolerating harmful behaviour
 *  11. progress is not framed as linear
 *  EVENT REFLECTION (attachment-event-reflection)
 *  12. the observable event is separated from interpretation
 *  13. a body cue is not treated as an attachment biomarker
 *  14. strategy is separated from trigger
 *  15. the partner's response is included
 *  16. attachment vs context is explicitly examined
 *  17. the reflection ends with a flexible next-step prompt
 *  18. event reflection alters no trait score
 *  JOURNAL (journal-reflection)
 *  19. journaling tracks events rather than style labels
 *  20. relationship-specific differences are preserved
 *  21. context/state is included
 *  22. exceptions are explicitly tracked
 *  23. no claim that journaling itself is validated treatment
 *  24. progress is not reduced to attachment-score movement
 *  PERSPECTIVES (perspectives)
 *  25-32. Buddhist/Stoic/chakra/symbolic/mythic separation, polyvagal separation,
 *         separateFromScience metadata, and reality over symbolic framing
 *  RENDERER
 *  33-37. authored sections show no generic scaffold; shells stay in place
 *  GOVERNANCE
 *  38-43. sources resolve, tiers hold, readiness is not promoted, all 24
 *         participate in copy integrity, the final three authored targets stay
 *         development, prior copy is intact
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ATTACHMENT_AUTHORED_MODULES,
  ATTACHMENT_AUTHORING_TARGETS,
  ATTACHMENT_PERSPECTIVE_FRAMES,
  ATTACHMENT_REFLECTION_SEQUENCE,
  ATTACHMENT_SECURITY_CAPACITIES,
  ATTACHMENT_SECURITY_COMPOSITES,
  ATTACHMENT_SECTIONS,
  ATTACHMENT_SOURCES,
  getAttachmentAuthoredModulesForSection,
  getAttachmentSourceCoverage,
} from '../src/data/attachment';
import { computeAttachmentCopyIntegrity } from '../src/lib/attachment/authoredCopyIntegrity';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const moduleById = new Map(ATTACHMENT_AUTHORED_MODULES.map((module) => [module.id, module]));
const targetById = new Map(ATTACHMENT_AUTHORING_TARGETS.map((target) => [target.id, target]));
const sourceById = new Map(ATTACHMENT_SOURCES.map((source) => [source.id, source]));

const SECURITY = 'secure-functioning';
const CHANGE = 'toward-greater-security';
const EVENT = 'attachment-event-reflection';
const JOURNAL = 'journal-reflection';
const PERSPECTIVES = 'perspectives';
const PAIRINGS = 'pairings';
const CLUSTER = [SECURITY, CHANGE, EVENT, JOURNAL, PERSPECTIVES];

/** All user-facing copy in a module, as one searchable string. */
const moduleText = (id: string): string => {
  const module = moduleById.get(id);
  if (!module) return '';
  return [
    module.title,
    ...(module.body ?? []),
    ...(module.subsections ?? []).flatMap((subsection) => [subsection.title, ...subsection.paragraphs]),
    ...(module.reflectionPrompts ?? []),
  ].join('\n');
};

console.log('--- Attachment Dynamics Reflection / Change Content ---\n');

// 0. The cluster exists, in order
{
  assert(JSON.stringify([...ATTACHMENT_REFLECTION_SEQUENCE]) === JSON.stringify(CLUSTER), 'the Reflection / Change cluster is declared in order');
  assert(CLUSTER.every((id) => moduleById.has(id)), 'all five cluster modules exist');
  const live = ATTACHMENT_SECTIONS.flatMap((section) => getAttachmentAuthoredModulesForSection(section.id).map((module) => module.id));
  const positions = CLUSTER.map((id) => live.indexOf(id));
  assert(
    positions.every((position) => position >= 0) && positions.every((position, index) => index === 0 || positions[index - 1] <= position),
    'the cluster renders in live Secure → Change → Event → Journal → Perspectives order',
  );
  const group = ATTACHMENT_SECTIONS.filter((section) => [SECURITY, 'toward-security', EVENT, JOURNAL, PERSPECTIVES].includes(section.id)).every((section) => section.group === 'reflection');
  assert(group, 'the reflection sections are grouped under Reflection');
}

// 1. All nine security capacities are represented
{
  const text = moduleText(SECURITY);
  const coverage: Record<string, string> = {
    'direct-support-seeking': 'Security includes asking for support',
    'receiving-care': 'Security includes receiving care',
    'responsive-support': 'Security includes responsive support',
    'tolerating-ordinary-separateness': 'Security includes ordinary separateness',
    'autonomy-with-connection': 'Closeness and independence are not opposites.',
    'communicated-space': 'Security includes communicated space',
    're-engagement': 'Security includes returning',
    repair: 'Security includes repair',
    'flexible-reassurance': 'Security includes flexible reassurance',
  };
  const missing = Object.entries(coverage).filter(([, phrase]) => !text.includes(phrase)).map(([id]) => id);
  assert(missing.length === 0, `all nine security capacities are represented (${missing.join(', ') || 'none'} missing)`);
  const capacityIds = new Set(ATTACHMENT_SECURITY_CAPACITIES.map((capacity) => capacity.id));
  assert(Object.keys(coverage).every((id) => capacityIds.has(id as never)), 'every mapped capacity id is a real security capacity');
  assert(ATTACHMENT_SECURITY_CAPACITIES.length === 9, 'the security-capacity registry still holds nine capacities');
}

// 2 & 3 & 4. Security is flexibility; reassurance and space are not prohibited
{
  const text = moduleText(SECURITY);
  assert(text.includes('Security is better understood as flexibility.'), 'security is framed as flexibility');
  assert(text.includes('The difference is not emotional invulnerability.'), 'security is not emotional invulnerability');
  assert(text.includes('The goal is not to eliminate it.'), 'reassurance is explicitly not forbidden');
  assert(text.includes('taking space may protect the relationship better than forcing immediate resolution.'), 'taking space is explicitly not forbidden');
  assert(text.includes('Security makes room for:') && text.includes('to coexist.'), 'closeness and separateness are allowed to coexist');
}

// 5 & 6. Receiving care distinct from asking; return explicit
{
  const text = moduleText(SECURITY);
  assert(text.includes('Support only works if some part of it can be received.'), 'receiving care is distinct from asking for it');
  assert(text.includes('Without return, repeated requests for space can become unresolved withdrawal.'), 'return is explicit and separated from mere space');
  assert(text.includes('Re-engagement communicates:'), 're-engagement is named');
}

// 7. Security composites stay BodySignal-created, not validated subscales
{
  assert(ATTACHMENT_SECURITY_COMPOSITES.every((composite) => composite.bodysignalCreated === true), 'every security composite stays BodySignal-created');
  const blob = JSON.stringify(ATTACHMENT_SECURITY_COMPOSITES);
  assert(!/\bvalidated\b|\bsubscale\b/i.test(blob), 'no composite is labelled a validated subscale');
  assert(!/\bvalidated\b|\bpsychometric\b/i.test(moduleText(SECURITY)), 'the secure-functioning copy does not claim psychometric validation');
  assert(moduleById.get(SECURITY)?.claimStrength !== 'well-supported', 'secure-functioning keeps a conservative claim strength');
}

// 8 & 9. Change without determinism; repeated new experience
{
  const text = moduleText(CHANGE);
  assert(text.includes('Attachment patterns can change.'), 'change is possible');
  assert(text.includes('That does not mean a deeply learned pattern disappears because someone understands where it came from.'), 'change is not made automatic by insight');
  assert(text.includes('meaningful change often requires repeated experiences too.'), 'repeated experience is the change mechanism');
  assert(text.includes('One good interaction does not erase an old model.'), 'outcomes are not guaranteed by a single experience');
  assert(!/\b(guarantee|guaranteed|always change|permanently fixed)\b/i.test(text), 'no deterministic or guaranteed change claim appears');
}

// 10 & 11. Security is not tolerating harm; progress is not linear
{
  const text = moduleText(CHANGE);
  assert(text.includes('Becoming more secure does not mean learning to tolerate instability, betrayal, disrespect, or abuse without reacting.'), 'greater security does not mean tolerating harm');
  assert(text.includes('It should not train someone to explain away harmful behavior as their own attachment issue.'), 'harm is not reframed as the person\u2019s attachment issue');
  assert(text.includes('Progress is rarely linear'), 'progress is explicitly not linear');
}

// 12 & 13. Observable event separated from interpretation; no body biomarker
{
  const text = moduleText(EVENT);
  assert(text.includes('Begin by separating it from the observable event.'), 'the observable event is separated from interpretation');
  assert(text.includes('is different from:'), 'concrete description is contrasted with interpretation');
  assert(text.includes('The question is not what attachment style the sensation proves.'), 'a body cue is not treated as attachment proof');
  assert(text.includes('Notice the physical response without treating it as a diagnosis.'), 'the body cue is explicitly not a diagnosis');
}

// 14 & 15 & 16. Strategy vs trigger; partner response; attachment vs context
{
  const text = moduleText(EVENT);
  assert(text.includes('4. What strategy appeared?') && text.includes('Try describing the behavior before deciding whether it was good or bad.'), 'strategy is separated from the trigger without moralising');
  assert(text.includes('5. What did the other person do?') && text.includes('Their response becomes part of the next round of information.'), 'the partner response is part of the sequence');
  assert(text.includes('7. What belonged to attachment, and what belonged to context?') && text.includes('Context and attachment frequently interact.'), 'attachment vs context is explicitly examined');
}

// 17 & 18. Flexible next step; event reflection alters no score
{
  const text = moduleText(EVENT);
  assert(text.includes('8. What might a more flexible next move look like?') && text.includes('It is creating one additional option.'), 'the reflection ends with a flexible next-step prompt');
  assert(!/\bscore\b|\bscoring\b/i.test(text), 'the event reflection template mentions no scoring');
  const shellMarkup = read('src/components/attachment/AttachmentEventShell.tsx');
  assert(shellMarkup.includes('Slow one attachment event down') && shellMarkup.includes('It is not an assessment'), 'the event shell remains an explicitly non-assessment reflection aid');
  const shell = read('src/components/attachment/AttachmentEventShell.tsx');
  assert(/never changes anxiety, avoidance, or security-capacity scores/i.test(shell), 'the event shell states it never changes assessment scores');
}

// 19 & 20 & 21 & 22. Journal tracks events, relationship-specific, context, exceptions
{
  const text = moduleText(JOURNAL);
  assert(text.includes('Track events, not labels') && text.includes('Labels summarize.') && text.includes('Events reveal the sequence.'), 'journaling tracks events rather than style labels');
  assert(text.includes('Do I act differently with different people?'), 'relationship-specific differences are preserved');
  assert(text.includes('Track context') && text.includes('intoxicated,') && text.includes('withdrawing,'), 'context/state is part of the journal record');
  assert(text.includes('Look for exceptions too'), 'exceptions are explicitly tracked');
}

// 23 & 24. No validated-treatment claim; progress is not a score
{
  const text = moduleText(JOURNAL);
  assert(!/\bvalidated\b|\bclinical treatment\b|\bevidence-based treatment\b/i.test(text), 'journaling is not claimed to be validated treatment');
  assert(text.includes('These changes may matter more than whether an attachment score moves by a few points.'), 'progress is not reduced to a score movement');
  assert(moduleById.get(JOURNAL)?.claimStrength !== 'well-supported', 'journal-reflection keeps a conservative claim strength');
}

// 25-32. Perspectives separation and governance
{
  const text = moduleText(PERSPECTIVES);
  assert(text.includes('This is not the same meaning of the word attachment used in attachment theory.'), 'Buddhist "attachment" is distinguished from attachment theory');
  assert(text.includes('It should not be used to dismiss grief, emotional needs, or legitimate relationship harm.'), 'Stoicism is not used to dismiss grief or harm');
  assert(text.includes('BodySignal does not present chakra imbalance as the biomedical cause of attachment patterns.'), 'chakra material is explicitly not biomedical');
  assert(text.includes('Symbolic interpretation is intended for reflection, not factual diagnosis.'), 'symbolic interpretation is not causation');
  assert(text.includes('These are metaphors.') && text.includes('They can reveal meaning without proving psychological causation.'), 'mythology is framed as metaphor, not causation');
  assert(text.includes('Polyvagal language, when used, remains a separate interpretive framework rather than the established biological mechanism of attachment.'), 'polyvagal remains a separate framework here too');
  assert(text.includes('Perspective should never override reality') && text.includes('No reflective framework should be used to explain away:'), 'reality and safety override symbolic framing');

  assert(ATTACHMENT_PERSPECTIVE_FRAMES.length > 0, 'perspective frames are registered');
  assert(
    ATTACHMENT_PERSPECTIVE_FRAMES.filter((frame) => frame.kind !== 'scientific-attachment').every((frame) => frame.separateFromScience),
    'every non-scientific perspective frame stays separateFromScience',
  );
  assert(moduleById.get(PERSPECTIVES)?.claimStrength === 'interpretive', 'perspectives keeps an interpretive claim strength');
  assert(moduleById.get(PERSPECTIVES)?.evidenceClass === 'traditional', 'perspectives is classed as traditional, never established');
  const framings = new Set((moduleById.get(PERSPECTIVES)?.subsections ?? []).map((subsection) => subsection.framing));
  assert(!framings.has('established-finding') && !framings.has('evidence-supported-synthesis'), 'no perspective subsection is framed as an established finding');
}

// 33 & 34. Authored sections show no generic scaffold; unauthored content still does
{
  const host = read('src/components/attachment/AttachmentDynamics.tsx');
  assert(/getAttachmentAuthoredModulesForSection\(section\.id\)/.test(host), 'the scaffold rule is derived from authored-module state, not a hard-coded id list');
  assert(/kind === 'content' && !hasAuthoredContent/.test(host), 'the generic scaffold renders only for unauthored content sections');
  const hardCoded = /!\[\s*'overview'[\s\S]*?\].includes\(section\.id\)/.test(host);
  assert(!hardCoded, 'the old hard-coded scaffold-suppression id list is gone');
}

// 35 & 36 & 37. Shells stay in the right section; no duplicate Perspectives
{
  const host = read('src/components/attachment/AttachmentDynamics.tsx');
  assert(/section\.id === 'attachment-event-reflection' && <AttachmentEventShell \/>/.test(host), 'the event shell renders under the Event Reflection section');
  assert(!/section\.id === 'body-and-nervous-system' && <AttachmentEventShell/.test(host), 'the event shell no longer renders under Body & Nervous System');
  assert(/section\.id === 'journal' && <JournalShell/.test(host), 'journal functionality renders under the Journal section');
  assert(!/<Perspectives \/>/.test(host) && !/const Perspectives/.test(host), 'the duplicated scaffold Perspectives component is retired');
  assert(/AttachmentAuthoredSection/.test(host), 'authored content remains primary on every section');
}

// 38 & 39. Source ids resolve and no practical tier satisfies a scientific claim
{
  const referenced = new Set(CLUSTER.flatMap((id) => moduleById.get(id)?.sourceIds ?? []));
  const unresolved = Array.from(referenced).filter((id) => !sourceById.has(id));
  assert(unresolved.length === 0, `every Reflection / Change source id resolves (${unresolved.join(', ') || 'none'} missing)`);
  const practical = Array.from(referenced).filter((id) => (sourceById.get(id)?.tier ?? 4) >= 3);
  assert(practical.length === 0, `no Reflection / Change module cites a practical Tier-3+ source (${practical.join(', ') || 'none'})`);
}

// 40. Production status does not promote source readiness
{
  for (const id of CLUSTER) {
    assert(targetById.get(id)?.status === 'production' && targetById.get(id)?.development === false, `${id} is production with no development marker`);
  }
  assert(getAttachmentSourceCoverage(SECURITY)?.authoringReadiness === 'partially-ready', 'secure-functioning stays partially ready');
  assert(getAttachmentSourceCoverage(CHANGE)?.authoringReadiness === 'partially-ready', 'toward-greater-security stays partially ready');
  assert(getAttachmentSourceCoverage(EVENT)?.authoringReadiness === 'ready', 'attachment-event-reflection keeps its own readiness, not promoted by production');
  assert(getAttachmentSourceCoverage(PERSPECTIVES)?.authoringReadiness === 'ready', 'perspectives is ready as explicitly separated interpretive content');
  assert(targetById.get(PAIRINGS)?.status === 'production' && targetById.get(PAIRINGS)?.development === false, 'Pairings is production independently of the reflection tools');
  assert(!moduleText(PAIRINGS).toLowerCase().includes('compatibility ranking'), 'Pairings remains an interaction-pattern lens, never a ranked result');
}

// 41. All twenty-four participate in copy integrity
{
  const snapshot = computeAttachmentCopyIntegrity(ATTACHMENT_AUTHORED_MODULES);
  assert(snapshot.moduleCount === 26, 'the integrity snapshot covers twenty-six modules');
  assert(CLUSTER.every((id) => snapshot.modules.some((entry) => entry.id === id)) && snapshot.modules.some((entry) => entry.id === PAIRINGS), 'Reflection / Change and Pairings are fingerprinted');
}

// 42. Final assessment, Results, and Journey targets are production
{
  const finalTargets = ['assessment', 'results-comparison', 'journey-across-time'];
  assert(finalTargets.every((id) => targetById.get(id)?.status === 'production' && targetById.get(id)?.development === false), 'the final assessment, Results, and Journey targets are production');
  assert(!moduleById.has('assessment') && ['results-comparison', 'journey-across-time'].every((id) => moduleById.has(id)), 'assessment remains a tool while Results and Journey are authored modules');
}

// 43. Prior authored modules remain present and unchanged in count
{
  const prior = [
    'overview', 'development-and-origins', 'working-models', 'anxiety-and-avoidance',
    'relationships', 'reassurance-and-pursuit', 'space-and-independence', 'conflict',
    'communication', 'digital-communication', 'sex-and-intimacy', 'receiving-care',
    'separation-and-breakups', 'repair-and-reconnection',
    'body-and-nervous-system', 'context-and-activation', 'substance-state', 'attachment-or-context',
  ];
  assert(prior.length === 18 && prior.every((id) => moduleById.has(id)), 'all eighteen modules from the earlier two batches remain present');
  assert(moduleById.has(PAIRINGS), 'the new Pairings module remains alongside all earlier production modules');
  const snapshot = computeAttachmentCopyIntegrity(ATTACHMENT_AUTHORED_MODULES);
  assert(snapshot.moduleCount === 26, 'the complete authored registry and prior production copy stay integrity-covered');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
