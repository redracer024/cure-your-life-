// NODE-ONLY companion to editorialPromotion.ts: body-hash helpers for the
// promotion CLI and verification tests. Deliberately NOT imported by anything
// in the browser graph (node:crypto must never enter the bundle).
//
// The normalization mirrors the copy-fidelity stream in
// tests/pattern-martyr-import.ts §4: frontmatter and `---` rules dropped
// (formatting), heading/epistemic/bullet markers stripped to their text,
// whitespace collapsed. Equality of this hash before/after a promotion write
// PROVES the approved body was untouched.

import { createHash } from 'node:crypto';

export function normalizedBodyHash(source: string): string {
  const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  const kept: string[] = [];
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line === '---') continue;
    let value = line;
    const heading = /^#{2,3}\s+(.+)$/.exec(value);
    if (heading) {
      value = heading[1];
      const marker = /\s*\[epistemic:[a-z0-9-]+\]\s*$/i.exec(value);
      if (marker) value = value.slice(0, marker.index).trimEnd();
    } else if (value.startsWith('- ')) {
      value = value.slice(2);
    }
    kept.push(value);
  }
  return createHash('sha256').update(kept.join(' ').replace(/\s+/g, ' ').trim(), 'utf8').digest('hex');
}

/**
 * Review-evidence fingerprint: identifies the EXACT source revision an
 * editorial decision was recorded against. Approval stores it in the ledger
 * (review.contentFingerprint); publication refuses when the current source
 * no longer matches, so any manuscript edit invalidates the prior approval.
 * Frontmatter-excluded by construction (promotion stamps metadata only).
 */
export const REVIEW_FINGERPRINT_PREFIX = 'review-sha256:';

/**
 * The reviewed-revision identity bound into an approval fingerprint.
 *
 * BOUND (any change invalidates the approval):
 *   - body: the manuscript prose (via normalizedBodyHash; frontmatter excluded)
 *   - identity/addressing: contentType, id, slug
 *   - reader-facing copy: title, subtitle, version, coreTheme, disclaimer
 *   - associations: patternIds (source order), animalId, relatedPracticeIds,
 *     relatedToolIds, relatedGuideIds
 *   - provenance note: sourceNote (which approved master this came from)
 *
 * EXCLUDED (workflow-only, must survive promotion transitions):
 *   - contentStatus, published (the publish stamp rewrites exactly these),
 *     provenance, editorialReviewRequired, importedAt.
 */
export interface ReviewFingerprintedFields {
  contentType: 'brutal-guide' | 'recovery-guide';
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  version: string;
  /** Pattern association, source order: any edit — including reorder — binds a new revision. */
  patternIds: readonly string[];
  animalId?: string;
  coreTheme?: string;
  relatedPracticeIds?: readonly string[];
  relatedToolIds?: readonly string[];
  relatedGuideIds?: readonly string[];
  sourceNote?: string;
  disclaimer?: string;
}

/** Canonical subset of a parsed record: reader-facing metadata + associations only. */
export function reviewFingerprintFieldsFor(input: {
  contentType: 'brutal-guide' | 'recovery-guide';
  guide: {
    id: string;
    slug: string;
    title: string;
    subtitle?: string;
    version: string;
    patternIds: readonly string[];
    animalId?: string;
    coreTheme?: string;
    relatedPracticeIds?: readonly string[];
    relatedToolIds?: readonly string[];
    disclaimer?: string;
  };
  relatedGuideIds?: readonly string[];
  sourceNote?: string;
}): ReviewFingerprintedFields {
  return {
    contentType: input.contentType,
    id: input.guide.id,
    slug: input.guide.slug,
    title: input.guide.title,
    ...(input.guide.subtitle ? { subtitle: input.guide.subtitle } : {}),
    version: input.guide.version,
    patternIds: [...input.guide.patternIds],
    ...(input.guide.animalId ? { animalId: input.guide.animalId } : {}),
    ...(input.guide.coreTheme ? { coreTheme: input.guide.coreTheme } : {}),
    ...(input.guide.relatedPracticeIds ? { relatedPracticeIds: [...input.guide.relatedPracticeIds] } : {}),
    ...(input.guide.relatedToolIds ? { relatedToolIds: [...input.guide.relatedToolIds] } : {}),
    ...(input.relatedGuideIds ? { relatedGuideIds: [...input.relatedGuideIds] } : {}),
    ...(input.sourceNote ? { sourceNote: input.sourceNote } : {}),
    ...(input.guide.disclaimer ? { disclaimer: input.guide.disclaimer } : {}),
  };
}

export function reviewFingerprintFor(source: string, fields: ReviewFingerprintedFields): string {
  return `${REVIEW_FINGERPRINT_PREFIX}${createHash('sha256').update(`${normalizedBodyHash(source)}\n${JSON.stringify(fields)}`, 'utf8').digest('hex')}`;
}
