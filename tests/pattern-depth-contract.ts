/**
 * Pattern depth contract.
 *
 * This is NOT a word-count quality test. It catches obvious regressions:
 *  - structural: the 11 sections, six perspectives, roadmap, prompts, Origins,
 *    Sub-Patterns, Pairings, and a nervous-system profile exist for every
 *    PUBLISHED pattern (registered needs-review drafts are pinned exactly in
 *    4I and held to their owning suites' badge + safety contracts instead)
 *  - Relationships: no one/two-sentence placeholder blurbs (>= 3 substantive
 *    sentences per context)
 *  - Body & Nervous System: every pattern explicitly owns stressAndBody and
 *    symbolicBodyMap, and every nervous-system tab is populated
 *  - concept separation: `relatedPatternIds` is retired; Sub-Patterns are not a
 *    second cross-pattern graph and Pattern Pairings own that job
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PATTERNS_DATA } from '../src/data/patterns';
import { splitParagraphs } from '../src/components/patterns/RelationshipLensTabs';
import { stripOuterDisplayQuotes } from '../src/lib/patternText';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) {
    console.log('  ok  -', message);
  } else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const MIN_RELATIONSHIP_SENTENCES = 3;
const REQUIRED_RELATIONSHIP_CONTEXTS = ['dating', 'partnership', 'friendships', 'parenting', 'work', 'conflict', 'receiving'];
// Corpus shape pin: 22 as of the authorized Classic visibility expansion —
// the 7 needs-review classics ship in the runtime registry in every build
// behind honest badges (see their classic suites), so the corpus is 15
// full-depth published records + 7 registered drafts. Prior pin was 17 as of
// the Chronic Liar classic addition (2026-10-12 lineage). The depth bar below
// applies to the published set; the draft set is pinned exactly in 4I (no
// silent additions, every exempted id watched by its owning suite) and draft
// content gaps stay tracked in docs/pattern-content-gap-report.md — never
// waived here, never silently promoted to the published bar.
const EXPECTED_PATTERN_COUNT = 22;
// Registered needs-review drafts: shipped visibly behind badges, exempt from
// the published depth bar ONLY while pinned here AND watched by an owning
// suite (see 4I). Adding an id here without a suite is the leak this pin
// exists to catch.
const REGISTERED_DRAFT_IDS = [
  'people-pleaser',
  'chronic-liar',
  'self-abandoner',
  'avoider',
  'stonewaller',
  'the-chronic-interrupter',
  'chronic-procrastinator',
];
const PUBLISHED_PATTERNS = PATTERNS_DATA.filter((p) => !REGISTERED_DRAFT_IDS.includes(p.id));
const PERSPECTIVE_IDS = ['buddhism', 'stoicism', 'somatic', 'chakra', 'symbolic', 'mythology'];

const sentences = (text: string): number =>
  text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 4).length;

console.log('--- Pattern Depth Contract ---\n');

// --- Corpus shape ---------------------------------------------------------
assert(PATTERNS_DATA.length === EXPECTED_PATTERN_COUNT, `pattern count is ${EXPECTED_PATTERN_COUNT} (found ${PATTERNS_DATA.length})`);
const ids = PATTERNS_DATA.map((p) => p.id);
assert(new Set(ids).size === ids.length, 'pattern IDs are unique');
const patternIds = new Set(ids);

// --- 4A: structural sections ---------------------------------------------
const structural: string[] = [];
for (const p of PUBLISHED_PATTERNS) {
  const missing: string[] = [];
  if (!p.shortDescription?.trim()) missing.push('shortDescription');
  if (!p.coreBelief?.trim()) missing.push('coreBelief');
  if (!p.protectiveStrategy?.trim()) missing.push('protectiveStrategy');
  if (!p.relationshipPattern?.trim()) missing.push('relationshipPattern');
  if (!p.bodyThemes?.trim()) missing.push('bodyThemes');
  if (!p.howItProtectsYou?.trim()) missing.push('howItProtectsYou');
  if (!p.howItHurtsYouNow?.trim()) missing.push('howItHurtsYouNow');
  if (!p.whereItOftenStarts?.length) missing.push('whereItOftenStarts (Origins)');
  if (!p.subPatterns?.length) missing.push('subPatterns');
  if (!p.patternPairings?.length) missing.push('patternPairings');
  if (!p.nervousSystemProfile) missing.push('nervousSystemProfile');
  if (!p.wisdomPerspectives?.length) missing.push('wisdomPerspectives');
  if (!p.recoveryRoadmap?.length) missing.push('recoveryRoadmap');
  if (!p.journalPrompts?.length) missing.push('journalPrompts');
  if (!p.resetProtocol?.steps?.length) missing.push('resetProtocol.steps');
  if (!p.boundaryPractice?.items?.length) missing.push('boundaryPractice.items');
  if (!p.relationshipLenses?.length) missing.push('relationshipLenses');
  if (missing.length) structural.push(`${p.id}: ${missing.join(', ')}`);
}
assert(structural.length === 0, `every pattern has all required sections (${structural.length} incomplete)`);
structural.slice(0, 6).forEach((s) => console.error('     •', s));

// Perspectives: six distinct lenses per pattern.
{
  const bad = PUBLISHED_PATTERNS.filter((p) => {
    const lensIds = (p.wisdomPerspectives ?? []).map((w) => w.id);
    return !PERSPECTIVE_IDS.every((id) => lensIds.includes(id));
  }).map((p) => p.id);
  assert(bad.length === 0, `every pattern carries all six perspectives (${bad.join(', ') || 'none'} incomplete)`);
}

// Recovery roadmap is a real progression.
{
  const bad = PUBLISHED_PATTERNS.filter((p) => (p.recoveryRoadmap ?? []).filter((s) => s.goal && s.description && s.practice).length < 4).map((p) => p.id);
  assert(bad.length === 0, `every recovery roadmap has at least 4 complete stages (${bad.join(', ') || 'none'})`);
}

// --- 4B: relationship minimum --------------------------------------------
{
  const missingContext: string[] = [];
  const thin: string[] = [];
  let contexts = 0;
  for (const p of PUBLISHED_PATTERNS) {
    const lensContexts = (p.relationshipLenses ?? []).map((l) => l.context);
    for (const required of REQUIRED_RELATIONSHIP_CONTEXTS) {
      if (!lensContexts.includes(required)) missingContext.push(`${p.id}/${required}`);
    }
    assert(
      new Set(lensContexts).size === lensContexts.length,
      `${p.id} has no duplicate relationship contexts (${lensContexts.length} contexts)`
    );
    for (const lens of p.relationshipLenses ?? []) {
      contexts++;
      if (!lens.title?.trim()) thin.push(`${p.id}/${lens.context}: empty title`);
      if (!lens.description?.trim()) thin.push(`${p.id}/${lens.context}: empty description`);
      else {
        const n = sentences(lens.description);
        if (n < MIN_RELATIONSHIP_SENTENCES) thin.push(`${p.id}/${lens.context}: ${n} substantive sentences`);
      }
    }
  }
  assert(missingContext.length === 0, `every pattern covers the core relationship contexts (${missingContext.join(', ') || 'none'} missing)`);
  assert(thin.length === 0, `no relationship context is a placeholder (${thin.length} thin)`);
  thin.slice(0, 8).forEach((t) => console.error('     •', t));
  assert(contexts >= 100, `relationship corpus is substantial (${contexts} contexts across ${PUBLISHED_PATTERNS.length} published patterns)`);
}

// --- 4C: body minimum ----------------------------------------------------
{
  const missingBody: string[] = [];
  const thinNs: string[] = [];
  for (const p of PUBLISHED_PATTERNS) {
    if (!p.stressAndBody?.length) missingBody.push(`${p.id}: stressAndBody`);
    if (!p.symbolicBodyMap?.length) missingBody.push(`${p.id}: symbolicBodyMap`);
    const ns = p.nervousSystemProfile;
    if (!ns) continue;
    if (!ns.defaultResponse?.trim()) thinNs.push(`${p.id}: defaultResponse`);
    if (!ns.threatScan?.trim()) thinNs.push(`${p.id}: threatScan`);
    for (const key of ['activationSigns', 'shutdownSigns', 'bodyHoldingPatterns', 'regulationNeeds'] as const) {
      if (!Array.isArray(ns[key]) || ns[key].length === 0) thinNs.push(`${p.id}: ${key}`);
    }
  }
  assert(
    missingBody.length === 0,
    `every pattern explicitly owns stressAndBody and symbolicBodyMap (${missingBody.join(', ') || 'none'} relying on fallback)`
  );
  assert(thinNs.length === 0, `every nervous-system tab is populated (${thinNs.join(', ') || 'none'} empty)`);

  const badMap = PUBLISHED_PATTERNS.flatMap((p) =>
    (p.symbolicBodyMap ?? []).filter((e) => !e.area?.trim() || !e.meaning?.trim()).map((e) => `${p.id}/${e.area}`)
  );
  assert(badMap.length === 0, `every symbolic body map entry has an area and a meaning (${badMap.join(', ') || 'none'})`);

  // Symbolic material must read as reflection, not as physiology. The framing
  // vocabulary varies legitimately across the corpus (symbolize / mirror /
  // represent / stand for), so this checks for an interpretive verb rather than
  // for one phrasing family.
  const REFLECTIVE_FRAME =
    /\b(symbolic|symbolis|symboliz|metaphor|reflect|imagine|image|represent|mirror|evoke|stand for|can be read|points to|associated with meaning)/i;
  const unlabelled = PUBLISHED_PATTERNS.flatMap((p) =>
    (p.symbolicBodyMap ?? []).filter((e) => !REFLECTIVE_FRAME.test(e.meaning)).map((e) => `${p.id}/${e.area}`)
  );
  assert(unlabelled.length === 0, `symbolic body map entries are framed reflectively (${unlabelled.join(', ') || 'none'})`);
}

// --- 4D: concept separation ----------------------------------------------
{
  const withLegacy = PUBLISHED_PATTERNS.filter((p) => p.subPatterns.some((s) => 'relatedPatternIds' in (s as unknown as Record<string, unknown>)));
  assert(withLegacy.length === 0, `no sub-pattern carries a cross-pattern graph (${withLegacy.map((p) => p.id).join(', ') || 'none'})`);

  const badPairings: string[] = [];
  let pairings = 0;
  for (const p of PUBLISHED_PATTERNS) {
    for (const pairing of p.patternPairings) {
      pairings++;
      if (!patternIds.has(pairing.pairedPatternId)) badPairings.push(`${p.id} -> ${pairing.pairedPatternId} (unknown)`);
      if (pairing.pairedPatternId === p.id) badPairings.push(`${p.id} -> self`);
      if (!pairing.pairsWith?.trim() || !pairing.looksLike?.trim()) badPairings.push(`${p.id} -> ${pairing.pairedPatternId} (empty prose)`);
    }
  }
  assert(badPairings.length === 0, `every pairing resolves to a real, distinct pattern with prose (${badPairings.join(', ') || 'none'})`);
  assert(pairings > 100, `pairing corpus is present (${pairings} pairings)`);

  // Origins stays developmental: it must not enumerate pattern or sub-pattern names.
  const originNames = PUBLISHED_PATTERNS.map((p) => ({
    id: p.id,
    hits: p.whereItOftenStarts.filter((line) => [...patternIds].some((pid) => new RegExp(`\\b${pid}\\b`, 'i').test(line))).length,
  })).filter((x) => x.hits > 0);
  assert(originNames.length === 0, `Origins never names another pattern or sub-pattern (${originNames.map((x) => x.id).join(', ') || 'none'})`);
}

// --- Renderer separation (Sub-Patterns left the Origins section) ---------
{
  const panel = readFileSync(join(process.cwd(), 'src/components/patterns/PatternDetailPanel.tsx'), 'utf8');
  const origins = panel.slice(panel.indexOf('const OriginsContent'), panel.indexOf('const SubPatternsContent'));
  const subpatterns = panel.slice(panel.indexOf('const SubPatternsContent'), panel.indexOf('type LifeTabId'));
  assert(/key: 'subpatterns'/.test(panel), 'Sub-Patterns is a first-class section in the section registry');
  assert(/<SubPatternsContent/.test(panel), 'Sub-Patterns has its own renderer entry');
  assert(!/subPatterns\.map/.test(origins), 'Origins no longer renders the sub-pattern list');
  assert(/pattern\.subPatterns\.map/.test(subpatterns), 'Sub-Patterns section renders the sub-pattern list');
  assert(!/relatedPatternIds/.test(panel), 'the renderer has no cross-pattern list inside Sub-Patterns');
}

// --- 4E: research integration (relationship-psych + substance) ------------
// These guard framing and safety properties of the relationship-psychology and
// substance-relationship integration, not exact paragraphs. Copy can be edited
// freely as long as the properties hold.
{
  const byId = new Map(PATTERNS_DATA.map((p) => [p.id, p]));
  const substanceFor = (id: string) => byId.get(id)?.relationshipLenses?.find((l) => l.context === 'substance')?.description ?? '';
  const allSubstance = PUBLISHED_PATTERNS.flatMap((p) =>
    (p.relationshipLenses ?? []).filter((l) => l.context === 'substance').map((l) => ({ id: p.id, text: l.description }))
  );
  const DEEPENED_SUBSTANCE = ['martyr', 'rescuer', 'controller', 'hypervigilant-one', 'over-responsible-one', 'overloaded-one'];
  const deepened = DEEPENED_SUBSTANCE.map((id) => ({ id, text: substanceFor(id) }));

  const missingSubstance = DEEPENED_SUBSTANCE.filter((id) => !substanceFor(id));
  assert(missingSubstance.length === 0, `deepened patterns keep a substance relationship context (${missingSubstance.join(', ') || 'none'} missing)`);

  // Safety nuance must survive in the deepened contexts.
  const unsafelyFramed = deepened.filter((l) => !/safety|protective|emergency/i.test(l.text)).map((l) => l.id);
  assert(unsafelyFramed.length === 0, `deepened substance contexts keep safety/protective framing (${unsafelyFramed.join(', ') || 'none'})`);

  // Limits belong to the person stating them, never to the other adult.
  const limitsAsOwnAction = deepened
    .filter((l) => /limits? on what you will|what you control on your side|your money, transportation, home/i.test(l.text))
    .map((l) => l.id);
  assert(limitsAsOwnAction.length >= 4, `deepened substance contexts state limits as the reader's own action (${limitsAsOwnAction.length})`);

  const coerciveAdvice = allSubstance.filter((l) => /\b(you|they) (must|have to|need to) (stop|quit|cut|leave|change)\b/i.test(l.text)).map((l) => l.id);
  assert(coerciveAdvice.length === 0, `substance contexts do not instruct the reader to manage or change another adult (${coerciveAdvice.join(', ') || 'none'})`);

  // Retired SUD vocabulary.
  const moralising = allSubstance.filter((l) => /\b(codependent|codependency|enabler|tough love|selfless)\b/i.test(l.text)).map((l) => l.id);
  assert(moralising.length === 0, `substance contexts avoid retired moralising vocabulary (${moralising.join(', ') || 'none'})`);

  // No medication dosing, and no detox or withdrawal protocol. Where detox or
  // withdrawal is raised at all, it is raised as a referral to clinical care.
  const dosing = allSubstance.filter((l) => /\b(taper|dosage|\d+\s?mg|units per day|how much to drink)\b/i.test(l.text)).map((l) => l.id);
  assert(dosing.length === 0, `substance contexts contain no medication dosing or tapering (${dosing.join(', ') || 'none'})`);
  const protocols = allSubstance.filter((l) => /\b(detox|withdrawal) (plan|schedule|protocol|programme|program)\b/i.test(l.text)).map((l) => l.id);
  assert(protocols.length === 0, `substance contexts give no detox or withdrawal protocol (${protocols.join(', ') || 'none'})`);
  const unreferred = allSubstance.filter((l) => /\b(detox|withdraw(al)?)\b/i.test(l.text) && !/medical|clinical|professional|emergency/i.test(l.text)).map((l) => l.id);
  assert(unreferred.length === 0, `detox/withdrawal is only mentioned as a referral to medical or clinical care (${unreferred.join(', ') || 'none'})`);

  // Safety exceptions survive the rewrite.
  const safetyException = deepened.filter((l) => /(violence|impaired driving|child endangerment|child danger|overdose risk|medical danger|immediate (safety|protection|danger))/i.test(l.text)).map((l) => l.id);
  assert(safetyException.length === deepened.length, `every deepened substance context keeps a safety exception (${safetyException.length}/${deepened.length})`);

  // Martyr: other-focus offered as a possibility, never a verdict, and the
  // dual-function reading (real care + self-avoidance) is explicitly preserved.
  const martyr = byId.get('martyr');
  const martyrText = martyr ? JSON.stringify(martyr) : '';
  const martyrSubstance = substanceFor('martyr');

  assert(
    !!martyr && /sometimes/i.test(martyr.howItProtectsYou ?? '') && /avoid/i.test(martyr.howItProtectsYou ?? ''),
    'Martyr frames other-focus as a possibility (hedged), not a fact'
  );
  assert(
    /possibility to notice|question to investigate|maybe it is not/i.test(martyrText),
    'Martyr uses possibility/question language around other-focus and self-avoidance'
  );
  assert(
    !/you (only )?(do|did) (this|it) to avoid|the (real )?reason you|because you are avoiding/i.test(martyrText),
    'Martyr never states other-focus avoidance as a motive or a fact'
  );
  assert(
    /completely genuine|genuine concern|without making the love fake/i.test(martyrText),
    'Martyr preserves the dual-function reading: genuine care is not called fake'
  );
  const fakeClaims = (martyrText.match(/[^."]{0,80}\b(helping|care|caring|giving|sacrifice) (is|was) (fake|a lie|not real)\b/gi) ?? []).filter((h) => !/\b(not|never|no)\b/i.test(h));
  assert(fakeClaims.length === 0, `Martyr never asserts the helping itself is fake (${fakeClaims.slice(0, 2).join(' | ') || 'none'})`);
  assert(
    /can say no, rest, receive|without guilt taking over|receive without turning it into debt|Guilt when resting, receiving, delegating, or declining/i.test(martyrText),
    'Martyr carries the care-vs-compulsion distinction'
  );
  assert(/family duty[\s\S]*collective responsibility/i.test(martyrText), 'Martyr guards against pathologising family duty and collective responsibility');

  // The substance context pairs genuine care with a hedged self-avoidance
  // question, without diagnosing codependency or calling the sacrifice fake.
  assert(
    /little room left to look at your own|become so consuming/i.test(martyrSubstance) &&
      /without making the love fake/i.test(martyrSubstance),
    'Martyr substance context pairs genuine care with a hedged self-avoidance question'
  );
  assert(!/codependen/i.test(martyrSubstance), 'Martyr substance context does not diagnose codependency');
  assert(
    !/\b(helping|care|sacrifice|giving) (is|was) (fake|a lie|not real)\b/i.test(martyrSubstance),
    'Martyr substance context does not imply the sacrifice is fake'
  );

  // Martyr and Rescuer substance dynamics stay distinct, and say so.
  const rescuerSubstance = substanceFor('rescuer');
  assert(martyrSubstance !== rescuerSubstance && martyrSubstance.length > 0 && rescuerSubstance.length > 0, 'Martyr and Rescuer keep distinct substance contexts');
  assert(/ledger|carried|cumulative/i.test(martyrSubstance) && /sacrifice/i.test(martyrSubstance), 'Martyr substance context is organised around cumulative sacrifice');
  assert(/urgency|crisis/i.test(rescuerSubstance) && /role|being needed|indispensable/i.test(rescuerSubstance), 'Rescuer substance context is organised around urgency and the helper role');

  // The Martyr/Rescuer contrast is offered as reflection, not as diagnosis.
  const martyrRescuerPairing = (martyr?.patternPairings ?? []).find((x) => x.pairedPatternId === 'rescuer')?.looksLike ?? '';
  const rescuerMartyrPairing = (byId.get('rescuer')?.patternPairings ?? []).find((x) => x.pairedPatternId === 'martyr')?.looksLike ?? '';
  assert(/distinction for reflection|not a rule about motive/i.test(martyrRescuerPairing), 'Martyr/Rescuer pairing is framed as a reflective distinction, not a rule about motive');
  assert(/not a diagnosis|not a claim about why somebody helps/i.test(rescuerMartyrPairing), 'Rescuer/Martyr pairing is framed as reflection, not diagnosis');

  // Controller: legitimate protective action vs managing another adult's recovery.
  const controllerSubstance = substanceFor('controller');
  assert(
    /legitimate safety measures|protects? (children|what you are actually responsible for)|something you are actually responsible for/i.test(controllerSubstance) &&
      /supervised into recovery|manage another person'?s choices from the outside/i.test(controllerSubstance),
    "Controller substance context distinguishes protective action from managing another adult's recovery"
  );

  // Hypervigilant: specific, decision-linked vigilance vs persistent scanning.
  const hypervigilantSubstance = substanceFor('hypervigilant-one');
  assert(
    /specific risk/i.test(hypervigilantSubstance) &&
      /switches off|serving anxiety more than safety/i.test(hypervigilantSubstance),
    'Hypervigilant substance context distinguishes specific safety vigilance from persistent scanning'
  );

  // Over-Responsible: sobriety is not the reader's to own.
  assert(/cannot make one adult responsible for another adult'?s sobriety/i.test(substanceFor('over-responsible-one')), "Over-Responsible states another adult's sobriety is not theirs to own");

  // Overloaded: necessary crisis work vs permanent over-functioning.
  const overloadedSubstance = substanceFor('overloaded-one');
  assert(
    /not automatically a psychological pattern|simply has to keep life functioning/i.test(overloadedSubstance) &&
      /permanent structure of the household/i.test(overloadedSubstance),
    'Overloaded distinguishes necessary crisis work from permanent over-functioning'
  );

  // Boundary-as-own-action and cost-of-receiving appear across the corpus.
  const ownAction = PUBLISHED_PATTERNS.flatMap((p) => (p.relationshipLenses ?? []).map((l) => l.description)).filter((t) => /boundar(y|ies)|limits? on what you will|what you control on your side/i.test(t) && /will do|will and will not|states? what you will do|what you will (personally )?(and will not )?cover|your own action|what you control on your side/i.test(t));
  assert(ownAction.length >= 3, `boundaries and limits are framed as statements of one's own action in several contexts (${ownAction.length})`);
  const receivingDepth = PUBLISHED_PATTERNS.flatMap((p) => (p.relationshipLenses ?? []).filter((l) => l.context === 'receiving').map((l) => l.description)).filter((t) => /(debt|indebted|earned|competence|settle the account)/i.test(t));
  assert(receivingDepth.length >= 3, `receiving-care contexts carry the cost-of-receiving research (${receivingDepth.length})`);

  // No relationship context claims the reader's hidden motive.
  const projective = PUBLISHED_PATTERNS.flatMap((p) => (p.relationshipLenses ?? []).filter((l) => /you'?re (only )?projecting|you did it to avoid yourself|the real reason you/i.test(l.description)).map((l) => `${p.id}/${l.context}`));
  assert(projective.length === 0, `no relationship context claims the reader's hidden motive (${projective.join(', ') || 'none'})`);

  // Codependency may appear only inside a disclaimer.
  const codependencyClaims = PUBLISHED_PATTERNS.flatMap((p) => {
    const json = JSON.stringify(p);
    const hits = json.match(/[^"]{0,400}codependen[^"]{0,120}/gi) ?? [];
    return hits.filter((h) => !/\b(not|never|no)\b/i.test(h)).map((h) => `${p.id}: ${h.trim()}`);
  });
  assert(codependencyClaims.length === 0, `codependency appears only in disclaimers (${codependencyClaims.slice(0, 2).join(' | ') || 'none'})`);
}

// --- 4F: relationship-lens paragraph rendering ---------------------------
// Lens copy may use intentional blank-line separators to mark paragraphs.
// The renderer splits on those separators and renders one <p> per paragraph;
// copy without separators keeps its original single-paragraph rendering, and
// empty segments must never produce an empty node.
{
  assert(splitParagraphs('One.\n\nTwo.').length === 2, 'a description with a blank line renders as two paragraphs');
  assert(splitParagraphs('One. Two.').length === 1, 'a description without a blank line stays a single paragraph');
  assert(splitParagraphs('One.\n\n\n\nTwo.').length === 2, 'consecutive blank lines collapse instead of yielding an empty paragraph');
  const padded = splitParagraphs('\n\n  One.  \n\n  Two.  \n\n');
  assert(padded.length === 2 && padded[0] === 'One.' && padded[1] === 'Two.', 'surrounding whitespace is trimmed and leading/trailing blanks are dropped');
  assert(splitParagraphs('').length === 0, 'an empty description yields no paragraph node');

  const splitCorpus = PUBLISHED_PATTERNS.flatMap((p) => (p.relationshipLenses ?? []).map((l) => ({ id: `${p.id}/${l.context}`, paragraphs: splitParagraphs(l.description) })));
  const emptied = splitCorpus.filter((l) => l.paragraphs.length === 0 || l.paragraphs.some((x) => x.trim().length === 0)).map((l) => l.id);
  assert(emptied.length === 0, `no relationship lens renders an empty paragraph (${emptied.join(', ') || 'none'})`);
  const multiParagraph = splitCorpus.filter((l) => l.paragraphs.length > 1).map((l) => l.id);
  assert(multiParagraph.length > 0, `the corpus uses paragraph separators in relationship lenses (${multiParagraph.length} lenses)`);

  const lensRenderer = readFileSync(join(process.cwd(), 'src/components/patterns/RelationshipLensTabs.tsx'), 'utf8');
  assert(/splitParagraphs/.test(lensRenderer) && /paragraphs\.map/.test(lensRenderer), 'the lens renderer emits one element per paragraph');
  assert(/paragraphs\.length > 1/.test(lensRenderer), 'a single-paragraph lens keeps its original rendering path');
  assert(/role="tablist"/.test(lensRenderer) && /aria-selected/.test(lensRenderer) && /setActiveTab\(lens\.context\)/.test(lensRenderer), 'relationship-context tab switching is unchanged');
  assert(!/dangerouslySetInnerHTML/.test(lensRenderer), 'the lens renderer injects no HTML');

  // How It Protects You follows the same blank-line convention.
  const protectsSplit = PUBLISHED_PATTERNS.map((p) => ({ id: p.id, paragraphs: splitParagraphs(p.howItProtectsYou) }));
  assert(
    protectsSplit.every((x) => x.paragraphs.length > 0 && x.paragraphs.every((s) => s.trim().length > 0)),
    'no pattern yields an empty How It Protects You paragraph'
  );
  assert(
    protectsSplit.some((x) => x.paragraphs.length > 1),
    `How It Protects You renders paragraph breaks where the copy has them (${protectsSplit.filter((x) => x.paragraphs.length > 1).map((x) => x.id).join(', ') || 'none'})`
  );
  const panelSource = readFileSync(join(process.cwd(), 'src/components/patterns/PatternDetailPanel.tsx'), 'utf8');
  assert(
    /splitParagraphs\(pattern\.howItProtectsYou\)/.test(panelSource) &&
      /import \{[^}]*splitParagraphs[^}]*\} from '\.\/RelationshipLensTabs'/.test(panelSource),
    'the overview renders blank-line-separated How It Protects You copy as paragraphs'
  );

  // Pattern Pairings follow the same convention.
  const pairingSplit = PUBLISHED_PATTERNS.flatMap((p) =>
    (p.patternPairings ?? []).map((x) => ({ id: `${p.id}->${x.pairedPatternId}`, paragraphs: splitParagraphs(x.looksLike) }))
  );
  assert(
    pairingSplit.every((x) => x.paragraphs.length > 0 && x.paragraphs.every((s) => s.trim().length > 0)),
    'no pairing copy yields an empty paragraph'
  );
  assert(
    /splitParagraphs\(pairing\.looksLike\)/.test(panelSource) && pairingSplit.some((x) => x.paragraphs.length > 1),
    `pairings render paragraph breaks where the copy has them (${pairingSplit.filter((x) => x.paragraphs.length > 1).map((x) => x.id).join(', ') || 'none'})`
  );
}

// --- 4G: journal-prompt display quotes -----------------------------------
// Authored prompts may carry their own wrapping quotation marks. The renderer
// strips exactly one matching outer pair for display so only a single quote
// layer is shown. Internal quotes and unmatched quotes are preserved, and the
// stored source string is never mutated.
{
  assert(stripOuterDisplayQuotes('"He said yes."') === 'He said yes.', 'straight double quotes are stripped for display');
  assert(stripOuterDisplayQuotes('\u201cHe said yes.\u201d') === 'He said yes.', 'curly double quotes are stripped for display');
  assert(stripOuterDisplayQuotes("'He said yes.'") === 'He said yes.', 'straight single quotes are stripped for display');
  assert(stripOuterDisplayQuotes('\u2018He said yes.\u2019') === 'He said yes.', 'curly single quotes are stripped for display');
  assert(stripOuterDisplayQuotes('He said yes.') === 'He said yes.', 'text without wrapping quotes is unchanged');
  assert(stripOuterDisplayQuotes('  "He said yes."  ') === 'He said yes.', 'surrounding whitespace is trimmed before stripping');
  assert(stripOuterDisplayQuotes('"What does \'being useful\' mean to me?"') === "What does 'being useful' mean to me?", 'internal quotes survive stripping');
  assert(stripOuterDisplayQuotes('"unmatched leading') === '"unmatched leading', 'an unmatched leading quote is preserved');
  assert(stripOuterDisplayQuotes('unmatched trailing"') === 'unmatched trailing"', 'an unmatched trailing quote is preserved');
  assert(stripOuterDisplayQuotes('') === '', 'an empty string is safe');
  assert(stripOuterDisplayQuotes('""') === '""', 'a bare quote pair is left intact');

  const wrappedStill = PUBLISHED_PATTERNS.flatMap((p) =>
    (p.journalPrompts ?? []).map((prompt) => ({ id: p.id, prompt }))
  ).filter(({ prompt }) => {
    const s = stripOuterDisplayQuotes(prompt);
    return (
      (s.startsWith('"') && s.endsWith('"')) ||
      (s.startsWith('\u201c') && s.endsWith('\u201d')) ||
      (s.startsWith("'") && s.endsWith("'")) ||
      (s.startsWith('\u2018') && s.endsWith('\u2019'))
    );
  }).map(({ id, prompt }) => `${id}: ${prompt}`);
  assert(wrappedStill.length === 0, `every journal prompt renders with one quote layer (${wrappedStill.slice(0, 2).join(' | ') || 'none'})`);

  const panelSource = readFileSync(join(process.cwd(), 'src/components/patterns/PatternDetailPanel.tsx'), 'utf8');
  assert(
    /stripOuterDisplayQuotes\(prompt\)/.test(panelSource) && /&ldquo;\{displayPrompt\}&rdquo;/.test(panelSource),
    'the journal renderer supplies exactly one visual quote treatment'
  );

  // No automatic paragraph injection: only an author's blank line creates a break.
  assert(splitParagraphs('One. Two. Three.').length === 1, 'sentences are never split into paragraphs automatically');
  assert(splitParagraphs('One.\nTwo.').length === 1, 'a single newline does not inject a paragraph');
  assert(splitParagraphs('One.\n\nTwo.').length === 2, 'only an author blank line creates a paragraph break');
}

// --- 4H: P1 depth floors (Body NS, Perspectives, Recovery) ---------------
// Modest floors that catch a regression back to one-line placeholders. They
// are deliberately far below the authored depth and never pin exact wording.
{
  const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
  const NS_MIN_WORDS = 30;
  const NS_MIN_SENTENCES = 2;
  const LENS_MIN_WORDS = 50;
  const STAGE_MIN_WORDS = 30;

  const nsBad: string[] = [];
  for (const p of PUBLISHED_PATTERNS) {
    const ns = p.nervousSystemProfile;
    if (!ns) continue;
    for (const key of ['defaultResponse', 'threatScan'] as const) {
      const text = ns[key] ?? '';
      if (!text.trim()) nsBad.push(`${p.id}/${key}: empty`);
      else if (wordCount(text) < NS_MIN_WORDS) nsBad.push(`${p.id}/${key}: ${wordCount(text)}w`);
      else if (sentences(text) < NS_MIN_SENTENCES) nsBad.push(`${p.id}/${key}: one-sentence placeholder`);
    }
  }
  assert(nsBad.length === 0, `Default Response and Threat Scan are real paragraphs, not placeholders (${nsBad.slice(0, 6).join(', ') || 'none'})`);

  const lensBad: string[] = [];
  let lensCount = 0;
  for (const p of PUBLISHED_PATTERNS) {
    const lenses = p.wisdomPerspectives ?? [];
    const contents = lenses.map((w) => (w.content ?? '').trim());
    assert(new Set(contents).size === contents.length, `${p.id} has no duplicate perspective content`);
    for (const w of lenses) {
      lensCount++;
      if (!w.content?.trim()) lensBad.push(`${p.id}/${w.id}: empty content`);
      else if (wordCount(w.content) < LENS_MIN_WORDS) lensBad.push(`${p.id}/${w.id}: ${wordCount(w.content)}w`);
      if (!w.question?.trim()) lensBad.push(`${p.id}/${w.id}: empty question`);
      if (!w.reflection?.trim()) lensBad.push(`${p.id}/${w.id}: empty reflection`);
    }
  }
  assert(lensBad.length === 0, `every perspective lens is substantive and keeps its question and reflection (${lensBad.slice(0, 6).join(', ') || 'none'})`);
  assert(lensCount === PUBLISHED_PATTERNS.length * PERSPECTIVE_IDS.length, `the published corpus carries ${PERSPECTIVE_IDS.length} lenses per pattern (${lensCount})`);

  const stageBad: string[] = [];
  for (const p of PUBLISHED_PATTERNS) {
    const stages = p.recoveryRoadmap ?? [];
    const numbers = stages.map((s) => s.stage);
    if (numbers.some((n, i) => i > 0 && n <= numbers[i - 1])) stageBad.push(`${p.id}: stage order`);
    for (const s of stages) {
      if (!s.goal?.trim() || !s.description?.trim() || !s.practice?.trim()) stageBad.push(`${p.id}/stage${s.stage}: incomplete`);
      else if (wordCount(s.description) < STAGE_MIN_WORDS) stageBad.push(`${p.id}/stage${s.stage}: ${wordCount(s.description)}w`);
    }
  }
  assert(stageBad.length === 0, `every recovery stage is complete, ordered, and non-placeholder (${stageBad.slice(0, 6).join(', ') || 'none'})`);
}

// --- 4I: registered needs-review drafts ------------------------------------
// The depth bar above applies to published records only. This section pins
// the exempted set exactly, so a new shallow record can never slip in as an
// unreviewed "draft", and every exempted id stays watched by the dedicated
// suite that pins its registry inclusion, badges, and copy safety.
{
  const DRAFT_SUITES: [string, string][] = [
    ['people-pleaser', 'tests/pattern-people-pleaser-stonewaller-classic.ts'],
    ['stonewaller', 'tests/pattern-people-pleaser-stonewaller-classic.ts'],
    ['self-abandoner', 'tests/pattern-self-abandoner-classic.ts'],
    ['avoider', 'tests/pattern-avoider-classic.ts'],
    ['the-chronic-interrupter', 'tests/pattern-chronic-interrupter-procrastinator-classic.ts'],
    ['chronic-procrastinator', 'tests/pattern-chronic-interrupter-procrastinator-classic.ts'],
    ['chronic-liar', 'tests/pattern-chronic-liar-import.ts'],
  ];
  assert(
    REGISTERED_DRAFT_IDS.length === DRAFT_SUITES.length &&
      DRAFT_SUITES.every(([id]) => REGISTERED_DRAFT_IDS.includes(id)),
    'every registered draft has exactly one owning suite (no unwatched exemptions)'
  );
  const corpusIds = new Set(ids);
  assert(
    PUBLISHED_PATTERNS.length + REGISTERED_DRAFT_IDS.length === PATTERNS_DATA.length &&
      REGISTERED_DRAFT_IDS.every((id) => corpusIds.has(id)) &&
      PUBLISHED_PATTERNS.every((p) => !REGISTERED_DRAFT_IDS.includes(p.id)),
    'the corpus is exactly the published set plus the registered drafts (nothing enters or leaves silently)'
  );
  for (const [id, suite] of DRAFT_SUITES) {
    const suiteSource = readFileSync(join(process.cwd(), suite), 'utf8');
    assert(suiteSource.includes(`'${id}'`), `${id} stays watched by its owning suite (${suite})`);
  }
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
