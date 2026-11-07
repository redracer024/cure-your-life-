import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, GitBranch, Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ATTACHMENT_RELATIONSHIP_TARGETS } from '../../data/attachment';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { PracticeHandoff } from '../practices/PracticeHandoff';
import {
  deleteAttachmentEvent,
  listAttachmentEvents,
  saveAttachmentEvent,
  loadAttachmentEventDraft,
  saveAttachmentEventDraft,
  clearAttachmentEventDraft,
} from '../../lib/storage/attachmentEventStorage';
import type {
  AttachmentContribution,
  AttachmentEventHelpfulness,
  AttachmentEventRecord,
  AttachmentEventSafetyContextId,
  AttachmentEventStateContextId,
  AttachmentEventStrategy,
  AttachmentRelationshipTargetId,
} from '../../types/attachment';

const STRATEGIES: { id: AttachmentEventStrategy; label: string }[] = [
  { id: 'direct-support-seeking', label: 'Direct support seeking' },
  { id: 'hyperactivation', label: 'Moved toward / sought more contact' },
  { id: 'deactivation', label: 'Moved away / handled it alone' },
  { id: 'mixed-approach-avoid', label: 'Wanted closeness and distance' },
  { id: 'secure-response', label: 'Flexible response' },
  { id: 'contextual-disengagement', label: 'Stepped away from the situation' },
  { id: 'unclear', label: 'Unclear / not sure' },
];
const STATE_CONTEXTS: { id: AttachmentEventStateContextId; label: string }[] = [
  { id: 'sober', label: 'Sober / ordinary baseline' },
  { id: 'user-intoxicated', label: 'I was intoxicated' },
  { id: 'withdrawal-comedown', label: 'Withdrawal / comedown' },
  { id: 'early-recovery', label: 'Early recovery' },
  { id: 'partner-intoxicated', label: 'Partner was intoxicated' },
  { id: 'both-intoxicated', label: 'Both people were intoxicated' },
  { id: 'sleep-deprived', label: 'Sleep-deprived' },
  { id: 'illness', label: 'Illness' },
  { id: 'grief', label: 'Grief' },
  { id: 'acute-stress', label: 'Acute stress' },
  { id: 'other', label: 'Other' },
];
const SAFETY_CONTEXTS: { id: AttachmentEventSafetyContextId; label: string }[] = [
  { id: 'none-noted', label: 'None noted' },
  { id: 'yelling', label: 'Yelling' },
  { id: 'intimidation', label: 'Intimidation' },
  { id: 'coercion', label: 'Coercion' },
  { id: 'threat', label: 'Threat' },
  { id: 'violence', label: 'Violence' },
  { id: 'blocked-exit', label: 'Blocked exit' },
  { id: 'severe-intoxication', label: 'Severe intoxication' },
  { id: 'other', label: 'Other' },
];
const CONTRIBUTIONS: { id: AttachmentContribution; label: string }[] = [
  { id: 'not-noticed', label: 'Not noticed' },
  { id: 'some', label: 'Some contribution' },
  { id: 'a-lot', label: 'A lot' },
  { id: 'unclear', label: 'Unclear' },
  { id: 'not-applicable', label: 'Not applicable' },
];
const HELPFULNESS: { id: AttachmentEventHelpfulness; label: string }[] = [
  { id: 'helped', label: 'Helped' },
  { id: 'partly-helped', label: 'Partly helped' },
  { id: 'did-not-help', label: 'Did not help' },
  { id: 'unclear', label: 'Unclear' },
  { id: 'not-applicable', label: 'Not applicable' },
];

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `event-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function emptyEvent(): AttachmentEventRecord {
  const now = new Date().toISOString();
  return { id: newId(), createdAt: now, updatedAt: now };
}

function MultiSelect<T extends string>({
  label,
  hint,
  options,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  options: readonly { id: T; label: string }[];
  value: T[];
  onChange: (next: T[]) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-[10px] font-mono uppercase tracking-wider text-slate-400">{label}</legend>
      {hint && <p className="text-xs leading-relaxed text-slate-500">{hint}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = value.includes(option.id);
          return (
            <label key={option.id} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-2 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onChange(checked ? value.filter((item) => item !== option.id) : [...value, option.id])}
                className="accent-cyan-400"
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const TextArea: React.FC<{
  id: string;
  label: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
}> = ({ id, label, value = '', onChange, placeholder }) => (
  <label htmlFor={id} className="block space-y-1.5">
    <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">{label}</span>
    <textarea
      id={id}
      rows={3}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="w-full resize-y rounded-xl border border-white/10 bg-black/40 p-3 text-[15px] leading-7 text-slate-100 placeholder:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
    />
  </label>
);

const SelectField: React.FC<{
  id: string;
  label: string;
  value?: string;
  options: readonly { id: string; label: string }[];
  onChange: (value: string) => void;
}> = ({ id, label, value = '', options, onChange }) => (
  <label htmlFor={id} className="block space-y-1.5">
    <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">{label}</span>
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="w-full rounded-xl border border-white/10 bg-[#07080d] px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
    >
      <option value="">Not sure / not applicable</option>
      {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
    </select>
  </label>
);

/**
 * Builds an on-device recap of what the person wrote — a structured
 * re-reading, not an interpretation. No text leaves the browser: there is no
 * analysis endpoint behind this tool, so nothing here is generated, scored,
 * or sent anywhere. The person corrects the draft itself before saving.
 */
function buildLocalRecap(draft: AttachmentEventRecord): string[] {
  const lines: string[] = [];
  if (draft.eventDescription?.trim()) lines.push(`What happened: ${draft.eventDescription.trim()}`);
  if (draft.strategyFreeText?.trim()) lines.push(`What you did next: ${draft.strategyFreeText.trim()}`);
  if (draft.interpretedMeaning?.trim()) lines.push(`What you would like help understanding: ${draft.interpretedMeaning.trim()}`);
  return lines;
}

export const AttachmentEventShell: React.FC = () => {
  const auth = useAuth();
  const owner = useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);
  const [events, setEvents] = useState<AttachmentEventRecord[]>([]);
  const [draft, setDraft] = useState<AttachmentEventRecord>(emptyEvent);
  const [expanded, setExpanded] = useState(false);
  const [recap, setRecap] = useState<string[] | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const refreshEvents = useCallback(() => {
    if (!owner) { setEvents([]); return; }
    const loaded = listAttachmentEvents(owner);
    if (loaded.status === 'loaded') {
      setEvents(loaded.events);
      setStatus(null);
    } else {
      setEvents([]);
      setStatus(loaded.status === 'invalid-data'
        ? 'Saved reflection data could not be read. It was left untouched; you can start a new entry.'
        : loaded.status === 'missing' ? null : 'Saved reflections are unavailable right now.');
    }
  }, [owner]);

  useEffect(() => { refreshEvents(); }, [refreshEvents]);

  useEffect(() => {
    if (!owner) return;
    const result = loadAttachmentEventDraft(owner);
    if (result.status === 'loaded') setDraft(result.event);
    else if (result.status === 'missing') setDraft(emptyEvent());
    else setStatus('Draft could not be restored from this browser. Saved reflections remain available.');
  }, [owner]);

  const update = <K extends keyof AttachmentEventRecord>(key: K, value: AttachmentEventRecord[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setRecap(null);
  };

  useEffect(() => {
    if (!owner) return;
    const timer = window.setTimeout(() => {
      const result = saveAttachmentEventDraft({ ...draft, updatedAt: new Date().toISOString() }, owner);
      if (result !== 'saved') setStatus('Draft could not be saved in this browser. Use Save draft to retry.');
      else setStatus('Draft saved on this device.');
    }, 350);
    return () => window.clearTimeout(timer);
  }, [draft, owner]);

  const saveDraft = () => {
    if (!owner) { setStatus('Resolve sign-in before saving locally.'); return; }
    const now = new Date().toISOString();
    const next = { ...draft, updatedAt: now };
    const result = saveAttachmentEvent(next, owner);
    if (result === 'saved') {
      setDraft(next);
      clearAttachmentEventDraft(owner);
      refreshEvents();
      setStatus('Reflection saved on this device. It does not change an attachment score.');
    } else {
      setStatus(`Could not save this reflection (${result}).`);
    }
  };

  const startNew = () => {
    if (owner) clearAttachmentEventDraft(owner);
    setDraft(emptyEvent());
    setRecap(null);
    setStatus(null);
  };
  const resume = (event: AttachmentEventRecord) => { setDraft({ ...event }); setRecap(null); if (event.strategySignals || event.bodySignals || event.stateContext) setExpanded(true); setStatus('Saved reflection resumed.'); };
  const remove = (event: AttachmentEventRecord) => {
    if (!window.confirm('Delete this saved attachment event reflection?')) return;
    if (!owner) return;
    const result = deleteAttachmentEvent(event.id, owner);
    if (result === 'deleted' || result === 'missing') {
      refreshEvents();
      if (draft.id === event.id) setDraft(emptyEvent());
      setStatus('Reflection deleted from this device.');
    } else setStatus(`Could not delete this reflection (${result}).`);
  };

  const reviewDraft = () => {
    const lines = buildLocalRecap(draft);
    setRecap(lines.length > 0 ? lines : []);
    if (lines.length === 0) setStatus('There is nothing to review yet — write a line or two above first.');
  };

  return (
    <section aria-labelledby="attachment-event-heading" className="space-y-5">
      <div className="space-y-3 rounded-3xl border border-white/10 bg-black/40 p-5 backdrop-blur-xl md:p-7">
        <div className="flex items-center gap-2 text-cyan-300">
          <GitBranch size={16} />
          <span className="text-[10px] font-mono uppercase tracking-[0.22em]">Private local reflection</span>
        </div>
        <h2 id="attachment-event-heading" className="font-display text-2xl font-black uppercase tracking-tight text-slate-100 md:text-3xl">Slow one attachment event down</h2>
        <p className="max-w-3xl text-[15px] leading-7 text-slate-200">
          Start with the three questions below. Everything is optional — “not sure” and leaving something blank are valid. This stays in
          this browser for the current owner, and saving never changes an attachment score.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-5 rounded-3xl border border-white/10 bg-black/40 p-5 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">Reflection draft</h3>
              <p role="status" aria-live="polite" className="mt-1 text-xs text-slate-500">{status || 'Your changes save as one device-local draft.'}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={startNew} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 focus-visible:ring-2 focus-visible:ring-cyan-300/60"><Plus size={14} /> New</button>
              <button type="button" onClick={saveDraft} disabled={!owner} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-cyan-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-cyan-300/60"><Save size={14} /> Save draft</button>
            </div>
          </div>

          {/* The three starting prompts. Everything else lives behind Expand. */}
          <div className="space-y-4">
            <TextArea id="event-what-happened" label="1 · What happened?" value={draft.eventDescription} onChange={(value) => update('eventDescription', value)} placeholder="What would a camera or neutral observer have recorded?" />
            <TextArea id="event-what-next" label="2 · What did you do next?" value={draft.strategyFreeText} onChange={(value) => update('strategyFreeText', value)} placeholder="Reached out, pulled back, went quiet, kept busy…" />
            <TextArea id="event-help-understanding" label="3 · What would you like help understanding?" value={draft.interpretedMeaning} onChange={(value) => update('interpretedMeaning', value)} placeholder="The part that still feels unclear." />
            <label className="block max-w-xs space-y-1.5">
              <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">Relationship</span>
              <select aria-label="Relationship this event concerns" value={draft.relationshipTarget ?? ''} onChange={(e) => update('relationshipTarget', e.target.value ? e.target.value as AttachmentRelationshipTargetId : undefined)} className="w-full rounded-xl border border-white/10 bg-[#07080d] px-3 py-2.5 text-sm text-slate-200">
                <option value="">Not specified</option>
                {ATTACHMENT_RELATIONSHIP_TARGETS.map((target) => <option key={target.id} value={target.id}>{target.label}</option>)}
              </select>
            </label>
          </div>

          <div className="rounded-2xl border border-white/10">
            <button
              type="button"
              onClick={() => setExpanded((open) => !open)}
              aria-expanded={expanded}
              className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-bold text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
            >
              Expand reflection
              <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </button>
            {expanded && (
              <div className="space-y-5 border-t border-white/10 p-4 md:p-5">
                <TextArea id="event-body" label="What happened in your body? (one per line)" value={(draft.bodySignals ?? []).join('\n')} onChange={(value) => update('bodySignals', value.split('\n').map((line) => line.trim()).filter(Boolean))} />
                <MultiSelect label="Strategy signals" hint="Which of these showed up? Select any." options={STRATEGIES} value={draft.strategySignals ?? []} onChange={(value) => update('strategySignals', value)} />
                <TextArea id="event-partner-response" label="What did the other person do? (one per line)" value={(draft.partnerResponseSignals ?? []).join('\n')} onChange={(value) => update('partnerResponseSignals', value.split('\n').map((line) => line.trim()).filter(Boolean))} />
                <TextArea id="event-partner-response-free" label="More detail about what happened next" value={draft.partnerResponseFreeText} onChange={(value) => update('partnerResponseFreeText', value)} />
                <SelectField id="event-helpfulness" label="Did the strategy help?" value={draft.strategyHelpfulness} options={HELPFULNESS} onChange={(value) => update('strategyHelpfulness', value as AttachmentEventHelpfulness || undefined)} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextArea id="event-protected-from" label="What did it protect you from?" value={draft.strategyProtectedFrom} onChange={(value) => update('strategyProtectedFrom', value)} />
                  <TextArea id="event-strategy-cost" label="What did it cost or make harder?" value={draft.strategyCost} onChange={(value) => update('strategyCost', value)} />
                </div>
                <MultiSelect label="State and context" hint="Anything else that was true at the time. Select any." options={STATE_CONTEXTS} value={draft.stateContext ?? []} onChange={(value) => update('stateContext', value)} />
                <MultiSelect label="Safety context" hint="Select any that applied." options={SAFETY_CONTEXTS} value={draft.safetyContext ?? []} onChange={(value) => update('safetyContext', value)} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField id="event-attachment-contribution" label="Attachment contribution (your view)" value={draft.attachmentContribution} options={CONTRIBUTIONS} onChange={(value) => update('attachmentContribution', value as AttachmentContribution || undefined)} />
                  <SelectField id="event-context-contribution" label="Context contribution (your view)" value={draft.contextContribution} options={CONTRIBUTIONS} onChange={(value) => update('contextContribution', value as AttachmentContribution || undefined)} />
                </div>
                <p className="text-[13px] leading-relaxed text-amber-200/80">A safety context is not an attachment diagnosis. If there was coercion, threat, violence, or a blocked exit, prioritize safety over interpreting a relationship pattern.</p>
                <TextArea id="event-next-move" label="What might a more flexible next move look like?" value={draft.nextFlexibleMove} onChange={(value) => update('nextFlexibleMove', value)} />
              </div>
            )}
          </div>

          {/* Manual on-device review: a structured re-reading the person can
              correct in the draft above before saving. Nothing is generated or
              sent anywhere — there is no analysis endpoint behind this tool. */}
          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-200">Review what I wrote</h4>
              <button
                type="button"
                onClick={reviewDraft}
                className="inline-flex min-h-11 items-center rounded-lg border border-cyan-300/30 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-cyan-100 transition-colors hover:border-cyan-300/60 hover:bg-cyan-300/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
              >
                Review my draft
              </button>
            </div>
            {recap !== null && recap.length > 0 && (
              <div className="space-y-2">
                <ul className="list-disc space-y-1.5 pl-6 marker:text-cyan-300/70">
                  {recap.map((line, index) => (
                    <li key={`recap-${index}`} className="pl-1 text-sm leading-relaxed text-slate-200">{line}</li>
                  ))}
                </ul>
                <p className="text-xs leading-relaxed text-slate-500">
                  This recap only repeats your own words back so you can check them. Correct anything above, then save — nothing was sent anywhere.
                </p>
              </div>
            )}
            {recap !== null && recap.length === 0 && (
              <p className="text-sm leading-relaxed text-slate-400">Nothing to recap yet — the three questions above are a good place to start.</p>
            )}
          </div>

          {(() => {
            // Explicit recorded context only. Nothing here is inferred from the prose.
            const contexts = draft.stateContext ?? [];
            const safety = (draft.safetyContext ?? []).filter((id) => id !== 'none-noted');
            if (safety.length > 0) {
              return <PracticeHandoff attachmentContext="safety-concern" title="If it would help right now" description="You recorded a safety context. Regulation is not the priority over safety, and a practice cannot address danger. If you are safe enough to continue, these optional practices are here." onNavigate={(tab) => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: tab }))} limit={2} />;
            }
            if (contexts.includes('acute-stress')) {
              return <PracticeHandoff situation="flooded" title="Support for the activation you recorded" description="You recorded acute stress for this event. Optional practices for a flooded, activated moment." onNavigate={(tab) => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: tab }))} limit={3} />;
            }
            if (contexts.includes('grief') || contexts.includes('illness') || contexts.includes('sleep-deprived')) {
              return <PracticeHandoff situation="short-reset" title="Optional, given the context you recorded" description="You recorded grief, illness, or sleep deprivation. These are short, gentle practices; skipping them is equally valid." onNavigate={(tab) => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: tab }))} limit={2} />;
            }
            return null;
          })()}
          {status && <p role="status" className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-slate-300">{status}</p>}
        </div>

        <aside aria-label="Recent saved attachment event reflections" className="h-fit space-y-3 rounded-3xl border border-white/10 bg-black/40 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Saved reflections ({events.length})</h3>
          {!owner && <p className="text-xs text-slate-500">Resolve sign-in to load this owner’s local reflections.</p>}
          {owner && events.length === 0 && <p className="text-xs leading-relaxed text-slate-500">No saved event reflections yet. Saving a draft keeps it on this device.</p>}
          <ul className="space-y-2">{events.map((event) => <li key={event.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <p className="line-clamp-3 break-words text-xs leading-relaxed text-slate-300">{event.eventDescription?.trim() || 'Untitled reflection'}</p>
            <p className="mt-2 text-[10px] text-slate-500">{new Date(event.updatedAt).toLocaleString()} · {event.relationshipLabel?.trim() || event.relationshipTarget?.replace(/-/g, ' ') || 'Relationship not specified'}</p>
            <div className="mt-2 flex gap-2"><button type="button" onClick={() => resume(event)} className="min-h-11 rounded-lg border border-cyan-300/20 px-2 py-1.5 text-[10px] text-cyan-200 focus-visible:ring-2 focus-visible:ring-cyan-300/60">Resume / edit</button><button type="button" onClick={() => remove(event)} aria-label="Delete saved event reflection" className="min-h-11 rounded-lg border border-rose-300/20 px-2 py-1.5 text-[10px] text-rose-200 focus-visible:ring-2 focus-visible:ring-rose-300/60"><Trash2 size={13} /></button></div>
          </li>)}</ul>
        </aside>
      </div>
    </section>
  );
};
