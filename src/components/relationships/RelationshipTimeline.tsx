import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, ChevronDown, Clock3, MessageCircle, Pause, Plus, ScrollText, Trash2, Users } from 'lucide-react';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { PersonContextSelector, type PersonContextSelection } from './PersonContextSelector';
import { PracticeHandoff } from '../practices/PracticeHandoff';
import {
  TIMELINE_ACTIVATION_LABELS,
  TIMELINE_ACTIVATIONS,
  TIMELINE_EVENT_TYPE_LABELS,
  TIMELINE_EVENT_TYPES,
  TIMELINE_OUTCOME_LABELS,
  TIMELINE_OUTCOMES,
  TIMELINE_SOURCE_LABELS,
  type RelationshipTimelineEvent,
  type TimelineActivation,
  type TimelineEventType,
  type TimelineOrder,
  type TimelineOutcome,
} from '../../lib/relationships/relationshipTimeline';
import {
  TIMELINE_SOURCE_FILTERS,
  TIMELINE_SOURCE_FILTER_LABELS,
  loadTimeline,
  type TimelineSourceFilter,
} from '../../lib/relationships/timelineSelectors';
import { summarizeTimeline } from '../../lib/relationships/timelineSummary';
import { createManualTimelineEvent, deleteManualTimelineEvent, updateManualTimelineEvent } from '../../lib/relationships/timelineStorage';

const MANUAL_EVENT_CHOICES: TimelineEventType[] = [
  'message', 'call', 'met-up', 'conflict', 'reconnection', 'pause', 'boundary', 'repair', 'symptom-flare', 'other',
];

function sourceIcon(sourceType: RelationshipTimelineEvent['sourceType']) {
  if (sourceType === 'message-lab') return <MessageCircle size={13} aria-hidden="true" />;
  if (sourceType === 'pause') return <Pause size={13} aria-hidden="true" />;
  if (sourceType === 'attachment-event') return <ScrollText size={13} aria-hidden="true" />;
  return <CalendarClock size={13} aria-hidden="true" />;
}

function formatDate(value: string): string {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return 'Date not recorded';
  return new Date(time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function RelationshipTimeline({ onNavigate, onOpenMessage }: { onNavigate: (tab: TabType) => void; onOpenMessage?: (recordId?: string, personId?: string) => void }) {
  const auth = useAuth();
  const owner = useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);

  const [personId, setPersonId] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState<'' | TimelineEventType>('');
  const [sourceFilter, setSourceFilter] = useState<TimelineSourceFilter>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [order, setOrder] = useState<TimelineOrder>('newest');
  const [expandedId, setExpandedId] = useState('');
  const [refreshToken, setRefreshToken] = useState(0);
  const [status, setStatus] = useState('');
  const [initialized, setInitialized] = useState(false);

  // Manual event form
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [draftType, setDraftType] = useState<TimelineEventType>('message');
  const [draftWhen, setDraftWhen] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftReflection, setDraftReflection] = useState('');
  const [draftOutcome, setDraftOutcome] = useState<'' | TimelineOutcome>('');
  const [draftActivation, setDraftActivation] = useState<'' | TimelineActivation>('');

  const handlePersonChange = useCallback((selection: PersonContextSelection) => {
    setPersonId(selection.personId ?? '');
  }, []);

  const snapshot = useMemo(() => {
    if (!owner) return { events: [] as RelationshipTimelineEvent[], people: [], loaded: false, available: { messages: false, pauses: false, attachmentEvents: false, manual: false } };
    return loadTimeline(owner, {
      ...(personId ? { personId } : {}),
      ...(eventTypeFilter ? { eventType: eventTypeFilter } : {}),
      source: sourceFilter,
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
      order,
    });
    // refreshToken intentionally forces a re-read after local writes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, personId, eventTypeFilter, sourceFilter, from, to, order, refreshToken]);

  useEffect(() => { setInitialized(true); }, []);
  useEffect(() => {
    if (personId && snapshot.people.length && !snapshot.people.some((person) => person.id === personId)) setPersonId('');
  }, [personId, snapshot.people]);

  const observations = useMemo(() => summarizeTimeline(snapshot.events), [snapshot.events]);
  const personName = (id?: string) => id ? snapshot.people.find((person) => person.id === id)?.displayName ?? 'Archived person' : 'No person linked';
  const reload = () => setRefreshToken((token) => token + 1);

  const resetForm = () => {
    setEditingId('');
    setDraftType('message');
    setDraftWhen('');
    setDraftTitle('');
    setDraftNotes('');
    setDraftReflection('');
    setDraftOutcome('');
    setDraftActivation('');
  };

  const startEdit = (event: RelationshipTimelineEvent) => {
    setEditingId(event.id);
    setShowAdd(true);
    setDraftType(event.eventType);
    setDraftWhen(event.occurredAt.slice(0, 16));
    setDraftTitle(event.title);
    setDraftNotes(event.notes ?? '');
    setDraftReflection(event.detail?.manualReflection ?? '');
    setDraftOutcome(event.outcome ?? '');
    setDraftActivation(event.activation ?? '');
  };

  const submit = (formEvent: React.FormEvent) => {
    formEvent.preventDefault();
    if (!owner) { setStatus('Resolve your local owner before adding an event.'); return; }
    if (!draftTitle.trim()) { setStatus('Add a short description of what happened.'); return; }
    const occurredAt = draftWhen ? new Date(draftWhen).toISOString() : new Date().toISOString();
    const payload = {
      eventType: draftType,
      occurredAt,
      title: draftTitle.trim(),
      ...(personId ? { personId } : {}),
      ...(draftNotes.trim() ? { notes: draftNotes.trim() } : {}),
      ...(draftReflection.trim() ? { reflection: draftReflection.trim() } : {}),
      ...(draftOutcome ? { outcome: draftOutcome } : {}),
      ...(draftActivation ? { activation: draftActivation } : {}),
    };
    const result = editingId
      ? updateManualTimelineEvent(owner, editingId.replace(/^manual:/, ''), payload)
      : createManualTimelineEvent(owner, payload);
    if (result.status !== 'ok') { setStatus('Could not save this event on this device.'); return; }
    setStatus(editingId ? 'Event updated on this device.' : 'Event added to your timeline.');
    resetForm();
    setShowAdd(false);
    reload();
  };

  const removeManual = (event: RelationshipTimelineEvent) => {
    if (!owner || !event.sourceId) return;
    const result = deleteManualTimelineEvent(owner, event.sourceId);
    setStatus(result.status === 'ok' ? 'Manual event deleted from this device.' : 'Could not delete this event.');
    reload();
  };

  const hasAnySourceData = snapshot.loaded;

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-violet-300"><Clock3 size={16} aria-hidden="true" /> Relationship Lab</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-5xl">Relationship Timeline</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-300">A chronological record of what you have recorded over time — messages, pauses, reflections, repairs, and outcomes you noted. It describes your records; it does not score the relationship or explain why things happened.</p>
      </header>

      <PersonContextSelector onChange={handlePersonChange} initialPersonId={personId || undefined} />

      <section aria-label="Timeline filters" className="space-y-4 rounded-2xl border border-white/10 bg-black/25 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-white">Scope and filters</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { resetForm(); setShowAdd((value) => !value); }} aria-expanded={showAdd} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-800 px-3 text-xs font-bold text-white focus-visible:ring-2 focus-visible:ring-cyan-300"><Plus size={15} aria-hidden="true" /> Add an event</button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs text-slate-400"><span>Person</span>
            <select value={personId} onChange={(event) => setPersonId(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white focus-visible:ring-2 focus-visible:ring-cyan-300">
              <option value="">All relationships</option>
              {snapshot.people.map((person) => <option key={person.id} value={person.id}>{person.displayName}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs text-slate-400"><span>Event type</span>
            <select value={eventTypeFilter} onChange={(event) => setEventTypeFilter(event.target.value as '' | TimelineEventType)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white focus-visible:ring-2 focus-visible:ring-cyan-300">
              <option value="">All event types</option>
              {TIMELINE_EVENT_TYPES.map((type) => <option key={type} value={type}>{TIMELINE_EVENT_TYPE_LABELS[type]}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs text-slate-400"><span>Source</span>
            <select value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value as TimelineSourceFilter)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white focus-visible:ring-2 focus-visible:ring-cyan-300">
              {TIMELINE_SOURCE_FILTERS.map((filter) => <option key={filter} value={filter}>{TIMELINE_SOURCE_FILTER_LABELS[filter]}</option>)}
            </select>
          </label>
          <fieldset className="space-y-1 text-xs text-slate-400"><legend>Order</legend>
            <div className="flex gap-2">
              <button type="button" onClick={() => setOrder('newest')} aria-pressed={order === 'newest'} className={`min-h-11 flex-1 rounded-lg border px-2 text-xs focus-visible:ring-2 focus-visible:ring-cyan-300 ${order === 'newest' ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300'}`}>Newest first</button>
              <button type="button" onClick={() => setOrder('oldest')} aria-pressed={order === 'oldest'} className={`min-h-11 flex-1 rounded-lg border px-2 text-xs focus-visible:ring-2 focus-visible:ring-cyan-300 ${order === 'oldest' ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300'}`}>Oldest first</button>
            </div>
          </fieldset>
          <label className="space-y-1 text-xs text-slate-400"><span>From date <span className="font-normal text-slate-500">(optional)</span></span><input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white" /></label>
          <label className="space-y-1 text-xs text-slate-400"><span>To date <span className="font-normal text-slate-500">(optional)</span></span><input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white" /></label>
          <button type="button" onClick={() => { setEventTypeFilter(''); setSourceFilter('all'); setFrom(''); setTo(''); }} className="min-h-11 self-end rounded-lg border border-white/10 px-3 text-xs text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300">Clear filters</button>
        </div>
      </section>

      {showAdd && (
        <form onSubmit={submit} aria-label="Add a timeline event" className="space-y-4 rounded-2xl border border-cyan-300/20 bg-black/40 p-4 sm:p-5">
          <h2 className="text-sm font-bold text-white">{editingId ? 'Edit this event' : 'What happened?'}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-slate-400"><span>Event type</span>
              <select value={draftType} onChange={(event) => setDraftType(event.target.value as TimelineEventType)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
                {MANUAL_EVENT_CHOICES.map((type) => <option key={type} value={type}>{TIMELINE_EVENT_TYPE_LABELS[type]}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs text-slate-400"><span>Date and time <span className="font-normal text-slate-500">(optional)</span></span>
              <input type="datetime-local" value={draftWhen} onChange={(event) => setDraftWhen(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white" />
            </label>
          </div>
          <label className="block space-y-1 text-xs text-slate-400"><span>Short description</span>
            <input value={draftTitle} maxLength={140} onChange={(event) => setDraftTitle(event.target.value)} placeholder="What happened, in your own words" className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white" />
          </label>
          <label className="block space-y-1 text-xs text-slate-400"><span>Notes <span className="font-normal text-slate-500">(optional)</span></span>
            <textarea rows={2} maxLength={2000} value={draftNotes} onChange={(event) => setDraftNotes(event.target.value)} className="w-full resize-y rounded-lg border border-white/10 bg-slate-950 p-3 text-sm text-white" />
          </label>
          <label className="block space-y-1 text-xs text-slate-400"><span>Reflection <span className="font-normal text-slate-500">(optional)</span></span>
            <textarea rows={3} maxLength={4000} value={draftReflection} onChange={(event) => setDraftReflection(event.target.value)} className="w-full resize-y rounded-lg border border-white/10 bg-slate-950 p-3 text-sm text-white" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-slate-400"><span>How did this leave you feeling afterward? <span className="font-normal text-slate-500">(optional)</span></span>
              <select value={draftOutcome} onChange={(event) => setDraftOutcome(event.target.value as '' | TimelineOutcome)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
                <option value="">Not recorded</option>
                {TIMELINE_OUTCOMES.map((outcome) => <option key={outcome} value={outcome}>{TIMELINE_OUTCOME_LABELS[outcome]}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs text-slate-400"><span>How activated did your body feel? <span className="font-normal text-slate-500">(optional, self-reported)</span></span>
              <select value={draftActivation} onChange={(event) => setDraftActivation(event.target.value as '' | TimelineActivation)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
                <option value="">Not recorded</option>
                {TIMELINE_ACTIVATIONS.map((activation) => <option key={activation} value={activation}>{TIMELINE_ACTIVATION_LABELS[activation]}</option>)}
              </select>
            </label>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500">These are your own observations. BodySignal does not measure or infer your nervous-system state, and this is not a judgment of whether the relationship improved.</p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="min-h-11 rounded-xl bg-cyan-700 px-4 text-xs font-bold text-white focus-visible:ring-2 focus-visible:ring-cyan-300">{editingId ? 'Save changes' : 'Add to timeline'}</button>
            <button type="button" onClick={() => { resetForm(); setShowAdd(false); }} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300">Cancel</button>
          </div>
        </form>
      )}

      {status && <p role="status" className="rounded-xl border border-white/10 p-3 text-xs text-slate-300">{status}</p>}

      {initialized && snapshot.people.length === 0 && !hasAnySourceData && (
        <section className="space-y-3 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-5 sm:p-7">
          <Users className="text-cyan-200" aria-hidden="true" />
          <h2 className="text-lg font-bold text-white">No relationship events recorded yet.</h2>
          <p className="max-w-xl text-sm leading-relaxed text-slate-400">The timeline stays empty until you record something real. You can start with any of these:</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onOpenMessage?.()} className="min-h-11 rounded-xl bg-cyan-800 px-4 text-xs font-bold text-white focus-visible:ring-2 focus-visible:ring-cyan-300">Check a message</button>
            <button type="button" onClick={() => { resetForm(); setShowAdd(true); }} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300">Add an event</button>
            <button type="button" onClick={() => onNavigate('eventReflection')} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300">Reflect on an interaction</button>
            <button type="button" onClick={() => onNavigate('pause')} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300">Start a pause</button>
          </div>
        </section>
      )}

      {hasAnySourceData && snapshot.events.length === 0 && (
        <p className="rounded-2xl border border-dashed border-white/15 p-5 text-sm text-slate-400">No events match these filters. Try clearing the person, source, or date filters.</p>
      )}

      {snapshot.events.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">{snapshot.events.length} {snapshot.events.length === 1 ? 'event' : 'events'} {personId ? `with ${personName(personId)}` : 'across all relationships'}</h2>
          <ol aria-label="Timeline events" className="relative space-y-3 border-l border-white/10 pl-4 sm:pl-6">
            {snapshot.events.map((event) => {
              const expanded = expandedId === event.id;
              return (
                <li key={event.id} className="relative">
                  <span aria-hidden="true" className="absolute -left-[21px] top-4 h-2.5 w-2.5 rounded-full bg-cyan-300/70 sm:-left-[29px]" />
                  <article className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3 sm:p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-200">{sourceIcon(event.sourceType)}{TIMELINE_SOURCE_LABELS[event.sourceType]}</span>
                      <time dateTime={event.occurredAt} className="text-[11px] text-slate-400">{formatDate(event.occurredAt)}</time>
                    </div>
                    <h3 className="break-words text-sm font-semibold text-white">{TIMELINE_EVENT_TYPE_LABELS[event.eventType]}{event.direction ? ` · ${event.direction === 'incoming' ? 'Incoming' : 'Outgoing'}` : ''}</h3>
                    <p className="break-words text-xs text-slate-300">{event.summary ?? event.title}</p>
                    <div className="flex flex-wrap gap-2 text-[10px]">
                      <span className="rounded-full border border-white/10 px-2 py-0.5 text-slate-300">{personId ? personName(event.personId) : personName(event.personId)}</span>
                      {event.outcome && <span className="rounded-full border border-cyan-300/20 px-2 py-0.5 text-cyan-100">Afterward: {TIMELINE_OUTCOME_LABELS[event.outcome]}</span>}
                      {event.activation && <span className="rounded-full border border-violet-300/20 px-2 py-0.5 text-violet-100">Body: {TIMELINE_ACTIVATION_LABELS[event.activation]}</span>}
                    </div>
                    <button type="button" onClick={() => setExpandedId(expanded ? '' : event.id)} aria-expanded={expanded} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-white/10 px-3 text-[11px] text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300"><ChevronDown size={14} className={expanded ? 'rotate-180 transition-transform' : 'transition-transform'} aria-hidden="true" />{expanded ? 'Hide details' : 'Show details'}</button>
                    {expanded && (
                      <div className="space-y-3 rounded-lg border border-white/5 bg-black/30 p-3">
                        <dl className="grid gap-2 text-xs sm:grid-cols-2">
                          <div><dt className="text-slate-500">Observed</dt><dd className="break-words text-slate-200">{event.title}{event.summary ? ` — ${event.summary}` : ''}</dd></div>
                          <div><dt className="text-slate-500">Recorded</dt><dd className="text-slate-200">{formatDate(event.createdAt)}</dd></div>
                        </dl>
                        {event.detail?.originalText && <div><p className="text-[10px] font-mono uppercase text-slate-500">Original text preview</p><p className="mt-1 break-words text-xs text-slate-300">{event.detail.originalText}</p></div>}
                        {event.detail?.savedCues && event.detail.savedCues.length > 0 && <div><p className="text-[10px] font-mono uppercase text-slate-500">Saved communication cues (flagged in saved exchanges)</p><ul className="mt-1 list-disc pl-4 text-xs text-amber-100">{event.detail.savedCues.map((cue) => <li key={cue} className="break-words">{cue}</li>)}</ul></div>}
                        {event.detail?.pauseIntention && <div><p className="text-[10px] font-mono uppercase text-slate-500">Pause intention</p><p className="mt-1 break-words text-xs text-slate-300">{event.detail.pauseIntention}</p></div>}
                        {event.detail?.pauseStatus && <p className="text-[11px] text-slate-400">Pause state: {event.detail.pauseStatus === 'canceled' ? 'canceled (this is recorded, not a failure)' : event.detail.pauseStatus}</p>}
                        {event.detail?.attachmentEventDescription && <div><p className="text-[10px] font-mono uppercase text-slate-500">Your reflection</p><p className="mt-1 break-words text-xs text-slate-300">{event.detail.attachmentEventDescription}</p></div>}
                        {event.detail?.attachmentInterpretedMeaning && <div><p className="text-[10px] font-mono uppercase text-slate-500">Interpretation you recorded (not a fact)</p><p className="mt-1 break-words text-xs text-slate-300">{event.detail.attachmentInterpretedMeaning}</p></div>}
                        {event.detail?.manualReflection && <div><p className="text-[10px] font-mono uppercase text-slate-500">Reflection</p><p className="mt-1 break-words text-xs text-slate-300">{event.detail.manualReflection}</p></div>}
                        {event.notes && event.sourceType === 'manual' && <div><p className="text-[10px] font-mono uppercase text-slate-500">Notes</p><p className="mt-1 break-words text-xs text-slate-300">{event.notes}</p></div>}
                        <div className="flex flex-wrap gap-2">
                          {event.sourceType === 'message-lab' && <button type="button" onClick={() => onOpenMessage?.(event.sourceId, event.personId)} className="min-h-10 rounded-lg border border-cyan-300/20 px-3 text-[11px] text-cyan-100 focus-visible:ring-2 focus-visible:ring-cyan-300">Open Message Lab record</button>}
                          {event.sourceType === 'attachment-event' && <button type="button" onClick={() => onNavigate('eventReflection')} className="min-h-10 rounded-lg border border-violet-300/20 px-3 text-[11px] text-violet-100 focus-visible:ring-2 focus-visible:ring-violet-300">Open Event Reflection</button>}
                          <button type="button" onClick={() => onNavigate('journal')} className="min-h-10 rounded-lg border border-white/10 px-3 text-[11px] text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300">Journal about this</button>
                          {event.sourceType === 'manual' && <button type="button" onClick={() => startEdit(event)} className="min-h-10 rounded-lg border border-white/10 px-3 text-[11px] text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300">Edit event</button>}
                          {event.sourceType === 'manual' && <button type="button" onClick={() => removeManual(event)} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-rose-300/20 px-3 text-[11px] text-rose-100 focus-visible:ring-2 focus-visible:ring-rose-300"><Trash2 size={13} aria-hidden="true" /> Delete event</button>}
                        </div>
                        {event.isDerived && <p className="text-[10px] leading-relaxed text-slate-500">This event comes from {TIMELINE_SOURCE_LABELS[event.sourceType]}. Edit it in that tool so the timeline and the source stay the same.</p>}
                        <PracticeHandoff situation={event.eventType === 'conflict' || event.eventType === 'message' ? 'slow-down' : 'short-reset'} title="Help me settle before I reflect" description="Optional, and only if it helps. This does not mean you are dysregulated. Reflecting is fine either way." onNavigate={onNavigate} limit={2} />
                      </div>
                    )}
                  </article>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {observations.length > 0 && (
        <section aria-label="What keeps showing up" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-4 sm:p-5">
          <h2 className="text-lg font-bold text-white">What keeps showing up?</h2>
          <p className="text-xs leading-relaxed text-slate-500">Descriptions of what you recorded. These are counts of your own records, not a score, a diagnosis, or an explanation of why anything happened.</p>
          <ul className="space-y-2">
            {observations.map((observation) => <li key={observation.id} className="break-words rounded-xl border border-white/10 p-3 text-sm text-slate-200">{observation.text}</li>)}
          </ul>
        </section>
      )}

      <p className="rounded-xl border border-white/10 p-4 text-xs leading-relaxed text-slate-400">Your timeline stays on this device and is never sent to an AI provider automatically. Nothing here is a relationship health score, a compatibility score, or a prediction. One event cannot establish a person’s intent, honesty, diagnosis, or whether a relationship is safe.</p>
    </main>
  );
}
