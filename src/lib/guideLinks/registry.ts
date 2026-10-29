// Runtime registry for editorial guide section links (§8, §21).
//
// Source of truth is content-import/guide-section-links/*.json — an editorial
// data format that can be filled in later without touching TypeScript source.
// Files are imported statically so the mapping ships as small metadata (never
// manuscript prose) and resolves synchronously during a mode switch.
//
// Parse issues are kept, not swallowed: the audit script and the section-link
// test suite fail on them, so a malformed mapping can never quietly change
// where a reader lands.

import type { GuideSectionLink, GuideSectionLinkFile, GuidePivot } from './types';
import { parseGuideSectionLinkFile } from './format';
import chronicInterrupter from '../../../content-import/guide-section-links/the-chronic-interrupter.json';

const RAW_FILES: unknown[] = [chronicInterrupter];

export interface GuideLinkIndex {
  byPattern: Map<string, GuideSectionLinkFile>;
  /** patternId -> brutal section id -> links originating there. */
  forward: Map<string, Map<string, GuideSectionLink[]>>;
  /** patternId -> recovery section id -> links pointing there. */
  reverse: Map<string, Map<string, GuideSectionLink[]>>;
  /** Parse problems, keyed by the file's patternId (or '<unknown>'). */
  issues: string[];
}

function buildIndex(rawFiles: unknown[]): GuideLinkIndex {
  const index: GuideLinkIndex = {
    byPattern: new Map(),
    forward: new Map(),
    reverse: new Map(),
    issues: [],
  };
  for (const raw of rawFiles) {
    const parsed = parseGuideSectionLinkFile(raw);
    for (const issue of parsed.issues) index.issues.push(issue);
    const file = parsed.file;
    if (!file) continue;
    index.byPattern.set(file.patternId, file);
    const forward = index.forward.get(file.patternId) ?? new Map<string, GuideSectionLink[]>();
    const reverse = index.reverse.get(file.patternId) ?? new Map<string, GuideSectionLink[]>();
    for (const link of file.links) {
      const origins = forward.get(link.brutalSectionId) ?? [];
      origins.push(link);
      forward.set(link.brutalSectionId, origins);
      for (const recoveryId of link.recoverySectionIds) {
        const targets = reverse.get(recoveryId) ?? [];
        targets.push(link);
        reverse.set(recoveryId, targets);
      }
    }
    index.forward.set(file.patternId, forward);
    index.reverse.set(file.patternId, reverse);
  }
  return index;
}

export const GUIDE_LINK_INDEX: GuideLinkIndex = buildIndex(RAW_FILES);

export function getGuideLinkFile(patternId: string): GuideSectionLinkFile | null {
  return GUIDE_LINK_INDEX.byPattern.get(patternId) ?? null;
}

export function listGuideLinkFiles(): GuideSectionLinkFile[] {
  return [...GUIDE_LINK_INDEX.byPattern.values()];
}

export function getGuideLinkIssues(): string[] {
  return [...GUIDE_LINK_INDEX.issues];
}

/**
 * Which patternId a guide's section links are keyed under: the first pattern
 * that actually has a link file, else the guide's first pattern id.
 */
export function resolveLinkPatternId(patternIds: readonly string[]): string | null {
  for (const id of patternIds) {
    if (GUIDE_LINK_INDEX.byPattern.has(id)) return id;
  }
  return patternIds[0] ?? null;
}

/** Links whose Brutal origin is `sectionId` (§11 forward toggle). */
export function linksFromBrutal(patternId: string, sectionId: string): GuideSectionLink[] {
  return GUIDE_LINK_INDEX.forward.get(patternId)?.get(sectionId) ?? [];
}

/** Links whose Recovery target includes `sectionId` (§13 reverse toggle). */
export function linksToRecovery(patternId: string, sectionId: string): GuideSectionLink[] {
  return GUIDE_LINK_INDEX.reverse.get(patternId)?.get(sectionId) ?? [];
}

/** Optional editorial pivot for a pattern (§67); null means neutral CTA. */
export function getGuidePivot(patternId: string): GuidePivot | null {
  return GUIDE_LINK_INDEX.byPattern.get(patternId)?.pivot ?? null;
}
