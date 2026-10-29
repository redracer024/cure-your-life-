// Semantic guide section links (Guide Experience Foundation Part II §7–§10).
//
// These structures are MAPS, not manuscripts: they live outside the
// definitive prose and never alter it. They exist so that switching
// Brutal → Recovery can keep the reader on the same problem whenever a
// human has actually reviewed the pairing.
//
// Status semantics (§10) — a mapping is NEVER marked reviewed just because
// chapter indexes line up:
//   unmapped  — no editorial pairing recorded yet
//   suggested — a candidate pairing recorded by tooling, not yet human-reviewed
//   reviewed  — a human confirmed this pairing

import type { GuideMode } from '../guideMode/guideMode';

export type SectionLinkStatus = 'unmapped' | 'suggested' | 'reviewed';

/** Presentation metadata for one section of one guide (§7). */
export interface GuideSectionRef {
  id: string;
  heading: string;
  order: number;
  guideId: string;
  mode: GuideMode;
}

/**
 * One editorial link: a Brutal section to one or more Recovery sections.
 * One-to-many is first-class (§9) — some satire compresses several problems
 * into one chapter while Recovery separates them. The inverse (many Brutal →
 * one Recovery) is represented by several links sharing a target.
 */
export interface GuideSectionLink {
  brutalSectionId: string;
  recoverySectionIds: string[];
  /** Which Recovery section to land on first when several are listed. */
  primaryRecoverySectionId?: string;
  /** Optional editorial note shown to future editors, never auto-published. */
  note?: string;
  status: SectionLinkStatus;
}

/** Optional editorial pivot bridging recognition → "what do I do instead?" (§67). */
export interface GuidePivot {
  heading: string;
  body: string;
}

/** The on-disk editorial format (content-import/guide-section-links/*.json). */
export interface GuideSectionLinkFile {
  patternId: string;
  brutalGuideId?: string;
  recoveryGuideId?: string;
  note?: string;
  pivot?: GuidePivot;
  links: GuideSectionLink[];
}

export type ToggleStrategy =
  /** A reviewed editorial mapping directed this switch. */
  | 'reviewed'
  /** DEV only: an unreviewed candidate pairing (never authoritative in production). */
  | 'suggested'
  /** Same-ordinal structural equivalent (both books share a section count). */
  | 'structural'
  /** No safe correspondence — land at the top of the other guide. */
  | 'top'
  /** The requested section does not exist in the target guide. */
  | 'missing';

export interface ToggleResolution {
  /** Target section id in the other guide, or null for "start at the top". */
  targetSectionId: string | null;
  strategy: ToggleStrategy;
  /** Candidate sections considered, in order — used by the audit and tests. */
  consideredSectionIds: string[];
}
