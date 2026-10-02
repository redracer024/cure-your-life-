import type { AttachmentAuthoringReadinessSummary } from '../../types/attachment';
import { ATTACHMENT_SOURCE_COVERAGE } from './sourceCoverage';
import { ATTACHMENT_RESEARCH_GAPS } from './researchGaps';

/**
 * Authoring-readiness summary — governance data only, no dashboard.
 * Reports how many targets are ready to author and which P0 blocking gaps exist.
 */
export function summarizeAttachmentAuthoringReadiness(): AttachmentAuthoringReadinessSummary {
  const blocked = ATTACHMENT_SOURCE_COVERAGE.filter((entry) => entry.authoringReadiness === 'blocked');
  const p0Blocking = ATTACHMENT_RESEARCH_GAPS.filter((entry) => entry.priority === 'P0' && entry.blocking);
  return {
    total: ATTACHMENT_SOURCE_COVERAGE.length,
    ready: ATTACHMENT_SOURCE_COVERAGE.filter((entry) => entry.authoringReadiness === 'ready').length,
    partiallyReady: ATTACHMENT_SOURCE_COVERAGE.filter((entry) => entry.authoringReadiness === 'partially-ready').length,
    researchNeeded: ATTACHMENT_SOURCE_COVERAGE.filter((entry) => entry.authoringReadiness === 'research-needed').length,
    blocked: blocked.length,
    blockedTargetIds: blocked.map((entry) => entry.targetId),
    p0BlockingGapIds: p0Blocking.map((entry) => entry.id),
  };
}
