import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { TabType } from '../../hooks/useDictionaryNavigation';

/** Every Relationship Lab child screen offers the same way out. */
export function BackToLab({ onNavigate, label = 'Back to Relationship Lab' }: { onNavigate: (tab: TabType) => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => onNavigate('relationshipLab')}
      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/10 px-3 text-xs font-semibold text-slate-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
    >
      <ArrowLeft size={14} aria-hidden="true" /> {label}
    </button>
  );
}
