// Owner-scoped persistence for Attachment Dynamics reflection answers.
//
// One record per authored module holds a map of prompt keys to answers, so a
// module's questions and their answers accumulate in one record carrying the
// prompt text, the answer, the source topic, and the save date. Mirrors the
// owner-scoped storage contract used by the somatic journal and the ailment
// reflection sheet (no email/name leak, per-owner keys).
import {
  loadOwnerList,
  saveOwnerList,
  clearOwnerList,
  ownerListKey,
  type OwnerListConfig,
  type StorageLike,
  type StorageItem,
  type StorageOwner,
  type OwnerListLoadResult,
  type OwnerListSaveStatus,
  type OwnerListClearStatus,
} from './ownerScopedStorage';

const BASE_KEY = 'bodysignal-attachment-reflections';
const NAMESPACE_VERSION = 'v1';
const CAPACITY = 200;

export const ATTACHMENT_REFLECTION_STORAGE_CONFIG: OwnerListConfig = {
  baseKey: BASE_KEY,
  version: NAMESPACE_VERSION,
  capacity: CAPACITY,
};

export interface AttachmentReflectionRecord extends Record<string, unknown> {
  schemaVersion: 1;
  id: string;
  type: 'attachment-reflection';
  /** Registry section id, e.g. 'relationships'. */
  sectionId: string;
  sectionTitle: string;
  /** Authored module id within the section. */
  moduleId: string;
  moduleTitle: string;
  /** Answers keyed by prompt key (`${moduleId}:prompt-${index}`). */
  answers: Record<string, string>;
  /** Prompt text snapshot at save time, keyed the same way. */
  prompts: Record<string, string>;
  updatedAt: number;
  date: string;
}

export function getAttachmentReflectionOwnerKey(owner: StorageOwner): string {
  return ownerListKey(owner, ATTACHMENT_REFLECTION_STORAGE_CONFIG);
}

export function loadAttachmentReflections(
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListLoadResult {
  return loadOwnerList(owner, ATTACHMENT_REFLECTION_STORAGE_CONFIG, storage);
}

export function saveAttachmentReflections(
  items: StorageItem[],
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListSaveStatus {
  return saveOwnerList(items, owner, ATTACHMENT_REFLECTION_STORAGE_CONFIG, storage);
}

export function clearAttachmentReflections(
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListClearStatus {
  return clearOwnerList(owner, ATTACHMENT_REFLECTION_STORAGE_CONFIG, storage);
}

/** Record id for one authored module's answers. Stable across sessions. */
export function attachmentReflectionRecordId(sectionId: string, moduleId: string): string {
  return `attachment-reflection:${sectionId}:${moduleId}`;
}

/** Prompt key for the nth reflection prompt of a module. Stable across sessions. */
export function attachmentReflectionPromptKey(moduleId: string, promptIndex: number): string {
  return `${moduleId}:prompt-${promptIndex}`;
}
