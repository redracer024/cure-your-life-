import React from 'react';
import { HeartHandshake, Skull } from 'lucide-react';
import { GUIDE_MODES, type GuideMode } from '../../lib/guideMode/guideMode';

export interface GuideModeToggleProps {
  mode: GuideMode;
  onChange: (mode: GuideMode) => void;
  /** Stick it under the header while reading (§3). */
  sticky?: boolean;
  /** Compact labels for narrow viewports. */
  className?: string;
}

/**
 * The two-position [ Satire | Recovery ] control.
 *
 * It is the same switch everywhere it appears — pattern page, satire reader,
 * Recovery reader — because the two modes are two views of one pattern, not
 * two different books. Native buttons inside a radiogroup give real keyboard
 * semantics (Tab + Enter/Space) with no custom key handling.
 *
 * Visible copy only: the internal mode ids stay 'brutal' | 'recovery'
 * (data-guide-mode, GuideMode, ?mode= URLs), so legacy deep links and saved
 * reading positions keep working.
 */
export function GuideModeToggle({ mode, onChange, sticky = true, className = '' }: GuideModeToggleProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Guide mode: Satire or Recovery"
      className={`mx-auto flex w-fit rounded-xl border border-white/15 bg-black/60 p-1 backdrop-blur-xl ${sticky ? 'sticky top-2 z-30' : ''} ${className}`}
    >
      {GUIDE_MODES.map((option) => {
        const active = option === mode;
        const label = option === 'brutal' ? 'Satire' : 'Recovery';
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={active}
            data-guide-mode={option}
            onClick={() => {
              if (!active) onChange(option);
            }}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-black uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
              active
                ? option === 'brutal'
                  ? 'bg-amber-500/90 text-black'
                  : 'bg-emerald-500/90 text-black'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            {option === 'brutal' ? <Skull size={14} aria-hidden="true" /> : <HeartHandshake size={14} aria-hidden="true" />}
            {label}
          </button>
        );
      })}
    </div>
  );
}
