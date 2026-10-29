import React from 'react';
import { ArrowLeft } from 'lucide-react';

/**
 * Shared app-internal Back control.
 *
 * BodySignal views are state-based, not route-based: external browser "Back"
 * can leave the app entirely (it goes to whatever page was open before).
 * Deep views therefore carry an explicit, visible Back button that always goes
 * to a KNOWN previous BodySignal view via a plain callback — the BROWSER
 * history API is never read or called here, so internal navigation can never
 * dump the user on an external site. If no previous internal view exists,
 * callers pass a logical parent fallback (the feature landing, or Home).
 */
export interface AppBackButtonProps {
  /** Where Back goes in this view's internal history (known previous view). */
  onBack: () => void;
  /** Accessible/contextual label, e.g. "Attachment Dynamics" or "Back". */
  label?: string;
  /** Optional extra accessible description (aria-label override). */
  ariaLabel?: string;
  className?: string;
}

export const AppBackButton: React.FC<AppBackButtonProps> = ({ onBack, label = 'Back', ariaLabel, className = '' }) => (
  <button
    type="button"
    onClick={onBack}
    aria-label={ariaLabel ?? `Back to ${label}`}
    className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-sm text-slate-300 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${className}`}
  >
    <ArrowLeft size={15} aria-hidden="true" />
    <span>{label}</span>
  </button>
);
