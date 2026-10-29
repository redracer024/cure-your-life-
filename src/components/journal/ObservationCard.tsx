// ObservationCard — one journal observation rendered as one card
// (Connected Exploration Parts IX–X, XXXIV).
//
// Shows: where it came from (source context), the question answers captured in
// this cluster, any body observations, and the free-text note. AI connections
// (if attached later) render below — never required, never an essay
// (Parts X, XI, XXXV). A body signal is shown as an observation only.

import { Calendar, Trash2 } from 'lucide-react';
import type { FC } from 'react';
import type { SomaticJournalEntry } from '../../types';
import type { StorageOwner } from '../../lib/storage/ownerScopedStorage';
import type { UnifiedSearchResult } from '../../lib/search/unifiedSearch';
import { isSomaticCheckin } from '../../lib/journal/observationModel';
import { AIConnectionPanel } from './AIConnectionPanel';

const ENTRY_TYPE_LABELS: Record<string, string> = {
  'guided-question': 'Reflection',
  'symptom-observation': 'Body note',
  freeform: 'Note',
  'assessment-reflection': 'Assessment reflection',
  'practice-reflection': 'Practice reflection',
};

export interface ObservationCardProps {
  entry: SomaticJournalEntry;
  onDelete: (id: string) => void;
  owner?: StorageOwner | null;
  /** Called after mutations so the journal list can reload. */
  onEntriesChanged?: () => void;
  onSearch?: (result: UnifiedSearchResult) => void;
}

export const ObservationCard: FC<ObservationCardProps> = ({ entry, onDelete, owner, onEntriesChanged, onSearch }) => {
  if (isSomaticCheckin(entry)) return null;

  // A plain journal note has no content "door" — its Today origin is shown by
  // the entry type, not as a source chip.
  const sourceTitle =
    entry.source && entry.source.type !== 'journal'
      ? (entry.source.titleSnapshot ?? entry.source.id)
      : null;
  const typeLabel = entry.entryType ? ENTRY_TYPE_LABELS[entry.entryType] ?? 'Observation' : 'Observation';


  return (
    <article
      aria-label={`Observation${sourceTitle ? ` from ${sourceTitle}` : ''}`}
      className="rounded-2xl border border-white/10 bg-zinc-950 p-5 md:p-6 space-y-4"
    >
      <header className="flex items-start justify-between gap-3 pb-3 border-b border-white/5">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-cyan-300/20 bg-cyan-300/10 px-2 py-0.5 text-[10px] font-mono uppercase text-cyan-200">
              {typeLabel}
            </span>
            {sourceTitle && (
              <span className="rounded border border-white/15 bg-white/[0.03] px-2 py-0.5 text-[10px] font-mono text-slate-300">
                From: {sourceTitle}
              </span>
            )}
            {entry.source?.sectionId && (
              <span className="text-[10px] font-mono text-slate-500">{entry.source.sectionId}</span>
            )}
          </div>
          <p className="flex items-center gap-1 text-[10px] font-mono text-slate-500">
            <Calendar className="h-3 w-3 text-slate-600" aria-hidden="true" />
            <span>{entry.date}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onDelete(entry.id)}
          title="Delete observation"
          aria-label="Delete observation"
          className="rounded p-1 text-slate-600 transition-colors hover:text-rose-400"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </header>

      {entry.questions && entry.questions.length > 0 && (
        <div className="space-y-2.5">
          {entry.questions.map((question) => (
            <div key={`${question.id}-${question.answeredAt ?? ''}`} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
              <p className="text-[11px] font-sans font-light leading-6 text-slate-400">{question.textSnapshot}</p>
              <p className="mt-1.5 text-sm font-semibold leading-6 text-slate-100">{String(question.answer)}</p>
            </div>
          ))}
        </div>
      )}

      {entry.bodySignals && entry.bodySignals.length > 0 && (
        <div className="space-y-1.5">
          <span className="block text-[9px] font-mono uppercase tracking-wider text-slate-500">
            Noticed in the body
          </span>
          <ul className="flex flex-wrap gap-1.5">
            {entry.bodySignals.map((signal, index) => (
              <li
                key={`${signal.label}-${index}`}
                className="rounded-full border border-cyan-300/25 bg-cyan-300/[0.06] px-2.5 py-1 text-[10px] font-mono text-cyan-100"
              >
                {signal.label}
                {signal.intensity ? <span className="text-cyan-300/60"> · {signal.intensity}/10</span> : null}
              </li>
            ))}
          </ul>
          <p className="text-[9px] uppercase tracking-wider text-slate-600">Observations, not explanations.</p>
        </div>
      )}

      {entry.text && (
        <p className="whitespace-pre-wrap rounded-xl border border-white/5 bg-white/[0.01] p-3 text-xs font-sans italic leading-relaxed text-slate-300">
          {entry.text}
        </p>
      )}

      <AIConnectionPanel
        entry={entry}
        owner={owner ?? null}
        onChanged={() => onEntriesChanged?.()}
        onSearch={onSearch}
      />
    </article>
  );
};
