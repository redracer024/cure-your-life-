import type { AttachmentClaimProhibition } from '../../types/attachment';

/**
 * CLAIM PROHIBITIONS — DEVELOPMENT SCAFFOLD (governance data, not content).
 *
 * These are claims the integrated Substance State and Body & Nervous System
 * research does NOT support. They are recorded as machine-readable governance so
 * a future authoring pass cannot drift into them, and so tests can assert they
 * are present. Nothing here is user-facing copy.
 *
 * Three rules run through all domains: correlation is never causation, a state
 * (intoxication, withdrawal, a body sensation) is never proof of a trait, and a
 * reaction to real relationship conditions is never automatically a trait.
 */

const prohibition = (
  entry: Omit<AttachmentClaimProhibition, 'development'>,
): AttachmentClaimProhibition => ({ ...entry, development: true });

export const ATTACHMENT_CLAIM_PROHIBITIONS: readonly AttachmentClaimProhibition[] = [
  // -------------------------------------------------------------------------
  // Substance state
  // -------------------------------------------------------------------------
  prohibition({
    id: 'prohibit-substance-causes-addiction',
    domain: 'substance-state',
    prohibitedClaim: 'Insecure attachment causes addiction.',
    reason: 'The attachment–substance evidence is correlational and bidirectional; effect sizes are small-to-moderate and no causal inference is justified.',
    safeFraming: 'Research shows a reliable association between insecure attachment patterns and substance-use vulnerability.',
    sourceIds: ['fairbairn-2018', 'schindler-2019'],
  }),
  prohibition({
    id: 'prohibit-intoxicated-reveals-true-style',
    domain: 'substance-state',
    prohibitedClaim: 'Intoxicated behaviour reveals your true attachment style.',
    reason: 'Acute pharmacological effects are substantial and independent of attachment; no research shows intoxicated behaviour is more authentic than sober behaviour.',
    safeFraming: 'Substances can produce behaviours that look like attachment anxiety or avoidance without reflecting baseline orientation.',
    sourceIds: ['schindler-2019', 'testa-2023'],
  }),
  prohibition({
    id: 'prohibit-anxious-clingy-when-high',
    domain: 'substance-state',
    prohibitedClaim: 'Anxious people become clingy when high.',
    reason: 'No study tests attachment as a moderator of acute intoxication effects on clinginess; attachment × substance interaction is essentially unstudied.',
    safeFraming: 'Attachment has not been shown to predict who becomes clingy while intoxicated.',
    sourceIds: ['schindler-2019'],
  }),
  prohibition({
    id: 'prohibit-avoidants-use-drugs-to-avoid-intimacy',
    domain: 'substance-state',
    prohibitedClaim: 'Avoidants use drugs to avoid intimacy.',
    reason: 'Avoidant-attachment pathways to substance use are inconsistent and often unsupported; at least one study found the hypothesised avoidant association was not supported.',
    safeFraming: 'Avoidant attachment shows weaker and less consistent links to substance use than anxious attachment.',
    sourceIds: ['berry-2021', 'schindler-2019'],
  }),
  prohibition({
    id: 'prohibit-withdrawal-activates-attachment-anxiety',
    domain: 'substance-state',
    prohibitedClaim: 'Withdrawal activates attachment anxiety.',
    reason: 'Withdrawal and comedown symptoms are pharmacologically described, but relationship behaviour during withdrawal has not been studied with attachment measurement.',
    safeFraming: 'Research has not directly tested whether withdrawal relates to attachment; withdrawal behaviour may mimic insecure attachment without being attachment activation.',
    sourceIds: ['schindler-2019'],
  }),
  prohibition({
    id: 'prohibit-substance-state-feeds-trait-score',
    domain: 'substance-state',
    prohibitedClaim: 'Substance state should feed the trait attachment score.',
    reason: 'All validated attachment measures were developed under sober baseline conditions; no state-sensitive attachment scoring exists. Mixing state into the trait score would invalidate the measure.',
    safeFraming: 'Substance state is stored as its own unscored qualifier and may raise interpretation-readiness limits, but never changes a trait score.',
    sourceIds: ['fairbairn-2018', 'schindler-2019'],
  }),

  // -------------------------------------------------------------------------
  // Body & nervous system / physiology
  // -------------------------------------------------------------------------
  prohibition({
    id: 'prohibit-secure-equals-high-hrv',
    domain: 'body-and-nervous-system',
    prohibitedClaim: 'Secure attachment equals high HRV.',
    reason: 'HRV is not a validated attachment-security marker; the evidence is mixed and one review found secure attachment associated with lower RSA activation during attachment tasks.',
    safeFraming: 'Secure attachment is not equivalent to high HRV; HRV is influenced by respiration, posture, medication, age, fitness, and multiple neural pathways.',
    sourceIds: ['gander-2015', 'groh-2019'],
  }),
  prohibition({
    id: 'prohibit-hrv-scoring-input',
    domain: 'body-and-nervous-system',
    prohibitedClaim: 'HRV can be used as an attachment assessment or scoring input.',
    reason: 'No evidence supports HRV as an attachment biomarker; attachment measures and HRV measures are not interchangeable.',
    safeFraming: 'HRV may be discussed as general stress physiology, never as a measured attachment security signal.',
    sourceIds: ['gander-2015'],
  }),
  prohibition({
    id: 'prohibit-anxious-sympathetic-dominance',
    domain: 'body-and-nervous-system',
    prohibitedClaim: 'Anxious attachment equals sympathetic dominance.',
    reason: 'Anxious attachment has been associated with heightened RSA (a parasympathetic measure) in some studies, which is opposite to the sympathetic-dominance claim; findings are inconsistent across measures.',
    safeFraming: 'Anxious attachment is associated with heightened reactivity to relationship threats; a clean sympathetic-dominance signature is not established.',
    sourceIds: ['gander-2015'],
  }),
  prohibition({
    id: 'prohibit-avoidant-dorsal-vagal-shutdown',
    domain: 'body-and-nervous-system',
    prohibitedClaim: 'Avoidant attachment equals dorsal-vagal shutdown.',
    reason: 'Avoidant attachment shows no consistent autonomic signature; dorsal-vagal mediation is not supported by autonomic physiology or attachment research.',
    safeFraming: 'Avoidant attachment does not show a consistent physiological suppression pattern.',
    sourceIds: ['gander-2015', 'grossman-2023'],
  }),
  prohibition({
    id: 'prohibit-polyvagal-attachment-mapping',
    domain: 'body-and-nervous-system',
    prohibitedClaim: 'Ventral vagal equals secure, sympathetic equals anxious, and dorsal vagal equals avoidant.',
    reason: 'These 1:1 mappings are a clinical metaphor, not an empirically validated adult-attachment finding, and polyvagal theory is actively contested in autonomic physiology.',
    safeFraming: 'Polyvagal language may appear only as a clearly labelled somatic-perspective metaphor, never as the scientific mechanism of adult attachment.',
    sourceIds: ['grossman-2023', 'porges-2021', 'suliani-2024'],
  }),
  prohibition({
    id: 'prohibit-body-sensations-prove-attachment',
    domain: 'body-and-nervous-system',
    prohibitedClaim: 'Specific body sensations prove attachment activation.',
    reason: 'Most body cues are general stress responses or clinically plausible nonspecific experiences, not validated attachment-specific biomarkers.',
    safeFraming: 'Some people notice physical sensations during attachment-related distress; these are common stress responses, not attachment biomarkers.',
    sourceIds: ['gander-2015'],
  }),
  prohibition({
    id: 'prohibit-insecure-causes-nervous-system-dysregulation',
    domain: 'body-and-nervous-system',
    prohibitedClaim: 'Insecure attachment causes nervous-system dysregulation.',
    reason: 'Physiological findings attributed to attachment are heavily confounded by trauma, chronic stress, depression, and anxiety, and are largely cross-sectional.',
    safeFraming: 'Attachment is associated with some physiological patterns, but causality is not established and trauma/stress are major confounds.',
    sourceIds: ['lange-von-szczutowski-2026', 'stalder-2017'],
  }),
  prohibition({
    id: 'prohibit-insecure-accelerates-cellular-aging',
    domain: 'body-and-nervous-system',
    prohibitedClaim: 'Insecure attachment accelerates cellular ageing.',
    reason: 'Telomere findings are preliminary, stress-mediated, and heavily confounded by childhood adversity; two small studies do not support a direct ageing claim.',
    safeFraming: 'Early adversity is linked to cellular ageing, and attachment security may offer some protective buffering; the evidence is preliminary.',
    sourceIds: ['murdock-2018', 'ein-dor-2017', 'dagan-2018'],
  }),
  prohibition({
    id: 'prohibit-attachment-specific-inflammation',
    domain: 'body-and-nervous-system',
    prohibitedClaim: 'Insecure attachment causes chronic inflammation.',
    reason: 'Attachment-specific inflammation findings that survive confound adjustment were not identified; links are weak and mediated by BMI, health behaviour, and depression.',
    safeFraming: 'The literature links childhood adversity and social isolation to inflammation; attachment-specific inflammation evidence is limited.',
    sourceIds: ['ehrlich-2018'],
  }),

  // -------------------------------------------------------------------------
  // Pairings — interaction patterns, never compatibility verdicts
  // -------------------------------------------------------------------------
  prohibition({
    id: 'prohibit-pairing-predicts-success', domain: 'pairings',
    prohibitedClaim: 'An attachment pairing predicts relationship success or failure.',
    reason: 'The ten pairing descriptions are BodySignal dimensional/dyadic synthesis; pair-specific success prediction is not established.',
    safeFraming: 'Describe possible interaction loops without prognosis or outcome prediction.',
    sourceIds: ['mikulincer-shaver-2023', 'schrodt-2014'],
  }),
  prohibition({
    id: 'prohibit-pairing-predicts-breakup', domain: 'pairings',
    prohibitedClaim: 'An attachment pairing predicts breakup or whether someone should stay or leave.',
    reason: 'Dimensional regions cannot determine relationship outcome or a personal decision.',
    safeFraming: 'Keep relationship decisions with the people involved and their actual circumstances.',
    sourceIds: ['fraley-2015-dimensional'],
  }),
  prohibition({
    id: 'prohibit-pairing-best-worst', domain: 'pairings',
    prohibitedClaim: 'One attachment combination is best, worst, most compatible, or doomed.',
    reason: 'No evidence supports a rank ordering of the ten unordered combinations.',
    safeFraming: 'Pairings are interaction-pattern lenses with no ranking, compatibility score, or success probability.',
    sourceIds: ['schrodt-2014', 'bretana-2022'],
  }),
  prohibition({
    id: 'prohibit-pairing-toxicity-default', domain: 'pairings',
    prohibitedClaim: 'Anxious plus avoidant is automatically toxic, or secure plus insecure is automatically healthy.',
    reason: 'A possible pursue-withdraw loop does not define either person or determine relationship quality.',
    safeFraming: 'Describe possible loops and include context, reciprocal behavior, safety, and repair.',
    sourceIds: ['schrodt-2014', 'bretana-2022', 'prager-2019'],
  }),
  prohibition({
    id: 'prohibit-high-high-disorganized', domain: 'pairings',
    prohibitedClaim: 'Higher anxiety plus higher avoidance equals adult disorganized attachment.',
    reason: 'The dimensional high-high region is not equivalent to the distinct and less settled adult-disorganization construct.',
    safeFraming: 'Name the two dimensions directly; do not use disorganized as shorthand.',
    sourceIds: ['fraley-2015-dimensional', 'pollard-2023-disorganized-review'],
  }),
  prohibition({
    id: 'prohibit-similar-or-opposite-auto-compatible', domain: 'pairings',
    prohibitedClaim: 'Similar attachment regions are automatically compatible, or opposite regions are automatically incompatible.',
    reason: 'Dimensional similarity or difference does not establish how a particular relationship functions or what outcome it will have.',
    safeFraming: 'Describe possible interaction patterns while keeping relationship context, communication, boundaries, and repair in view.',
    sourceIds: ['fraley-2015-dimensional', 'overall-2003', 'schrodt-2014'],
  }),
  prohibition({
    id: 'prohibit-partner-heals-other-by-default', domain: 'pairings',
    prohibitedClaim: 'One partner heals or makes the other partner secure by default.',
    reason: 'A partner can contribute to experiences of support, but no pairing guarantees change or makes one person responsible for another person’s security.',
    safeFraming: 'Describe support as one possible part of a relationship while preserving each person’s agency, limits, and context.',
    sourceIds: ['mikulincer-shaver-2023', 'prager-2019'],
  }),
  prohibition({
    id: 'prohibit-partner-estimate-is-assessment', domain: 'pairings',
    prohibitedClaim: 'A user estimate of a partner is the partner\'s assessment result.',
    reason: 'A third-party impression is neither the partner\'s own report nor an assessment administered to them.',
    safeFraming: 'Label manual inputs as the user\'s estimate; never store them as an independently assessed result.',
    sourceIds: ['fraley-2011-ecrrs'],
  }),

  // -------------------------------------------------------------------------
  // Context (attachment vs a reasonable reaction)
  // -------------------------------------------------------------------------
  prohibition({
    id: 'prohibit-protective-distance-equals-avoidance',
    domain: 'context',
    prohibitedClaim: 'Protective disengagement automatically equals avoidant attachment.',
    reason: 'Leaving a hostile, coercive, intoxicated, degrading, or unsafe interaction is a reasonable protective act; distance also regulates overload or follows a communicated need for space, so context must be examined before any attachment label is applied.',
    safeFraming: 'Distance is read with context — what happened before it, whether it was communicated, whether return was intended and happened, and whether similar distancing also occurs in calm, respectful relationships.',
    sourceIds: ['prager-2019', 'foran-2020'],
  }),
  prohibition({
    id: 'prohibit-partner-vigilance-equals-anxious',
    domain: 'context',
    prohibitedClaim: 'Vigilance toward an unpredictable partner proves anxious attachment.',
    reason: 'A partner who repeatedly disappears, threatens to leave, lies, breaks agreements, or becomes unpredictable after substance use can reasonably produce vigilance; a reaction to genuine instability is not evidence of a stable attachment trait.',
    safeFraming: 'Vigilance may be a response to real relationship conditions; BodySignal distinguishes a reaction to actual instability from a broader attachment tendency and does not pathologise the person reacting.',
    sourceIds: ['prager-2019', 'babcock-2011'],
  }),
];

export function getAttachmentClaimProhibition(
  id: string,
): AttachmentClaimProhibition | undefined {
  return ATTACHMENT_CLAIM_PROHIBITIONS.find((entry) => entry.id === id);
}
