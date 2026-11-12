// "Write about this" — a compact editor for one journal prompt.
//
// Desktop: a small centred dialog. Mobile: a bottom sheet. Same component,
// same save path — the existing owner-scoped Journal store through
// useQuestionJournalFeed/saveQuestionObservation. Writes land in the current
// owner namespace: a signed-in account or the browser's anonymous one, matching
// every other journal surface. A refusal (owner unresolved, storage blocked)
// writes nothing and the editor says so.
//
// Text safety:
//   - the draft is mirrored to localStorage on every keystroke, so signing in
//     (or any remount) never loses what was typed;
//   - a recoverable save failure keeps the editor open with the text intact and
//     the draft on disk;
//   - the draft is cleared only after a confirmed save.
//
// On success the editor closes and focus returns to the button that opened it.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, PenLine, X } from 'lucide-react';
import { useQuestionJournalFeed } from '../../../hooks/useQuestionJournalFeed';
import type { JournalQuestionSnapshot, JournalSource } from '../../../types/journal';

const DRAFT_PREFIX = 'pattern-prompt-draft:v1';

/** Stable short id for one prompt string (no crypto dependency). */
function promptKey(text: string): string {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  return Math.abs(hash).toString(36);
}

function draftStorageKey(patternId: string, prompt: string): string {
  return `${DRAFT_PREFIX}:${patternId}:${promptKey(prompt)}`;
}

export interface JournalPromptDialogProps {
  open: boolean;
  prompt: string;
  patternId: string;
  patternTitle: string;
  onClose: () => void;
  /** The button that opened the editor; focus returns here on close. */
  openerRef?: React.RefObject<HTMLElement | null>;
}

export function JournalPromptDialog({ open, prompt, patternId, patternTitle, onClose, openerRef }: JournalPromptDialogProps) {
  const feed = useQuestionJournalFeed();
  const [text, setText] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error' | 'unavailable'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const restoreTargetRef = useRef<HTMLElement | null>(null);
  const storageKey = useMemo(() => draftStorageKey(patternId, prompt), [patternId, prompt]);

  // Restore any draft for this exact prompt, and remember the opener for focus.
  useEffect(() => {
    if (!open) return;
    restoreTargetRef.current = (openerRef?.current ?? (document.activeElement as HTMLElement | null)) ?? null;
    setStatus('idle');
    setMessage(null);
    try {
      const stored = window.localStorage.getItem(storageKey);
      setText(stored ?? '');
    } catch {
      setText('');
    }
    const timer = window.setTimeout(() => textareaRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open, storageKey, openerRef]);

  // Mirror every keystroke synchronously so signing in, a remount, a closed
  // editor, or a recoverable save failure cannot lose the text. (A debounced
  // write loses the last keystrokes when the editor closes immediately.)
  const persist = (value: string) => {
    try {
      if (value.trim().length === 0) window.localStorage.removeItem(storageKey);
      else window.localStorage.setItem(storageKey, value);
    } catch {
      /* storage full or blocked: the editor still holds the text */
    }
  };

  // Escape closes without discarding the draft.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Focus returns to the opener once the editor is closed (success or cancel).
  useEffect(() => {
    if (open) return;
    const target = restoreTargetRef.current;
    restoreTargetRef.current = null;
    if (!target) return;
    const timer = window.setTimeout(() => target.focus?.(), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  const save = () => {
    const answer = text.trim();
    if (!answer) return;
    setStatus('saving');
    const question: JournalQuestionSnapshot = {
      id: `pattern-prompt-${promptKey(prompt)}`,
      version: '1',
      textSnapshot: prompt,
      responseType: 'long-text',
      answer,
    };
    const source: JournalSource = { type: 'pattern', id: patternId, titleSnapshot: patternTitle };
    const result = feed.recordAnswer(question, source);
    if (result.status === 'saved') {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        /* the saved entry is what matters */
      }
      setText('');
      setStatus('idle');
      onClose();
      return;
    }
    if (result.status === 'unavailable' || result.status === 'invalid-owner') {
      setStatus('unavailable');
      setMessage('Journal storage is not available in this browser right now. Your writing is kept here — try again in a moment.');
      return;
    }
    setStatus('error');
    setMessage('Could not save to Journal right now. Your writing is still here — try again.');
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4">
          <button
            type="button"
            aria-label="Close editor"
            tabIndex={-1}
            onClick={onClose}
            className="absolute inset-0 h-full w-full cursor-default"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="journal-prompt-title"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative z-10 w-full max-h-[88vh] overflow-y-auto rounded-t-3xl border border-white/10 bg-[#07090E] p-5 shadow-[0_0_50px_rgba(0,0,0,0.6)] sm:max-w-lg sm:rounded-3xl sm:p-6"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-cyan-300">
                  <PenLine size={12} aria-hidden="true" /> Write about this
                </p>
                <h2 id="journal-prompt-title" className="text-lg font-black leading-6 text-white">
                  Journal entry
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close editor"
                className="rounded-full border border-white/10 p-2 text-slate-400 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            <blockquote className="mb-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm italic leading-6 text-slate-300">
              {prompt}
            </blockquote>

            <label className="block space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Your writing</span>
              <textarea
                ref={textareaRef}
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  persist(event.target.value);
                }}
                rows={6}
                maxLength={4000}
                placeholder="A line or two is plenty."
                className="w-full resize-y rounded-xl border border-white/15 bg-black/40 p-3 text-sm leading-6 text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              />
            </label>

            <p role="status" aria-live="polite" className="mt-2 min-h-4 text-[11px] leading-5">
              {message ? (
                <span className={status === 'unavailable' ? 'text-amber-200' : 'text-rose-300'}>{message}</span>
              ) : (
                <span className="text-slate-500">Saved only when you choose. Only you can see it.</span>
              )}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 rounded-xl border border-white/15 px-4 text-[11px] font-mono uppercase tracking-wider text-slate-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={save}
                disabled={status === 'saving' || text.trim().length === 0}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-[11px] font-mono font-black uppercase tracking-wider text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                {status === 'saving' ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : null}
                Save to Journal
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
