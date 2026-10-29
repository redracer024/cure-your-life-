// Subtle save feedback for save-on-answer questions (Part VIII).
// Announced politely, never modal, never gamified (no streaks/points — XLII).

import { Undo2 } from 'lucide-react';
import type { JournalFeedStatus } from '../../hooks/useQuestionJournalFeed';

interface JournalSaveIndicatorProps {
  status: JournalFeedStatus;
  canUndo: boolean;
  onUndo: () => void;
}

export function JournalSaveIndicator({ status, canUndo, onUndo }: JournalSaveIndicatorProps) {
  if (status === 'idle') return null;

  const message =
    status === 'saved'
      ? 'Saved to Journal'
      : status === 'unavailable'
        ? 'Journal is unavailable right now — your answer stays on this screen.'
        : status === 'error'
          ? 'Could not save to Journal — nothing was written.'
          : '';

  return (
    <p
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-cyan-200/80"
    >
      <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-300/70" />
      {message}
      {status === 'saved' && canUndo && (
        <button
          type="button"
          onClick={onUndo}
          className="ml-1 inline-flex items-center gap-1 rounded border border-white/15 px-2 py-0.5 text-[10px] normal-case tracking-normal text-slate-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
        >
          <Undo2 size={11} aria-hidden="true" />
          Undo
        </button>
      )}
    </p>
  );
}
