import React from 'react';
import { PATTERNS_DATA } from '../../../data/patterns/index';
import {
  getBrutalGuideForPattern,
  getRecoveryGuideForPattern,
  listAllPatterns,
} from '../../../lib/patterns/catalog';
import {
  getDraftBrutalGuideForPattern,
  getDraftRecoveryGuideForPattern,
  handbookAvailabilityForPattern,
} from '../../../lib/patterns/draftRegistry';
import { guideHasChapterVideos } from '../../../satire/handbookChapterVideos';
import { mediaForPattern } from '../../../data/patternMedia';
import type { PatternDefinition } from '../../../lib/patterns/canonicalPattern';

export type AvailabilityLevel = 'full' | 'partial' | 'missing';

/**
 * Complete-structure visibility helper: every canonical record is reachable in
 * every build, each behind its honest status. Publication stays a separate
 * status — nothing here marks a draft approved or published.
 */
export function allLibraryPatterns(): PatternDefinition[] {
  return listAllPatterns();
}

/** Scannable per-pattern availability for Profile, Satire, Recovery, Media. */
export function patternCardAvailability(pattern: PatternDefinition): {
  profile: AvailabilityLevel;
  satire: AvailabilityLevel;
  recovery: AvailabilityLevel;
  media: AvailabilityLevel;
} {
  const classic = PATTERNS_DATA.find((entry) => entry.id === pattern.legacyPatternId || entry.id === pattern.id);
  const profile: AvailabilityLevel =
    classic && (classic.seriousProfile?.length ?? 0) > 0 ? 'full' : pattern.description ? 'partial' : 'missing';
  const availability = handbookAvailabilityForPattern(pattern);
  const satire: AvailabilityLevel = availability.published.brutal ? 'full' : availability.draft.brutal ? 'partial' : 'missing';
  const recovery: AvailabilityLevel = availability.published.recovery
    ? 'full'
    : availability.draft.recovery
      ? 'partial'
      : 'missing';
  const guides = [
    getBrutalGuideForPattern(pattern),
    getRecoveryGuideForPattern(pattern),
    getDraftBrutalGuideForPattern(pattern.id),
    getDraftRecoveryGuideForPattern(pattern.id),
  ];
  const media: AvailabilityLevel =
    mediaForPattern(pattern.id).length > 0 || guides.some((guide) => guide && guideHasChapterVideos(guide.id))
      ? 'full'
      : 'missing';
  return { profile, satire, recovery, media };
}

const AVAILABILITY_STYLES: Record<AvailabilityLevel, string> = {
  full: 'border-emerald-300/30 text-emerald-200',
  partial: 'border-amber-300/30 text-amber-200',
  missing: 'border-white/10 text-slate-500',
};

/** Compact Profile / Satire / Recovery / Media readiness chips for library cards. */
export function AvailabilityDots({ pattern }: { pattern: PatternDefinition }) {
  const availability = patternCardAvailability(pattern);
  const entries: Array<[string, AvailabilityLevel]> = [
    ['Profile', availability.profile],
    ['Satire', availability.satire],
    ['Recovery', availability.recovery],
    ['Media', availability.media],
  ];
  return (
    <span
      className="mt-1 flex flex-wrap gap-1"
      aria-label={`Availability: ${entries.map(([label, level]) => `${label} ${level}`).join(', ')}`}
    >
      {entries.map(([label, level]) => (
        <span
          key={label}
          title={`${label}: ${level}`}
          className={`rounded-full border px-2 py-0.5 text-[10px] ${AVAILABILITY_STYLES[level]}`}
        >
          {label} · {level === 'full' ? 'ready' : level === 'partial' ? 'draft' : 'missing'}
        </span>
      ))}
    </span>
  );
}
