import { useEffect, useRef } from 'react';
import {
  loadGuideReadingPosition,
  saveGuideReadingPosition,
  type GuideReaderMode,
  type GuideReadingPosition,
} from '../lib/guideMode/readingPosition';
import type { StorageOwner } from '../lib/storage/ownerScopedStorage';

interface UseGuideReaderPositionArgs {
  /** True once the section list is actually mounted (acknowledgement gates it). */
  enabled: boolean;
  owner: StorageOwner | null;
  /** Canonical pattern id where possible; guide slug otherwise. */
  guideKey: string | null;
  mode: GuideReaderMode;
  /**
   * True when the reader is being opened by the Brutal ⇄ Recovery switch. Only
   * then does a remembered place override the mapped section, because a fresh
   * open from the library should still start at the top.
   */
  resume: boolean;
  /** Section a reviewed link or the mode mapping selected. */
  fallbackSectionId: string | null;
  sectionIds: readonly string[];
}

const SAVE_DEBOUNCE_MS = 400;

/**
 * Positions captured before auth resolved.
 *
 * `resolveListOwner` is null until the session check finishes, and a reader can
 * be opened and scrolled inside that window. Dropping those reads would make
 * the switch forget the place of anyone who moves fast on a cold start, so the
 * position waits here (in memory, for this page only) until an owner exists and
 * the next reader mount flushes it.
 */
const pendingPositions = new Map<string, { mode: GuideReaderMode; guideKey: string; position: Parameters<typeof saveGuideReadingPosition>[3] }>();

function flushPendingPositions(owner: StorageOwner | null): void {
  if (!owner) return;
  for (const [key, entry] of pendingPositions) {
    saveGuideReadingPosition(owner, entry.mode, entry.guideKey, entry.position);
    pendingPositions.delete(key);
  }
}

/** Nearest scrollable ancestor, or the document scrolling element. */
function scrollContainerFor(element: HTMLElement): HTMLElement | Element {
  const doc = document.scrollingElement ?? document.documentElement;
  let node: HTMLElement | null = element.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    const overflowY = window.getComputedStyle(node).overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 4) {
      return node;
    }
    node = node.parentElement;
  }
  return doc;
}

function scrollTopOf(container: HTMLElement | Element): number {
  const doc = document.scrollingElement ?? document.documentElement;
  return container === doc ? window.scrollY : (container as HTMLElement).scrollTop;
}

function topInContainer(element: HTMLElement, container: HTMLElement | Element): number {
  const doc = document.scrollingElement ?? document.documentElement;
  const rect = element.getBoundingClientRect();
  if (container === doc) return rect.top + window.scrollY;
  return rect.top - container.getBoundingClientRect().top + (container as HTMLElement).scrollTop;
}

function setScrollTop(container: HTMLElement | Element, top: number): void {
  const doc = document.scrollingElement ?? document.documentElement;
  if (container === doc) window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
  else (container as HTMLElement).scrollTop = Math.max(0, top);
}

/**
 * Restores where the reader was, then keeps saving it.
 *
 * Restore happens once per reader mount, in a frame after the sections render,
 * and only when the reader was opened by the mode switch (`resume`) or when a
 * section was explicitly requested. Saving is debounced so scrolling never
 * writes to storage on every frame, and it is skipped until the restore has
 * settled so the initial top-of-page paint cannot overwrite a real position.
 */
export function useGuideReaderPosition({
  enabled,
  owner,
  guideKey,
  mode,
  resume,
  fallbackSectionId,
  sectionIds,
}: UseGuideReaderPositionArgs): void {
  const restored = useRef(false);
  const ownerRef = useRef<StorageOwner | null>(owner);
  ownerRef.current = owner;
  const sectionKey = sectionIds.join('|');
  // A scroll that landed while the section list was still empty (slow draft
  // parse on a cold start). The effect re-run with sections present commits
  // it instead of dropping the position, so a fast reader's place survives.
  const stashedWhileSectionless = useRef(false);

  useEffect(() => {
    if (!enabled || !guideKey) return;
    if (restored.current) return;

    const saved = resume ? loadGuideReadingPosition(owner, mode, guideKey) : null;
    // The mapped-section fallback is never persisted, so its timestamp is
    // irrelevant — only sectionId/ratio are read from it.
    const target: GuideReadingPosition | null =
      saved ??
      (fallbackSectionId
        ? { sectionId: fallbackSectionId, offsetRatio: 0, updatedAt: new Date().toISOString() }
        : null);
    if (!target) {
      // A fresh open starts at the top. The reader's scroll container can keep
      // the previous screen's offset when it is reused, so say it explicitly.
      const firstSection = document.getElementById(`guide-section-${sectionIds[0] ?? ''}`);
      if (!firstSection) return;
      // Synchronous on purpose: a deferred frame can land AFTER the person has
      // already scrolled (rAF is throttled in background tabs), and resetting
      // the top would silently throw their reading position away.
      setScrollTop(scrollContainerFor(firstSection), 0);
      restored.current = true;
      return;
    }

    const element = document.getElementById(`guide-section-${target.sectionId}`);
    if (!element) {
      restored.current = true;
      return;
    }
    // Synchronous: React runs this after the sections are committed, and a
    // deferred frame could land after the person already started scrolling.
    const container = scrollContainerFor(element);
    const anchorTop = topInContainer(element, container);
    // When the layout has not moved since the save, the exact offset restores
    // pixel-perfectly — including header-zone positions, where re-deriving
    // from the (clamped) ratio would shift by any content added above the
    // sections since. A moved layout falls back to the ratio as before.
    const savedAbsoluteTop = target.absoluteTop ?? null;
    const savedAnchorTop = target.anchorTop ?? null;
    if (
      savedAbsoluteTop !== null &&
      savedAnchorTop !== null &&
      Math.abs(anchorTop - savedAnchorTop) <= 2
    ) {
      setScrollTop(container, savedAbsoluteTop);
    } else {
      const top = anchorTop + target.offsetRatio * element.getBoundingClientRect().height;
      setScrollTop(container, top);
    }
    restored.current = true;
  }, [enabled, guideKey, mode, resume, fallbackSectionId, owner, sectionKey]);

  // A new reader session (mode or guide changed) clears any owed save.
  useEffect(() => {
    stashedWhileSectionless.current = false;
  }, [guideKey, mode]);

  useEffect(() => {
    flushPendingPositions(owner);
    if (!enabled || !guideKey) return;
    const first = sectionIds.length > 0 ? document.getElementById(`guide-section-${sectionIds[0]}`) : null;
    const main = !first ? document.querySelector('main') : null;
    if (!first && !(main instanceof HTMLElement)) return;

    const container = first ? scrollContainerFor(first) : (main as HTMLElement);
    const doc = document.scrollingElement ?? document.documentElement;
    const scrollTarget: HTMLElement | Window = container === doc ? window : (container as HTMLElement);
    let timer = 0;

    const scrollTop = () => scrollTopOf(container);
    const viewport = () => (container === doc ? window.innerHeight : (container as HTMLElement).clientHeight);

    const commit = () => {
      const ids = sectionIds;
      if (ids.length === 0) {
        stashedWhileSectionless.current = true;
        return;
      }
      if (!restored.current) return;
      // Resolve the section from the REAL scroll offset, not from the
      // IntersectionObserver: the observer lags a programmatic jump (chapter
      // link, restored position), and a stale id made the saved ratio relative
      // to the wrong section — which restored to the wrong place.
      const probe = scrollTop() + viewport() * 0.25;
      let chosen: HTMLElement | null = null;
      let chosenId = '';
      for (const id of ids) {
        const candidate = document.getElementById(`guide-section-${id}`);
        if (!candidate) continue;
        if (topInContainer(candidate, container) > probe) break;
        chosen = candidate;
        chosenId = id;
      }
      if (!chosen) {
        const firstCandidate = document.getElementById(`guide-section-${ids[0] ?? ''}`);
        if (!firstCandidate) return;
        chosen = firstCandidate;
        chosenId = ids[0] ?? '';
      }
      const height = chosen.getBoundingClientRect().height || 1;
      const anchorTop = topInContainer(chosen, container);
      const ratio = (scrollTop() - anchorTop) / height;
      const position = {
        sectionId: chosenId,
        // Negative is legal: the reader can stop above the first section, in
        // the guide header. Clamping that to 0 would restore them past it.
        offsetRatio: Math.min(1, Math.max(-1, ratio)),
        absoluteTop: scrollTop(),
        anchorTop,
        updatedAt: new Date().toISOString(),
      };
      const currentOwner = ownerRef.current;
      if (currentOwner) {
        saveGuideReadingPosition(currentOwner, mode, guideKey, position);
        pendingPositions.delete(`${mode}:${guideKey}`);
      } else {
        pendingPositions.set(`${mode}:${guideKey}`, { mode, guideKey, position });
      }
    };

    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(commit, SAVE_DEBOUNCE_MS);
    };

    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', commit);
    // A scroll that landed while sectionless now has something to anchor to.
    if (stashedWhileSectionless.current && sectionIds.length > 0) {
      stashedWhileSectionless.current = false;
      commit();
    }
    return () => {
      window.clearTimeout(timer);
      scrollTarget.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', commit);
      // Leaving the reader (including pressing the mode switch) is the most
      // important save: it is the position the person expects to come back to.
      commit();
    };
    // `sectionKey` is the stable identity of the mounted section list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, guideKey, mode, owner, sectionKey]);
}
