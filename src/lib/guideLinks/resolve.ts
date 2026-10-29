// Toggle resolution: keep the reader on the SAME problem when switching modes
// (§11–§13).
//
// Fallback order — never raw scroll percentage (§12):
//   1. reviewed editorial mapping
//   2. suggested mapping — DEV only; never authoritative in production (§11 B)
//   3. structural equivalent — only when both books share a section count
//   4. the other guide's top (intro)
//
// Reverse (Recovery → Brutal, §13) prefers, in order:
//   - the last Brutal origin recorded during this navigation session
//   - the declared primary reverse mapping (the link whose primary target is
//     the current Recovery section)
//   - the first reviewed Brutal section linked to it

import type { GuideMode } from '../guideMode/guideMode';
import { isDevRuntime } from '../env';
import { linksFromBrutal, linksToRecovery } from './registry';
import type { ToggleResolution } from './types';

const EMPTY: ToggleResolution = { targetSectionId: null, strategy: 'top', consideredSectionIds: [] };

// ---------------------------------------------------------------------------
// Session memory: where the reader came from (§13 reverse preference 1).
// Module-level only — it lives for the session and is never persisted.
// ---------------------------------------------------------------------------

const lastBrutalOrigins = new Map<string, string | null>();

export function recordBrutalOrigin(patternId: string, sectionId: string | null): void {
  lastBrutalOrigins.set(patternId, sectionId);
}

export function getLastBrutalOrigin(patternId: string): string | null {
  return lastBrutalOrigins.get(patternId) ?? null;
}

/** Test hook: clears session toggle memory. */
export function resetToggleSessionForTests(): void {
  lastBrutalOrigins.clear();
}

function firstPresent(candidates: readonly string[], available: ReadonlySet<string>): string | null {
  for (const candidate of candidates) {
    if (available.has(candidate)) return candidate;
  }
  return null;
}

export interface ToggleTargetInput {
  patternId: string;
  fromMode: GuideMode;
  /** Section id currently in view in the source guide (null = header/top). */
  activeSectionId: string | null;
  /** Ordered section ids of the OTHER guide. */
  targetSectionIds: readonly string[];
}

/** Structural equivalent: same ordinal position, only when the books are parallel. */
function structuralTarget(activeSectionId: string | null, sourceIds: readonly string[], targetIds: readonly string[]): string | null {
  if (!activeSectionId) return null;
  if (sourceIds.length === 0 || sourceIds.length !== targetIds.length) return null;
  const index = sourceIds.indexOf(activeSectionId);
  if (index < 0) return null;
  return targetIds[index] ?? null;
}

/**
 * Forward resolution with the source guide's section list available for the
 * structural fallback. `sourceSectionIds` is the ordered id list of the guide
 * the reader is leaving.
 */
export function resolveToggleTarget(
  input: ToggleTargetInput & { sourceSectionIds: readonly string[] },
): ToggleResolution {
  const { patternId, fromMode, activeSectionId, targetSectionIds, sourceSectionIds } = input;
  const available = new Set(targetSectionIds);
  if (targetSectionIds.length === 0) return { ...EMPTY, consideredSectionIds: [] };
  if (!activeSectionId) return { targetSectionId: targetSectionIds[0] ?? null, strategy: 'top', consideredSectionIds: [] };

  if (fromMode === 'brutal') {
    const links = linksFromBrutal(patternId, activeSectionId).filter((link) => link.recoverySectionIds.length > 0);
    const considered = links.flatMap((link) => link.recoverySectionIds);
    const reviewed = links.find((link) => link.status === 'reviewed');
    if (reviewed) {
      const target = firstPresent(
        reviewed.primaryRecoverySectionId ? [reviewed.primaryRecoverySectionId, ...reviewed.recoverySectionIds] : reviewed.recoverySectionIds,
        available,
      );
      if (target) return { targetSectionId: target, strategy: 'reviewed', consideredSectionIds: considered };
    }
    if (isDevRuntime()) {
      const suggested = links.find((link) => link.status === 'suggested');
      if (suggested) {
        const target = firstPresent(
          suggested.primaryRecoverySectionId ? [suggested.primaryRecoverySectionId, ...suggested.recoverySectionIds] : suggested.recoverySectionIds,
          available,
        );
        if (target) return { targetSectionId: target, strategy: 'suggested', consideredSectionIds: considered };
      }
    }
  }

  const structural = structuralTarget(activeSectionId, sourceSectionIds, targetSectionIds);
  if (structural) return { targetSectionId: structural, strategy: 'structural', consideredSectionIds: [] };

  return { targetSectionId: targetSectionIds[0] ?? null, strategy: 'top', consideredSectionIds: [] };
}

export interface ReverseTargetInput {
  patternId: string;
  activeSectionId: string | null;
  /** Ordered Recovery section ids of the guide being left. */
  sourceSectionIds: readonly string[];
  /** Ordered Brutal section ids of the guide being returned to. */
  targetSectionIds: readonly string[];
  /** Brutal section the reader most recently came from in this session (§13). */
  lastBrutalOriginId?: string | null;
}

/** Recovery → Brutal: many Brutal chapters may map to one Recovery chapter. */
export function resolveReverseToggleTarget(input: ReverseTargetInput): ToggleResolution {
  const { patternId, activeSectionId, sourceSectionIds, targetSectionIds, lastBrutalOriginId } = input;
  const available = new Set(targetSectionIds);
  if (targetSectionIds.length === 0) return { ...EMPTY, consideredSectionIds: [] };
  if (!activeSectionId) return { targetSectionId: targetSectionIds[0] ?? null, strategy: 'top', consideredSectionIds: [] };

  const links = linksToRecovery(patternId, activeSectionId);
  const origins = [...new Set(links.map((link) => link.brutalSectionId))];
  const considered = origins.filter((id) => available.has(id));
  if (considered.length === 0) {
    const structural = structuralTarget(activeSectionId, sourceSectionIds, targetSectionIds);
    if (structural) return { targetSectionId: structural, strategy: 'structural', consideredSectionIds: [] };
    return { targetSectionId: targetSectionIds[0] ?? null, strategy: 'top', consideredSectionIds: [] };
  }

  const reviewedOrigins = new Set(
    links.filter((link) => link.status === 'reviewed').map((link) => link.brutalSectionId),
  );

  // 1. last Brutal origin during the current navigation session
  if (lastBrutalOriginId && available.has(lastBrutalOriginId) && considered.includes(lastBrutalOriginId)) {
    return { targetSectionId: lastBrutalOriginId, strategy: 'reviewed', consideredSectionIds: considered };
  }
  // 2. declared primary reverse mapping (this Recovery section is the link's primary target)
  const primary = links.find(
    (link) => link.primaryRecoverySectionId === activeSectionId && available.has(link.brutalSectionId),
  );
  if (primary) {
    return { targetSectionId: primary.brutalSectionId, strategy: 'reviewed', consideredSectionIds: considered };
  }
  // 3. first reviewed related Brutal section (document order)
  const firstReviewed = considered.find((id) => reviewedOrigins.has(id));
  if (firstReviewed) {
    return { targetSectionId: firstReviewed, strategy: 'reviewed', consideredSectionIds: considered };
  }

  // Unreviewed-only correspondence: structural equivalent if the books are
  // parallel, otherwise the first linked Brutal chapter, else the top.
  const structural = structuralTarget(activeSectionId, sourceSectionIds, targetSectionIds);
  if (structural) return { targetSectionId: structural, strategy: 'structural', consideredSectionIds: considered };
  return { targetSectionId: considered[0] ?? targetSectionIds[0] ?? null, strategy: 'top', consideredSectionIds: considered };
}
