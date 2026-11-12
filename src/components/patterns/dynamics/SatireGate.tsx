// The satire acknowledgment gate, in one place.
//
// The continuous reader has always framed a satirical manuscript with the
// notice and asked before showing the exaggerated advice. The paged book is
// another presentation of the same manuscript, so it must ask the same
// question: switching views (or entering through the Handbook Library) can
// never be a way around the gate.
//
// One component, one copy of the words, one accessible name. Callers own the
// acknowledgment state so a guide or mode change can reset it.

import React from 'react';

export const SATIRE_NOTICE =
  'This is satire. It exaggerates a pattern on purpose so it is easier to recognize. It is not medical guidance, not a description of any person, and not advice to act this way.';

export function SatireGate({ onAcknowledge }: { onAcknowledge: () => void }) {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-3">
      <p
        role="note"
        aria-label="Satire notice"
        className="rounded-xl border border-amber-300/30 bg-amber-300/[0.05] p-4 text-sm font-semibold leading-relaxed text-amber-100"
      >
        {SATIRE_NOTICE}
      </p>
      <div className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-5">
        <p className="text-sm text-slate-300">The next sections are deliberately exaggerated bad advice. Keep that frame in mind while reading.</p>
        <button
          type="button"
          onClick={onAcknowledge}
          className="min-h-11 rounded-xl bg-amber-700 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          Got it — show the satire
        </button>
      </div>
    </div>
  );
}
