// Real Guided Practice links for Pattern Dynamics surfaces.
//
// `pattern.relatedPracticeIds` and `guide.relatedPracticeIds` are STABLE practice
// ids, so every link resolves through getLibraryPracticeById() — never by title,
// never by a fuzzy match, and never to an invented id. An id that does not
// resolve, or that resolves to an unpublished practice (the development audio
// fixture), is omitted instead of rendered as a generic button: the catalog
// integrity gate already reports unknown practice ids, and a repeated
// "Open Guided Practices" button per id told the reader nothing.
//
// Opening a practice uses the existing `bodysignal:practice-open` mechanism with
// the practice's real SLUG (the same door routing every other surface uses), so
// App opens Guided Practices on that exact practice. Nothing auto-starts.

import React from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import {
  PRACTICE_CATEGORY_LABELS,
  PRACTICE_INTENSITY_LABELS,
  type GuidedPractice,
} from '../../../lib/practices/guidedPractice';
import { getLibraryPracticeById } from '../../../lib/practices/library';
import { openDoor } from '../../../lib/navigation/doorNavigation';

/**
 * Resolve stable practice ids to published library records, in authored order,
 * de-duplicated. Unknown/unpublished ids are dropped rather than faked.
 */
export function resolvePracticeLinks(practiceIds: readonly string[]): GuidedPractice[] {
  const resolved: GuidedPractice[] = [];
  for (const practiceId of practiceIds) {
    const practice = getLibraryPracticeById(practiceId);
    if (!practice || !practice.published) continue;
    if (resolved.some((entry) => entry.id === practice.id)) continue;
    resolved.push(practice);
  }
  return resolved;
}

export interface PracticeLinkListProps {
  practiceIds: readonly string[];
  title: string;
  description?: string;
  /** Optional secondary route to the whole library (one link, never per id). */
  onBrowseAll?: () => void;
  browseLabel?: string;
  headingId?: string;
}

export function PracticeLinkList({ practiceIds, title, description, onBrowseAll, browseLabel = 'Browse all Guided Practices', headingId }: PracticeLinkListProps) {
  const practices = resolvePracticeLinks(practiceIds);
  if (practices.length === 0) return null;

  return (
    <section aria-labelledby={headingId} aria-label={headingId ? undefined : title} className="space-y-2 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.03] p-4">
      <h3 id={headingId} className="flex items-center gap-2 text-sm font-bold text-white"><BookOpen size={15} aria-hidden="true" /> {title}</h3>
      {description && <p className="text-xs leading-relaxed text-slate-400">{description}</p>}
      <ul className="space-y-2">
        {practices.map((practice) => (
          <li key={practice.id}>
            <button
              type="button"
              onClick={() => openDoor({ type: 'practice', id: practice.slug, label: practice.title })}
              className="min-h-11 w-full rounded-xl border border-white/10 px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 hover:bg-white/5"
            >
              <span className="block text-sm text-slate-100">{practice.title}</span>
              <span className="block text-[11px] text-slate-500">
                {PRACTICE_CATEGORY_LABELS[practice.category]} · {practice.durationMinutes} min · {PRACTICE_INTENSITY_LABELS[practice.intensity]}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {onBrowseAll && (
        <button type="button" onClick={onBrowseAll} className="min-h-10 rounded-lg border border-cyan-300/20 px-3 text-xs text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          {browseLabel} <ArrowRight size={12} aria-hidden="true" className="inline" />
        </button>
      )}
    </section>
  );
}
