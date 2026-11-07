import React from 'react';
import { Compass, HeartHandshake, Map, Sprout } from 'lucide-react';
import { ATTACHMENT_SECTIONS } from '../../data/attachment';
import type { AttachmentSectionId } from '../../types/attachment';

/**
 * User-goal category model for the Attachment Dynamics landing.
 *
 * Each category maps registry sections (by their existing group or id) into a
 * coherent destination cluster. The category metadata lives ONLY here; the
 * section registry (ATTACHMENT_SECTIONS) stays the navigation source of truth
 * and no section id is duplicated or renamed.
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

interface TopicsEntryProps {
  onSelect: (id: AttachmentSectionId) => void;
}

/**
 * Grouped topic discovery. This is the entry screen: compact cards, one line
 * of purpose each, no suggested-path strip. Selecting a topic hands off to
 * the reading layout in the host.
 */
export const AttachmentTopicsEntry: React.FC<TopicsEntryProps> = ({ onSelect }) => (
  <ul className="grid gap-3 md:grid-cols-2" aria-label="Attachment Dynamics topics">
    {CATEGORY_DEFS.map((category) => (
      <li key={category.id} className="rounded-3xl border border-white/10 bg-white/[0.02] p-4">
        <p className="flex items-center gap-2 text-[15px] font-bold text-slate-100">
          <span className="text-cyan-300">{category.icon}</span>
          {category.heading}
        </p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-slate-400">{category.purpose}</p>
        <ul className="mt-2.5 grid gap-1.5">
          {category.destinationIds.map((sectionId) => {
            const section = ATTACHMENT_SECTIONS.find((entry) => entry.id === sectionId);
            if (!section) return null;
            return (
              <li key={sectionId}>
                <button
                  type="button"
                  onClick={() => onSelect(sectionId)}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-white/10 px-3 py-2 text-left transition-colors hover:border-cyan-300/40 hover:bg-white/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-200">{section.label}</span>
                    <span className="block truncate text-xs text-slate-500">
                      {category.descriptions?.[sectionId] ?? section.blurb}
                    </span>
                  </span>
                  {section.kind === 'tool' && (
                    <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-widest text-slate-400">
                      Tool
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </li>
    ))}
  </ul>
);

interface ReadingSidebarProps {
  activeSection: AttachmentSectionId;
  onSelect: (id: AttachmentSectionId) => void;
  ariaLabel?: string;
}

/**
 * Compact topic sidebar for the reading layout (desktop sticky column and
 * mobile Topics drawer share this list). Grouped like the entry screen so
 * the two stay consistent.
 */
export const AttachmentReadingSidebar: React.FC<ReadingSidebarProps> = ({
  activeSection,
  onSelect,
  ariaLabel = 'Attachment topics',
}) => (
  <nav aria-label={ariaLabel} className="space-y-4">
    {CATEGORY_DEFS.map((category) => (
      <div key={category.id}>
        <p className="px-1 text-[10px] font-mono uppercase tracking-[0.22em] text-slate-500">
          {category.heading}
        </p>
        <ul className="mt-1.5 space-y-0.5">
          {category.destinationIds.map((sectionId) => {
            const section = ATTACHMENT_SECTIONS.find((entry) => entry.id === sectionId);
            if (!section) return null;
            const selected = sectionId === activeSection;
            return (
              <li key={sectionId}>
                <button
                  type="button"
                  onClick={() => onSelect(sectionId)}
                  aria-current={selected ? 'true' : undefined}
                  title={section.blurb}
                  className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 ${
                    selected
                      ? 'bg-cyan-300/10 font-semibold text-cyan-100'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                  }`}
                >
                  <span className="min-w-0 truncate">{section.label}</span>
                  {section.kind === 'tool' && (
                    <span className="shrink-0 rounded bg-white/5 px-1 py-px text-[9px] font-mono uppercase tracking-widest text-slate-500">
                      Tool
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    ))}
  </nav>
);
