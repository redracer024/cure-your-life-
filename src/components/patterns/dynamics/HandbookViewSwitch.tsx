import React from 'react';
import { BookOpen, Rows3 } from 'lucide-react';
import type { HandbookView } from '../../../lib/guideMode/handbookView';

// The view type lives with the shared preference (see lib/guideMode/handbookView)
// so the library reader and the pattern reader cannot disagree about it.
export type { HandbookView };

/**
 * Visible Book view · Continuous view switch shared by both handbook
 * presentations. A real radiogroup (not a duel of links): exactly one view
 * is current, keyboard and AT position follow the choice, and the choice
 * itself never navigates away from the handbook.
 */
export function HandbookViewSwitch({
  view,
  onChange,
}: {
  view: HandbookView;
  onChange: (next: HandbookView) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Handbook view"
      className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5"
    >
      <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">
        View
      </span>
      <button
        type="button"
        role="radio"
        aria-checked={view === 'book'}
        aria-pressed={view === 'book'}
        onClick={() => onChange('book')}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
          view === 'book'
            ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100'
            : 'border-white/10 text-slate-300 hover:bg-white/5'
        }`}
      >
        <BookOpen size={14} aria-hidden="true" /> Book view
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={view === 'continuous'}
        aria-pressed={view === 'continuous'}
        onClick={() => onChange('continuous')}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
          view === 'continuous'
            ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100'
            : 'border-white/10 text-slate-300 hover:bg-white/5'
        }`}
      >
        <Rows3 size={14} aria-hidden="true" /> Continuous view
      </button>
    </div>
  );
}
