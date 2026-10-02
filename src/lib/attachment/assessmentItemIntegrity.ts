import { createHash } from 'node:crypto';
import type { AttachmentAssessmentDefinition, AttachmentAssessmentItemDefinition } from '../../types/attachment';

export const ATTACHMENT_ITEM_INTEGRITY_VERSION = 1;
export const ATTACHMENT_ITEM_INTEGRITY_ALGORITHM = 'sha256/attachment-items-v1';
export interface AttachmentItemIntegrityEntry { id: string; fingerprint: string }
export interface AttachmentItemIntegritySnapshot {
  version: number;
  algorithm: string;
  assessmentVersion: string;
  itemCount: number;
  items: AttachmentItemIntegrityEntry[];
}
export interface AttachmentItemIntegrityResult { ok: boolean; issues: string[] }

function normalized(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalized);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, entry]) => [key, normalized(entry)]));
  }
  return value;
}
function fingerprint(item: AttachmentAssessmentItemDefinition): string {
  const stable = JSON.stringify(normalized({
    id: item.id, band: item.band, construct: item.construct, family: item.family, scope: item.scope,
    dimension: item.dimension, capacity: item.capacity ?? item.securityCapacity ?? null, text: item.text,
    assessmentVersion: item.version,
    scored: item.scored, reverseScored: item.reverseScored, quick: item.quick, deep: item.deep,
    version: item.version, sourceBasis: item.sourceBasis, bodySignalAuthored: item.bodySignalAuthored,
    responseFormat: item.responseFormat, relationshipTarget: item.relationshipTarget ?? null,
    condition: item.condition ?? null, options: item.options ?? null,
  }));
  return createHash('sha256').update(stable, 'utf8').digest('hex');
}
export function computeAttachmentItemIntegrity(definition: AttachmentAssessmentDefinition): AttachmentItemIntegritySnapshot {
  return {
    version: ATTACHMENT_ITEM_INTEGRITY_VERSION,
    algorithm: ATTACHMENT_ITEM_INTEGRITY_ALGORITHM,
    assessmentVersion: definition.version,
    itemCount: definition.items.length,
    items: definition.items.map((item) => ({ id: item.id, fingerprint: fingerprint(item) })).sort((a, b) => a.id.localeCompare(b.id)),
  };
}
export function serializeAttachmentItemIntegrity(snapshot: AttachmentItemIntegritySnapshot): string {
  return `${JSON.stringify(snapshot, null, 2)}\n`;
}
export function checkAttachmentItemIntegrity(
  definition: AttachmentAssessmentDefinition,
  snapshot: AttachmentItemIntegritySnapshot,
): AttachmentItemIntegrityResult {
  const actual = computeAttachmentItemIntegrity(definition);
  const issues: string[] = [];
  if (snapshot.version !== actual.version) issues.push('item integrity version changed');
  if (snapshot.algorithm !== actual.algorithm) issues.push('item integrity algorithm changed');
  if (snapshot.assessmentVersion !== actual.assessmentVersion) issues.push(`assessment version changed (${snapshot.assessmentVersion} → ${actual.assessmentVersion})`);
  const expected = new Map(snapshot.items.map((item) => [item.id, item.fingerprint]));
  const live = new Map(actual.items.map((item) => [item.id, item.fingerprint]));
  for (const id of live.keys()) if (!expected.has(id)) issues.push(`new assessment item requires review: ${id}`);
  for (const [id, hash] of expected) if (!live.has(id)) issues.push(`approved assessment item removed: ${id}`);
  for (const [id, hash] of live) if (expected.has(id) && expected.get(id) !== hash) issues.push(`item wording or metadata changed: ${id}`);
  if (snapshot.itemCount !== actual.itemCount) issues.push(`item count changed (${snapshot.itemCount} → ${actual.itemCount})`);
  return { ok: issues.length === 0, issues };
}
