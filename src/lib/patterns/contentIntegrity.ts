// Pattern-content integrity scanner.
//
// A lightweight, transparent phrase-level scanner that FLAGS prose implying
// diagnosis-from-pattern claims. It never rewrites content; reviewers decide.
// Negated or disclaimer contexts are allowed to pass.

import type { BrutalGuide, ContentSections, PatternDefinition, RecoveryGuide } from './canonicalPattern';

export interface ProhibitedClaimHit {
  phrase: string;
  /** Index of the section (when scanning structured content), -1 for plain text. */
  sectionIndex: number;
  excerpt: string;
}

/**
 * Phrases that imply pattern -> diagnosis causality or universal-cause claims.
 * Matching is plain substring (case-insensitive) on simplified whitespace.
 */
const PROHIBITED_PHRASES: string[] = [
  'causes bpd',
  'causes borderline',
  'becomes did',
  'becomes dissociative identity',
  'means you have bpd',
  'means you have a disorder',
  'means you have a personality disorder',
  // Non-inflected variants: editorial disclaimers are usually written "does not
  // mean you have BPD", which must pass through the NEGATION WINDOW rather
  // than passing only because the inflected phrase happens not to match.
  'mean you have bpd',
  'mean you have a disorder',
  'mean you have a personality disorder',
  'is actually bpd',
  'is actually narcissistic personality disorder',
  'same as avpd',
  'equals a diagnosis',
  'is a diagnosis of',
  'all mental illness is trauma',
  'all diagnoses are coping patterns',
  'every disorder is a survival strategy',
  'at clinical severity this is',
  'this pattern at clinical severity',
  'if severe enough you have',
  'progresses into',
  'will develop into',
];

const NEGATION_PREFIXES = ['not', 'never', 'does not mean', 'doesn’t mean', 'does not imply', 'isn’t', 'is not'];

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ');
}

function isNegated(haystack: string, index: number): boolean {
  const window = haystack.slice(Math.max(0, index - 60), index);
  return NEGATION_PREFIXES.some((prefix) => window.trimEnd().endsWith(` ${prefix}`) || window.trimEnd() === prefix);
}

function scanText(text: string, sectionIndex: number, hits: ProhibitedClaimHit[]): void {
  const normalized = normalize(text);
  for (const phrase of PROHIBITED_PHRASES) {
    let from = 0;
    while (true) {
      const index = normalized.indexOf(phrase, from);
      if (index === -1) break;
      if (!isNegated(normalized, index)) {
        hits.push({ phrase, sectionIndex, excerpt: text.slice(Math.max(0, Math.floor(index * 0.9)), Math.floor(index * 0.9) + phrase.length + 60).trim() });
      }
      from = index + phrase.length;
    }
  }
}

/** Scan free prose (e.g. imported markdown body). */
export function scanTextForProhibitedClaims(text: string): ProhibitedClaimHit[] {
  const hits: ProhibitedClaimHit[] = [];
  scanText(text, -1, hits);
  return hits;
}

function scanSections(sections: ContentSections[], hits: ProhibitedClaimHit[]): void {
  sections.forEach((section, sectionIndex) => {
    for (const paragraph of section.paragraphs ?? []) scanText(paragraph, sectionIndex, hits);
    for (const bullet of section.bullets ?? []) scanText(bullet, sectionIndex, hits);
    for (const block of section.blocks ?? []) scanText(block.text, sectionIndex, hits);
  });
}

/** Scan a full canonical record set for prohibited claim phrasing. */
export function scanCatalogForProhibitedClaims(input: {
  patterns: PatternDefinition[];
  brutalGuides: BrutalGuide[];
  recoveryGuides: RecoveryGuide[];
}): ProhibitedClaimHit[] {
  const hits: ProhibitedClaimHit[] = [];
  for (const pattern of input.patterns) {
    if (pattern.description) scanText(pattern.description, -1, hits);
    if (pattern.observed?.possibleFunction) scanText(pattern.observed.possibleFunction, -1, hits);
    for (const bullet of pattern.observed?.looksLike ?? []) scanText(bullet, -1, hits);
  }
  scanSections(input.brutalGuides.flatMap((guide) => guide.sections), hits);
  scanSections(input.recoveryGuides.flatMap((guide) => guide.sections), hits);
  return hits;
}

// ---------------------------------------------------------------------------
// Satire and recovery integrity helpers (used by validator + tests)
// ---------------------------------------------------------------------------

export function findSatireIntegrityIssues(brutalGuides: BrutalGuide[]): string[] {
  const issues: string[] = [];
  for (const guide of brutalGuides) {
    if (guide.provenance !== 'bodysignal-satire') issues.push(`${guide.id}: provenance must be bodysignal-satire`);
    if (guide.disclaimer !== 'This is satire. It exaggerates a pattern on purpose so it is easier to recognize. It is not medical guidance, not a description of any person, and not advice to act this way.') {
      issues.push(`${guide.id}: satire disclaimer missing or altered`);
    }
    if (!guide.sections.some((section) => section.epistemicLabel === 'satirical-interpretation')) {
      issues.push(`${guide.id}: no section labeled satirical-interpretation`);
    }
  }
  return issues;
}

/**
 * Section voices a Brutal Guide may carry. Satire is the manifest voice, but
 * reviewed long-form handbooks interleave it with explicitly-labeled
 * reflection chapters, observed-behavior grounding, and possible-function
 * framing — each section must wear exactly one of these four voices. Any
 * other label (or none) fails: an unlabeled or mislabeled section could read
 * as fact, advice, or diagnosis inside a satire container.
 */
export const BRUTAL_SECTION_VOICES = [
  'satirical-interpretation',
  'bodysignal-reflection-lens',
  'observed-behavior',
  'possible-function',
] as const;
export type BrutalSectionVoice = (typeof BRUTAL_SECTION_VOICES)[number];

export function findBrutalVoiceIssues(brutalGuides: BrutalGuide[]): string[] {
  const issues: string[] = [];
  const allowed = new Set<string>(BRUTAL_SECTION_VOICES);
  for (const guide of brutalGuides) {
    for (const section of guide.sections) {
      if (!section.epistemicLabel || !allowed.has(section.epistemicLabel)) {
        issues.push(`${guide.id} [${section.id}]: section voice must be one of ${BRUTAL_SECTION_VOICES.join(', ')} (got ${section.epistemicLabel ?? 'missing'})`);
      }
    }
  }
  return issues;
}

const PROHIBITED_RECOVERY_PHRASES = ['guaranteed healing', 'guaranteed recovery', 'complete cure', 'cured forever', 'you will be healed', 'never struggle again'];

export function findRecoveryIntegrityIssues(recoveryGuides: RecoveryGuide[]): string[] {
  const issues: string[] = [];
  for (const guide of recoveryGuides) {
    if (guide.provenance !== 'bodysignal-recovery') issues.push(`${guide.id}: provenance must be bodysignal-recovery`);
    if (!guide.coreTheme || guide.coreTheme.trim().length < 3) issues.push(`${guide.id}: core theme required`);
    const allText = guide.sections.flatMap((section) => [...(section.paragraphs ?? []), ...(section.bullets ?? [])]).join(' ').toLowerCase();
    for (const phrase of PROHIBITED_RECOVERY_PHRASES) {
      if (allText.includes(phrase)) issues.push(`${guide.id}: prohibited certainty claim "${phrase}"`);
    }
    if (!guide.sections.some((section) => section.arcStage === 'setback')) {
      // Setback is ALLOWED and encouraged, but a guide that promises a purely
      // linear finish ("new normal" as the final word without setback or
      // loosening) gets flagged as suspiciously linear.
      const finalStage = guide.sections[guide.sections.length - 1]?.arcStage;
      if (finalStage === 'new-normal' || finalStage === 'epilogue') {
        issues.push(`${guide.id}: linear-completion framing (final section promises completion without setback/loosening context)`);
      }
    }
  }
  return issues;
}
