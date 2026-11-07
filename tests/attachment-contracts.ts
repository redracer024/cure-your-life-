/**
 * Attachment Dynamics data/type contracts.
 *
 * Guards the structural promises of the new first-class section without pinning
 * final psychology content:
 *  - the 18 sections and their navigation groups
 *  - all 16 state contexts, each declaring whether it can explain behaviour
 *  - attachment constructs keep guarded Pattern cross-links (no "causes"/"equals")
 *  - the source registry stays empty (no fabricated citations)
 *  - all 10 pairing configurations exist and carry NO compatibility ranking
 *  - the 12-stage event model is complete
 *  - the development assessment covers every scope/dimension band with >= 3 items
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ATTACHMENT_ASSESSMENT_DEFINITION,
  ATTACHMENT_CONSTRUCTS,
  ATTACHMENT_CONTEXTS,
  ATTACHMENT_DEVELOPMENT_INFLUENCES,
  ATTACHMENT_EVENT_EXAMPLE,
  ATTACHMENT_EVENT_STAGE_LABELS,
  ATTACHMENT_EVENT_STAGE_ORDER,
  ATTACHMENT_PAIRINGS,
  ATTACHMENT_SECTION_GROUPS,
  ATTACHMENT_SECTIONS,
  ATTACHMENT_SECURITY_CAPACITIES,
  ATTACHMENT_SOURCES,
  ATTACHMENT_SPACE_SIGNALS,
  ATTACHMENT_SUBSTANCE_STATES,
  DEVELOPMENT_TAG,
} from '../src/data/attachment';

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const REQUIRED_SECTIONS = [
  'overview', 'origins', 'relationships', 'conflict', 'communication', 'reassurance',
  'space-and-independence', 'sex-and-intimacy', 'receiving-care', 'separation', 'repair',
  'body-and-nervous-system', 'substances-and-state', 'perspectives', 'toward-security',
  'attachment-event-reflection', 'journal', 'pairings', 'assessment',
];
const REQUIRED_CONTEXTS = [
  'calm-safe', 'ordinary-separation', 'relationship-instability', 'betrayal', 'hostility-yelling',
  'repeated-interruption', 'coercion-threat', 'intoxication', 'withdrawal-comedown',
  'user-intoxicated', 'partner-intoxicated', 'both-intoxicated', 'fatigue', 'overstimulation',
  'acute-stress', 'unclear',
];
const REQUIRED_PAIRINGS = [
  'lower-anxiety-lower-avoidance--lower-anxiety-lower-avoidance',
  'lower-anxiety-lower-avoidance--higher-anxiety-lower-avoidance',
  'lower-anxiety-lower-avoidance--lower-anxiety-higher-avoidance',
  'lower-anxiety-lower-avoidance--higher-anxiety-higher-avoidance',
  'higher-anxiety-lower-avoidance--higher-anxiety-lower-avoidance',
  'higher-anxiety-lower-avoidance--lower-anxiety-higher-avoidance',
  'higher-anxiety-lower-avoidance--higher-anxiety-higher-avoidance',
  'lower-anxiety-higher-avoidance--lower-anxiety-higher-avoidance',
  'lower-anxiety-higher-avoidance--higher-anxiety-higher-avoidance',
  'higher-anxiety-higher-avoidance--higher-anxiety-higher-avoidance',
];
const ALLOWED_RELATIONS = ['related', 'commonly-overlapping', 'conceptually-distinct', 'possible-interaction'];

console.log('--- Attachment Dynamics Data Contracts ---\n');

// Sections
{
  const ids = ATTACHMENT_SECTIONS.map((s) => s.id);
  assert(new Set(ids).size === ids.length, 'section IDs are unique');
  const missing = REQUIRED_SECTIONS.filter((id) => !ids.includes(id as never));
  assert(missing.length === 0, `all 19 required sections exist (${missing.join(', ') || 'none'} missing)`);
  const badGroup = ATTACHMENT_SECTIONS.filter((s) => !ATTACHMENT_SECTION_GROUPS.some((g) => g.id === s.group)).map((s) => s.id);
  assert(badGroup.length === 0, `every section group is registered (${badGroup.join(', ') || 'none'})`);
  const badKind = ATTACHMENT_SECTIONS.filter((s) => s.kind !== 'content' && s.kind !== 'tool').map((s) => s.id);
  assert(badKind.length === 0, `every section declares content or tool (${badKind.join(', ') || 'none'})`);
  assert(ATTACHMENT_SECTIONS.every((s) => s.label.trim() && s.blurb.trim()), 'every section has a label and blurb');
}

// Contexts
{
  const ids = ATTACHMENT_CONTEXTS.map((c) => c.id);
  assert(new Set(ids).size === ids.length, 'context IDs are unique');
  const missing = REQUIRED_CONTEXTS.filter((id) => !ids.includes(id as never));
  assert(missing.length === 0, `all 16 state contexts exist (${missing.join(', ') || 'none'} missing)`);
  const safe = ATTACHMENT_CONTEXTS.find((c) => c.id === 'calm-safe');
  assert(!!safe && safe.mayExplainBehaviourWithoutAttachment === false, 'calm-safe does not claim to explain behaviour on its own');
  const unclear = ATTACHMENT_CONTEXTS.find((c) => c.id === 'unclear');
  assert(!!unclear && unclear.mayExplainBehaviourWithoutAttachment === false, 'unclear does not claim to explain behaviour on its own');
  const explainers = ATTACHMENT_CONTEXTS.filter((c) => c.id !== 'calm-safe' && c.id !== 'unclear');
  assert(explainers.every((c) => c.mayExplainBehaviourWithoutAttachment === true), 'every substantive context declares it may explain behaviour without attachment');
}

// Sources (populated, no fabrication)
{
  assert(ATTACHMENT_SOURCES.length > 0, 'the source registry is populated from the research record');
  const ids = ATTACHMENT_SOURCES.map((s) => s.id);
  assert(new Set(ids).size === ids.length, 'source ids are unique');
  assert(
    ATTACHMENT_SOURCES.every((s) => s.id.trim() && s.title.trim() && s.label.trim() && Array.isArray(s.authors) && (s.year === null || s.year > 1900)),
    'every source has id, title, label, authors, and a valid-or-null year',
  );
}

// Integrated source clusters and honest verification bands
{
  const ids = new Set(ATTACHMENT_SOURCES.map((s) => s.id));
  for (const id of ['fairbairn-2018', 'schindler-2019', 'testa-2023', 'hu-2024', 'groh-2019', 'meuwly-2012', 'grossman-2023']) {
    assert(ids.has(id), `integrated source '${id}' is registered`);
  }
  assert(ATTACHMENT_SOURCES.every((s) => s.doi === null && s.url === null), 'no DOI or URL is invented anywhere in the registry');
  assert(
    ATTACHMENT_SOURCES.filter((s) => s.separateFromScientific === true).length >= 3,
    'polyvagal-theory sources are marked separateFromScientific',
  );
  assert(
    ATTACHMENT_SOURCES.some((s) => s.verification === 'needs-verification') &&
      ATTACHMENT_SOURCES.some((s) => s.verification === 'partially-verified'),
    'unverifiable records use needs-verification/partially-verified rather than being upgraded',
  );
  assert(
    ATTACHMENT_SOURCES.every((s) => s.verified === false),
    'no source is silently upgraded to human-verified',
  );
}

// Constructs + cross-links
{
  assert(ATTACHMENT_CONSTRUCTS.length > 0, 'at least one development construct exists');
  const badEdit = ATTACHMENT_CONSTRUCTS.filter((c) => c.development !== true).map((c) => c.id);
  assert(badEdit.length === 0, 'every construct is flagged development (not final content)');
  assert(
    ATTACHMENT_CONSTRUCTS.every((c) => c.relatedPatterns.every((l) => ALLOWED_RELATIONS.includes(l.relation))),
    'every Pattern cross-link uses a guarded relation (no causes/equals)',
  );
  const unsourced = ATTACHMENT_CONSTRUCTS.flatMap((c) => c.sections.flatMap((s) => s.claims)).filter((claim) => claim.sourceIds.length > 0);
  assert(unsourced.length === 0, 'no development claim invents a source reference');
  const interpretations = ATTACHMENT_CONSTRUCTS.flatMap((c) => c.sections.flatMap((s) => s.claims));
  assert(interpretations.every((c) => c.origin === 'bodysignal-interpretation'), 'development claims are marked as BodySignal interpretations');
  assert(interpretations.every((c) => c.text.includes(DEVELOPMENT_TAG)), 'every development claim carries an unmistakable dev tag');
}

// Pairings — existence and the absence of ranking
{
  const ids = ATTACHMENT_PAIRINGS.map((p) => p.id);
  assert(new Set(ids).size === ids.length, 'pairing IDs are unique');
  const missing = REQUIRED_PAIRINGS.filter((id) => !ids.includes(id as never));
  assert(missing.length === 0, `all 10 pairing configurations exist (${missing.join(', ') || 'none'} missing)`);
  assert(ATTACHMENT_PAIRINGS.every((p) => p.development === false), 'the ten dimensional pairing profiles are production-ready');
  const JSON_KEYS = JSON.stringify(ATTACHMENT_PAIRINGS).toLowerCase();
  const FORBIDDEN = ['compatibility', 'compatible', 'incompatible', 'bestmatch', 'worstmatch', '"rank"', 'rating', 'successprobability', 'riskscore'];
  const leaked = FORBIDDEN.filter((term) => JSON_KEYS.includes(term));
  assert(leaked.length === 0, `pairing data contains no compatibility/ranking fields (${leaked.join(', ') || 'none'})`);
  const positions = new Set(ATTACHMENT_PAIRINGS.flatMap((pairing) => [pairing.participantAPosition, pairing.participantBPosition]));
  assert(positions.size === 4, 'pairing profiles are based on four anxiety/avoidance dimensional regions');
  assert(ATTACHMENT_PAIRINGS.every((pairing) => pairing.label.trim() && pairing.id.includes('--')), 'each profile has a readable title and canonical unordered id');
  assert(ATTACHMENT_PAIRINGS.every((pairing) => !pairing.id.includes('disorganized') && !pairing.label.toLowerCase().includes('toxic')), 'high-high is not equated with disorganization and anxious/avoidant is not labelled toxic');
}

// Event model
{
  assert(ATTACHMENT_EVENT_STAGE_ORDER.length === 12, 'the event model has 12 stages');
  const labelled = ATTACHMENT_EVENT_STAGE_ORDER.every((id) => ATTACHMENT_EVENT_STAGE_LABELS[id]?.trim());
  assert(labelled, 'every event stage has a label');
  const exampleStages = Object.values(ATTACHMENT_EVENT_EXAMPLE.stages);
  assert(exampleStages.length === 12 && exampleStages.every((s) => s.id && s.label), 'the example event populates all 12 stages with ids and labels');
  assert(ATTACHMENT_EVENT_EXAMPLE.development === true, 'the example event is flagged development');
}

// Assessment definition
{
  const items = ATTACHMENT_ASSESSMENT_DEFINITION.items;
  const ids = items.map((i) => i.id);
  assert(new Set(ids).size === ids.length, 'assessment item IDs are unique');
  assert(items.every((i) => i.development === false && i.bodySignalAuthored), 'every item is marked as original production BodySignal copy');
  assert(items.every((i) => i.version === ATTACHMENT_ASSESSMENT_DEFINITION.version && (!i.scored || i.sourceBasis.includes('not an official item'))), 'every item carries a version and scored copy disclaims official instrument wording');
  const bands = new Map<string, number>();
  for (const item of items.filter((entry) => entry.scored)) bands.set(`${item.scope}:${item.dimension}`, (bands.get(`${item.scope}:${item.dimension}`) ?? 0) + 1);
  const thin = Array.from(bands.entries()).filter(([, count]) => count < 3).map(([key]) => key);
  assert(thin.length === 0, `every scope/dimension band has at least 3 items (${thin.join(', ') || 'none'} thin)`);
  const expectedBands = ['general:anxiety', 'general:avoidance', 'current-relationship:anxiety', 'current-relationship:avoidance', 'security:security'];
  const missingBands = expectedBands.filter((key) => !bands.has(key));
  assert(missingBands.length === 0, `all scored dimensional targets are represented (${missingBands.join(', ') || 'none'} missing)`);
  assert(items.filter((item) => item.quick && item.scored).length === 20, 'Quick mode contains twenty scored items');
  assert(items.filter((item) => item.quick && item.scored && item.dimension === 'anxiety' && item.scope === 'general').length === 6, 'Quick covers six general anxiety items');
  assert(items.filter((item) => item.quick && item.scored && item.dimension === 'avoidance' && item.scope === 'general').length === 5, 'Quick covers five general avoidance items within the intended total range');
  assert(items.filter((item) => item.deep && item.scored && item.dimension === 'anxiety' && item.scope === 'general').length === 9, 'Deep covers nine general anxiety items');
  assert(items.filter((item) => item.deep && item.scored && item.dimension === 'avoidance' && item.scope === 'general').length === 9, 'Deep covers nine general avoidance items');
  assert(items.filter((item) => item.deep && item.scored).length === 46, 'Deep mode contains forty-six scored items, including the optional current-relationship band');
  assert(items.filter((item) => item.deep && item.scored && item.band !== 'current-relationship').length === 36, 'Deep without the optional current-relationship band contains thirty-six scored items');
  assert(items.filter((item) => item.deep && item.scored && item.band === 'current-relationship').length === 10, 'current-relationship scoring is optional and kept in a distinct band');
  assert(items.filter((item) => !item.scored).every((item) => item.band === 'context-state-check' || item.band === 'recent-interaction'), 'context and recent-interaction prompts are unscored');
}

// Terminology discipline — no misleading attachment vocabulary in the source
{
  const sources = [
    'src/types/attachment.ts',
    'src/lib/attachment/scoring.ts',
    'src/data/attachment/contexts.ts',
    'src/data/attachment/constructs.ts',
    'src/data/attachment/pairings.ts',
    'src/data/attachment/orContext.ts',
  ];
  const combined = sources.map((path) => read(path)).join('\n');
  const disorganizationEquivalences = combined
    .split('\n')
    .filter((line) => /disorganiz/i.test(line))
    .filter((line) => !/\b(no|not|never|separate|distinct|less settled|rather than)\b/i.test(line));
  assert(disorganizationEquivalences.length === 0, 'nothing equates high anxiety + high avoidance with disorganized attachment');
  assert(!/\b(clinical|diagnostic)\s+(cutoff|cut-off|threshold)\b/i.test(combined) || /not a clinical threshold/i.test(combined), 'no clinical cutoff constant is introduced');
  assert(!/\bexport const (CLINICAL_|DIAGNOSTIC_|.*CUTOFF)/.test(combined), 'no exported clinical/diagnostic constant exists');
  assert(!/\bdisorder\b/i.test(combined), 'no disorder language is present');
}

// Withdrawal / space is never automatically avoidance
{
  assert(ATTACHMENT_SPACE_SIGNALS.length > 0, 'space signals exist as development fixtures');
  assert(
    ATTACHMENT_SPACE_SIGNALS.every((signal) => signal.interpretation === null),
    'a space signal stores no healthy/unhealthy or avoidant classification',
  );
  const serialized = JSON.stringify(ATTACHMENT_SPACE_SIGNALS).toLowerCase();
  assert(!/"?avoidant"?\s*:/.test(serialized) && !/attachmentstyle|deactivation/.test(serialized), 'space data carries no avoidance-classification field');
  const communicated = ATTACHMENT_SPACE_SIGNALS.find((s) => s.communicated === true && s.returned === true);
  assert(!!communicated && !!communicated.purpose, 'a communicated, return-ending pause is representable without a verdict');
  assert(
    ATTACHMENT_SPACE_SIGNALS.some((s) => s.communicated === false && s.recurringPattern === true),
    'repeated unannounced exits are representable as a distinct shape',
  );
}

// Substance state stays distinct from baseline orientation
{
  assert(ATTACHMENT_SUBSTANCE_STATES.length >= 6, 'the substance-state vocabulary covers the key states');
  const ids = ATTACHMENT_SUBSTANCE_STATES.map((s) => s.id);
  for (const required of ['sober-baseline', 'intoxicated', 'withdrawal-comedown', 'early-recovery', 'partner-intoxicated', 'both-intoxicated']) {
    assert(ids.includes(required as never), `substance state '${required}' exists`);
  }
  assert(
    ATTACHMENT_SUBSTANCE_STATES.filter((s) => s.id !== 'sober-baseline' && s.id !== 'unknown').every((s) => s.notBaselineOrientation),
    'altered states are flagged as not baseline orientation',
  );
  const substanceContexts = ATTACHMENT_CONTEXTS.filter((c) => c.category === 'substance');
  assert(substanceContexts.length >= 5, 'substance contexts are modelled separately from orientation');
}

// Security capacities are positive and independent
{
  assert(ATTACHMENT_SECURITY_CAPACITIES.length >= 8, 'the security-capacity vocabulary is present');
  const ids = ATTACHMENT_SECURITY_CAPACITIES.map((c) => c.id);
  for (const required of ['direct-support-seeking', 'receiving-care', 'repair', 'communicated-space', 're-engagement']) {
    assert(ids.includes(required as never), `security capacity '${required}' exists`);
  }
  assert(ATTACHMENT_SECURITY_CAPACITIES.every((c) => c.development === true && c.description.trim()), 'every security capacity is a development scaffold with a description');
}

// Developmental influence is never deterministic
{
  assert(ATTACHMENT_DEVELOPMENT_INFLUENCES.length > 0, 'development-influence entries exist');
  assert(ATTACHMENT_DEVELOPMENT_INFLUENCES.every((entry) => entry.deterministic === false), 'no developmental entry claims causation');
  assert(
    ATTACHMENT_DEVELOPMENT_INFLUENCES.some((entry) => entry.kind === 'later-relational-learning') &&
      ATTACHMENT_DEVELOPMENT_INFLUENCES.some((entry) => entry.kind === 'relationship-specific-change'),
    'development data represents later learning and relationship-specific change',
  );
}

// Assessment item metadata (baseline vs safe/conflict, state/substance)
{
  const items = ATTACHMENT_ASSESSMENT_DEFINITION.items;
  assert(items.some((i) => i.condition === 'baseline'), 'scored items use the calm/sober baseline guidance');
  assert(items.some((i) => i.condition === 'safe-calm'), 'an item asks about safe/calm closeness');
  assert(items.some((i) => i.condition === 'conflict'), 'an item asks about conflict / re-engagement');
  assert(items.some((i) => i.band === 'recent-interaction' && !i.scored), 'recent conflict context is asked in an unscored band');
  assert(items.some((i) => i.stateSensitive === true), 'state-sensitive items are flagged');
  assert(items.some((i) => !i.scored && i.band === 'context-state-check'), 'substance state is represented by unscored context items');
  assert(items.filter((i) => !i.scored && i.band === 'context-state-check').length >= 2, 'the context/state band includes more than one prompt');
  assert(items.some((i) => !!i.securityCapacity), 'items can target a security-capacity domain');
  assert(items.every((i) => Array.isArray(i.sourceIds)), 'evidence/source metadata is optional but supported on every item');
  assert(items.every((i) => i.allowNonNumeric !== false), 'honest opt-outs remain available on the development items');
  assert(
    items.some((i) => i.scope === 'current-relationship' && i.relationshipTarget === 'current-romantic-partner'),
    'current-relationship items name a relationship target',
  );
}

// Saved attachment answers surface in the journal's normal navigation
{
  const journal = read('src/components/SomaticJournalPanel.tsx');
  const prompt = read('src/components/attachment/AttachmentReflectionPrompt.tsx');
  assert(/loadAttachmentReflections/.test(journal), 'the journal loads the owner-scoped attachment reflection list');
  assert(/Saved reflections/.test(journal) && /Attachment Reflections/.test(journal), 'saved attachment answers appear under Saved reflections in the journal');
  assert(/Edit in topic/.test(journal) && /bodysignal:attachment-section/.test(journal), 'a journal answer offers Edit in topic through the app-level section event');
  assert(/rec\.prompts\[id\]/.test(journal) && /rec\.answers\[id\]/.test(journal) && /rec\.sectionTitle/.test(journal) && /rec\.date/.test(journal), 'the journal carries question, answer, topic, and date together');
  assert(/Find it anytime under Saved reflections in your journal/.test(prompt), 'the save confirmation tells the reader where the answer lives');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
