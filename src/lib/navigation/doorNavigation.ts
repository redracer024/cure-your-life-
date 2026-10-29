// Door routing — turns an ExplorationDoor into the app's existing navigation
// events (Connected Exploration Part XXXI).
//
// There is deliberately no second navigation system here: opening a door
// dispatches exactly the same `bodysignal:*` events the app already uses for
// unified search and cross-page chips, after recording the origin trail.

import { noteLeavingCurrentDoor, type ExplorationDoor } from './explorationOrigin';
import type { RecentContentKind } from '../recent/recentContent';

/**
 * Reopens the EXACT item a "Continue" record points at (Experience Polish
 * Part F), instead of only switching to the tab that contains it.
 *
 * Returns null for kinds that have no door of their own today (media, guides,
 * assessments without a slug): the caller falls back to the record's `tab`, so
 * the behaviour is never worse than before. No content is guessed — the door is
 * built from the stored canonical ref id.
 */
export function recentRecordToDoor(record: { kind: RecentContentKind; refId: string; title: string }): ExplorationDoor | null {
  if (!record.refId) return null;
  switch (record.kind) {
    case 'symptom':
      return { type: 'symptom', id: record.refId, label: record.title };
    case 'pattern':
      return { type: 'pattern', id: record.refId, label: record.title };
    case 'attachment':
      return { type: 'attachment', id: record.refId, label: record.title };
    case 'relationship-dynamic':
      return { type: 'relationship-dynamic', id: record.refId, label: record.title };
    case 'safety-construct':
      return { type: 'safety-construct', id: record.refId, label: record.title };
    case 'practice':
      return { type: 'practice', id: record.refId, label: record.title };
    default:
      return null;
  }
}

/**
 * Open a door: record the origin (the subject being left) and dispatch the
 * existing navigation event for the destination. `recordOrigin` is opt-in so
 * a same-page anchor is never mistaken for a cross-door navigation.
 */
export function openDoor(door: ExplorationDoor, options: { recordOrigin?: boolean } = {}): void {
  if (options.recordOrigin !== false) noteLeavingCurrentDoor();
  if (typeof window === 'undefined') return;

  switch (door.type) {
    case 'symptom':
      window.dispatchEvent(new CustomEvent('bodysignal:symptom-open', { detail: door.id }));
      return;
    case 'pattern':
      window.dispatchEvent(new CustomEvent('bodysignal:dynamics-open', { detail: door.id }));
      return;
    case 'relationship-dynamic':
      window.dispatchEvent(new CustomEvent('bodysignal:relationship-dynamic-open', { detail: door.id }));
      return;
    case 'safety-construct':
      window.dispatchEvent(new CustomEvent('bodysignal:safety-construct-open', { detail: door.id }));
      return;
    case 'practice':
      window.dispatchEvent(new CustomEvent('bodysignal:practice-open', { detail: door.id }));
      return;
    case 'attachment':
      window.dispatchEvent(new CustomEvent('bodysignal:attachment-section', { detail: door.id }));
      return;
    case 'assessment':
      window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'assessments' }));
      return;
    case 'journal':
      window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'journal' }));
      return;
    case 'search':
      window.dispatchEvent(new CustomEvent('bodysignal:search-open', { detail: door.id }));
      return;
    case 'home':
    default:
      window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'home' }));
  }
}
