// ‹ Previous / Next › pattern navigation (Guide Experience Foundation §22–§28).
//
// Desktop: semi-sticky rails around the vertical midpoint, deliberately quiet
// until hover/focus, parked OUTSIDE the reading column so they never cover
// article text. Mobile: a compact bottom strip — no permanent side rails
// eating width, and no gesture-only navigation.
//
// The current guide mode is global state, so switching patterns never resets
// it: opening the next pattern from here lands on the same mode (§24).

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { AdjacentPattern } from '../../../lib/patterns/patternNavigation';

export interface PatternPrevNextProps {
  previous: AdjacentPattern | null;
  next: AdjacentPattern | null;
  onOpen: (slug: string) => void;
  /** Where the reader is in the catalog — surfaced as a quiet caption. */
  sourceLabel?: string;
  /**
   * 'rails' (default) parks fixed side rails outside narrow reading columns.
   * 'inline' renders a static in-flow row for wide pages (the shared pattern
   * page is max-w-7xl, so fixed rails would overlap its cards and text).
   * The compact mobile strip is unchanged in both variants.
   */
  variant?: 'rails' | 'inline';
}

const RAIL_BASE =
  'pointer-events-auto inline-flex max-w-[7rem] items-center gap-1 rounded-xl border border-white/10 bg-black/70 px-3 py-2 text-xs font-bold text-slate-300 opacity-40 backdrop-blur-md transition hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-20 xl:max-w-[12rem]';

function label(pattern: AdjacentPattern, fallback: string): string {
  return pattern.title.length > 24 ? `${pattern.title.slice(0, 22)}…` : pattern.title || fallback;
}

export function PatternPrevNext({ previous, next, onOpen, sourceLabel, variant = 'rails' }: PatternPrevNextProps) {
  return (
    <>
      {/* Wide pages: static in-flow row — never fixed, never over content. */}
      {variant === 'inline' && (
        <nav aria-label="Previous and next pattern" className="hidden items-stretch gap-2 lg:flex">
          <button
            type="button"
            disabled={!previous}
            onClick={() => previous && onOpen(previous.slug)}
            className="inline-flex min-h-11 flex-1 items-center gap-1 rounded-xl border border-white/10 px-3 text-left text-xs font-bold text-slate-300 disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <ChevronLeft size={15} aria-hidden="true" />
            <span className="truncate">{previous ? previous.title : 'Previous'}</span>
          </button>
          <button
            type="button"
            disabled={!next}
            onClick={() => next && onOpen(next.slug)}
            className="inline-flex min-h-11 flex-1 items-center justify-end gap-1 rounded-xl border border-white/10 px-3 text-right text-xs font-bold text-slate-300 disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <span className="truncate">{next ? next.title : 'Next'}</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </nav>
      )}
      {/* Desktop rails — visible only when there is room outside the column. */}
      {variant !== 'inline' && (
      <>
      <nav aria-label="Previous and next pattern" className="fixed left-3 top-1/2 z-20 hidden -translate-y-1/2 lg:block">
        <button
          type="button"
          disabled={!previous}
          onClick={() => previous && onOpen(previous.slug)}
          className={`${RAIL_BASE} flex-col items-start text-left`}
        >
          <span className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-slate-500">
            <ChevronLeft size={13} aria-hidden="true" /> Previous
          </span>
          <span className="hidden max-w-full truncate xl:block">{previous ? label(previous, 'Previous') : '—'}</span>
        </button>
      </nav>
      <nav aria-label="Next pattern" className="fixed right-3 top-1/2 z-20 hidden -translate-y-1/2 lg:block">
        <button
          type="button"
          disabled={!next}
          onClick={() => next && onOpen(next.slug)}
          className={`${RAIL_BASE} flex-col items-end text-right`}
        >
          <span className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-slate-500">
            Next <ChevronRight size={13} aria-hidden="true" />
          </span>
          <span className="hidden max-w-full truncate xl:block">{next ? label(next, 'Next') : '—'}</span>
        </button>
      </nav>
      </>
      )}
      {/* Mobile: compact bottom strip, always discoverable (§23). Safe-area
          inset keeps it off the home indicator; page bottom padding (larger
          than the strip at every width) keeps it off cards and text. */}
      <nav
        aria-label="Previous and next pattern"
        // Lets the shell reserve room in its footer (index.css) so this fixed
        // strip cannot sit on top of the legal links it is anchored beside.
        data-pattern-prev-next="mobile"
        style={{ paddingBottom: 'max(0.4rem, env(safe-area-inset-bottom))' }}
        className="fixed inset-x-0 bottom-0 z-30 flex items-stretch gap-2 border-t border-white/10 bg-black/85 px-3 pt-1.5 backdrop-blur-xl lg:hidden"
      >
        <button
          type="button"
          disabled={!previous}
          onClick={() => previous && onOpen(previous.slug)}
          className="inline-flex min-h-10 flex-1 items-center gap-1 rounded-lg border border-white/10 px-2.5 text-left text-[13px] font-semibold text-slate-300 disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span className="truncate">{previous ? previous.title : 'Previous'}</span>
        </button>
        <button
          type="button"
          disabled={!next}
          onClick={() => next && onOpen(next.slug)}
          className="inline-flex min-h-10 flex-1 items-center justify-end gap-1 rounded-lg border border-white/10 px-2.5 text-right text-[13px] font-semibold text-slate-300 disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <span className="truncate">{next ? next.title : 'Next'}</span>
          <ChevronRight size={14} aria-hidden="true" />
        </button>
        {sourceLabel && <span className="sr-only">Browsing order: {sourceLabel}</span>}
      </nav>
    </>
  );
}
