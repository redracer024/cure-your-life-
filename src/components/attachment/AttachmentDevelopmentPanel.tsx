import React from 'react';
import { Sprout } from 'lucide-react';
import { ATTACHMENT_DEVELOPMENT_INFLUENCES } from '../../data/attachment';

/**
 * Development & origins scaffold. Holds developmental content without asserting
 * a cause: every entry is framed as a possible contribution and shown beside
 * later learning, current context, life events, corrective experiences, and
 * relationship-specific change.
 */
export const AttachmentDevelopmentPanel: React.FC = () => {
  return (
    <section aria-labelledby="attachment-development-heading" className="space-y-6">
      <div className="rounded-[2rem] border border-white/10 bg-black/40 p-6 backdrop-blur-xl md:p-8 space-y-4">
        <div className="flex items-center gap-2 text-cyan-300">
          <Sprout size={16} />
          <span className="text-[10px] font-mono uppercase tracking-[0.22em]">Influence, not destiny</span>
        </div>
        <h2 id="attachment-development-heading" className="font-display text-2xl font-black uppercase tracking-tight text-slate-100 md:text-3xl">
          Development & Origins
        </h2>
        <p className="max-w-2xl text-sm font-light leading-relaxed text-slate-400">
          Early experience can shape how close and safe a relationship feels. It does not fix how anyone turns out. These strands are held
          alongside current context and later learning rather than as a cause.
        </p>
      </div>

      <ul className="grid gap-4 md:grid-cols-2">
        {ATTACHMENT_DEVELOPMENT_INFLUENCES.map((entry) => (
          <li key={entry.id} className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-slate-500">{entry.kind.replace(/-/g, ' ')}</p>
            <p className="text-sm font-bold uppercase tracking-wider text-slate-200">{entry.title}</p>
            <p className="text-xs leading-relaxed text-slate-400">{entry.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
};
