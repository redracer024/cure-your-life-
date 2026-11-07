// Content-coverage overview — per genre and pattern, what actually exists.
//
// No placeholder content is ever generated to fill gaps. Missing means
// missing; the report exists to organize future production, not to pad it.

import { PATTERN_DYNAMICS_CATALOG, getBrutalGuideForPattern, getRecoveryGuideForPattern } from './catalog';
import { BROWSE_GENRES, genresForPattern, type BrowseGenre } from './genreBrowse';
import { mediaForPattern } from '../../data/patternMedia';
import { getUnifiedPatternView } from './unifiedPatternSystem';

export interface PatternCoverage {
  patternId: string;
  title: string;
  published: boolean;
  hasEducationalContent: boolean;
  hasSatirePublished: boolean;
  hasRecoveryPublished: boolean;
  hasDraftSatire: boolean;
  hasDraftRecovery: boolean;
  videoCount: number;
  audioCount: number;
  pdfCount: number;
  genreIds: string[];
  unifiedRelation: string | null;
  needsHumanDecision: boolean;
}

export interface GenreCoverage {
  genreId: string;
  genreTitle: string;
  order: number;
  patterns: PatternCoverage[];
  publishedCount: number;
  withAnyMedia: number;
  withCompleteDraftPair: number;
}

export function buildPatternCoverage(
  draftPairs: ReadonlyMap<string, { satire: boolean; recovery: boolean }>,
): PatternCoverage[] {
  return PATTERN_DYNAMICS_CATALOG.patterns.map((p) => {
    const satire = getBrutalGuideForPattern(p);
    const recovery = getRecoveryGuideForPattern(p);
    const media = mediaForPattern(p.id);
    const draft = draftPairs.get(p.id);
    const unified = getUnifiedPatternView(p.id);
    return {
      patternId: p.id,
      title: p.title,
      published: p.published,
      hasEducationalContent: Boolean(p.description && p.description.length >= 60),
      hasSatirePublished: Boolean(satire),
      hasRecoveryPublished: Boolean(recovery),
      hasDraftSatire: draft?.satire ?? false,
      hasDraftRecovery: draft?.recovery ?? false,
      videoCount: media.filter((m) => m.kind === 'video').length,
      audioCount: media.filter((m) => m.kind === 'audio').length,
      pdfCount: media.filter((m) => m.kind === 'pdf').length,
      genreIds: genresForPattern(p.id).map((g: BrowseGenre) => g.genreId),
      unifiedRelation: unified?.legacyMapping?.relation ?? null,
      needsHumanDecision: unified?.needsHumanDecision ?? false,
    };
  });
}

export function buildGenreCoverage(patterns: PatternCoverage[]): GenreCoverage[] {
  return BROWSE_GENRES.map((g) => {
    const members = patterns.filter((p) => g.patternIds.includes(p.patternId));
    return {
      genreId: g.genreId,
      genreTitle: g.genreTitle,
      order: g.order,
      patterns: members,
      publishedCount: members.filter((m) => m.published).length,
      withAnyMedia: members.filter((m) => m.videoCount + m.audioCount + m.pdfCount > 0).length,
      withCompleteDraftPair: members.filter((m) => m.hasDraftSatire && m.hasDraftRecovery).length,
    };
  });
}

export interface CoverageGaps {
  patternsWithoutDrafts: PatternCoverage[];
  patternsWithSingleSidedDrafts: PatternCoverage[];
  publishedWithoutMedia: PatternCoverage[];
  genresWithoutPublishedPatterns: GenreCoverage[];
  ambiguousUnifications: PatternCoverage[];
}

export function findCoverageGaps(patterns: PatternCoverage[], genres: GenreCoverage[]): CoverageGaps {
  return {
    patternsWithoutDrafts: patterns.filter((p) => !p.hasDraftSatire && !p.hasDraftRecovery),
    patternsWithSingleSidedDrafts: patterns.filter((p) => (p.hasDraftSatire || p.hasDraftRecovery) && !(p.hasDraftSatire && p.hasDraftRecovery)),
    publishedWithoutMedia: patterns.filter((p) => p.published && p.videoCount + p.audioCount + p.pdfCount === 0),
    genresWithoutPublishedPatterns: genres.filter((g) => g.publishedCount === 0),
    ambiguousUnifications: patterns.filter((p) => p.needsHumanDecision),
  };
}
