/**
 * Attachment Dynamics — authored production content.
 *
 * Guards the approved user-facing copy against the governance the rest of the
 * system enforces:
 *  1. the live foundations reading order is overview → development-and-origins
 *     → working-models → anxiety-and-avoidance (and anxiety-and-avoidance no
 *     longer precedes development/origins);
 *  2. the live relationships progression matches the declared sequence, from
 *     Relationships through Repair & Reconnection;
 *  3. all twenty-four production modules exist and carry real authored copy;
 *     the Body / State / Context cluster (body-and-nervous-system,
 *     context-and-activation, substance-state, attachment-or-context) reads in
 *     order and is exercised in detail by attachment-state-context-content.ts,
 *     and the Reflection / Change cluster (secure-functioning,
 *     toward-greater-security, attachment-event-reflection, journal-reflection,
 *     perspectives) reads in order and is exercised by
 *     attachment-security-change-content.ts; Pairings follows as its own final
 *     interaction-pattern module;
 *  4. exact module ids map to authoring-manifest targets (and sections);
 *  5. every referenced source id resolves;
 *  6. source-tier governance passes (no practical source, no weak tier);
 *  7. production/development status is correct everywhere;
 *  8. reflection prompts are structurally represented;
 *  9. content rules: space ≠ avoidance, unsafe exit ≠ avoidance, real
 *     (Batch 4 detail — physiology limits, HRV non-biomarker, polyvagal
 *     separation, state vs trait, substance baseline, attachment-or-context —
 *     lives in attachment-state-context-content.ts)
 *     instability ≠ attachment anxiety, pursue-withdraw is a loop not blame,
 *     ambiguity ≠ actual behaviour, repair ≠ preserving every relationship,
 *     security ≠ endless tolerance, reassurance ≠ pathology, digital cues ≠
 *     proof of style, privacy ≠ avoidance, libido ≠ diagnosis, consensual
 *     structure ≠ ranked by attachment, receiving care ≠ surrendering autonomy,
 *     grief ≠ pathology, no contact ≠ avoidance, reconnection ≠ repair;
 * 10. no prohibited claim, no high-high/disorganized equivalence, no childhood
 *     determinism;
 * 11. every subsection declares its framing so BodySignal synthesis is
 *     distinguishable from direct findings;
 * 12. Communication and Digital Communication never duplicate each other;
 * 13. no DOI/URL is fabricated and the renderer is wired to the registry.
 *
 * Exact-copy protection (fingerprints/snapshots, including the build-time
 * enforcement) lives in `tests/attachment-copy-integrity.ts`.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ATTACHMENT_AUTHORED_MODULES,
  ATTACHMENT_AUTHORED_MODULE_SEQUENCE,
  ATTACHMENT_PAIRINGS_SEQUENCE,
  ATTACHMENT_AUTHORING_TARGETS,
  ATTACHMENT_CLAIM_PROHIBITIONS,
  ATTACHMENT_FOUNDATIONS_SEQUENCE,
  ATTACHMENT_RELATIONSHIP_SEQUENCE,
  ATTACHMENT_RESULTS_JOURNEY_SEQUENCE,
  ATTACHMENT_SECTIONS,
  ATTACHMENT_SOURCES,
  DEVELOPMENT_TAG,
  getAttachmentAuthoredModulesForSection,
  getAttachmentContentModule,
} from '../src/data/attachment';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const FOUNDATIONS = ['overview', 'development-and-origins', 'working-models', 'anxiety-and-avoidance'];
const RELATIONSHIPS = [
  'relationships',
  'reassurance-and-pursuit',
  'space-and-independence',
  'conflict',
  'communication',
  'digital-communication',
  'sex-and-intimacy',
  'receiving-care',
  'separation-and-breakups',
  'repair-and-reconnection',
];
const STATE_CONTEXT = [
  'body-and-nervous-system',
  'context-and-activation',
  'substance-state',
  'attachment-or-context',
];
const REFLECTION = [
  'secure-functioning',
  'toward-greater-security',
  'attachment-event-reflection',
  'journal-reflection',
  'perspectives',
];
const PAIRINGS_SEQUENCE = ['pairings'];
const RESULTS_JOURNEY = ['results-comparison', 'journey-across-time'];
const EXPECTED_SEQUENCE = [...FOUNDATIONS, ...RELATIONSHIPS, ...STATE_CONTEXT, ...REFLECTION, ...PAIRINGS_SEQUENCE, ...RESULTS_JOURNEY];
const FRAMINGS = ['established-finding', 'evidence-supported-synthesis', 'bodysignal-contextual-synthesis', 'reflective-editorial'];
/** The two deliberately evidence-limited modules (diagnostic framing bands). */
const EVIDENCE_LIMITED = ['digital-communication', 'sex-and-intimacy'];

const moduleById = new Map(ATTACHMENT_AUTHORED_MODULES.map((module) => [module.id, module]));
const targetById = new Map(ATTACHMENT_AUTHORING_TARGETS.map((target) => [target.id, target]));
const sourceById = new Map(ATTACHMENT_SOURCES.map((source) => [source.id, source]));
const sectionOrder = ATTACHMENT_SECTIONS.map((section) => section.id);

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

/** Every copy line of a module, normalised for comparison (typographic only). */
const normalizedLines = (id: string): string[] =>
  moduleText(id)
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim().toLowerCase())
    .filter((line) => line.length > 0);

/** The live authored order, taken from the section registry the UI renders. */
const liveAuthoredOrder = (ids: string[]): string[] => {
  const order: string[] = [];
  for (const section of ATTACHMENT_SECTIONS) {
    for (const module of getAttachmentAuthoredModulesForSection(section.id)) {
      if (ids.includes(module.id)) order.push(module.id);
    }
  }
  return order;
};

console.log('--- Attachment Dynamics Authored Content ---\n');

// 1. The twenty-six modules exist and follow the declared sequence
{
  const ids = ATTACHMENT_AUTHORED_MODULES.map((module) => module.id);
  assert(ids.length === 26, 'exactly twenty-six authored modules exist');
  assert(new Set(ids).size === ids.length, 'no authored module id is duplicated');
  assert(JSON.stringify([...ATTACHMENT_AUTHORED_MODULE_SEQUENCE]) === JSON.stringify(EXPECTED_SEQUENCE), 'the declared sequence includes foundations, relationships, context, reflection/change, Pairings, Results, and Journey');
  // The registry is grouped by authoring batch rather than physically re-ordered;
  // the user-facing reading order comes from the section registry (see below).
  assert(
    JSON.stringify([...ids].sort()) === JSON.stringify([...EXPECTED_SEQUENCE].sort()),
    'the module registry contains exactly the twenty-six approved modules',
  );
  const missing = EXPECTED_SEQUENCE.filter((id) => !moduleById.has(id));
  assert(missing.length === 0, `all twenty-six production module ids exist (${missing.join(', ') || 'none'} missing)`);
  assert(
    JSON.stringify([...ATTACHMENT_FOUNDATIONS_SEQUENCE]) === JSON.stringify(FOUNDATIONS) &&
      JSON.stringify([...ATTACHMENT_RELATIONSHIP_SEQUENCE]) === JSON.stringify(RELATIONSHIPS),
    'the foundations and relationship sub-sequences are declared in order',
  );
}

// 2. Foundations reading order (live, not just declared)
{
  const overviewTab = getAttachmentAuthoredModulesForSection('overview').map((module) => module.id);
  const originsTab = getAttachmentAuthoredModulesForSection('origins').map((module) => module.id);
  assert(JSON.stringify(overviewTab) === JSON.stringify(['overview']), 'the overview section renders only the overview module');
  assert(
    JSON.stringify([...overviewTab, ...originsTab]) === JSON.stringify(FOUNDATIONS),
    'the live authored foundations order is overview → development-and-origins → working-models → anxiety-and-avoidance',
  );
  assert(moduleById.get('anxiety-and-avoidance')?.sectionId === 'origins', 'anxiety-and-avoidance renders in the origins section');
  assert(targetById.get('anxiety-and-avoidance')?.sectionId === 'origins', 'the manifest keeps anxiety-and-avoidance in the origins section');
  assert(sectionOrder.indexOf('overview') < sectionOrder.indexOf('origins'), 'the live foundation tabs render overview before origins');
  assert(sectionOrder.indexOf('origins') < sectionOrder.indexOf('relationships'), 'the foundations tabs render before the relationships tabs');
}

// 3. Relationships progression (live, not just declared)
{
  assert(JSON.stringify(liveAuthoredOrder(RELATIONSHIPS)) === JSON.stringify(RELATIONSHIPS), 'the live relationships reading order matches the declared sequence');
  const communicationTab = getAttachmentAuthoredModulesForSection('communication').map((module) => module.id);
  assert(
    JSON.stringify(communicationTab) === JSON.stringify(['communication', 'digital-communication']),
    'the communication tab renders Communication then Digital Communication',
  );
  const positions = RELATIONSHIPS.map((id) => sectionOrder.indexOf(moduleById.get(id)!.sectionId));
  assert(
    positions.every((position) => position >= 0) && positions.every((position, index) => index === 0 || positions[index - 1] <= position),
    'the live relationship tabs render in the approved progression order',
  );
}

// 3b. Body / State / Context cluster (live, not just declared)
{
  assert(JSON.stringify(liveAuthoredOrder(STATE_CONTEXT)) === JSON.stringify(STATE_CONTEXT), 'the live Body / State / Context reading order matches the cluster sequence');
  const positions = STATE_CONTEXT.map((id) => sectionOrder.indexOf(moduleById.get(id)!.sectionId));
  assert(
    positions.every((position) => position >= 0) && positions.every((position, index) => index === 0 || positions[index - 1] < position),
    'the cluster tabs render Body → Context → Substance → Attachment-or-Context',
  );
}

// 3c. Reflection / Change cluster (live, not just declared)
{
  assert(JSON.stringify(liveAuthoredOrder(REFLECTION)) === JSON.stringify(REFLECTION), 'the live Reflection / Change reading order matches the cluster sequence');
  const positions = REFLECTION.map((id) => sectionOrder.indexOf(moduleById.get(id)!.sectionId));
  assert(
    positions.every((position) => position >= 0) && positions.every((position, index) => index === 0 || positions[index - 1] <= position),
    'the cluster tabs render Secure Functioning → Toward Security → Event Reflection → Journal → Perspectives',
  );
  assert(ATTACHMENT_AUTHORED_MODULE_SEQUENCE.at(-3) === 'pairings' && ATTACHMENT_AUTHORED_MODULE_SEQUENCE.slice(-2).join(',') === RESULTS_JOURNEY.join(','), 'Pairings precedes the final Results and Journey modules');
  assert(JSON.stringify([...ATTACHMENT_PAIRINGS_SEQUENCE]) === JSON.stringify(PAIRINGS_SEQUENCE), 'the ten Pairings descriptors are declared as the final authored subsection group');
  assert(JSON.stringify([...ATTACHMENT_PAIRINGS_SEQUENCE]) === JSON.stringify(PAIRINGS_SEQUENCE), 'the Pairings sequence is declared separately from Reflection / Change');
  assert(JSON.stringify([...ATTACHMENT_RESULTS_JOURNEY_SEQUENCE]) === JSON.stringify(RESULTS_JOURNEY), 'Results and Journey are registered as the final authored module sequence');
  assert(ATTACHMENT_AUTHORING_TARGETS.find((target) => target.id === 'pairings')?.status === 'production', 'Pairings remains production alongside Results and Journey');
  const securityTab = getAttachmentAuthoredModulesForSection('toward-security').map((module) => module.id);
  assert(
    JSON.stringify(securityTab) === JSON.stringify(['secure-functioning', 'toward-greater-security']),
    'the Security & Change tab renders Secure Functioning then Toward Greater Security',
  );
}

// 4. Real authored copy, never placeholder text
{
  const placeholder = ATTACHMENT_AUTHORED_MODULES.filter((module) => moduleText(module.id).includes(DEVELOPMENT_TAG)).map((module) => module.id);
  assert(placeholder.length === 0, `no authored copy carries the development placeholder tag (${placeholder.join(', ') || 'none'})`);
  const thin = ATTACHMENT_AUTHORED_MODULES.filter(
    (module) => !module.title.trim() || (module.body ?? []).length === 0 || (module.subsections ?? []).length === 0,
  ).map((module) => module.id);
  assert(thin.length === 0, `every module has a title, opening copy, and subsections (${thin.join(', ') || 'none'} thin)`);
  assert(
    ATTACHMENT_AUTHORED_MODULES.every((module) => module.status === 'production' && module.development === false),
    'every authored module is production content with no development marker',
  );
}

// 5. Exact module ids map to authoring-manifest targets, and exact copy anchors
{
  const missing = ATTACHMENT_AUTHORED_MODULES.filter((module) => !targetById.has(module.id)).map((module) => module.id);
  assert(missing.length === 0, `every authored module id is an authoring-manifest target (${missing.join(', ') || 'none'} missing)`);
  const mismatched = ATTACHMENT_AUTHORED_MODULES.filter((module) => targetById.get(module.id)?.sectionId !== module.sectionId).map((module) => module.id);
  assert(mismatched.length === 0, `every module's section matches its manifest target (${mismatched.join(', ') || 'none'} mismatched)`);
  const notProduction = ATTACHMENT_AUTHORED_MODULES.filter((module) => targetById.get(module.id)?.status !== 'production').map((module) => module.id);
  assert(notProduction.length === 0, `every authored module's target is marked production (${notProduction.join(', ') || 'none'})`);
  const stillDevelopment = ATTACHMENT_AUTHORED_MODULES.filter((module) => targetById.get(module.id)?.development !== false).map((module) => module.id);
  assert(stillDevelopment.length === 0, `no production module keeps a development marker (${stillDevelopment.join(', ') || 'none'})`);

  const anchors: [string, string][] = [
    ['overview', 'Attachment is about what happens when closeness matters'],
    ['development-and-origins', 'Attachment begins early, but early experience is not destiny'],
    ['working-models', 'Relationships teach predictions'],
    ['anxiety-and-avoidance', 'Two dimensions, not two kinds of people'],
    ['relationships', 'Attachment happens inside relationships, not in isolation'],
    ['reassurance-and-pursuit', 'Reassurance is a relationship need, not a character flaw'],
    ['space-and-independence', 'Space can protect connection or create distance'],
    ['conflict', 'Conflict activates more than disagreement'],
    ['communication', 'Communication carries attachment information'],
    ['digital-communication', 'Phones create connection and uncertainty at the same time'],
    ['sex-and-intimacy', 'Sex can involve attachment without being reducible to attachment'],
    ['receiving-care', 'Receiving support can be harder than asking for it'],
    ['separation-and-breakups', 'Separation activates attachment because connection is changing'],
    ['repair-and-reconnection', 'Security is revealed in what happens after disconnection'],
    ['body-and-nervous-system', 'Attachment can feel physical without having a unique biological signature'],
    ['context-and-activation', 'Attachment activation does not happen in a vacuum'],
    ['substance-state', 'Substance state can change relationship behavior without changing attachment identity'],
    ['attachment-or-context', 'Sometimes the alarm is about the past. Sometimes something is actually happening.'],
    ['secure-functioning', 'Security is flexibility, not perfection'],
    ['toward-greater-security', 'Greater security grows through repeated new experiences'],
    ['attachment-event-reflection', 'Slow one attachment event down'],
    ['journal-reflection', 'Patterns become clearer when you can see them across time'],
    ['perspectives', 'Attachment can be explored through more than one lens'],
    ['pairings', 'Pairings describe interaction patterns, not compatibility'],
  ];
  const badAnchors = anchors.filter(([id, title]) => moduleById.get(id)?.title !== title).map(([id]) => id);
  assert(anchors.length === 24 && badAnchors.length === 0, `every pre-existing module keeps its approved title (${badAnchors.join(', ') || 'none'} changed)`);
  assert(moduleById.get('results-comparison')?.title === 'Your results describe patterns, not a permanent identity' && moduleById.get('journey-across-time')?.title === 'Attachment patterns make more sense across time', 'the final Results and Journey titles are present');
}

// 6. Every referenced source id resolves
{
  const referenced = new Set(ATTACHMENT_AUTHORED_MODULES.flatMap((module) => module.sourceIds ?? []));
  const unresolved = Array.from(referenced).filter((id) => !sourceById.has(id));
  assert(unresolved.length === 0, `every source id referenced by the authored copy exists (${unresolved.join(', ') || 'none'} missing)`);
  const noSources = ATTACHMENT_AUTHORED_MODULES.filter((module) => (module.sourceIds ?? []).length === 0).map((module) => module.id);
  assert(noSources.length === 0, `every authored module declares its sources (${noSources.join(', ') || 'none'} empty)`);
}

// 7. Source-tier governance — no practical source, no weak tier
{
  const overClaimed = ATTACHMENT_AUTHORED_MODULES.filter((module) => {
    const target = targetById.get(module.id);
    return target ? module.sourceTierRequired > target.requiredSourceTier : true;
  }).map((module) => module.id);
  assert(overClaimed.length === 0, `no module claims a weaker tier than its target requires (${overClaimed.join(', ') || 'none'})`);
  const practical = ATTACHMENT_AUTHORED_MODULES.flatMap((module) => (module.sourceIds ?? []).filter((id) => (sourceById.get(id)?.tier ?? 4) >= 3));
  assert(practical.length === 0, `no practical Tier-3+ source is cited in authored copy (${Array.from(new Set(practical)).join(', ') || 'none'})`);
  assert(
    ATTACHMENT_AUTHORED_MODULES.every((module) => !!module.evidenceClass && !!module.claimStrength),
    'every authored module declares a claim strength and evidence class for its scientific backbone',
  );
  const weakBackbone = EVIDENCE_LIMITED.filter((id) => ['well-supported'].includes(moduleById.get(id)?.claimStrength ?? ''));
  assert(weakBackbone.length === 0, `the evidence-limited modules do not claim well-supported status (${weakBackbone.join(', ') || 'none'})`);
}

// 8. Reflection prompts are structurally represented
{
  const withoutPrompts = ATTACHMENT_AUTHORED_MODULES.filter((module) => (module.reflectionPrompts ?? []).length === 0).map((module) => module.id);
  assert(withoutPrompts.length === 0, `every authored module carries at least one reflection prompt (${withoutPrompts.join(', ') || 'none'})`);
  const expectedCounts: Record<string, number> = {
    overview: 2,
    'development-and-origins': 4,
    'working-models': 4,
    'anxiety-and-avoidance': 7,
    relationships: 3,
    'reassurance-and-pursuit': 4,
    'space-and-independence': 3,
    conflict: 5,
    communication: 2,
    'digital-communication': 10,
    'sex-and-intimacy': 10,
    'receiving-care': 8,
    'separation-and-breakups': 9,
    'repair-and-reconnection': 4,
    'body-and-nervous-system': 5,
    'context-and-activation': 5,
    'substance-state': 9,
    'attachment-or-context': 8,
    'secure-functioning': 10,
    'toward-greater-security': 4,
    'attachment-event-reflection': 3,
    'journal-reflection': 4,
    perspectives: 3,
    pairings: 8,
  };
  const wrongCounts = Object.entries(expectedCounts).filter(([id, count]) => (moduleById.get(id)?.reflectionPrompts ?? []).length !== count).map(([id]) => id);
  assert(Object.keys(expectedCounts).length === 24 && wrongCounts.length === 0, `all pre-existing reflection blocks are intact (${wrongCounts.join(', ') || 'none'} changed)`);
  assert((moduleById.get('results-comparison')?.reflectionPrompts ?? []).length === 4 && (moduleById.get('journey-across-time')?.reflectionPrompts ?? []).length === 5, 'final Results and Journey reflection prompts are present');
  const allPrompts = ATTACHMENT_AUTHORED_MODULES.flatMap((module) => module.reflectionPrompts ?? []);
  assert(allPrompts.every((prompt) => prompt.trim().length > 0), 'no reflection prompt is empty');
  assert(allPrompts.some((prompt) => prompt.includes('Try noticing the pattern before deciding what label belongs on it.')), 'the overview reflection closes with the approved line');
  assert(allPrompts.some((prompt) => prompt.includes('The point is not to assign blame.')), 'the origins reflection avoids blame framing');
}

// 9. Space is not equated with avoidance
{
  const space = moduleText('space-and-independence');
  assert(space.includes('Needing time alone is not the same thing as attachment avoidance.'), 'space module opens by separating alone time from avoidance');
  assert(space.includes('In some situations, disengagement can be protective rather than avoidant.'), 'disengagement is explicitly not always avoidant');
  assert(space.includes('whether the environment was hostile or unsafe'), 'the space checklist keeps hostile/unsafe context visible');
  assert(space.includes('whether the pattern repeats even under calmer conditions'), 'the space checklist separates state from pattern');
  assert(moduleById.get('space-and-independence')?.claimStrength === 'well-supported', 'the space module rests on well-supported sources');
}

// 10. Leaving hostile/unsafe conflict is not automatically avoidance
{
  const conflict = moduleText('conflict');
  assert(conflict.includes('That behavior should not automatically be classified as avoidance.'), 'unsafe exits are not auto-classified as avoidance');
  assert(conflict.includes('leaving the interaction may be the appropriate response'), 'leaving unsafe conflict is framed as appropriate');
  assert(conflict.includes('should never be used to pressure someone into remaining in an unsafe or degrading interaction'), 'attachment language cannot be used to pressure someone to stay unsafe');
}

// 11. Real instability is not automatically attachment anxiety
{
  const conflict = moduleText('conflict');
  const relationships = moduleText('relationships');
  assert(conflict.includes('should not automatically be classified as attachment anxiety'), 'vigilance in an unpredictable relationship is not auto-classified as attachment anxiety');
  assert(relationships.includes('It may also increase because their partner repeatedly disappears, threatens to leave, lies, breaks important agreements'), 'real partner behaviour is named as a driver of distress');
  assert(relationships.includes('It may also reflect a reasonable response to yelling, coercion, relentless conflict, intoxication'), 'a reasonable response to hostile conditions is preserved');
  assert(relationships.includes('Attachment is most useful when it helps clarify patterns without erasing reality.'), 'relationships module keeps reality separate from interpretation');
  const reassurance = moduleText('reassurance-and-pursuit');
  assert(reassurance.includes('Sometimes reassurance fails because the relationship continues producing new uncertainty.'), 'reassurance failure can be caused by the relationship, not the person');
  assert(reassurance.includes('reassurance cannot permanently resolve the instability'), 'ongoing instability cannot be reassured away');
}

// 12. Pursue-withdraw is an interaction loop, not personality blame
{
  const relationships = moduleText('relationships');
  const conflict = moduleText('conflict');
  assert(relationships.includes('The interaction can become a feedback loop in which each person’s protective strategy becomes a trigger for the other.'), 'pursue-withdraw is described as a loop');
  assert(relationships.includes('The important point is not that one person is “the anxious one” and the other is “the avoidant one.”'), 'pursue-withdraw is explicitly not a personality assignment');
  assert(conflict.includes('Pursuit and withdrawal can become a loop'), 'the conflict module frames pursuit/withdrawal as a loop');
  assert(conflict.includes('Each person’s behavior can make sense from inside their own experience.'), 'both sides are described without blame');
  assert(moduleText('reassurance-and-pursuit').includes('The result can become a pursue-withdraw loop.'), 'the reassurance module frames pursuit as a loop');
}

// 13. Reassurance is a need, not a character flaw — and never forced certainty
{
  const reassurance = moduleText('reassurance-and-pursuit');
  assert(reassurance.includes('People in close relationships regularly reassure one another.'), 'reassurance is normalised as ordinary');
  assert(reassurance.includes('Wanting reassurance is therefore not automatically a sign of attachment anxiety.'), 'wanting reassurance is not framed as pathology');
  assert(reassurance.includes('That does not make the desire for sex unhealthy.') === false, 'the reassurance module does not leak sexual content');
  assert(reassurance.includes('Healthy reassurance does not require endless promises, constant access, surveillance, or surrendering ordinary privacy and independence.'), 'surveillance and endless certainty are explicitly not endorsed');
  assert(reassurance.includes('It is reassurance that supports connection without becoming the only way someone can feel safe.'), 'reassurance is not the only permitted route to safety');
  assert(reassurance.includes('Security includes learning to tolerate some uncertainty.'), 'tolerating uncertainty is part of security');
}

// 14. Communication and Digital Communication never overlap
{
  const communication = moduleText('communication');
  const digital = moduleText('digital-communication');
  assert(communication.length > 0 && digital.length > 0, 'both communication modules carry authored copy');

  const digitalOwned = ['read receipt', 'online status', 'last-seen', 'typing indicator', 'social-media activity', 'location sharing'];
  const leaked = digitalOwned.filter((phrase) => communication.toLowerCase().includes(phrase));
  assert(leaked.length === 0, `Communication does not cover the digital-owned cues (${leaked.join(', ') || 'none'})`);
  const owned = digitalOwned.filter((phrase) => digital.toLowerCase().includes(phrase));
  assert(owned.length >= 4, `Digital Communication owns the digital cues (${owned.join(', ')})`);

  const shared = normalizedLines('communication').filter((line) => normalizedLines('digital-communication').includes(line));
  assert(shared.length === 0, `no whole paragraph is duplicated between Communication and Digital Communication (${shared.join(' | ') || 'none'})`);

  assert(communication.includes('Direct communication reduces guessing'), 'general direct-communication guidance stays in Communication');
  assert(communication.includes('Ambiguity creates room for existing expectations to fill in the blanks.'), 'general ambiguity remains in Communication');
  assert(communication.includes('Understanding does not require agreement.'), 'listening/interruption content remains in Communication');
  assert(communication.includes('Reassurance works best when it is specific'), 'conversational reassurance remains in Communication');
  const dynamics = read('src/components/attachment/AttachmentDynamics.tsx');
  assert(!/digital-communication/.test(dynamics), 'no module-specific special case is hard-coded in the renderer');
}

// 15. Digital cues are not proof of style; privacy is not avoidance
{
  const digital = moduleText('digital-communication');
  assert(digital.includes('A read receipt does not tell you what they intend to do next.'), 'read receipts are framed as ambiguity, not evidence');
  assert(digital.includes('Neither reaction automatically proves an attachment pattern.'), 'digital reactions are not treated as proof of attachment style');
  assert(digital.includes('Not every concern about a phone is attachment anxiety.'), 'phone concern is not auto-attributed to attachment anxiety');
  assert(digital.includes('Likewise, not every desire for digital privacy is attachment avoidance.'), 'privacy is not automatically avoidance');
  assert(digital.includes('secretly contacting another romantic interest'), 'actual secrecy is distinguished from inferred threat');
  assert(digital.includes('Attachment theory should help distinguish expectation from evidence, not explain evidence away.'), 'expectation is separated from evidence');
  assert(digital.includes('may temporarily reduce uncertainty while increasing long-term monitoring.'), 'checking behaviour is not endorsed as reassurance');
  assert(digital.includes('Context decides more than the behavior alone.'), 'digital meaning stays contextual');
  assert(moduleById.get('digital-communication')?.sourceTierRequired === 2, 'the digital module requires only the tier its evidence supports');
}

// 16. Sex & intimacy governance — no libido/structure diagnosis, consent explicit
{
  const sex = moduleText('sex-and-intimacy');
  assert(sex.includes('One person wanting sex more often does not automatically mean they are anxiously attached.'), 'higher desire is not an attachment diagnosis');
  assert(sex.includes('One person wanting sex less often does not automatically mean they are avoidant.'), 'lower desire is not an attachment diagnosis');
  assert(sex.includes('That pattern should not automatically be treated as avoidant attachment.'), 'separating sex from emotional disclosure is not auto-labelled avoidant');
  assert(sex.includes('should not be ranked as secure or insecure by attachment theory alone'), 'consensual relationship structures are not ranked by attachment security');
  assert(sex.includes('It does not determine which consensual relationship model is psychologically correct.'), 'attachment does not determine the correct relationship model');
  assert(sex.includes('Sex should not be used to bypass consent, accountability, or unresolved harm.'), 'consent and accountability stay explicit');
  assert(sex.includes('it should not be used to judge sexual preferences, libido, relationship structure, or consensual sexual exploration.'), 'no judging of preferences or structure');
  assert(sex.includes('Attachment may be one influence among many.'), 'sex claim strength stays modest');
  assert(moduleById.get('sex-and-intimacy')?.claimStrength !== 'well-supported', 'the sex module keeps conservative claim strength');
}

// 17. Receiving care — difficulty is not avoidance, autonomy ≠ independence
{
  const care = moduleText('receiving-care');
  assert(care.includes('BodySignal does not assume this automatically reflects attachment avoidance.'), 'difficulty receiving help is not automatically avoidance');
  assert(care.includes('Dependence and independence are not opposites.'), 'autonomy and dependence are not treated as opposites');
  assert(care.includes('This is sometimes called support matching.'), 'support matching is named as the mechanism');
  assert(care.includes('But partners cannot force another person’s sense of security into existence.'), 'partners are not made responsible for another adult’s security');
  assert(care.includes('Receiving it remains an internal process as well.'), 'receiving support is not framed as purely external');
  assert(care.includes('Cultural values, family roles, past exploitation, trauma, pride, and practical experience'), 'non-attachment explanations for discomfort are preserved');
}

// 18. Breakups — grief is not pathologised, distance ≠ avoidance, reconnection ≠ repair
{
  const separation = moduleText('separation-and-breakups');
  assert(separation.includes('Distress after a breakup does not automatically mean someone has anxious attachment.'), 'breakup distress is not auto-classified as anxious attachment');
  assert(separation.includes('Even securely attached people can experience grief, longing, anger, confusion, jealousy, and strong urges to reconnect.'), 'grief is normal for secure people too');
  assert(separation.includes('Attachment language can become harmful when ordinary grief is treated as evidence of insecurity.'), 'grief is explicitly protected from pathologising');
  assert(separation.includes('Missing someone does not prove anxious attachment.'), 'missing an ex is not proof of anxiety');
  assert(separation.includes('It can also be a reasonable way to create enough distance to recover.'), 'reduced contact is not automatically avoidance');
  assert(separation.includes('But restoring contact is not necessarily the same thing as repairing the relationship.'), 'reconnection is not automatically repair');
  assert(separation.includes('Security does not always mean restoring connection.'), 'security can include letting go');
  assert(separation.includes('Sometimes greater security means accepting that a relationship is over.'), 'accepting an ending is framed as security');
  assert(separation.includes('Recovery does not follow one correct timeline.'), 'no single grief timeline is imposed');
}

// 19. Repair does not preserve every relationship; security is not endless tolerance
{
  const repair = moduleText('repair-and-reconnection');
  assert(repair.includes('Attachment language should not create pressure to restore every relationship.'), 'repair does not require restoring every relationship');
  assert(repair.includes('It may sometimes mean ending the relationship.'), 'ending the relationship is an allowed repair outcome');
  assert(repair.includes('Greater security does not require preserving connection at any cost.'), 'security is not framed as endless tolerance');
  assert(repair.includes('Repair has to match the size and nature of the rupture.'), 'repair is proportionate to the rupture');
  assert(repair.includes('the relationship may be cycling through remorse rather than repair'), 'repeated apology without change is not treated as repair');
}

// 20. No prohibited claim appears UNNEGATED, and physiology/substance vocabulary
//     stays out of the batches that do not own it
{
  // The Body / State / Context batch quotes prohibited claims in order to refuse
  // them, so an occurrence is only a leak when no negation sits in the same line.
  const negation = /\b(no|not|never|does not|do not|doesn't|don't|cannot|can't|without|neither|nor|unsupported|not established|does not mean)\b/i;
  const unnegated: string[] = [];
  for (const module of ATTACHMENT_AUTHORED_MODULES) {
    for (const line of moduleText(module.id).split('\n')) {
      for (const prohibition of ATTACHMENT_CLAIM_PROHIBITIONS) {
        if (line.toLowerCase().includes(prohibition.prohibitedClaim.toLowerCase()) && !negation.test(line)) {
          unnegated.push(`${module.id}: ${prohibition.id}`);
        }
      }
    }
  }
  assert(
    unnegated.length === 0,
    `no prohibited claim appears unnegated in the authored copy (${Array.from(new Set(unnegated)).join(', ') || 'none'})`,
  );

  // The physiology/substance claim vocabulary is deliberately absent from the
  // foundations and relationships batches; the Body / State / Context batch owns
  // it and states each limitation explicitly (see
  // tests/attachment-state-context-content.ts).
  const banned = /\bhrv\b|heart[- ]rate[- ]variability|dorsal[- ]vagal|sympathetic dominance|cellular ageing|cellular aging|addiction\b|biomarker/i;
  const nonCluster = ATTACHMENT_AUTHORED_MODULES.filter((module) => !STATE_CONTEXT.includes(module.id));
  const bannedHits = nonCluster.filter((module) => banned.test(moduleText(module.id))).map((module) => module.id);
  assert(bannedHits.length === 0, `no physiology/substance claim vocabulary leaks into the foundations/relationships copy (${bannedHits.join(', ') || 'none'})`);
}

// 21. No high-high / disorganized equivalence, and no childhood determinism
{
  const allText = ATTACHMENT_AUTHORED_MODULES.map((module) => moduleText(module.id)).join('\n');
  const disorganizedLines = ATTACHMENT_AUTHORED_MODULES.flatMap((module) =>
    moduleText(module.id)
      .split('\n')
      .filter((line) => /disorganiz/i.test(line))
      .map((line) => ({ id: module.id, line })),
  );
  assert(disorganizedLines.length > 0, 'the copy discusses disorganization explicitly');
  // A mention is acceptable when it negates/separation-frames the idea, or when it
  // is the descriptive infant-classification sentence (which asserts nothing about adults).
  const unjustified = disorganizedLines.filter(
    (entry) =>
      !/\b(no|not|never|separate|distinct|unsettled|rather than)\b/i.test(entry.line) &&
      !/a later classification, disorganized\/disoriented attachment, was used for infants/i.test(entry.line),
  );
  assert(unjustified.length === 0, `every mention of disorganization is a negation, a separation, or the descriptive infant classification (${unjustified.map((entry) => entry.id).join(', ') || 'none'})`);
  assert(
    !/(higher-anxiety|high-high|high anxiety and high avoidance)[^.]{0,80}\b(is|equals|means|indicates)\b[^.]{0,40}disorganiz/i.test(allText),
    'nothing equates high anxiety + high avoidance with disorganized attachment',
  );

  const dimensions = moduleText('anxiety-and-avoidance');
  const origins = moduleText('development-and-origins');
  assert(dimensions.includes('It does not equate this pattern automatically with adult disorganized attachment.'), 'high-high is explicitly not equated with adult disorganization');
  assert(dimensions.includes('overlapping but distinct measurement traditions'), 'the measurement traditions are described as distinct');
  assert(origins.includes('should not automatically be treated as the adult equivalent of infant disorganized attachment'), 'infant disorganization is not ported onto adult high-high');
  assert(origins.includes('far too little continuity to justify telling someone that infancy permanently determined their adult relationships'), 'childhood is not framed deterministically');
  assert(origins.includes('This means attachment is not frozen at infancy.'), 'attachment is explicitly not frozen at infancy');
  assert(moduleText('conflict').includes('This does not mean every disagreement is secretly about childhood or attachment.'), 'conflict refuses to reduce disagreement to childhood');
  assert(!/\bchildhood\b[^.]{0,40}\bcauses\b/i.test(allText), 'no line claims childhood causes an adult pattern');
}

// 22. Subsection-level framing distinguishes synthesis from findings
{
  const subsections = ATTACHMENT_AUTHORED_MODULES.flatMap((module) =>
    (module.subsections ?? []).map((subsection) => ({ module: module.id, ...subsection })),
  );
  const invalid = subsections.filter((subsection) => !FRAMINGS.includes(subsection.framing));
  assert(invalid.length === 0, `every subsection declares a valid framing (${invalid.map((entry) => entry.module).join(', ') || 'none'})`);
  const synthesis = subsections.filter((subsection) => subsection.framing === 'bodysignal-contextual-synthesis');
  assert(synthesis.length >= 5, 'BodySignal contextual synthesis is explicitly labelled, not left implicit');
  assert(subsections.some((subsection) => subsection.framing === 'established-finding'), 'established findings are labelled separately');
  assert(subsections.some((subsection) => subsection.framing === 'reflective-editorial'), 'guidance/reflection framing is labelled separately');
  const forbidden = /finding|established|evidence/i;
  const overClaims = subsections.filter(
    (subsection) => subsection.framing === 'bodysignal-contextual-synthesis' && forbidden.test(subsection.title),
  );
  assert(overClaims.length === 0, 'BodySignal synthesis is not titled like a direct empirical finding');
  for (const id of EVIDENCE_LIMITED) {
    const module = moduleById.get(id)!;
    const framed = module.subsections ?? [];
    assert(
      framed.some((subsection) => subsection.framing === 'bodysignal-contextual-synthesis'),
      `${id} labels its contextual synthesis explicitly`,
    );
  }
}

// 23. All targets are now production and non-development
{
  assert(ATTACHMENT_AUTHORING_TARGETS.every((target) => target.status === 'production' && target.development === false), 'all manifest targets are production and non-development');
  const assessment = targetById.get('assessment');
  assert(assessment?.status === 'production' && assessment.development === false && !moduleById.has('assessment'), 'assessment is a production tool target, separate from authored educational modules');
  assert(RESULTS_JOURNEY.every((id) => targetById.get(id)?.status === 'production' && targetById.get(id)?.development === false && moduleById.has(id)), 'Results and Journey are production-authored modules');
  const extraModules = ATTACHMENT_AUTHORED_MODULES.filter((module) => !EXPECTED_SEQUENCE.includes(module.id)).map((module) => module.id);
  assert(extraModules.length === 0, `no module outside the approved sequence is authored (${extraModules.join(', ') || 'none'})`);
}

// 24. No fabricated DOI/URL and the renderer is wired to the registry
{
  const fabricated = ATTACHMENT_AUTHORED_MODULES.filter((module) => /https?:\/\/|10\.\d{4,9}\//.test(moduleText(module.id))).map((module) => module.id);
  assert(fabricated.length === 0, `no authored copy embeds a DOI or URL (${fabricated.join(', ') || 'none'})`);
  assert(getAttachmentContentModule('digital-communication')?.id === 'digital-communication', 'authored modules resolve by id');
  const dynamics = read('src/components/attachment/AttachmentDynamics.tsx');
  assert(/AttachmentAuthoredSection/.test(dynamics), 'the Attachment Dynamics page renders authored modules');
  assert(/sectionId=\{section\.id\}/.test(dynamics), 'the renderer is wired generically so future modules appear automatically');
  assert(!/reassurance-and-pursuit|sex-and-intimacy|separation-and-breakups/.test(dynamics), 'the renderer carries no per-module special cases');
  const renderer = read('src/components/attachment/AttachmentAuthoredModule.tsx');
  assert(/subsections/.test(renderer) && /reflectionPrompts/.test(renderer), 'the renderer displays subsections and reflection prompts');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
