import React, { useState } from 'react';
import { ChevronDown, Compass, HeartHandshake, Map, Sprout } from 'lucide-react';
import { ATTACHMENT_SECTION_GROUPS, ATTACHMENT_SECTIONS } from '../../data/attachment';
import type { AttachmentSectionId } from '../../types/attachment';

interface AttachmentSectionNavProps {
  activeSection: AttachmentSectionId;
  onSelect: (id: AttachmentSectionId) => void;
}

/**
 * User-goal category model for the Attachment Dynamics landing.
 *
 * Each category maps registry sections (by their existing group or id) into a
 * coherent destination cluster. The category metadata lives ONLY here; the
 * section registry (ATTACHMENT_SECTIONS) stays the navigation source of truth
 * and no section id is duplicated or renamed. When a section is selected, the
 * host still renders the compact per-group tab strip for orientation.
 */
const CATEGORY_DEFS: {
  id: string;
  heading: string;
  purpose: string;
  icon: React.ReactNode;
  destinationIds: AttachmentSectionId[];
  descriptions?: Partial<Record<AttachmentSectionId, string>>;
}[] = [
  {
    id: 'start-here',
    heading: 'Start here',
    purpose: 'Learn the basics and understand your own attachment picture.',
    icon: <Map size={16} aria-hidden="true" />,
    destinationIds: ['overview', 'origins', 'assessment'],
    descriptions: {
      overview: 'Understand what attachment is and what it is not.',
      origins: 'How attachment develops — without reducing everything to childhood.',
      assessment: 'Explore anxiety, avoidance, and security dimensions.',
    },
  },
  {
    id: 'relationships',
    heading: 'Understand your relationships',
    purpose: 'What happens between people when closeness feels uncertain.',
    icon: <HeartHandshake size={16} aria-hidden="true" />,
    destinationIds: ['relationships', 'reassurance', 'space-and-independence', 'conflict', 'communication', 'sex-and-intimacy', 'receiving-care', 'separation', 'repair'],
  },
  {
    id: 'right-now',
    heading: 'Understand what is happening right now',
    purpose: 'Separate attachment activation from current circumstances, state effects, and safety.',
    icon: <Compass size={16} aria-hidden="true" />,
    destinationIds: ['body-and-nervous-system', 'context-and-activation', 'substances-and-state', 'attachment-or-context', 'attachment-event-reflection'],
  },
  {
    id: 'grow-reflect',
    heading: 'Grow & reflect',
    purpose: 'Security can change; look back, reflect, and pair what you notice.',
    icon: <Sprout size={16} aria-hidden="true" />,
    destinationIds: ['toward-security', 'journal', 'perspectives', 'pairings', 'journey-across-time'],
  },
];

const ALL_SECTION_IDS = ATTACHMENT_SECTIONS.map((section) => section.id);
const CATEGORY_SECTION_IDS = new Set(CATEGORY_DEFS.flatMap((category) => category.destinationIds));
// Safety net: any registry section not covered by a category still gets a home
// (appended to Grow & reflect) so no destination can be lost by an oversight.
for (const sectionId of ALL_SECTION_IDS) {
  if (CATEGORY_SECTION_IDS.has(sectionId)) continue;
  CATEGORY_DEFS[CATEGORY_DEFS.length - 1]!.destinationIds.push(sectionId);
}

/**
 * A compact, non-intrusive strip for when a section is already open (kept in
 * the existing pill language, grouped like the registry). NOT the landing.
 */
export const SectionTabsStrip: React.FC<{ activeSection: AttachmentSectionId; onSelect: (id: AttachmentSectionId) => void }> = ({ activeSection, onSelect }) => (
  <div className="space-y-3 rounded-2xl border border-white/10 bg-black/30 p-4">
    {ATTACHMENT_SECTION_GROUPS.map((group) => {
      const sections = ATTACHMENT_SECTIONS.filter((section) => section.group === group.id);
      if (sections.length === 0) return null;
      return (
        <div key={group.id} className="space-y-1.5">
          <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-slate-500">{group.label}</p>
          <div
            role="tablist"
            aria-label={`${group.label} sections`}
            className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 md:flex-wrap md:overflow-visible"
          >
            {sections.map((section) => {
              const selected = section.id === activeSection;
              return (
                <button
                  key={section.id}
                  type="button"
                  role="tab"
                  id={`attachment-tab-${section.id}`}
                  aria-selected={selected}
                  aria-controls={`attachment-panel-${section.id}`}
                  onClick={() => onSelect(section.id)}
                  title={section.blurb}
                  className={`flex flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-[11px] font-mono font-bold uppercase tracking-wider transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 ${
                    selected
                      ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-200'
                      : 'border-white/10 bg-white/[0.02] text-slate-400 hover:border-indigo-300/30 hover:text-indigo-200'
                  }`}
                >
                  {section.label}
                  {section.kind === 'tool' && (
                    <span className="rounded bg-white/5 px-1.5 py-0.5 text-[9px] tracking-widest text-slate-400">TOOL</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      );
    })}
  </div>
);

/**
 * The user-goal landing: four category cards, each with a one-sentence purpose
 * and its destination links; a collapsible "All topics" view preserves access
 * to the original grouped strip for anyone who wants the full taxonomy.
 */
export const AttachmentSectionNav: React.FC<AttachmentSectionNavProps> = ({ activeSection, onSelect }) => {
  const [showAllTopics, setShowAllTopics] = useState(false);

  return (
    <div className="space-y-4">
      {/* Recommended first-run path — a suggestion, never a requirement. */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.03] px-4 py-3">
        <p className="w-full text-[10px] font-mono uppercase tracking-[0.22em] text-cyan-300">Suggested path · start anywhere</p>
        {(['overview', 'origins', 'assessment', 'relationships', 'context-and-activation', 'toward-security'] as AttachmentSectionId[]).map((sectionId, index, all) => {
          const section = ATTACHMENT_SECTIONS.find((entry) => entry.id === sectionId)!;
          return (
            <React.Fragment key={sectionId}>
              <button
                type="button"
                onClick={() => onSelect(sectionId)}
                className="min-h-11 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-300/40 hover:text-cyan-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
              >
                {index + 1}. {section.label}
              </button>
              {index < all.length - 1 && <span aria-hidden="true" className="text-slate-600">→</span>}
            </React.Fragment>
          );
        })}
      </div>

      <ul className="grid gap-4 md:grid-cols-2" aria-label="Attachment Dynamics categories">
        {CATEGORY_DEFS.map((category) => (
          <li key={category.id} className="rounded-[1.5rem] border border-white/10 bg-white/[0.02] p-5 space-y-4">
            <div className="space-y-1">
              <p className="flex items-center gap-2 text-base font-bold text-slate-100">
                <span className="text-cyan-300">{category.icon}</span>
                {category.heading}
              </p>
              <p className="text-sm leading-relaxed text-slate-400">{category.purpose}</p>
            </div>
            <ul className="grid gap-2">
              {category.destinationIds.map((sectionId) => {
                const section = ATTACHMENT_SECTIONS.find((entry) => entry.id === sectionId);
                if (!section) return null;
                return (
                  <li key={sectionId}>
                    <button
                      type="button"
                      role="tab"
                      id={`attachment-tab-${section.id}`}
                      aria-selected={section.id === activeSection}
                      aria-controls={`attachment-panel-${section.id}`}
                      onClick={() => onSelect(section.id)}
                      className="min-h-11 w-full rounded-xl border border-white/10 px-3 py-2 text-left transition-colors hover:border-cyan-300/40 hover:bg-white/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
                    >
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-200">{section.label}</span>
                        {section.kind === 'tool' && (
                          <span className="rounded bg-white/5 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-widest text-slate-400">Tool</span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                        {/* descriptions is optional per category; reading it without
                            optional chaining crashed on the first category without one
                            (undefined['relationships']) and took the whole app to the
                            error boundary. */}
                        {category.descriptions?.[sectionId] ?? section.blurb}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>

      <div>
        <button
          type="button"
          onClick={() => setShowAllTopics((open) => !open)}
          aria-expanded={showAllTopics}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs font-bold uppercase tracking-wider text-slate-400 transition-colors hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
        >
          <ChevronDown size={15} aria-hidden="true" className={`transition-transform ${showAllTopics ? 'rotate-180' : ''}`} />
          {showAllTopics ? 'Hide all topics' : 'All topics'}
        </button>
        {showAllTopics && <div className="mt-3"><SectionTabsStrip activeSection={activeSection} onSelect={onSelect} /></div>}
      </div>
    </div>
  );
};
