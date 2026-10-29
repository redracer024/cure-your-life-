// Exploration origin — the door a reader came through (Connected Exploration
// Parts XXX–XXXII).
//
// BodySignal is one connected exploration system whose surfaces are
// state-based, not route-based, so browser history cannot express "I came here
// from IBS". This module carries that context instead:
//
//   - `registerCurrentDoor` — a page declares which subject it is showing.
//   - `noteLeavingCurrentDoor` — called right before a cross-door navigation;
//     it pushes the current subject onto a SHALLOW trail (Part XXXII).
//   - `returnToDoor` — returns to the most recent trail entry in one hop, so a
//     reader never has to step backward through every intermediate page.
//
// The trail is session-scoped and in-memory. It is deliberately NOT persisted:
// a reload is a fresh entry, and there is no visible breadcrumb unless the
// design grows one (Part XXXII).

export const EXPLORATION_DOOR_TYPES = [
  'home',
  'symptom',
  'pattern',
  'attachment',
  'relationship-dynamic',
  'safety-construct',
  'practice',
  'assessment',
  'journal',
  'search',
] as const;
export type ExplorationDoorType = (typeof EXPLORATION_DOOR_TYPES)[number];

export interface ExplorationDoor {
  type: ExplorationDoorType;
  /**
   * Routing key for the door: content slug/id for registry-backed content,
   * the raw query for `search`, an optional section for `attachment`.
   */
  id: string;
  /** Human label used by "Back to <label>". Never a causal claim. */
  label: string;
}

const MAX_TRAIL = 8;

let currentDoor: ExplorationDoor | null = null;
let trail: ExplorationDoor[] = [];
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of [...listeners]) listener();
}

function sameDoor(a: ExplorationDoor | null, b: ExplorationDoor | null): boolean {
  return !!a && !!b && a.type === b.type && a.id === b.id;
}

/** A page declares the subject it is currently showing (or null when none). */
export function registerCurrentDoor(door: ExplorationDoor | null): void {
  if (sameDoor(currentDoor, door)) return;
  currentDoor = door;
  emit();
}

export function getCurrentDoor(): ExplorationDoor | null {
  return currentDoor;
}

/**
 * Record that the reader is leaving the current subject. Call immediately
 * before dispatching the navigation that opens another door.
 */
export function noteLeavingCurrentDoor(): void {
  if (!currentDoor) return;
  const top = trail[trail.length - 1] ?? null;
  if (sameDoor(top, currentDoor)) return;
  trail = [...trail, currentDoor].slice(-MAX_TRAIL);
  emit();
}

/** The door a single "Back to …" returns to, or null when there is none. */
export function getReturnDoor(): ExplorationDoor | null {
  return trail[trail.length - 1] ?? null;
}

export function getTrail(): ExplorationDoor[] {
  return trail;
}

/**
 * Return to the most recent door in one hop: pops it, makes it the current
 * subject, and dispatches the navigation event that opens it. Returns the
 * door for callers that need to react, or null when the trail is empty.
 */
export function returnToDoor(): ExplorationDoor | null {
  const door = trail[trail.length - 1] ?? null;
  if (!door) return null;
  trail = trail.slice(0, -1);
  currentDoor = door;
  emit();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bodysignal:origin-back', { detail: door }));
  }
  return door;
}

/** Drops the whole trail (used when the reader starts a new top-level entry). */
export function clearExplorationTrail(): void {
  if (trail.length === 0 && currentDoor === null) return;
  trail = [];
  currentDoor = null;
  emit();
}

export function subscribeExplorationOrigin(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Test hook: resets module state between cases. */
export function resetExplorationOriginForTests(): void {
  trail = [];
  currentDoor = null;
  emit();
}
