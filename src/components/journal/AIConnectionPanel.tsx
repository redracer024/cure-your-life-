// AIConnectionPanel — optional, validated connection suggestions on a journal
// observation (Connected Exploration Parts XI–XV, XXXV–XXXVII).
//
//  - Renders only VALIDATED candidates (unknown ids never reach this UI).
//  - Nothing is forced: no snapshot → nothing rendered; a snapshot with zero
//    candidates → one neutral line, no filler recommendations.
//  - Wording offers, never asserts (Part XV copy rules).
//  - Every candidate can be dismissed ("Not relevant"); dismissal is stored
//    as feedback and never interpreted as denial (Part XXXVII).
//  - Live AI is not wired yet; in DEV a fixture provider exercises the whole
//    path deterministically (Part LV: no live paid AI in tests).

import { Sparkles } from 'lucide-react';
import type { FC } from 'react';
import type { SomaticJournalEntry } from '../../types';
import type { StorageOwner } from '../../lib/storage/ownerScopedStorage';
import type { UnifiedSearchResult } from '../../lib/search/unifiedSearch';
import { isDevRuntime } from '../../lib/env';
import {
  attachConnectionSnapshot,
  dismissConnectionCandidate,
} from '../../lib/journal/observationModel';
import { requestConnections } from '../../lib/connections/router';
import {
  CONNECTION_CERTAINTY_LABELS,
  CONNECTION_PANEL_TITLE,
  connectionSearchResult,
  resolveConnectionTarget,
} from '../../lib/connections/registry';

export interface AIConnectionPanelProps {
  entry: SomaticJournalEntry;
  owner: StorageOwner | null;
  /** Reload the journal entries after dismiss/attach mutations. */
  onChanged: () => void;
  /** Unified-search style navigation (same plumbing as site search). */
  onSearch?: (result: UnifiedSearchResult) => void;
}

export const AIConnectionPanel: FC<AIConnectionPanelProps> = ({ entry, owner, onChanged, onSearch }) => {
  const canNavigate = Boolean(onSearch);
  const dev = isDevRuntime();
  const snapshot = entry.aiConnections?.[entry.aiConnections.length - 1] ?? null;
  const dismissed = entry.dismissedConnections ?? [];
  const resolved = (snapshot?.candidates ?? [])
    .filter((candidate) => !dismissed.includes(candidate.targetId))
    .map((candidate) => ({ candidate, resolution: resolveConnectionTarget(candidate.targetType, candidate.targetId) }))
    .filter((item): item is { candidate: (typeof item)['candidate']; resolution: { ok: true; title: string } } => item.resolution.ok);
  const hasSignals =
    (entry.questions?.length ?? 0) > 0 || (entry.bodySignals?.length ?? 0) > 0 || Boolean(entry.text?.trim());

  const findConnections = () => {
    if (!owner) return;
    const next = requestConnections({
      text: entry.text,
      questions: entry.questions?.map((question) => ({ id: question.id, answer: question.answer })),
      bodyLabels: entry.bodySignals?.map((signal) => signal.label),
      source: entry.source,
    });
    if (!next) return;
    const status = attachConnectionSnapshot(owner, entry.id, next);
    if (status === 'saved') onChanged();
  };

  const dismiss = (targetId: string) => {
    if (!owner) return;
    const status = dismissConnectionCandidate(owner, entry.id, targetId);
    if (status === 'saved') onChanged();
  };

  if (!snapshot && !(dev && hasSignals)) return null;

  return (
    <section aria-label="Possible connections" className="space-y-2">
      {resolved.length > 0 ? (
        <>
          <span className="block text-[9px] font-mono uppercase tracking-wider text-slate-500">
            {CONNECTION_PANEL_TITLE}
          </span>
          <ul className="space-y-1.5">
            {resolved.map(({ candidate, resolution }) => {
              const result = connectionSearchResult(candidate, resolution.title);
              const label = `${CONNECTION_CERTAINTY_LABELS[candidate.certainty]} — ${resolution.title}`;
              return (
                <li
                  key={`${candidate.targetType}:${candidate.targetId}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2"
                >
                  {result && canNavigate ? (
                    <button
                      type="button"
                      onClick={() => onSearch(result)}
                      title={candidate.reason}
                      className="min-h-9 flex-1 text-left text-xs text-slate-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 rounded"
                    >
                      <span className="font-semibold">{resolution.title}</span>
                      <span className="ml-2 text-[10px] uppercase tracking-wider text-slate-500">
                        {CONNECTION_CERTAINTY_LABELS[candidate.certainty]}
                      </span>
                    </button>
                  ) : (
                    <span title={candidate.reason} className="flex-1 text-xs text-slate-300">
                      <span className="font-semibold">{resolution.title}</span>
                      <span className="ml-2 text-[10px] uppercase tracking-wider text-slate-500">
                        {CONNECTION_CERTAINTY_LABELS[candidate.certainty]}
                      </span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => dismiss(candidate.targetId)}
                    aria-label={`Not relevant: ${resolution.title}`}
                    className="min-h-9 shrink-0 rounded px-2 text-[10px] text-slate-500 underline decoration-dotted underline-offset-4 hover:text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
                  >
                    Not relevant
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="text-[11px] text-slate-500">
          Nothing specific to compare right now. That is a valid result — nothing is suggested.
        </p>
      )}

      {dev && hasSignals && !snapshot && (
        <button
          type="button"
          onClick={findConnections}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-[10px] font-mono uppercase tracking-wider text-slate-400 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
        >
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Find possible connections (DEV fixture)
        </button>
      )}

      <p className="text-[9px] uppercase tracking-wider text-slate-600">
        Optional suggestions from a dev fixture — not a diagnosis, never required.
      </p>
    </section>
  );
};
