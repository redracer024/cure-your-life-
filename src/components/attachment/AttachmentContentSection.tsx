import React from 'react';
import { FileText } from 'lucide-react';
import { ATTACHMENT_DEVELOPMENT_NOTICE } from '../../data/attachment';
import type { AttachmentSectionMeta } from '../../types/attachment';

interface AttachmentContentSectionProps {
  section: AttachmentSectionMeta;
}

/**
 * Fallback panel for a content section that has no authored copy yet. It shows
 * the section's structural role and an explicit honesty notice so a reader
 * never mistakes it for finished psychological content.
 */
export const AttachmentContentSection: React.FC<AttachmentContentSectionProps> = ({ section }) => {
  return (
    <section className="rounded-[2rem] border border-white/10 bg-black/40 p-6 backdrop-blur-xl md:p-8 space-y-4">
      <div className="flex items-center gap-2 text-cyan-300">
        <FileText size={16} />
        <span className="text-[10px] font-mono uppercase tracking-[0.22em]">Reference panel</span>
      </div>
      <h2 className="font-display text-2xl font-black uppercase tracking-tight text-slate-100 md:text-3xl">{section.label}</h2>
      <p className="max-w-2xl text-sm font-light leading-relaxed text-slate-400">{section.blurb}</p>
      <p className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4 text-xs leading-relaxed text-amber-200/90">
        {ATTACHMENT_DEVELOPMENT_NOTICE}
      </p>
    </section>
  );
};
