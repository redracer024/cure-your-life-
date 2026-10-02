// Owner-scoped persistence for the generic Ailment Reflection worksheet.
//
// One structured record per ailment contains a map of stable prompt ids to
// answers, so a 40-question symptom is a single reflection set rather than 40
// separate journal rows. Mirrors the owner-scoped storage contract used by the
// somatic journal and daily reflections (no email/name leak, per-owner keys).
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

const BASE_KEY = 'bodysignal-ailment-reflections';
const NAMESPACE_VERSION = 'v1';
const CAPACITY = 200;

export const AILMENT_REFLECTION_STORAGE_CONFIG: OwnerListConfig = {
  baseKey: BASE_KEY,
  version: NAMESPACE_VERSION,
  capacity: CAPACITY,
};

export function getAilmentReflectionOwnerKey(owner: StorageOwner): string {
  return ownerListKey(owner, AILMENT_REFLECTION_STORAGE_CONFIG);
}

export function loadAilmentReflections(
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListLoadResult {
  return loadOwnerList(owner, AILMENT_REFLECTION_STORAGE_CONFIG, storage);
}

export function saveAilmentReflections(
  items: StorageItem[],
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListSaveStatus {
  return saveOwnerList(items, owner, AILMENT_REFLECTION_STORAGE_CONFIG, storage);
}

export function clearAilmentReflections(
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListClearStatus {
  return clearOwnerList(owner, AILMENT_REFLECTION_STORAGE_CONFIG, storage);
}

const AILMENT_REFLECTION_DRAFT_BASE_KEY = 'bodysignal-reflection-draft';

/** Clears saved Ailment Reflections and every local draft for this owner. */
export function clearAilmentReflectionData(
  owner: StorageOwner,
  storage?: StorageLike,
): OwnerListClearStatus {
  const recordsStatus = clearAilmentReflections(owner, storage);
  if (recordsStatus !== 'cleared') return recordsStatus;

  const target = storage ?? (() => {
    if (typeof window === 'undefined') return null;
    try { return window.localStorage; } catch { return null; }
  })();
  if (!target) return 'unavailable';

  const enumerable = target as StorageLike & { length?: number; key?: (index: number) => string | null };
  if (typeof enumerable.length !== 'number' || typeof enumerable.key !== 'function') return 'remove-failed';

  const draftPrefix = `${AILMENT_REFLECTION_DRAFT_BASE_KEY}:${getAilmentReflectionOwnerKey(owner)}:`;
  try {
    const keys = Array.from({ length: enumerable.length }, (_, index) => enumerable.key?.(index) ?? null)
      .filter((key): key is string => key !== null && key.startsWith(draftPrefix));
    for (const key of keys) target.removeItem(key);
    return 'cleared';
  } catch {
    return 'remove-failed';
  }
}

export function getAilmentReflectionDraftPrefix(owner: StorageOwner): string {
  return `${AILMENT_REFLECTION_DRAFT_BASE_KEY}:${getAilmentReflectionOwnerKey(owner)}:`;
}

export function ailmentReflectionDraftKey(owner: StorageOwner, ailmentId: string): string {
  return `${getAilmentReflectionDraftPrefix(owner)}${ailmentId}`;
}
