import React from 'react';
import { DoorOpen } from 'lucide-react';
import {
  ATTACHMENT_SPACE_NOTICE,
  ATTACHMENT_SPACE_SIGNALS,
  getAttachmentContext,
} from '../../data/attachment';

/**
 * Space / withdrawal scaffold. Renders the ingredients of a pause so a reader
 * can tell a communicated, purposeful, return-ending pause apart from repeated
 * unannounced exits — without the app ever calling one healthy and the other
 * unhealthy. Taking space is not automatically an avoidance pattern.
 */
const PURPOSE_LABELS: Record<NonNullable<(typeof ATTACHMENT_SPACE_SIGNALS)[number]['purpose']>, string> = {
  'regulate-overload': 'To regulate overload',
  'protect-from-hostility': 'To protect from hostility',
  'avoid-vulnerability': 'To avoid being vulnerable',
  'punish-or-send-a-message': 'To punish or send a message',
  'unreflective-exit': 'An exit without reflection',
  unclear: 'Unclear',
};

const TRI = (value: boolean | null): string => (value === null ? 'not recorded' : value ? 'yes' : 'no');

export const AttachmentSpacePanel: React.FC = () => {
  return (
    <section aria-labelledby="attachment-space-heading" className="space-y-6">
      <div className="rounded-[2rem] border border-white/10 bg-black/40 p-6 backdrop-blur-xl md:p-8 space-y-4">
        <div className="flex items-center gap-2 text-cyan-300">
          <DoorOpen size={16} />
          <span className="text-[10px] font-mono uppercase tracking-[0.22em]">Space, pauses, withdrawal</span>
        </div>
        <h2 id="attachment-space-heading" className="font-display text-2xl font-black uppercase tracking-tight text-slate-100 md:text-3xl">
          Taking space is not automatically avoidance
        </h2>
        <p className="max-w-2xl text-sm font-light leading-relaxed text-slate-400">{ATTACHMENT_SPACE_NOTICE}</p>
        <p className="text-xs leading-relaxed text-slate-400">
          The entries below are worked examples that show how a pause can be recorded. They are not personal content or guidance.
        </p>
      </div>

      <ul className="grid gap-4 md:grid-cols-2">
        {ATTACHMENT_SPACE_SIGNALS.map((signal) => (
          <li key={signal.id} className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 space-y-3">
            <p className="text-sm font-bold uppercase tracking-wider text-slate-200">{signal.id}</p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] leading-relaxed text-slate-400">
              <dt className="text-slate-500">Purpose</dt>
              <dd>{signal.purpose ? PURPOSE_LABELS[signal.purpose] : 'not recorded'}</dd>
              <dt className="text-slate-500">Communicated</dt>
              <dd>{TRI(signal.communicated)}</dd>
              <dt className="text-slate-500">Return intended</dt>
              <dd>{TRI(signal.returnIntended)}</dd>
              <dt className="text-slate-500">Return time discussed</dt>
              <dd>{TRI(signal.returnTimeDiscussed)}</dd>
              <dt className="text-slate-500">Actually returned</dt>
              <dd>{TRI(signal.returned)}</dd>
              <dt className="text-slate-500">Punitive intent</dt>
              <dd>{TRI(signal.punitiveIntent)}</dd>
              <dt className="text-slate-500">Recurring pattern</dt>
              <dd>{TRI(signal.recurringPattern)}</dd>
            </dl>
            {signal.contextIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {signal.contextIds.map((id) => {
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
            <p className="border-t border-white/5 pt-3 text-[11px] italic leading-relaxed text-slate-500">
              No healthy/unhealthy verdict is stored here; interpretation is made later, with context.
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
};
