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
export const REVIEW_FINGERPRINT_PREFIX = 'normalized-body-sha256:';

export function reviewFingerprintFor(source: string): string {
  return `${REVIEW_FINGERPRINT_PREFIX}${normalizedBodyHash(source)}`;
}
