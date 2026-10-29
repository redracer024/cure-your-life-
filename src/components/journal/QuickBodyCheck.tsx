// QuickBodyCheck — optional, attachable body-observation chips (Part VI).
//
// Rules baked in:
//  - OPTIONAL: every path can be skipped; nothing is required to continue.
//  - STRATEGIC: this component renders only where content metadata (or an
//    explicit parent decision) places it — never after every paragraph.
//  - ONE ACTION: tapping a chip IS the save (save-on-answer into the shared
//    journal observation; the same moment's answers cluster into one entry).
//  - OBSERVATION ONLY: labels record "I noticed X" — the model cannot and
//    does not express causation (Part V).

import { useState, useRef, useEffect } from 'react';
import { QUICK_BODY_CHECK_OPTIONS } from '../../lib/questions/registry';
import { useQuestionJournalFeed } from '../../hooks/useQuestionJournalFeed';
import { JournalSaveIndicator } from './JournalSaveIndicator';
import type { JournalSource } from '../../types/journal';

export const QUICK_BODY_CHECK_PROMPT = 'What did you notice in your body, if anything?';

export interface QuickBodyCheckProps {
  /** Source context the observation attaches to (cluster identity). */
  source: JournalSource;
  prompt?: string;
  /** Called when the user skips (parent may hide the block). */
  onSkip?: () => void;
  /** Hide the skip button when the parent already offers its own dismissal. */
  hideSkip?: boolean;
}

const OPTION_LABELS = new Map<string, string>(
  QUICK_BODY_CHECK_OPTIONS.map((o): [string, string] => [o.id, o.label]),
);

function otherLabel(text: string): string {
  return `Other: ${text.trim()}`;
}

export function QuickBodyCheck({ source, prompt = QUICK_BODY_CHECK_PROMPT, onSkip, hideSkip }: QuickBodyCheckProps) {
  const feed = useQuestionJournalFeed();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [otherText, setOtherText] = useState('');
  const savedRef = useRef<Map<string, string>>(new Map());
  const entryRef = useRef<string | null>(null);

  const labelFor = (chipId: string): string =>
    chipId === 'other' ? otherLabel(otherText) : OPTION_LABELS.get(chipId) ?? chipId;

  // Persist selection changes: each newly selected chip saves immediately
  // (one action), deselected chips are removed from the saved observation.
  useEffect(() => {
    let cancelled = false;
    const commitOther = selected.has('other') && otherText.trim().length >= 2;
    const timer = window.setTimeout(
      () => {
        if (cancelled) return;
        for (const chipId of selected) {
          if (savedRef.current.has(chipId)) {
            // "other" text edited → replace the saved label.
            if (chipId === 'other') {
              const prev = savedRef.current.get(chipId)!;
              const nextLabel = otherLabel(otherText);
              if (prev !== nextLabel && entryRef.current) {
                feed.undoBodySignal(entryRef.current, prev);
                savedRef.current.delete(chipId);
              } else {
                continue;
              }
            } else {
              continue;
            }
          }
          if (chipId === 'other' && !commitOther) continue;
          const res = feed.recordBodySignal(source, {
            label: labelFor(chipId),
            source: chipId === 'other' ? 'user-text' : 'user-selected',
          });
          if (res.status === 'saved' && res.entry && res.added) {
            savedRef.current.set(chipId, labelFor(chipId));
            entryRef.current = res.entry.id;
          }
        }
        savedRef.current.forEach((label, chipId) => {
          if (!selected.has(chipId)) {
            if (entryRef.current) feed.undoBodySignal(entryRef.current, label);
            savedRef.current.delete(chipId);
          }
        });
      },
      selected.has('other') && otherText.trim().length >= 2 ? 450 : 0,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, otherText]);

  const toggle = (chipId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(chipId)) {
        next.delete(chipId);
      } else {
        if (chipId === 'didnt-notice') {
          // Exclusive: "didn't notice" replaces any other selection.
          return new Set(['didnt-notice']);
        }
        next.delete('didnt-notice');
        next.add(chipId);
      }
      return next;
    });
  };

  const skip = () => {
    // Clearing the selection also removes anything this block saved.
    setSelected(new Set());
    setOtherText('');
    onSkip?.();
  };

  const groupId = 'quick-body-check-chips';

  return (
    <section aria-labelledby={`${groupId}-prompt`} className="space-y-3">
      <p id={`${groupId}-prompt`} className="text-sm font-semibold text-slate-200">
        {prompt}
      </p>
      <div role="group" aria-labelledby={`${groupId}-prompt`} className="flex flex-wrap gap-2">
        {QUICK_BODY_CHECK_OPTIONS.map((option) => {
          const isSelected = selected.has(option.id);
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => toggle(option.id)}
              className={
                isSelected
                  ? 'min-h-10 rounded-full border border-cyan-300/60 bg-cyan-300/15 px-3.5 py-1.5 text-xs font-semibold text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70'
                  : 'min-h-10 rounded-full border border-white/15 bg-white/[0.03] px-3.5 py-1.5 text-xs text-slate-300 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60'
              }
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {selected.has('other') && (
        <label className="block space-y-1.5">
          <span className="text-xs text-slate-400">What did you notice?</span>
          <input
            type="text"
            value={otherText}
            maxLength={120}
            onChange={(event) => setOtherText(event.target.value)}
            onBlur={() => {
              if (otherText.trim().length >= 2) {
                // Blur commits the free-text observation.
              }
            }}
            placeholder="one short line is enough"
            className="min-h-10 w-full max-w-md rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
          />
        </label>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <JournalSaveIndicator status={feed.status} canUndo={feed.undoTarget !== null} onUndo={feed.undoLast} />
        {!hideSkip && (
          <button
            type="button"
            onClick={skip}
            className="text-xs text-slate-400 underline decoration-dotted underline-offset-4 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 rounded"
          >
            skip
          </button>
        )}
      </div>
      <p className="text-[10px] uppercase tracking-wider text-slate-500">
        An observation, not a claim about what caused anything.
      </p>
    </section>
  );
}
