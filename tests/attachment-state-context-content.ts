/**
 * Attachment Dynamics — Body / State / Context cluster content.
 *
 * The four Batch 4 modules exist to prevent one specific attachment-theory
 * error: mistaking general stress physiology, intoxication/withdrawal, real
 * relationship instability, or reasonable self-protection for proof of an
 * attachment style. This suite guards that intent in the authored copy and in
 * the governance around it:
 *
 *  BODY (body-and-nervous-system)
 *   1. body sensations are explicitly nonspecific
 *   2. HRV is not an attachment-security marker
 *   3. no high-HRV = secure claim exists
 *   4. no sympathetic = anxious mapping exists
 *   5. no dorsal-vagal = avoidant mapping exists
 *   6. polyvagal stays a separate perspective
 *   7. sleep is described as an association, not causation
 *   8. attachment-physiology uncertainty stays visible
 *  CONTEXT (context-and-activation)
 *   9. baseline / general / current-event layers stay distinct
 *  10. acute states do not redefine trait attachment
 *  11. real current-relationship evidence is considered
 *  12. relationship-specific variation is acknowledged
 *  13. event reflection does not overwrite baseline
 *  SUBSTANCE (substance-state)
 *  14. substance state never enters trait scoring
 *  15. intoxicated behaviour does not reveal attachment identity
 *  16. withdrawal is not called attachment activation
 *  17. insecure attachment is not said to cause addiction
 *  18. sober-partner vigilance is contextualised
 *  19. substance use does not excuse harm
 *  20. the sober baseline is named as BodySignal product guidance
 *  ATTACHMENT OR CONTEXT (attachment-or-context)
 *  21. real instability is not pathologised
 *  22. protective distance is not automatically avoidance
 *  23. a reasonable reassurance need is not automatically anxiety
 *  24. understandable does not equal effective
 *  25. attachment and context can both contribute
 *  26. coercion/unsafe conflict is not erased by attachment labels
 *  GOVERNANCE
 *  27. all source ids resolve
 *  28. all four preserve their open research gaps
 *  29. source readiness is not silently promoted by production status
 *  30. all four participate in copy integrity
 *  31. all prior authored modules remain present and unchanged in count
 *  32. all remaining unauthored targets stay development
 *  33. no forbidden claim appears (negation-aware) in the four modules
 */
import {
  ATTACHMENT_AUTHORED_MODULES,
  ATTACHMENT_AUTHORING_TARGETS,
  ATTACHMENT_CLAIM_PROHIBITIONS,
  ATTACHMENT_RESEARCH_GAPS,
  ATTACHMENT_SECTIONS,
  ATTACHMENT_SOURCES,
  ATTACHMENT_STATE_CONTEXT_SEQUENCE,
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

const moduleById = new Map(ATTACHMENT_AUTHORED_MODULES.map((module) => [module.id, module]));
const targetById = new Map(ATTACHMENT_AUTHORING_TARGETS.map((target) => [target.id, target]));
const sourceById = new Map(ATTACHMENT_SOURCES.map((source) => [source.id, source]));
const gapIds = new Set(ATTACHMENT_RESEARCH_GAPS.map((gap) => gap.id));

const BODY = 'body-and-nervous-system';
const CONTEXT = 'context-and-activation';
const SUBSTANCE = 'substance-state';
const OR_CONTEXT = 'attachment-or-context';
const CLUSTER = [BODY, CONTEXT, SUBSTANCE, OR_CONTEXT];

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

const subsection = (id: string, title: string) =>
  moduleById.get(id)?.subsections?.find((entry) => entry.title === title);

console.log('--- Attachment Dynamics Body / State / Context Content ---\n');

// 0. The cluster exists in order alongside the newly authored Pairings module
{
  assert(JSON.stringify([...ATTACHMENT_STATE_CONTEXT_SEQUENCE]) === JSON.stringify(CLUSTER), 'the Body / State / Context cluster is declared in order');
  assert(CLUSTER.every((id) => moduleById.has(id)), 'all four cluster modules exist');
  const live = ATTACHMENT_SECTIONS.flatMap((section) => getAttachmentAuthoredModulesForSection(section.id).map((module) => module.id));
  const positions = CLUSTER.map((id) => live.indexOf(id));
  assert(
    positions.every((position) => position >= 0) && positions.every((position, index) => index === 0 || positions[index - 1] < position),
    'the cluster renders in the live Body → Context → Substance → Attachment-or-Context order',
  );
  const group = ATTACHMENT_SECTIONS.filter((section) => CLUSTER.includes(section.id)).every((section) => section.group === 'patterns');
  assert(group, 'the four cluster sections are grouped together under Patterns & State');
  assert(ATTACHMENT_AUTHORED_MODULES.length === 26, 'the cluster sits inside the twenty-six-module registry');
}

// 1. Body sensations are explicitly nonspecific
{
  const body = moduleText(BODY);
  assert(body.includes('Those experiences are real.'), 'the body module validates the physical experience');
  assert(body.includes('But they are not specific biomarkers of attachment.'), 'body sensations are explicitly not attachment biomarkers');
  assert(
    body.includes('Many of the same sensations occur during stress, fear, anger, trauma activation, exhaustion, illness, pain, intoxication, withdrawal, and ordinary emotional overwhelm.'),
    'the overlapping non-attachment causes of the same sensations are named',
  );
  assert(body.includes('not as a biological test of attachment style.'), 'bodily experience is not framed as a biological test');
}

// 2 & 3. HRV is not a security marker and no high-HRV = secure claim exists
{
  const hrv = subsection(BODY, 'HRV does not measure attachment security');
  assert(!!hrv, 'the HRV subsection exists');
  assert(hrv?.framing === 'established-finding', 'the HRV limitation is framed as an established governance conclusion');
  const text = moduleText(BODY);
  assert(text.includes('But it is not a direct measure of attachment security.'), 'HRV is explicitly not a measure of attachment security');
  assert(text.includes('BodySignal does not use HRV to determine attachment orientation.'), 'HRV is barred from determining attachment orientation');
  assert(text.includes('Research does not support simple equations such as:'), 'the popular equations are introduced as unsupported');
  assert(text.includes('higher HRV = secure attachment') && text.includes('lower HRV = insecure attachment.'), 'both popular equations are named only to be rejected');
  assert(
    !/higher\s*hrv[^.\n]{0,40}\b(is|means|equals|indicates|proves)\b[^.\n]{0,40}secur/i.test(text) &&
      !/\bsecur(e|ity)\b[^.\n]{0,30}\b(is|means|equals)\b[^.\n]{0,20}(higher|high)\s*hrv/i.test(text),
    'no positive high-HRV = secure claim appears anywhere in the copy',
  );
  assert(ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === 'prohibit-secure-equals-high-hrv'), 'the secure-equals-high-HRV claim stays prohibited');
}

// 4 & 5. No sympathetic = anxious or dorsal-vagal = avoidant mapping
{
  const text = moduleText(BODY);
  assert(
    text.includes('There is not sufficient evidence to scientifically map:'),
    'the false polyvagal-to-attachment mappings are introduced as unsupported',
  );
  assert(
    text.includes('ventral vagal state to secure attachment,') &&
      text.includes('sympathetic state to anxious attachment,') &&
      text.includes('or dorsal vagal shutdown to avoidant attachment.'),
    'each of the three mappings is named only to be rejected',
  );
  const positive = /\b(sympathetic|dorsal[- ]vagal|ventral[- ]vagal)\b[^.\n]{0,60}\b(is|are|means?|equals?)\b[^.\n]{0,30}\b(anxious|avoidant|secure)\b/i;
  assert(!positive.test(text), 'no positive state = attachment-style equation appears in the copy');
  for (const id of ['prohibit-anxious-sympathetic-dominance', 'prohibit-avoidant-dorsal-vagal-shutdown']) {
    assert(ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === id), `prohibition '${id}' is present`);
  }
}

// 6. Polyvagal stays a separate perspective, never the mechanism
{
  const text = moduleText(BODY);
  assert(text.includes('Polyvagal language is a separate perspective'), 'polyvagal material has its own subsection');
  assert(
    text.includes('But BodySignal does not present these terms as the established biological explanation of attachment styles.'),
    'polyvagal terms are explicitly not the established mechanism',
  );
  assert(
    text.includes('belongs in a clearly labelled Somatic Perspective rather than the scientific attachment explanation.'),
    'polyvagal language is routed to a labelled Somatic Perspective',
  );
  assert(subsection(BODY, 'Polyvagal language is a separate perspective')?.framing === 'bodysignal-contextual-synthesis', 'the polyvagal subsection is framed as BodySignal governance, not a finding');
  for (const id of ['grossman-2023', 'porges-2021']) {
    assert(sourceById.get(id)?.separateFromScientific === true, `polyvagal source '${id}' stays marked separateFromScientific`);
  }
  const bodyCoverage = getAttachmentSourceCoverage(BODY);
  const polyvagalPrimary = (bodyCoverage?.primarySourceIds ?? []).filter((id) => sourceById.get(id)?.separateFromScientific === true);
  assert(polyvagalPrimary.length === 0, 'no polyvagal source is a primary scientific source for the body target');
}

// 7. Sleep is an association, not a cause
{
  const text = moduleText(BODY);
  assert(text.includes('Research generally finds small associations between greater attachment insecurity and poorer sleep quality.'), 'the sleep finding is stated as a small association');
  assert(text.includes('That does not mean attachment causes insomnia.'), 'the sleep association is explicitly not a causal claim');
  assert(text.includes('Sleep is influenced by many factors.'), 'the multifactorial nature of sleep is kept visible');
}

// 8. Attachment-physiology uncertainty stays visible
{
  const text = moduleText(BODY);
  assert(text.includes('Some studies find differences related to attachment anxiety, avoidance, or security.') && text.includes('Other studies do not.'), 'the mixed physiology literature is described honestly');
  assert(text.includes('Results can depend on:') && text.includes('and the timing of measurement.'), 'the confounds are listed rather than hidden');
  assert(text.includes('The research does not support such clean biological categories.'), 'clean biological categories are explicitly rejected');
  assert(text.includes('It is one part of a larger pattern.'), 'even social buffering is kept as one part of a larger pattern');
}

// 9 & 10. Baseline / relationship / state layers stay distinct; states don't redefine traits
{
  const text = moduleText(CONTEXT);
  assert(
    text.includes('What do I tend to expect across relationships?') &&
      text.includes('What tends to happen with this particular person?') &&
      text.includes('What was happening in this particular moment?'),
    'the three layers (general, relationship, moment) are named separately',
  );
  assert(text.includes('Those are not the same question.'), 'the three layers are explicitly not conflated');
  assert(text.includes('That does not mean those states create a new attachment style.'), 'acute states do not create a new attachment style');
  assert(text.includes('BodySignal separates baseline from event') || text.includes('BodySignal treats a baseline attachment pattern differently from a recent attachment event.'), 'BodySignal separates baseline from event');
  assert(subsection(CONTEXT, 'Activation is state-dependent')?.framing === 'evidence-supported-synthesis', 'state-dependence is framed as an evidence-supported synthesis');
}

// 11 & 12. Current relationship evidence and relationship-specific variation
{
  const text = moduleText(CONTEXT);
  assert(text.includes('But the current partner may also actually be inconsistent.') && text.includes('Both things can be true.'), 'real current relationship behaviour is kept in play');
  assert(text.includes('But they may also currently be dealing with a partner who responds to vulnerability with ridicule, pressure, or criticism.'), 'a hostile current partner is not pathologised into avoidance');
  assert(text.includes('You may feel calm with one partner and highly vigilant with another.'), 'relationship-specific variation is acknowledged');
  assert(text.includes('Different relationships can activate different working models because they provide different experiences.'), 'variation is explained by different working models');
}

// 13. Event reflection does not overwrite baseline
{
  const text = moduleText(CONTEXT);
  assert(text.includes('This separation helps avoid turning one bad night into a permanent identity.'), 'one event cannot become a permanent identity');
  assert(text.includes('BodySignal separates baseline from event') || text.includes('Event reflection asks:'), 'event reflection is a distinct layer');
  assert(
    (moduleById.get(CONTEXT)?.reflectionPrompts ?? []).some((prompt) => prompt.includes('What part looks like a broader pattern, and what part may belong to the moment?')),
    'the reflection prompt separates pattern from moment',
  );
}

// 14 & 20. Substance state never enters trait scoring; baseline is product guidance
{
  const text = moduleText(SUBSTANCE);
  assert(text.includes('Substance state is therefore treated as an interpretation modifier rather than an attachment score.'), 'substance state is an interpretation modifier, not a score');
  assert(text.includes("For BodySignal's attachment reflection, the most useful baseline is how you generally experience relationships when you are:"), 'the sober baseline is named as BodySignal product guidance');
  assert(text.includes('sober,') && text.includes('relatively calm,') && text.includes('not in acute withdrawal or comedown,'), 'the baseline conditions are spelled out');
  assert(
    ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === 'prohibit-substance-state-feeds-trait-score'),
    'substance state stays barred from the trait score',
  );
}

// 15. Intoxicated behaviour does not reveal attachment identity
{
  const text = moduleText(SUBSTANCE);
  assert(text.includes('That resemblance should not be confused with evidence about a person\'s baseline attachment orientation.'), 'state behaviour is not read as baseline orientation');
  assert(text.includes('But research has not established a reliable rule such as:'), 'no rule mapping drugs to styles is asserted');
  assert(text.includes('alcohol reveals anxious attachment,') && text.includes('or opioids reveal another.'), 'the drug→style predictions are named only to be rejected');
  assert(text.includes('The pharmacological state is not an attachment test.'), 'the pharmacological state is explicitly not an attachment test');
  assert(ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === 'prohibit-intoxicated-reveals-true-style'), 'the true-style claim stays prohibited');
  const text2 = moduleText(SUBSTANCE);
  assert(!/\b(anxious|avoidant)\b[^.\n]{0,40}\b(become|becomes|get|gets|are)\b[^.\n]{0,20}\bclingy\b/i.test(text2), 'no positive clingy-when-high claim appears');
}

// 16. Withdrawal is not called attachment activation
{
  const text = moduleText(SUBSTANCE);
  assert(text.includes('Research has not established that these reactions represent attachment activation.'), 'withdrawal/comedown reactions are not called attachment activation');
  assert(text.includes('They may primarily reflect the temporary physiological and psychological state.'), 'the primary explanation is the temporary state');
  assert(ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === 'prohibit-withdrawal-activates-attachment-anxiety'), 'the withdrawal-activates-anxiety claim stays prohibited');
}

// 17. Insecure attachment is not said to cause addiction
{
  const text = moduleText(SUBSTANCE);
  assert(text.includes('These associations do not mean insecure attachment causes addiction.'), 'the association is explicitly not a cause');
  assert(text.includes('Substance-use problems are shaped by many biological, psychological, social, environmental, and behavioral factors.'), 'the multifactorial picture is kept');
  assert(text.includes('Attachment avoidance has also been studied, but the findings are less consistent.'), 'the weaker avoidant evidence is stated');
  assert(ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === 'prohibit-substance-causes-addiction'), 'the causes-addiction claim stays prohibited');
}

// 18. Sober-partner vigilance is contextualised
{
  const text = moduleText(SUBSTANCE);
  assert(text.includes('But if the relationship has genuinely become unpredictable, some vigilance may be a response to real conditions rather than a stable attachment trait.'), 'vigilance is allowed to reflect real conditions');
  assert(text.includes('BodySignal does not automatically pathologize the partner who is reacting to instability.'), 'the reacting partner is not pathologised');
  assert(ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === 'prohibit-partner-vigilance-equals-anxious'), 'the partner-vigilance-equals-anxious claim is prohibited');
}

// 19. Substance use does not excuse harm
{
  const text = moduleText(SUBSTANCE);
  assert(text.includes('It does not erase responsibility.') && text.includes('It does not make harm irrelevant.'), 'context does not erase responsibility');
  assert(text.includes('Likewise, attachment insecurity does not excuse coercion, aggression, threats, or repeated violation of agreements.'), 'attachment is not an excuse for harm either');
  assert(text.includes('deciding whether the behavior was acceptable.'), 'understanding and accountability are separated');
}

// 21. Real instability is not pathologised
{
  const text = moduleText(OR_CONTEXT);
  assert(text.includes('Strong emotion in these situations does not automatically indicate attachment insecurity.'), 'strong emotion to real threat is not auto-labelled insecurity');
  assert(text.includes('The relationship itself may be providing credible threat information.'), 'the relationship can be the source of real threat information');
  assert(text.includes('Someone who is upset by betrayal may be called anxious.'), 'mislabeling is named directly');
}

// 22. Protective distance is not automatically avoidance
{
  const text = moduleText(OR_CONTEXT);
  assert(text.includes('Protective distance is not automatically avoidance'), 'protective distance has its own subsection');
  assert(text.includes('Those situations should not be treated as equivalent.'), 'protective and avoidant distance are not equated');
  assert(text.includes('whether the environment was safe enough for continued discussion,'), 'safety of the environment is part of the read');
  assert(ATTACHMENT_CLAIM_PROHIBITIONS.some((p) => p.id === 'prohibit-protective-distance-equals-avoidance'), 'the protective-distance-equals-avoidance claim is prohibited');
}

// 23. A reasonable reassurance need is not automatically anxiety
{
  const text = moduleText(OR_CONTEXT);
  assert(text.includes('the reassurance problem may not exist solely inside the person asking.'), 'the reassurance problem is not located only in the asker');
  assert(text.includes('Repeated reassurance-seeking can sometimes reflect difficulty tolerating ordinary uncertainty.'), 'the ordinary-uncertainty reading is still allowed');
  assert(text.includes('Words and behavior both matter.'), 'words and behaviour are both weighed');
}

// 24. Understandable does not equal effective
{
  const text = moduleText(OR_CONTEXT);
  assert(text.includes('A reaction can be understandable without being helpful.'), 'understanding is separated from effectiveness');
  assert(text.includes('whether a reaction makes sense,') && text.includes('whether the strategy helps.'), 'both questions are kept distinct');
}

// 25. Attachment and context can both contribute
{
  const text = moduleText(OR_CONTEXT);
  assert(text.includes('It is both.'), 'attachment and context are allowed to co-contribute');
  assert(text.includes('Attachment patterns develop inside exactly these kinds of repeated transactions.'), 'the transactional view is stated');
  assert(text.includes('The event is real.') && text.includes('The attachment strategies may still differ.'), 'the event stays real while strategies differ');
}

// 26. Coercion / unsafe conflict is not erased by attachment labels
{
  const text = moduleText(OR_CONTEXT);
  assert(text.includes('coercion,') && text.includes('humiliation,'), 'coercion and humiliation are named as real contextual threats');
  assert(text.includes('Real relationship problems can be mislabeled as attachment insecurity.'), 'mislabeling real problems is the explicit warning');
}

// 27. All source ids resolve
{
  const referenced = new Set(CLUSTER.flatMap((id) => moduleById.get(id)?.sourceIds ?? []));
  const unresolved = Array.from(referenced).filter((id) => !sourceById.has(id));
  assert(unresolved.length === 0, `every cluster source id resolves (${unresolved.join(', ') || 'none'} missing)`);
  const nonTier12 = Array.from(referenced).filter((id) => (sourceById.get(id)?.tier ?? 4) >= 3);
  assert(nonTier12.length === 0, `no cluster module relies on a practical Tier-3+ source (${nonTier12.join(', ') || 'none'})`);
}

// 28. All four preserve their open research gaps
{
  const requiredGaps: Record<string, string[]> = {
    [BODY]: ['gap-attachment-physiology', 'gap-avoidant-decoupling-consistency', 'gap-attachment-pain', 'gap-adult-autonomic-signatures', 'gap-attachment-specific-inflammation', 'gap-attachment-partner-support-physiology'],
    [SUBSTANCE]: ['gap-acute-intoxication-interaction', 'gap-withdrawal-comedown-attachment', 'gap-stimulant-state-attachment', 'gap-craving-relationship-behavior', 'gap-avoidant-substance-pathway', 'gap-partner-intoxication-dyadic'],
    [OR_CONTEXT]: ['gap-coercion-violence-context'],
  };
  for (const [targetId, gaps] of Object.entries(requiredGaps)) {
    const entry = getAttachmentSourceCoverage(targetId);
    assert(gaps.every((gap) => entry?.gaps.includes(gap)), `${targetId} keeps its open physiology/substance/context gaps`);
    assert(gaps.every((gap) => gapIds.has(gap)), `${targetId} gaps resolve to real research gaps`);
  }
  assert((getAttachmentSourceCoverage(CONTEXT)?.gaps.length ?? 0) > 0, 'context-and-activation keeps at least one open gap');
}

// 29. Source readiness is not silently promoted by production status
{
  for (const id of CLUSTER) {
    assert(targetById.get(id)?.status === 'production' && targetById.get(id)?.development === false, `${id} is production with no development marker`);
    const readiness = getAttachmentSourceCoverage(id)?.authoringReadiness;
    assert(readiness !== 'ready', `${id} is NOT promoted to fully ready by production copy`);
  }
  assert(getAttachmentSourceCoverage(BODY)?.authoringReadiness === 'partially-ready', 'body-and-nervous-system stays partially ready');
  assert(getAttachmentSourceCoverage(SUBSTANCE)?.authoringReadiness === 'partially-ready', 'substance-state stays partially ready');
}

// 30. All four participate in copy integrity alongside Pairings
{
  const snapshot = computeAttachmentCopyIntegrity(ATTACHMENT_AUTHORED_MODULES);
  assert(snapshot.moduleCount === 26, 'the integrity snapshot covers twenty-six modules');
  assert(CLUSTER.every((id) => snapshot.modules.some((entry) => entry.id === id)), 'all four cluster modules are fingerprinted');
}

// 31. All prior authored modules remain present (count + ids)
{
  const prior = [
    'overview', 'development-and-origins', 'working-models', 'anxiety-and-avoidance',
    'relationships', 'reassurance-and-pursuit', 'space-and-independence', 'conflict',
    'communication', 'digital-communication', 'sex-and-intimacy', 'receiving-care',
    'separation-and-breakups', 'repair-and-reconnection',
  ];
  assert(prior.length === 14 && prior.every((id) => moduleById.has(id)), 'all fourteen prior authored modules remain present');
}

// 32. Final target status remains production and does not change prior modules
{
  const finalTargets = ['assessment', 'results-comparison', 'journey-across-time'];
  assert(finalTargets.every((id) => targetById.get(id)?.status === 'production' && targetById.get(id)?.development === false), 'assessment, Results, and Journey are production targets');
  assert(!moduleById.has('assessment') && ['results-comparison', 'journey-across-time'].every((id) => moduleById.has(id)), 'the tool is separate while Results and Journey have authored copy');
}

// 33. No forbidden claim appears (negation-aware) in the cluster
{
  const negation = /\b(no|not|never|does not|do not|doesn't|don't|cannot|can't|without|neither|nor|unsupported|not established|does not mean)\b/i;
  const unnegated: string[] = [];
  for (const id of CLUSTER) {
    for (const line of moduleText(id).split('\n')) {
      for (const prohibition of ATTACHMENT_CLAIM_PROHIBITIONS) {
        if (line.toLowerCase().includes(prohibition.prohibitedClaim.toLowerCase()) && !negation.test(line)) {
          unnegated.push(`${id}: ${prohibition.id}`);
        }
      }
    }
  }
  assert(unnegated.length === 0, `no prohibited claim appears unnegated in the cluster (${Array.from(new Set(unnegated)).join(', ') || 'none'})`);

  const claims: [string, string][] = [
    [BODY, 'But they are not specific biomarkers of attachment.'],
    [BODY, 'But it is not a direct measure of attachment security.'],
    [SUBSTANCE, 'These associations do not mean insecure attachment causes addiction.'],
    [SUBSTANCE, 'Research has not established that these reactions represent attachment activation.'],
    [OR_CONTEXT, 'Strong emotion in these situations does not automatically indicate attachment insecurity.'],
  ];
  assert(claims.every(([id, line]) => moduleText(id).includes(line)), 'each forbidden claim is explicitly refused in the copy');
}

// Module-level conservative claim bands and framing
{
  assert(moduleById.get(BODY)?.claimStrength === 'plausible' && moduleById.get(BODY)?.evidenceClass === 'emerging', 'body-and-nervous-system keeps a plausible/emerging band');
  assert(moduleById.get(CONTEXT)?.claimStrength === 'plausible', 'context-and-activation keeps a plausible band');
  assert(moduleById.get(SUBSTANCE)?.claimStrength === 'plausible' && moduleById.get(SUBSTANCE)?.evidenceClass === 'emerging', 'substance-state keeps a plausible/emerging band');
  assert(moduleById.get(OR_CONTEXT)?.claimStrength === 'interpretive' && moduleById.get(OR_CONTEXT)?.evidenceClass === 'emerging', 'attachment-or-context keeps an interpretive/emerging band');
  const framings = new Set(CLUSTER.flatMap((id) => (moduleById.get(id)?.subsections ?? []).map((subsection) => subsection.framing)));
  assert(!framings.has('established-finding') || framings.has('bodysignal-contextual-synthesis'), 'the cluster mixes findings with clearly labelled BodySignal synthesis');
  const body = moduleById.get(BODY)?.subsections ?? [];
  assert(body.some((subsection) => subsection.framing === 'established-finding') && body.some((subsection) => subsection.framing === 'reflective-editorial'), 'the body module labels findings and guidance separately');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
