import React, { useMemo } from 'react';
import { Compass } from 'lucide-react';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import type { PracticeAttachmentContext, PracticeSituationId } from '../../lib/practices/guidedPractice';
import { PRACTICE_LIBRARY } from '../../lib/practices/library/index';
import { recommendPractices } from '../../lib/practices/practiceRecommendations';

interface PracticeHandoffProps {
  /** Optional explicit situation the person chose. Never inferred. */
  situation?: PracticeSituationId;
  /** Optional explicit context. Never inferred. */
  attachmentContext?: PracticeAttachmentContext;
  /** Short heading, e.g. "Pause before replying". */
  title: string;
  /** One line explaining the offer without implying the person is dysregulated. */
  description: string;
  /** Where the "see all" link goes. */
  onNavigate: (tab: TabType) => void;
  /** Cap the visible suggestions. */
  limit?: number;
}

/**
 * A small, optional handoff into deterministic practices.
 *
 * It only ever shows practices the authors tagged for an explicitly chosen
 * situation/context. It does not infer a state, does not auto-run anything, and
 * does not claim the person needs regulating for anything else to be valid.
 */
export function PracticeHandoff({ situation, attachmentContext, title, description, onNavigate, limit = 3 }: PracticeHandoffProps) {
  const suggestions = useMemo(
    () => recommendPractices(PRACTICE_LIBRARY, {
      ...(situation ? { situation } : {}),
      ...(attachmentContext ? { attachmentContext } : {}),
      limit,
    }),
    [situation, attachmentContext, limit],
  );

  if (suggestions.length === 0) return null;

  return (
    <section aria-label={title} className="space-y-2 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.03] p-4">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-bold text-white"><Compass size={15} /> {title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">{description}</p>
      </div>
      <ul className="space-y-2">
        {suggestions.map((entry) => (
          <li key={entry.practice.id}>
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('bodysignal:practice-open', { detail: entry.practice.slug }));
                onNavigate('guidedPractices');
              }}
              className="min-h-11 w-full rounded-xl border border-white/10 px-3 text-left text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              {entry.practice.title}
              <span className="ml-2 text-xs text-slate-500">{entry.practice.durationMinutes} min</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => onNavigate('guidedPractices')} className="min-h-10 rounded-lg border border-cyan-300/20 px-3 text-xs text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Open Guided Practices</button>
    </section>
  );
}
