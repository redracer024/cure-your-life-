// Editorial on-disk format for guide section links (§21).
//
// Editors fill content-import/guide-section-links/*.json using the short field
// names below — no TypeScript source has to be touched:
//
//   {
//     "patternId": "the-chronic-interrupter",
//     "links": [
//       { "brutal": "chapter-1-predict-the-ending",
//         "recovery": ["chapter-5-hear-enough-to-check-your-prediction"],
//         "primary": "chapter-5-hear-enough-to-check-your-prediction",
//         "status": "reviewed" }
//     ]
//   }
//
// Parsing is strict but non-throwing: malformed entries are reported as
// issues (which the audit fails on) and never silently repaired, because a
// silently repaired mapping would be a mapping nobody reviewed.

import type { GuidePivot, GuideSectionLink, GuideSectionLinkFile, SectionLinkStatus } from './types';

const STATUSES: readonly SectionLinkStatus[] = ['unmapped', 'suggested', 'reviewed'];

export interface RawGuideSectionLinkFile {
  patternId?: unknown;
  brutalGuideId?: unknown;
  recoveryGuideId?: unknown;
  note?: unknown;
  pivot?: unknown;
  links?: unknown;
}

export interface GuideLinkParseResult {
  file: GuideSectionLinkFile | null;
  issues: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function parsePivot(raw: unknown, issues: string[], where: string): GuidePivot | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (!isRecord(raw)) {
    issues.push(`${where}: pivot must be an object with heading and body`);
    return undefined;
  }
  const heading = optionalString(raw.heading);
  const body = optionalString(raw.body);
  if (!heading || !body) {
    issues.push(`${where}: pivot needs both a heading and a body`);
    return undefined;
  }
  return { heading, body };
}

/**
 * Parses one editorial link file. Returns the normalized file plus every
 * structural problem found (never repairs them).
 */
export function parseGuideSectionLinkFile(raw: unknown): GuideLinkParseResult {
  const issues: string[] = [];
  if (!isRecord(raw)) {
    return { file: null, issues: ['file is not a JSON object'] };
  }
  const source = raw as RawGuideSectionLinkFile;
  const patternId = optionalString(source.patternId);
  if (!patternId) issues.push('patternId is required');

  const links: GuideSectionLink[] = [];
  if (!Array.isArray(source.links)) {
    issues.push('links must be an array');
  } else {
    source.links.forEach((entry, index) => {
      const where = `links[${index}]`;
      if (!isRecord(entry)) {
        issues.push(`${where}: must be an object`);
        return;
      }
      const brutal = optionalString(entry.brutal);
      if (!brutal) issues.push(`${where}: "brutal" section id is required`);
      const rawRecovery = entry.recovery;
      const recovery: string[] = Array.isArray(rawRecovery)
        ? rawRecovery.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        : [];
      if (Array.isArray(rawRecovery) && recovery.length !== rawRecovery.length) {
        issues.push(`${where}: recovery ids must be non-empty strings`);
      }
      const status = optionalString(entry.status) as SectionLinkStatus | undefined;
      if (!status || !STATUSES.includes(status)) {
        issues.push(`${where}: status must be one of ${STATUSES.join(' | ')}`);
        return;
      }
      if (status !== 'unmapped' && recovery.length === 0) {
        issues.push(`${where}: status "${status}" needs at least one recovery section id`);
      }
      const primary = optionalString(entry.primary);
      if (primary && !recovery.includes(primary)) {
        issues.push(`${where}: primary "${primary}" is not one of the recovery ids`);
      }
      if (!brutal) return;
      const link: GuideSectionLink = {
        brutalSectionId: brutal,
        recoverySectionIds: recovery,
        ...(primary ? { primaryRecoverySectionId: primary } : {}),
        ...(optionalString(entry.note) ? { note: optionalString(entry.note) as string } : {}),
        status,
      };
      links.push(link);
    });
  }

  // Duplicate origin: the same Brutal section listed twice would make the
  // forward toggle order-dependent.
  const origins = new Set<string>();
  for (const link of links) {
    if (origins.has(link.brutalSectionId)) {
      issues.push(`duplicate mapping for brutal section "${link.brutalSectionId}"`);
    }
    origins.add(link.brutalSectionId);
  }

  const pivot = parsePivot(source.pivot, issues, 'file');

  if (!patternId) return { file: null, issues };

  return {
    file: {
      patternId,
      ...(optionalString(source.brutalGuideId) ? { brutalGuideId: optionalString(source.brutalGuideId) as string } : {}),
      ...(optionalString(source.recoveryGuideId) ? { recoveryGuideId: optionalString(source.recoveryGuideId) as string } : {}),
      ...(optionalString(source.note) ? { note: optionalString(source.note) as string } : {}),
      ...(pivot ? { pivot } : {}),
      links,
    },
    issues,
  };
}
