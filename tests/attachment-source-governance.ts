/**
 * Attachment Dynamics source governance.
 *
 * Verifies the research-governance layer:
 *  - the source registry is populated with metadata-bearing, non-fabricated records
 *  - every authoring target has a coverage entry, and high-sensitivity targets
 *    have Tier 1/2 cover or an explicit gap
 *  - no target remains blocked after the substance/physiology integration, and
 *    neither integrated target is fully ready
 *  - practical Tier 3 sources never satisfy a Tier 1 requirement
 *  - coverage/gap references resolve to real ids
 *  - the readiness summary reports the P0 blocking gaps (now resolved)
 *  - DeepSeek/Qwen disagreements are preserved with conservative resolutions
 *  - HRV cannot become an attachment scoring input and polyvagal stays separate
 *  - substance state never feeds trait attachment scoring
 *  - configuration ids are purely dimensional and carry no style aliases
 *  - governance docs state correlation != causation and high-high != disorganized
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ATTACHMENT_AUTHORED_MODULES,
  ATTACHMENT_AUTHORING_TARGETS,
  ATTACHMENT_CLAIM_PROHIBITIONS,
  ATTACHMENT_ITEM_FAMILIES,
  ATTACHMENT_PAIRINGS,
  ATTACHMENT_RESEARCH_GAPS,
  ATTACHMENT_SOURCE_CONFLICTS,
  ATTACHMENT_SOURCE_COVERAGE,
  ATTACHMENT_SOURCES,
  getAttachmentAssessmentDefinition,
  getAttachmentSourceCoverage,
  summarizeAttachmentAuthoringReadiness,
} from '../src/data/attachment';
import { ATTACHMENT_SOURCE_TIERS } from '../src/data/attachment/contentModes';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const sourceById = new Map(ATTACHMENT_SOURCES.map((source) => [source.id, source]));
const targetIds = new Set(ATTACHMENT_AUTHORING_TARGETS.map((target) => target.id));
const gapIds = new Set(ATTACHMENT_RESEARCH_GAPS.map((gap) => gap.id));

console.log('--- Attachment Dynamics Source Governance ---\n');

// 1. Every source has core metadata
{
  assert(ATTACHMENT_SOURCES.length > 0, 'the source registry is populated');
  const incomplete = ATTACHMENT_SOURCES.filter(
    (source) =>
      !source.id.trim() ||
      !source.title.trim() ||
      !source.label.trim() ||
      !Array.isArray(source.authors) ||
      (source.year !== null && source.year <= 1900) ||
      !source.verification ||
      ![1, 2, 3, 4].includes(source.tier),
  ).map((source) => source.id);
  assert(incomplete.length === 0, `every source has id/title/label/authors/tier/verification (${incomplete.join(', ') || 'none'} incomplete)`);
  assert(
    ATTACHMENT_SOURCES.every((source) => source.topics.length > 0 && source.evidenceUse.trim().length > 0),
    'every source declares topics and its permitted evidence use',
  );
  assert(
    ATTACHMENT_SOURCES.every((source) => source.usedByTargetIds.every((id) => targetIds.has(id))),
    'every source usedByTargetIds reference resolves to a manifest target',
  );
}

// 2. No fabricated DOI/URL
{
  const badDoi = ATTACHMENT_SOURCES.filter((source) => source.doi !== null && !/^10\.\d{4,9}\//.test(source.doi)).map((s) => s.id);
  const badUrl = ATTACHMENT_SOURCES.filter((source) => source.url !== null && !/^https?:\/\//.test(source.url)).map((s) => s.id);
  const placeholder = ATTACHMENT_SOURCES.filter((source) =>
    /example\.com|placeholder|todo|tbd|xxxx/i.test(`${source.doi ?? ''} ${source.url ?? ''} ${source.notes ?? ''}`),
  ).map((s) => s.id);
  assert(badDoi.length === 0 && badUrl.length === 0, 'no source carries a malformed DOI/URL');
  assert(placeholder.length === 0, `no source carries a placeholder DOI/URL/note (${placeholder.join(', ') || 'none'})`);
  assert(
    ATTACHMENT_SOURCES.some((source) => source.doi === null && source.url === null),
    'unknown DOI/URL is represented as null rather than invented',
  );
}

// 3. Every authoring target has a coverage entry
{
  const covered = new Set(ATTACHMENT_SOURCE_COVERAGE.map((entry) => entry.targetId));
  const missing = ATTACHMENT_AUTHORING_TARGETS.filter((target) => !covered.has(target.id)).map((target) => target.id);
  assert(missing.length === 0, `every authoring target has a source coverage entry (${missing.join(', ') || 'none'} missing)`);
  assert(
    ATTACHMENT_SOURCE_COVERAGE.length === ATTACHMENT_AUTHORING_TARGETS.length,
    'coverage entries and authoring targets are one-to-one',
  );
}

// 4. High-sensitivity targets need Tier 1/2 cover or an explicit gap
{
  const high = ATTACHMENT_AUTHORING_TARGETS.filter((target) => target.claimSensitivity === 'high');
  const coverageByTarget = new Map(ATTACHMENT_SOURCE_COVERAGE.map((entry) => [entry.targetId, entry]));
  const unsupported = high.filter((target) => {
    const entry = coverageByTarget.get(target.id);
    if (!entry) return true;
    const strongCover = entry.currentCoverage === 'strong' || entry.currentCoverage === 'adequate';
    return !strongCover && entry.gaps.length === 0;
  }).map((target) => target.id);
  assert(unsupported.length === 0, `every high-sensitivity target has Tier 1/2 cover or an explicit gap (${unsupported.join(', ') || 'none'})`);
  assert(coverageByTarget.size === ATTACHMENT_AUTHORING_TARGETS.length, 'every target resolves to a coverage entry');
}

// 5. Substance State and Body & Nervous System are integrated out of blocked
{
  const blocked = ATTACHMENT_SOURCE_COVERAGE.filter((entry) => entry.authoringReadiness === 'blocked');
  assert(blocked.length === 0, `no target remains blocked now the substance and physiology research is integrated (${blocked.map((e) => e.targetId).join(', ') || 'none'})`);
  const targetById = new Map(ATTACHMENT_AUTHORING_TARGETS.map((target) => [target.id, target]));
  const productionTargets = ATTACHMENT_AUTHORING_TARGETS.filter((target) => target.status === 'production').map((target) => target.id).sort();
  // Production is the authored registry plus the production assessment tool.
  // Evidence-limited modules retain their open research gaps; production status
  // never promotes source readiness.
  const expectedProduction = [
    'anxiety-and-avoidance',
    'assessment',
    'attachment-event-reflection',
    'attachment-or-context',
    'body-and-nervous-system',
    'communication',
    'conflict',
    'context-and-activation',
    'development-and-origins',
    'digital-communication',
    'journey-across-time',
    'journal-reflection',
    'overview',
    'perspectives',
    'reassurance-and-pursuit',
    'receiving-care',
    'relationships',
    'repair-and-reconnection',
    'results-comparison',
    'secure-functioning',
    'separation-and-breakups',
    'sex-and-intimacy',
    'space-and-independence',
    'substance-state',
    'toward-greater-security',
    'working-models',
    'pairings',
  ].sort();
  assert(
    JSON.stringify(productionTargets) === JSON.stringify(expectedProduction),
    `only the approved authored batches are marked production (${productionTargets.join(', ') || 'none'})`,
  );
  assert(productionTargets.length === 27, `the 26 authored modules plus the assessment tool are production targets (${productionTargets.length})`);
  assert(
    productionTargets.filter((id) => id !== 'assessment').every((id) => ATTACHMENT_AUTHORED_MODULES.some((module) => module.id === id)) && !ATTACHMENT_AUTHORED_MODULES.some((module) => module.id === 'assessment'),
    'every production educational target has authored copy and assessment remains a tool',
  );
  const pairings = getAttachmentSourceCoverage('pairings');
  assert(pairings?.authoringReadiness === 'partially-ready' && pairings.gaps.includes('gap-pair-specific-outcomes'), 'Pairings is production while its direct-pairing evidence gap remains open');
  const syntheses = ['digital-communication', 'sex-and-intimacy'];
  const overClaimedSynthesis = syntheses.filter((id) => targetById.get(id)?.development !== false);
  assert(overClaimedSynthesis.length === 0, 'the evidence-limited synthesis modules are production with their gaps still open');
  const productionWithoutModule = productionTargets.filter((id) => !ATTACHMENT_AUTHORED_MODULES.some((module) => module.id === id));
  assert(productionWithoutModule.length === 1 && productionWithoutModule[0] === 'assessment', `only the production assessment tool is not an authored module (${productionWithoutModule.join(', ') || 'none'})`);
  const productionStillBlocked = productionTargets.filter((id) => targetById.get(id)?.development !== false);
  assert(productionStillBlocked.length === 0, 'no production target still carries a development marker');
  const substance = ATTACHMENT_SOURCE_COVERAGE.find((entry) => entry.targetId === 'substance-state');
  const body = ATTACHMENT_SOURCE_COVERAGE.find((entry) => entry.targetId === 'body-and-nervous-system');
  const context = ATTACHMENT_SOURCE_COVERAGE.find((entry) => entry.targetId === 'context-and-activation');
  const orContext = ATTACHMENT_SOURCE_COVERAGE.find((entry) => entry.targetId === 'attachment-or-context');
  assert(substance?.authoringReadiness === 'partially-ready', 'substance-state is partially ready');
  assert(body?.authoringReadiness === 'partially-ready', 'body-and-nervous-system is partially ready');
  assert(context?.authoringReadiness === 'partially-ready', 'context-and-activation is partially ready');
  assert(orContext?.authoringReadiness === 'partially-ready', 'attachment-or-context is partially ready');
  assert(
    [substance, body, context, orContext].every((entry) => entry?.authoringReadiness !== 'ready'),
    'production status never promotes the body/state/context cluster to fully ready',
  );
  assert(
    [substance, body, context, orContext].every((entry) => (entry?.gaps.length ?? 0) > 0),
    'every body/state/context target keeps at least one open research gap',
  );
}

// 6. Practical Tier 3 sources never satisfy a Tier 1 requirement
{
  const practicalIds = new Set(ATTACHMENT_SOURCES.filter((source) => source.tier >= 3).map((source) => source.id));
  const violations = ATTACHMENT_SOURCE_COVERAGE.filter(
    (entry) => entry.requiredTier <= 1 && entry.primarySourceIds.some((id) => practicalIds.has(id)),
  ).map((entry) => entry.targetId);
  assert(violations.length === 0, `no Tier 1 requirement rests on a practical source (${violations.join(', ') || 'none'})`);
  assert(ATTACHMENT_SOURCE_TIERS.find((tier) => tier.tier === 3)?.bodySignalCreated === false, 'Tier 3 is not treated as BodySignal-created');
  assert(
    ATTACHMENT_SOURCES.filter((source) => source.tier === 3).every((source) => source.cautions && source.cautions.length > 0),
    'every practical source carries an explicit caution',
  );
}

// 7. All source ids referenced by coverage exist
{
  const referenced = ATTACHMENT_SOURCE_COVERAGE.flatMap((entry) => [...entry.primarySourceIds, ...entry.supportingSourceIds]);
  const missing = Array.from(new Set(referenced)).filter((id) => !sourceById.has(id));
  assert(missing.length === 0, `every source id referenced by coverage exists (${missing.join(', ') || 'none'} missing)`);
}

// 8. All target ids referenced by coverage exist
{
  const missing = ATTACHMENT_SOURCE_COVERAGE.filter((entry) => !targetIds.has(entry.targetId)).map((entry) => entry.targetId);
  assert(missing.length === 0, `every coverage targetId exists in the manifest (${missing.join(', ') || 'none'} missing)`);
}

// 9. Research gap target ids and coverage gaps resolve
{
  const badTargets = ATTACHMENT_RESEARCH_GAPS.flatMap((gap) => gap.affectedTargetIds).filter((id) => !targetIds.has(id));
  assert(badTargets.length === 0, `every research-gap affectedTargetId exists (${badTargets.join(', ') || 'none'} missing)`);
  const badGaps = ATTACHMENT_SOURCE_COVERAGE.flatMap((entry) => entry.gaps).filter((id) => !gapIds.has(id));
  assert(badGaps.length === 0, `every coverage gap id resolves to a research gap (${badGaps.join(', ') || 'none'} missing)`);
  assert(ATTACHMENT_RESEARCH_GAPS.every((gap) => gap.whyItMatters.trim() && gap.neededSourceType.trim()), 'every research gap explains why and what is needed');
}

// 10. Readiness counts and the resolved P0 blocking gaps
{
  const summary = summarizeAttachmentAuthoringReadiness();
  assert(summary.total === ATTACHMENT_AUTHORING_TARGETS.length, 'the readiness summary counts every target');
  assert(summary.ready + summary.partiallyReady + summary.researchNeeded + summary.blocked === summary.total, 'readiness counts are exhaustive');
  const expectedP0 = ATTACHMENT_RESEARCH_GAPS.filter((gap) => gap.priority === 'P0' && gap.blocking).map((gap) => gap.id).sort();
  assert(JSON.stringify([...summary.p0BlockingGapIds].sort()) === JSON.stringify(expectedP0), 'the summary reports exactly the P0 blocking gaps');
  assert(summary.p0BlockingGapIds.length === 0, 'the two former P0 blocking gaps are resolved and no longer block authoring');
  assert(summary.blocked === 0 && summary.blockedTargetIds.length === 0, 'blocked count matches blocked target ids (zero)');
  assert(summary.partiallyReady === 8, 'eight targets are partially ready after integration');
  assert(summary.ready === 16, 'sixteen targets remain fully ready');
}

// 11. All four dimensional configuration ids exist
{
  const positions = new Set<string>();
  for (const pairing of ATTACHMENT_PAIRINGS) {
    const [a, b] = pairing.id.split('--');
    positions.add(a);
    positions.add(b);
  }
  const expected = [
    'lower-anxiety-lower-avoidance',
    'higher-anxiety-lower-avoidance',
    'lower-anxiety-higher-avoidance',
    'higher-anxiety-higher-avoidance',
  ];
  const missing = expected.filter((id) => !positions.has(id));
  assert(missing.length === 0, `all four dimensional position ids appear in the pairings (${missing.join(', ') || 'none'} missing)`);
  assert(ATTACHMENT_PAIRINGS.length === 10, 'ten dyadic configurations exist');
  assert(ATTACHMENT_PAIRINGS.every((pairing) => pairing.development === false), 'all ten configurations are production-ready dimensional descriptions');
  const pairingsModule = ATTACHMENT_AUTHORED_MODULES.find((module) => module.id === 'pairings');
  assert(pairingsModule?.claimStrength === 'plausible' && pairingsModule.evidenceClass === 'plausible', 'Pairings uses plausible / synthesis-level framing');
  const pairingSources = pairingsModule?.sourceIds ?? [];
  assert(pairingSources.every((id) => sourceById.has(id)), 'every Pairings source id resolves to the existing registry');
  assert(pairingSources.every((id) => sourceById.get(id)!.tier <= 2), 'no Tier-3 practical source establishes pairing science');
}

// 12. Old style-ish internal ids no longer exist
{
  const typeSource = read('src/types/attachment.ts');
  const pairingSource = read('src/data/attachment/pairings.ts');
  const combined = `${typeSource}\n${pairingSource}`;
  const oldIds = ['secure-secure', 'secure-anxious', 'secure-avoidant', 'secure-high-high', 'anxious-anxious', 'anxious-avoidant', 'anxious-high-high', 'avoidant-avoidant', 'avoidant-high-high', 'high-high-high-high'];
  const present = oldIds.filter((id) => combined.includes(`'${id}'`));
  assert(present.length === 0, `no old style-ish configuration id remains (${present.join(', ') || 'none'})`);
  const bannedWords = ['secure', 'anxious', 'avoidant', 'preoccupied', 'dismissive'].filter((word) =>
    ATTACHMENT_PAIRINGS.some((pairing) => pairing.id.includes(word)),
  );
  assert(bannedWords.length === 0, `no configuration id contains a style word (${bannedWords.join(', ') || 'none'})`);
  assert(
    ATTACHMENT_PAIRINGS.every((pairing) => /^[a-z]+(-[a-z]+)*--[a-z]+(-[a-z]+)*$/.test(pairing.id)),
    'every configuration id is purely dimensional',
  );
}

// 13. High-high has no disorganized alias
{
  const serialized = JSON.stringify(ATTACHMENT_PAIRINGS).toLowerCase();
  assert(!/disorganiz/.test(serialized), 'no pairing carries a disorganized alias');
  const highHigh = ATTACHMENT_PAIRINGS.find((pairing) => pairing.id.startsWith('higher-anxiety-higher-avoidance'));
  assert(!!highHigh, 'the high-high configuration exists');
  assert(
    !/disorganiz/i.test(`${highHigh?.label ?? ''} ${(highHigh?.familiarLabels ?? []).join(' ')}`),
    'the high-high configuration never reads as disorganized',
  );
}

// 14. Descriptive labels remain secondary metadata
{
  assert(
    ATTACHMENT_PAIRINGS.every((pairing) => Array.isArray(pairing.familiarLabels) && pairing.familiarLabels.length > 0),
    'each pairing offers optional familiar labels',
  );
  assert(
    ATTACHMENT_PAIRINGS.every((pairing) => pairing.familiarLabels!.every((label) => typeof label === 'string' && label.trim())),
    'familiar labels are non-empty strings, separate from the id',
  );
  assert(
    ATTACHMENT_PAIRINGS.every((pairing) => pairing.familiarLabels!.join(' ') !== pairing.id),
    'familiar labels are metadata, never the id',
  );
}

// 15 & 16. Governance docs state the two non-negotiable rules
{
  const plan = read('docs/attachment-content-authoring-plan.md');
  const sourceMap = read('docs/attachment-source-map.md');
  const combined = `${plan}\n${sourceMap}`;
  assert(/correlation/i.test(combined) && /causation/i.test(combined), 'governance docs state correlation != causation');
  assert(
    /(fearful|high-anxiety|high-high|higher-anxiety)[\s\S]{0,120}disorganiz/i.test(combined) ||
      /disorganiz[\s\S]{0,120}(fearful|high-high|higher anxiety)/i.test(combined),
    'governance docs state high-high / fearful is not adult disorganized attachment',
  );
  assert(/verification|verified/i.test(sourceMap), 'the source map documents verification status');
}

// 17. The newly integrated source clusters resolve to real sources
{
  const substance = getAttachmentSourceCoverage('substance-state');
  const body = getAttachmentSourceCoverage('body-and-nervous-system');
  const referenced = [
    ...(substance ? [...substance.primarySourceIds, ...substance.supportingSourceIds] : []),
    ...(body ? [...body.primarySourceIds, ...body.supportingSourceIds] : []),
  ];
  const missing = Array.from(new Set(referenced)).filter((id) => !sourceById.has(id));
  assert(missing.length === 0, `every source id referenced by the integrated targets exists (${missing.join(', ') || 'none'} missing)`);
  assert(
    referenced.filter((id) => ['fairbairn-2018', 'schindler-2019', 'hu-2024', 'groh-2019'].includes(id)).length >= 3,
    'the key substance and physiology sources are mapped',
  );
}

// 18. Both research runs contributed sources; single-run sources are preserved
{
  const ids = new Set(sourceById.keys());
  for (const id of ['velotti-2018', 'inagaki-2016', 'goldstein-2019', 'meredith-2006', 'quirin-2008', 'nash-2019']) {
    assert(ids.has(id), `DeepSeek-only source '${id}' is preserved`);
  }
  for (const id of ['fairbairn-2018', 'testa-2023', 'testa-2020', 'mcnally-2003', 'berry-2021', 'hu-2024', 'meuwly-2012', 'grossman-2023']) {
    assert(ids.has(id), `Qwen-contributed source '${id}' is preserved`);
  }
}

// 19. Disagreements are preserved, not averaged into consensus
{
  assert(ATTACHMENT_SOURCE_CONFLICTS.length >= 4, 'the disagreement registry is populated');
  assert(
    ATTACHMENT_SOURCE_CONFLICTS.every((c) => c.positionA.trim() && c.positionB.trim() && c.positionA !== c.positionB),
    'every conflict keeps two distinct positions',
  );
  assert(
    ATTACHMENT_SOURCE_CONFLICTS.every((c) => c.conservativeResolution.trim().length > 20),
    'every conflict records a substantive conservative resolution',
  );
  const conflicts = new Map(ATTACHMENT_SOURCE_CONFLICTS.map((c) => [c.id, c]));
  assert(conflicts.has('conflict-avoidant-decoupling') && conflicts.has('conflict-attachment-pain') && conflicts.has('conflict-hrv-direction'), 'the avoidant-decoupling, pain, and HRV disagreements are all recorded');
  const conflictSource = read('src/data/attachment/sourceConflicts.ts');
  assert(/preserve/i.test(conflictSource) && /conservative/i.test(conflictSource), 'the conflict registry states it preserves the disagreement conservatively');
  assert(
    ATTACHMENT_SOURCE_CONFLICTS.every((c) => c.relatedGapIds.every((id) => gapIds.has(id))),
    'every conflict links only to real research gaps',
  );
  assert(
    ATTACHMENT_SOURCE_CONFLICTS.flatMap((c) => c.relatedSourceIds).every((id) => sourceById.has(id)),
    'every conflict links only to real sources',
  );
}

// 20. Avoidant decoupling and pain remain explicitly limited
{
  assert(gapIds.has('gap-avoidant-decoupling-consistency'), 'avoidant decoupling remains an open research gap');
  assert(gapIds.has('gap-attachment-pain'), 'attachment and pain remains an open research gap');
  const decoupling = ATTACHMENT_SOURCE_CONFLICTS.find((c) => c.id === 'conflict-avoidant-decoupling');
  assert(/limited|not consistently|needs-verification/i.test(`${decoupling?.conservativeResolution ?? ''}`), 'decoupling is marked limited, not settled');
  const pain = ATTACHMENT_SOURCE_CONFLICTS.find((c) => c.id === 'conflict-attachment-pain');
  assert(/gap|not teach|no direct/i.test(`${pain?.conservativeResolution ?? ''}`), 'pain is kept as a gap rather than a claim');
  const painSource = sourceById.get('meredith-2006');
  assert(painSource?.verification === 'verified-from-research-output' && !!painSource.disagreementNote, 'the pain source flags the disagreement and is not upgraded to verified');
}

// 21. HRV cannot become an attachment scoring input
{
  const hrv = /\bhrv\b|heart[- ]rate[- ]variability|\brmssd\b|\bsdnn\b|respiratory sinus/i;
  const definition = getAttachmentAssessmentDefinition();
  const itemText = definition.items.map((item) => `${item.id} ${item.text}`).join('\n');
  assert(!hrv.test(itemText), 'no assessment item mentions HRV or RSA');
  const familyText = ATTACHMENT_ITEM_FAMILIES.map((f) => `${f.id} ${f.construct} ${f.measures} ${f.mustNotMeasure.join(' ')}`).join('\n');
  assert(!/\bhrv\b|heart[- ]rate[- ]variability|\brmssd\b|\bsdnn\b/i.test(familyText), 'no item family measures HRV');
  const assessmentCoverage = getAttachmentSourceCoverage('assessment');
  const physiologyIds = new Set(['gander-2015', 'groh-2019', 'hu-2024', 'wilson-2018']);
  const leaked = [...(assessmentCoverage?.primarySourceIds ?? []), ...(assessmentCoverage?.supportingSourceIds ?? [])].filter((id) => physiologyIds.has(id));
  assert(leaked.length === 0, `no physiology/HRV source feeds the assessment target (${leaked.join(', ') || 'none'})`);
  assert(
    ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === 'prohibit-hrv-scoring-input'),
    'an explicit prohibition bars HRV as a scoring input',
  );
}

// 22. Polyvagal content stays separate from scientific attachment
{
  for (const id of ['grossman-2023', 'porges-2021', 'suliani-2024']) {
    assert(sourceById.get(id)?.separateFromScientific === true, `polyvagal source '${id}' is marked separateFromScientific`);
  }
  assert(
    ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === 'prohibit-polyvagal-attachment-mapping'),
    'an explicit prohibition bars polyvagal-attachment mapping as science',
  );
  const bodyCoverage = getAttachmentSourceCoverage('body-and-nervous-system');
  const polyvagalInPrimary = (bodyCoverage?.primarySourceIds ?? []).filter((id) => sourceById.get(id)?.separateFromScientific === true);
  assert(polyvagalInPrimary.length === 0, 'no polyvagal source is a primary source for the scientific body target');
}

// 23. Substance state never feeds trait attachment scoring
{
  assert(
    ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === 'prohibit-substance-state-feeds-trait-score'),
    'an explicit prohibition bars substance state from the trait score',
  );
  const scoring = read('src/lib/attachment/scoring.ts');
  assert(!/substance/i.test(scoring) || /qualif|readiness|not.*score|never/i.test(scoring), 'the scoring engine treats substance state as a qualifier only');
  const substanceCoverage = getAttachmentSourceCoverage('substance-state');
  assert((substanceCoverage?.gaps.length ?? 0) >= 5, 'substance-state names the acute, withdrawal, stimulant, craving, and dyadic gaps');
}

// 24. The prohibition registry covers all governed domains explicitly
{
  const substance = ATTACHMENT_CLAIM_PROHIBITIONS.filter((p) => p.domain === 'substance-state');
  const physiology = ATTACHMENT_CLAIM_PROHIBITIONS.filter((p) => p.domain === 'body-and-nervous-system');
  const pairingProhibitions = ATTACHMENT_CLAIM_PROHIBITIONS.filter((p) => p.domain === 'pairings');
  assert(substance.length >= 5, 'at least five substance prohibitions are recorded');
  assert(physiology.length >= 6, 'at least six physiology prohibitions are recorded');
  assert(pairingProhibitions.length >= 6, 'explicit Pairings prohibitions cover outcome prediction, ranking, partner estimates, and high-high framing');
  assert(
    ATTACHMENT_CLAIM_PROHIBITIONS.every((p) => p.prohibitedClaim.trim() && p.reason.trim() && p.safeFraming.trim()),
    'every prohibition states the claim, why it is barred, and a safe framing',
  );
  assert(
    ATTACHMENT_CLAIM_PROHIBITIONS.every((p) => p.sourceIds.every((id) => sourceById.has(id))),
    'every prohibition cites only real sources',
  );
  for (const id of [
    'prohibit-substance-causes-addiction',
    'prohibit-intoxicated-reveals-true-style',
    'prohibit-anxious-clingy-when-high',
    'prohibit-avoidants-use-drugs-to-avoid-intimacy',
    'prohibit-withdrawal-activates-attachment-anxiety',
    'prohibit-secure-equals-high-hrv',
    'prohibit-anxious-sympathetic-dominance',
    'prohibit-avoidant-dorsal-vagal-shutdown',
    'prohibit-body-sensations-prove-attachment',
    'prohibit-insecure-causes-nervous-system-dysregulation',
    'prohibit-insecure-accelerates-cellular-aging',
    'prohibit-pairing-predicts-success',
    'prohibit-pairing-predicts-breakup',
    'prohibit-pairing-best-worst',
    'prohibit-pairing-toxicity-default',
    'prohibit-high-high-disorganized',
    'prohibit-similar-or-opposite-auto-compatible',
    'prohibit-partner-heals-other-by-default',
    'prohibit-partner-estimate-is-assessment',
  ]) {
    assert(ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === id), `prohibition '${id}' is present`);
  }
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
