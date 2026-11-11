import { useEffect, useState } from 'react';

/**
 * Tracks which guide section is currently in view (§15).
 *
 * Uses one IntersectionObserver over the section elements — no scroll
 * polling, no animation frame loop. `rootMargin` biases the decision toward
 * the upper part of the viewport, which is where a reader actually is while
 * reading a long chapter.
 */
export function useActiveSection(sectionIds: readonly string[], rootMargin = '-10% 0px -60% 0px'): string | null {
  // Null until the observer measures: guessing the first section would report
  // a chapter the reader has not reached yet, clobbering an incoming landing
  // (a view switch or counterpart mapping) before its jump runs.
  const [activeId, setActiveId] = useState<string | null>(null);
  const key = sectionIds.join('|');

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const ids = key ? key.split('|') : [];
    const elements = ids
      .map((id) => document.getElementById(`guide-section-${id}`))
      .filter((element): element is HTMLElement => element !== null);
    if (elements.length === 0) return;

    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute('data-section-id');
          if (!id) continue;
          if (entry.isIntersecting) visible.set(id, entry.intersectionRatio);
          else visible.delete(id);
        }
        // Topmost visible section wins; ties break by document order.
        let best: string | null = null;
        let bestTop = Number.POSITIVE_INFINITY;
        for (const id of visible.keys()) {
          const element = document.getElementById(`guide-section-${id}`);
          const top = element?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
          if (top < bestTop) {
            bestTop = top;
            best = id;
          }
        }
        if (best) setActiveId(best);
      },
      { rootMargin, threshold: [0, 0.25, 0.5, 1] },
    );
    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [key, rootMargin]);

  return activeId;
}
