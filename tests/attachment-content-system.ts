/**
 * Attachment Dynamics content-system governance.
 *
 * Guards the architecture that the final authoring pass will work against:
 *  - the authoring manifest covers every production-target section
 *  - every assessment band declares intent and never silently mixes scopes
 *  - every item family maps to a construct
 *  - security capacities avoid diagnostic language
 *  - dimensions stay primary and descriptive profiles stay secondary
 *  - context/substance qualifiers never alter stored trait scores
 *  - source tiers and content status support production governance
 *  - cross-links cannot use equivalence/causation relations
 *  - perspectives are marked separate from scientific attachment content
 *  - N/A stays non-numeric and no validated-cutoff language is introduced
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ATTACHMENT_ASSESSMENT_BANDS,
  ATTACHMENT_ASSESSMENT_BLUEPRINT,
  ATTACHMENT_ASSESSMENT_LENGTH_PROFILES,
  ATTACHMENT_AUTHORING_MANIFEST,
  ATTACHMENT_AUTHORING_TARGETS,
  ATTACHMENT_CLAIM_PROHIBITIONS,
  ATTACHMENT_CLAIM_STRENGTHS,
  ATTACHMENT_CONSTRUCTS,
  ATTACHMENT_CONTENT_MODES,
  ATTACHMENT_CONTENT_STATUSES,
  ATTACHMENT_ITEM_FAMILIES,
  ATTACHMENT_PERSPECTIVE_FRAMES,
  ATTACHMENT_PRODUCTION_STATUSES,
  ATTACHMENT_REQUIRED_AUTHORING_SECTIONS,
  ATTACHMENT_SECURITY_CAPACITIES,
  ATTACHMENT_SECTIONS,
  ATTACHMENT_SOURCE_CONFLICTS,
  ATTACHMENT_SOURCE_TIERS,
  DEVELOPMENT_TAG,
  getAttachmentAssessmentDefinition,
  getAttachmentSourceCoverage,
  summarizeAttachmentAuthoringReadiness,
} from '../src/data/attachment';
import { scoreAttachmentAssessment } from '../src/lib/attachment/scoring';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

/** True when every mention of a clinical cutoff/threshold is a NEGATION. */
function clinicalLanguageIsNegated(source: string): boolean {
  return source
    .split('\n')
    .filter((line) => /clinical\s+(cutoff|cut-off|threshold)/i.test(line) || /\bvalidated cut-?off\b/i.test(line))
    .every((line) => /\b(no|not|never|explicitly NOT)\b/i.test(line));
}

console.log('--- Attachment Dynamics Content System ---\n');

// 1. Authoring manifest covers every production-target section
{
  const sections = ATTACHMENT_AUTHORING_TARGETS.map((target) => target.sectionId);
  const missing = ATTACHMENT_REQUIRED_AUTHORING_SECTIONS.filter((id) => !sections.includes(id));
  assert(missing.length === 0, `the manifest covers every production-target section (${missing.join(', ') || 'none'} missing)`);
  const contentSections = ATTACHMENT_SECTIONS.filter((section) => section.kind === 'content').map((section) => section.id);
  const uncovered = contentSections.filter((id) => !sections.includes(id));
  assert(uncovered.length === 0, `every content section has an authoring target (${uncovered.join(', ') || 'none'} uncovered)`);
  assert(ATTACHMENT_AUTHORING_MANIFEST.version.trim().length > 0, 'the manifest is versioned');
  assert(ATTACHMENT_AUTHORING_MANIFEST.development === false, 'the completed authoring manifest is not marked development');
  assert(ATTACHMENT_AUTHORING_TARGETS.every((target) => target.status === 'production' && target.development === false), 'every manifest target is production and non-development');
  assert(ATTACHMENT_AUTHORING_TARGETS.find((target) => target.id === 'pairings')?.status === 'production' && ATTACHMENT_AUTHORING_TARGETS.find((target) => target.id === 'pairings')?.development === false, 'Pairings is the new production target');
  assert(['assessment', 'results-comparison', 'journey-across-time'].every((id) => ATTACHMENT_AUTHORING_TARGETS.find((target) => target.id === id)?.status === 'production' && ATTACHMENT_AUTHORING_TARGETS.find((target) => target.id === id)?.development === false), 'assessment, Results & Comparison, and Journey are production targets');
}

// 2. Every assessment band has defined intent
{
  assert(ATTACHMENT_ASSESSMENT_BLUEPRINT.bands.length >= 5, 'the blueprint defines every band');
  assert(ATTACHMENT_ASSESSMENT_BANDS.every((band) => band.intent.trim().length > 12), 'every band states a real intent');
  assert(
    ATTACHMENT_ASSESSMENT_BANDS.filter((band) => band.qualifiesInterpretationOnly).every((band) => !band.contributesToScore),
    'a band that only qualifies interpretation never contributes to a score',
  );
  assert(
    ATTACHMENT_ASSESSMENT_BANDS.some((band) => band.id === 'context-state-check' && band.qualifiesInterpretationOnly),
    'the context/state band is unscored and only qualifies interpretation',
  );
}

// 3. Every item family maps to a construct
{
  assert(ATTACHMENT_ITEM_FAMILIES.length > 0, 'item families exist');
  assert(
    ATTACHMENT_ITEM_FAMILIES.every((family) => family.construct.trim() && family.measures.trim() && family.mustNotMeasure.length > 0),
    'every item family declares its construct, intent, and what it must not measure',
  );
  assert(
    ATTACHMENT_ITEM_FAMILIES.every((family) => family.targetItemCount[0] <= family.targetItemCount[1]),
    'every family has a coherent target item range',
  );
}

// 4. No item family silently mixes scopes
{
  const mixed = ATTACHMENT_ITEM_FAMILIES.filter(
    (family) => family.scopeCompatibility.includes('state') && family.scopeCompatibility.length > 1,
  ).map((family) => family.id);
  assert(mixed.length === 0, `no item family mixes state with trait scopes (${mixed.join(', ') || 'none'})`);
  const undeclared = ATTACHMENT_ITEM_FAMILIES.filter((family) => family.scopeCompatibility.length === 0).map((family) => family.id);
  assert(undeclared.length === 0, `every item family declares its scope compatibility (${undeclared.join(', ') || 'none'})`);
}

// 5. Security capacities and families avoid diagnostic terminology
{
  const source = `${read('src/data/attachment/security.ts')}\n${read('src/data/attachment/securityComposites.ts')}\n${read('src/data/attachment/itemFamilies.ts')}`;
  assert(!/\bdisorder\b/i.test(source), 'security data uses no disorder language');
  assert(clinicalLanguageIsNegated(source), 'security data uses no clinical cutoff language');
  assert(/BodySignal-created|bodysignal-created/i.test(read('src/data/attachment/securityComposites.ts')), 'composites are labelled BodySignal-created');
  assert(ATTACHMENT_SECURITY_CAPACITIES.every((capacity) => capacity.development === true), 'capacities remain development scaffolds');
}

// 6 & 7. Dimensions primary, descriptive profile secondary
{
  const definition = getAttachmentAssessmentDefinition();
  const responses = definition.items.map((item) => ({ itemId: item.id, value: item.reverseScored ? 1 : 5 }));
  const result = scoreAttachmentAssessment(definition, responses, { relationshipTarget: { id: 'current-romantic-partner' } });
  assert(result.scores.length > 0, 'the result carries dimensional scores as its primary content');
  assert(result.overlay === null || result.overlay.overlay === true, 'any descriptive overlay is flagged as an overlay, never the result');
  assert(scoreAttachmentAssessment(definition, responses, { showDescriptiveProfile: false }).overlay === null, 'the descriptive profile can be suppressed');
}

// 8. High anxiety + high avoidance is not disorganized
{
  const definition = getAttachmentAssessmentDefinition();
  const responses = definition.items.map((item) => ({ itemId: item.id, value: item.reverseScored ? 1 : 5 }));
  const result = scoreAttachmentAssessment(definition, responses, { relationshipTarget: { id: 'current-romantic-partner' } });
  assert(result.overlay?.position === 'higher-anxiety-higher-avoidance', 'high-high resolves to a dimensional position');
  const combined = `${result.overlay?.label ?? ''} ${result.overlay?.note ?? ''}`;
  assert(!/disorganiz/i.test(combined), 'high-high never maps to disorganized attachment');
}

// 9 & 10. Context and substance qualifiers never alter stored trait scores
{
  const definition = getAttachmentAssessmentDefinition();
  const responses = definition.items.map((item) => ({ itemId: item.id, value: item.reverseScored ? 1 : 4 }));
  const plain = scoreAttachmentAssessment(definition, responses);
  const qualified = scoreAttachmentAssessment(definition, responses, {
    contextIds: ['hostility-yelling', 'acute-stress'],
    substanceState: 'withdrawal-comedown',
  });
  assert(JSON.stringify(plain.scores) === JSON.stringify(qualified.scores), 'context qualifiers never alter stored trait scores');
  assert(qualified.substanceState === 'withdrawal-comedown', 'the substance state is stored as its own field');
  assert(
    qualified.interpretationReadiness.reasons.includes('heavy-substance-state-contamination'),
    'substance contamination surfaces in readiness, not in the scores',
  );
}

// 11. Source-tier metadata exists where required
{
  assert(ATTACHMENT_SOURCE_TIERS.length === 4, 'four source tiers are defined');
  assert(
    ATTACHMENT_SOURCE_TIERS.find((tier) => tier.tier === 4)?.bodySignalCreated === true,
    'the synthesis tier is marked BodySignal-created',
  );
  assert(
    ATTACHMENT_AUTHORING_TARGETS.every((target) => target.requiredSourceTier >= 1 && target.requiredSourceTier <= 4),
    'every authoring target declares a valid source tier',
  );
  const highSensitivity = ATTACHMENT_AUTHORING_TARGETS.filter((target) => target.claimSensitivity === 'high');
  assert(
    highSensitivity.every((target) => target.requiredSourceTier <= 2),
    'high-sensitivity targets require Tier 1/2 sources',
  );
  assert(
    ATTACHMENT_ITEM_FAMILIES.every((family) => family.sourceTierRequired >= 1 && family.sourceTierRequired <= 4),
    'every item family declares a required source tier',
  );
}

// 12. Content status supports production governance
{
  assert(ATTACHMENT_CONTENT_STATUSES.includes('production') && ATTACHMENT_CONTENT_STATUSES.includes('research-reviewed'), 'the workflow includes review and production states');
  assert(ATTACHMENT_CONTENT_MODES.length >= 6, 'all content modes are registered');
  assert(
    ATTACHMENT_CLAIM_STRENGTHS.filter((strength) => strength.needsStrongSource).length >= 2,
    'well-supported and plausible claims require strong sources',
  );
  const productionWithoutFlag = ATTACHMENT_AUTHORING_TARGETS.filter(
    (target) => ATTACHMENT_PRODUCTION_STATUSES.includes(target.status) && target.development === true,
  );
  assert(productionWithoutFlag.length === 0, 'a production target can never still carry a development marker');
}

// 13. Cross-links cannot use equivalence/causation
{
  const allowed = ['related', 'commonly-overlapping', 'conceptually-distinct', 'possible-interaction'];
  const links = ATTACHMENT_CONSTRUCTS.flatMap((construct) => construct.relatedPatterns);
  assert(links.length > 0, 'construct cross-links exist');
  assert(links.every((link) => allowed.includes(link.relation)), 'every Pattern cross-link uses a guarded relation');
  const source = read('src/data/attachment/constructs.ts');
  assert(!/relation:\s*'(causes|equals|same-as|equivalent)'/.test(source), 'no equivalence or causation relation exists in the data');
}

// 14. Perspectives are marked separate from science
{
  assert(ATTACHMENT_PERSPECTIVE_FRAMES.length > 0, 'perspective frames are registered');
  assert(
    ATTACHMENT_PERSPECTIVE_FRAMES.filter((frame) => frame.kind !== 'scientific-attachment').every((frame) => frame.separateFromScience),
    'every non-scientific perspective is marked separate from science',
  );
  assert(
    ATTACHMENT_PERSPECTIVE_FRAMES.some((frame) => frame.kind === 'scientific-attachment' && frame.separateFromScience === false),
    'the scientific frame is the only frame presented as evidence',
  );
}

// 15. N/A stays non-numeric
{
  const definition = getAttachmentAssessmentDefinition();
  const optOut = { itemId: definition.items[0].id, value: null, nonNumericReason: 'not-applicable' as const };
  const result = scoreAttachmentAssessment(definition, [optOut]);
  const anxiety = result.scores.find((score) => score.scope === 'general' && score.dimension === 'anxiety');
  assert(anxiety?.excludedByReason['not-applicable'] === 1, 'an opt-out is recorded as a non-numeric reason');
  assert(anxiety?.answeredCount === 0 && anxiety?.mean === null, 'an opt-out never becomes a numeric answer');
}

// 16. No validated-cutoff language
{
  const readiness = read('src/data/attachment/readiness.ts');
  const scoring = read('src/lib/attachment/scoring.ts');
  assert(/product heuristic|product heuristics|NOT validated/i.test(readiness), 'readiness heuristics are labelled as product heuristics');
  assert(clinicalLanguageIsNegated(readiness + scoring), 'no clinical cutoff language is introduced');
  assert(!/\b(validated|psychometric) cut-?off\b/i.test(readiness), 'no heuristic is presented as a validated cut-off');
  assert(!/disorder/i.test(readiness + scoring), 'no disorder language is introduced');
}

// 17. Claim prohibitions and preserved disagreements are governance data
{
  assert(ATTACHMENT_CLAIM_PROHIBITIONS.length >= 17, 'the prohibition registry covers substance, physiology, and Pairings claims');
  assert(ATTACHMENT_CLAIM_PROHIBITIONS.some((entry) => entry.id === 'prohibit-pairing-predicts-success'), 'Pairings outcome predictions are prohibited');
  assert(
    ATTACHMENT_CLAIM_PROHIBITIONS.every((entry) => entry.development === true),
    'every prohibition is still a development scaffold',
  );
  assert(
    ATTACHMENT_CLAIM_PROHIBITIONS.some((entry) => entry.domain === 'substance-state') &&
      ATTACHMENT_CLAIM_PROHIBITIONS.some((entry) => entry.domain === 'body-and-nervous-system'),
    'both governed domains have prohibitions',
  );
  assert(ATTACHMENT_SOURCE_CONFLICTS.length >= 4, 'the disagreement registry is populated');
  assert(
    ATTACHMENT_SOURCE_CONFLICTS.every((entry) => entry.development === true && entry.conservativeResolution.trim().length > 20),
    'every preserved disagreement records a conservative resolution',
  );
}

// 18. The integrated targets are partially ready and never fully ready
{
  const summary = summarizeAttachmentAuthoringReadiness();
  assert(summary.blocked === 0, 'no target is blocked after integration');
  assert(summary.p0BlockingGapIds.length === 0, 'no P0 blocking gap remains');
  for (const targetId of ['substance-state', 'body-and-nervous-system']) {
    const entry = getAttachmentSourceCoverage(targetId);
    assert(entry?.authoringReadiness === 'partially-ready', `${targetId} is partially ready`);
    assert(entry?.authoringReadiness !== 'ready', `${targetId} is not fully ready`);
    assert((entry?.gaps.length ?? 0) > 0, `${targetId} names its remaining gaps`);
  }
}

// 19. Substance state stays a stored qualifier and its limits stay explicit
{
  const substance = getAttachmentSourceCoverage('substance-state');
  const gaps = substance?.gaps ?? [];
  for (const required of ['gap-acute-intoxication-interaction', 'gap-withdrawal-comedown-attachment', 'gap-stimulant-state-attachment', 'gap-craving-relationship-behavior', 'gap-partner-intoxication-dyadic']) {
    assert(gaps.includes(required), `substance-state records '${required}'`);
  }
  assert(
    ATTACHMENT_CLAIM_PROHIBITIONS.some((entry) => entry.id === 'prohibit-substance-state-feeds-trait-score'),
    'substance state is explicitly barred from the trait score',
  );
}

// Scaffold markers remain accurate as the first production batch lands
{
  const productionTargets = ATTACHMENT_AUTHORING_TARGETS.filter((target) => ATTACHMENT_PRODUCTION_STATUSES.includes(target.status));
  assert(productionTargets.length > 0, 'at least one authoring target has reached production');
  assert(
    productionTargets.every((target) => target.development === false),
    'every production authoring target clears its development marker',
  );
  assert(
    ATTACHMENT_AUTHORING_TARGETS.filter((target) => target.development === true).every(
      (target) => !ATTACHMENT_PRODUCTION_STATUSES.includes(target.status),
    ),
    'no target still marked development is claimed as production',
  );
  assert(ATTACHMENT_ASSESSMENT_LENGTH_PROFILES.every((profile) => profile.development === false), 'Quick and Deep length profiles are production definitions');
  assert(ATTACHMENT_ASSESSMENT_LENGTH_PROFILES.find((profile) => profile.id === 'quick')?.targetScoredItems[0] === 16 && ATTACHMENT_ASSESSMENT_LENGTH_PROFILES.find((profile) => profile.id === 'deep')?.targetScoredItems[1] === 48, 'length profiles preserve the intended Quick and Deep item-count ranges');
  assert(ATTACHMENT_AUTHORING_TARGETS.every((target) => !target.development), 'remaining development authoring targets are zero');
  assert(ATTACHMENT_AUTHORING_MANIFEST.development === false, 'completed manifest is explicitly production-ready');
  assert(read('src/data/attachment/common.ts').includes(DEVELOPMENT_TAG), 'the development tag is still defined');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
