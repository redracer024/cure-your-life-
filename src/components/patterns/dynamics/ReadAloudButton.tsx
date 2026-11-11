// Read aloud control — browser speechSynthesis only (see useReadAloud).
//
// Renders nothing at all where the browser cannot speak, so no dead control is
// ever shown. One control owns one key: pressing it while its own text is
// playing stops; pressing another key starts that text and stops the old one.

import { Headphones, Square } from 'lucide-react';
import type { ReadAloudState } from '../../../hooks/useReadAloud';

interface ReadAloudButtonProps {
  text: string;
  /** Stable key for this text (tone id, section id...). */
  readKey: string;
  label?: string;
  className?: string;
  state: ReadAloudState;
}

export function ReadAloudButton({ text, readKey, label = 'Read aloud', className, state }: ReadAloudButtonProps) {
  if (!state.supported || !text.trim()) return null;
  const active = state.speakingKey === readKey;
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => (active ? state.stop() : state.speak(readKey, text))}
      className={
        className ??
        `inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[11px] font-mono uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
          active ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-100' : 'border-white/15 text-slate-300 hover:bg-white/5'
        }`
      }
    >
      {active ? <Square size={12} aria-hidden="true" /> : <Headphones size={12} aria-hidden="true" />}
      {active ? 'Stop reading' : label}
    </button>
  );
}
