import React from 'react';
import { Scale } from 'lucide-react';
import { ATTACHMENT_OR_CONTEXT_CASES, getAttachmentContext } from '../../data/attachment';

/**
 * Renders the "Attachment or a Reasonable Reaction?" architecture. Both readings
 * are shown side by side and neither is marked correct: the aim is to keep
 * context visible, not to decide whether the reader is overreacting.
 */
export const AttachmentOrContextPanel: React.FC = () => {
  return (
    <section
      aria-labelledby="attachment-or-context-heading"
      className="space-y-4 rounded-[2rem] border border-white/10 bg-black/40 p-6 backdrop-blur-xl md:p-8"
    >
      <div className="flex items-center gap-2 text-violet-300">
        <Scale size={16} />
        <span className="text-[10px] font-mono uppercase tracking-[0.22em]">Context check</span>
      </div>
      <h2 id="attachment-or-context-heading" className="font-display text-2xl font-black uppercase tracking-tight text-slate-100">
        Attachment or a Reasonable Reaction?
      </h2>
      <p className="max-w-2xl text-sm font-light leading-relaxed text-slate-400">
        The same reaction can mean very different things depending on what is actually happening. These cards hold both readings open at once
        so context is not quietly dropped.
      </p>

      <ul className="grid gap-4 md:grid-cols-2">
        {ATTACHMENT_OR_CONTEXT_CASES.map((entry) => (
          <li key={entry.id} className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">{entry.title}</h3>
            <div className="space-y-2 text-xs leading-relaxed">
              <p className="rounded-xl border border-indigo-400/20 bg-indigo-400/[0.05] p-3 text-indigo-200/90">{entry.patternReading}</p>
              <p className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.05] p-3 text-emerald-200/90">{entry.reasonableReaction}</p>
            </div>
            {entry.contextIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {entry.contextIds.map((id) => {
                  const context = getAttachmentContext(id);
                  if (!context) return null;
                  return (
                    <span
                      key={id}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-slate-400"
                    >
                      {context.label}
                    </span>
                  );
                })}
              </div>
            )}
            <p className="border-t border-white/5 pt-3 text-xs italic leading-relaxed text-slate-400">
              To check: {entry.discriminationQuestion}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
};
