import React from 'react';
import { ATTACHMENT_SECTION_GROUPS, ATTACHMENT_SECTIONS } from '../../data/attachment';
import type { AttachmentSectionId } from '../../types/attachment';

interface AttachmentSectionNavProps {
  activeSection: AttachmentSectionId;
  onSelect: (id: AttachmentSectionId) => void;
}

/**
 * Section navigation rendered from the ATTACHMENT_SECTIONS registry rather than
 * a hard-coded tab list. Uses the same tablist/aria-selected conventions as the
 * Pattern and Lens navigation; the strip scrolls horizontally on narrow screens
 * and wraps on wider ones.
 */
export const AttachmentSectionNav: React.FC<AttachmentSectionNavProps> = ({ activeSection, onSelect }) => {
  return (
    <div className="space-y-4">
      {ATTACHMENT_SECTION_GROUPS.map((group) => {
        const sections = ATTACHMENT_SECTIONS.filter((section) => section.group === group.id);
        if (sections.length === 0) return null;
        return (
          <div key={group.id} className="space-y-2">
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
};
