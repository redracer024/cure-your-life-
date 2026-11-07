import React, { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, History, MessageCircle, Pause, Plus, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { authFetch } from '../../lib/supabaseClient';
import { PersonContextSelector, type PersonContextSelection } from './PersonContextSelector';
import { listPersonContexts } from '../../lib/relationships/personContext';
import type { RelationshipType } from '../../lib/relationships/personContext';
import { getMessageLabRecord } from '../../lib/relationships/messageLabStorage';
import { clearComposeDraft, listMessageLabRecords, loadComposeDraft, saveComposeDraft, saveMessageLabRecord, type MessageLabRecord } from '../../lib/relationships/messageLabStorage';
import { addThreadMessage, buildThreadTranscript, createThread, deleteThread, getThread, linkThreadAnalysis, listThreads, removeThreadMessage, updateThread, type MessageThread, type ThreadMessageKind } from '../../lib/relationships/messageThreads';
import { validateMessageLabAnalysis, validateMessageLabRequest, type MessageDirection, type MessageLabAnalysis, type RewriteMode } from '../../lib/relationships/messageLabContract';
import { PracticeHandoff } from '../practices/PracticeHandoff';
import { BackToLab } from './BackToLab';
import type { TabType } from '../../hooks/useDictionaryNavigation';

const REWRITE_LABELS: Record<Exclude<RewriteMode, 'none'>, string> = {
  'keep-voice': 'Keep my voice', softer: 'Softer', 'more-direct': 'More direct', shorter: 'Shorter',
  'boundary-focused': 'Boundary-focused', 'repair-focused': 'Repair-focused', 'vulnerable-clear': 'Vulnerable but clear', 'lower-pressure': 'Lower-pressure',
};

export type MessageLabView = 'compose' | 'threads';

export function MessageLab({ initialDirection = 'outgoing', initialMessage = '', onConsumeInitialMessage, initialRecordId, initialPersonId, initialDraftPersonId, onConsumeInitialRecord, initialView, onConsumeInitialView, onNavigate }: {
  initialDirection?: MessageDirection; initialMessage?: string; onConsumeInitialMessage?: () => void;
  initialRecordId?: string; initialPersonId?: string; initialDraftPersonId?: string; onConsumeInitialRecord?: () => void;
  initialView?: MessageLabView; onConsumeInitialView?: () => void; onNavigate?: (tab: TabType) => void;
}) {
  const auth = useAuth();
  const owner = resolveListOwner(auth.authResolved, auth.authUser);
  const [view, setView] = useState<MessageLabView>(initialView ?? 'compose');
  const [direction, setDirection] = useState<MessageDirection>(initialDirection);
  const [message, setMessage] = useState('');
  const [context, setContext] = useState('');
  const [person, setPerson] = useState<PersonContextSelection>({});
  const handlePersonChange = (selection: PersonContextSelection) => setPerson((current) => current.personId === selection.personId && current.relationshipType === selection.relationshipType ? current : selection);
  const [initialPersonIdApplied, setInitialPersonIdApplied] = useState('');
  const [rewriteMode, setRewriteMode] = useState<RewriteMode>('none');
  const [analysis, setAnalysis] = useState<MessageLabAnalysis | null>(null);
  const [originalForAnalysis, setOriginalForAnalysis] = useState('');
  const [sentTranscript, setSentTranscript] = useState('');
  const [sentMessageIds, setSentMessageIds] = useState<string[]>([]);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [history, setHistory] = useState<MessageLabRecord[]>([]);
  const [personFilter, setPersonFilter] = useState('');
  const [directionFilter, setDirectionFilter] = useState<'' | MessageDirection>('');
  const [selectedHistoryId, setSelectedHistoryId] = useState('');
  const [selectedRewrite, setSelectedRewrite] = useState('');
  const [relatedAction, setRelatedAction] = useState<'attachment' | 'journal' | null>(null);
  // Threads: a conversation kept in order; analyses saved alongside the messages they refer to.
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState('');
  const [openThreadId, setOpenThreadId] = useState<string | null>(null);
  const [includedIds, setIncludedIds] = useState<string[]>([]);
  const [renameTitle, setRenameTitle] = useState('');
  const [privateLabel, setPrivateLabel] = useState('');
  const [draftRestored, setDraftRestored] = useState(false);

  const activeThread = useMemo(() => threads.find((t) => t.id === activeThreadId) ?? null, [threads, activeThreadId]);
  const openThread = useMemo(() => threads.find((t) => t.id === openThreadId) ?? null, [threads, openThreadId]);

  const reloadHistory = () => {
    if (!owner) { setHistory([]); return; }
    const loaded = listMessageLabRecords(owner, { ...(personFilter ? { personId: personFilter } : {}), ...(directionFilter ? { direction: directionFilter } : {}) });
    setHistory(loaded.status === 'ok' ? loaded.value : []);
  };
  const reloadThreads = () => {
    if (!owner) { setThreads([]); return; }
    const loaded = listThreads(owner);
    setThreads(loaded.status === 'ok' ? loaded.value : []);
  };
  useEffect(() => { reloadHistory(); reloadThreads(); }, [auth.authResolved, owner, personFilter, directionFilter]);
  const people = useMemo(() => owner ? listPersonContexts(owner).value ?? [] : [], [owner, history, threads]);

  // Restore in-progress compose text: opening a related tool unmounts this
  // screen, and the draft must still be here on return. Never sent anywhere.
  useEffect(() => {
    if (!owner || initialMessage) return;
    const draft = loadComposeDraft(owner);
    if (draft && (draft.message || draft.context)) {
      setDirection(draft.direction); setMessage(draft.message); setContext(draft.context);
      if (draft.rewriteMode) setRewriteMode(draft.rewriteMode as RewriteMode);
      if (draft.personId) { setPerson({ personId: draft.personId }); setPersonFilter(draft.personId); }
      if (draft.threadId) setActiveThreadId(draft.threadId);
      setDraftRestored(true);
    }
    // Restore once per mount; edits after that belong to the user.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner]);
  useEffect(() => {
    if (!owner) return;
    const id = window.setTimeout(() => {
      if (!message && !context) return;
      saveComposeDraft(owner, {
        direction, message, context, rewriteMode,
        ...(person.personId ? { personId: person.personId } : {}),
        ...(activeThreadId ? { threadId: activeThreadId } : {}),
      });
    }, 600);
    return () => window.clearTimeout(id);
  }, [owner, direction, message, context, rewriteMode, person.personId, activeThreadId]);

  useEffect(() => {
    if (initialView) { setView(initialView); setOpenThreadId(null); onConsumeInitialView?.(); }
    if (initialMessage) {
      setDirection('outgoing');
      setMessage(initialMessage);
      setAnalysis(null);
      setSelectedHistoryId('');
      if (owner) clearComposeDraft(owner);
      onConsumeInitialMessage?.();
    }
    const selectedPersonId = initialPersonId ?? initialDraftPersonId;
    if (selectedPersonId && selectedPersonId !== initialPersonIdApplied) {
      const selected = owner ? listPersonContexts(owner).value?.find((item) => item.id === selectedPersonId) : undefined;
      setPerson(selected ? { personId: selected.id, relationshipType: selected.relationshipType } : { personId: selectedPersonId });
      setPersonFilter(selectedPersonId);
      setInitialPersonIdApplied(selectedPersonId);
    }
    if (initialRecordId && !owner) {
      onConsumeInitialRecord?.();
    }
    if (initialRecordId && owner) {
      const found = getMessageLabRecord(owner, initialRecordId);
      if (found.status === 'ok') {
        openRecord(found.value);
        if (found.value.personId) { setPerson({ personId: found.value.personId }); setPersonFilter(found.value.personId); }
      }
      onConsumeInitialRecord?.();
    }
  // Initial route state is consumed once on tab entry.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMessage, initialPersonId, initialDraftPersonId, initialRecordId, initialView, owner]);

  const openRecord = (record: MessageLabRecord) => {
    setPerson({ ...(record.personId ? { personId: record.personId } : {}), ...(record.relationshipType ? { relationshipType: record.relationshipType as RelationshipType } : {}) });
    setSelectedHistoryId(record.id);
    setDirection(record.direction);
    setMessage(record.originalMessage);
    setContext(record.context ?? '');
    setAnalysis(record.analysis);
    setOriginalForAnalysis(record.originalMessage);
    setSentTranscript('');
    setSentMessageIds(record.messageIds ?? []);
    setSelectedRewrite(record.selectedRewrite ?? '');
    if (record.threadId) { setActiveThreadId(record.threadId); setIncludedIds(record.messageIds ?? []); }
    setView('compose');
    setOpenThreadId(null);
  };

  const startNewThread = () => {
    if (!owner) { setError('Threads need local ownership to be resolved before they can be saved on this device.'); return; }
    const title = `Thread · ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    const created = createThread(owner, {
      title,
      ...(person.personId ? { personId: person.personId } : {}),
      ...(person.relationshipType ? { relationshipType: person.relationshipType } : {}),
    });
    if (created.status !== 'ok') { setError('Could not create this thread in this browser.'); return; }
    reloadThreads();
    setActiveThreadId(created.value.id);
    setIncludedIds([]);
    setNotice('Thread saved on this device. Add messages in order; analyzing stays a separate step.');
  };

  const addToThread = (kind: ThreadMessageKind) => {
    if (!owner || !activeThread) return;
    if (!message.trim()) { setError('Write the message first, then add it to the thread.'); return; }
    const added = addThreadMessage(owner, activeThread.id, { kind, text: message.trim() });
    if (added.status !== 'ok') { setError('Could not add this message to the thread in this browser.'); return; }
    reloadThreads();
    setIncludedIds((current) => [...current, added.value.id]);
    setNotice(`${kind === 'incoming' ? 'Incoming message' : kind === 'outgoing' ? 'Outgoing message' : 'Unsent draft'} added to the thread. Your compose text is untouched.`);
  };

  const setPreset = (preset: 'none' | 'last3' | 'all') => {
    if (!activeThread) { setIncludedIds([]); return; }
    if (preset === 'none') setIncludedIds([]);
    else if (preset === 'all') setIncludedIds(activeThread.messages.map((m) => m.id));
    else setIncludedIds(activeThread.messages.slice(-3).map((m) => m.id));
  };

  const removeMessage = (messageId: string) => {
    if (!owner || !activeThread) return;
    const updated = removeThreadMessage(owner, activeThread.id, messageId);
    if (updated.status !== 'ok') { setError('Could not remove that message.'); return; }
    reloadThreads();
    setIncludedIds((current) => current.filter((id) => id !== messageId));
  };

  const analyze = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(''); setNotice(''); setAnalysis(null);
    const included = activeThread ? activeThread.messages.filter((m) => includedIds.includes(m.id)) : [];
    const payloadMessage = activeThread && included.length > 0
      ? buildThreadTranscript(included, { kind: direction === 'incoming' ? 'incoming' : 'outgoing', text: message })
      : message;
    const checked = validateMessageLabRequest({ direction, message: payloadMessage, context, ...(person.personId ? { personId: person.personId } : {}), ...(person.relationshipType ? { relationshipType: person.relationshipType } : {}), ...(direction === 'outgoing' ? { rewriteMode } : {}) });
    if (checked.ok === false) { setError(checked.error); return; }
    setWorking(true);
    try {
      const response = await authFetch('/api/message-lab', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(checked.value),
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error((payload as { error?: string } | null)?.error ?? 'Message analysis is unavailable. Your text has not been saved.');
      const validated = validateMessageLabAnalysis(payload, direction);
      if (validated.ok === false) throw new Error('The analysis could not be validated and was discarded.');
      setAnalysis(validated.value);
      setOriginalForAnalysis(payloadMessage);
      setSentTranscript(activeThread && included.length > 0 ? payloadMessage : '');
      setSentMessageIds(included.map((m) => m.id));
      setSelectedRewrite('');
      setNotice(activeThread && included.length > 0 ? 'Analysis received. The thread transcript above is what was sent; nothing has been saved.' : 'Analysis received. Your original message remains unchanged and has not been saved.');
      setRelatedAction(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Message analysis is unavailable. Your text remains only in this form.');
    } finally { setWorking(false); }
  };

  const saveAnalysis = () => {
    if (!owner || !analysis || !originalForAnalysis) return;
    const saved = saveMessageLabRecord(owner, {
      ...(person.personId ? { personId: person.personId } : {}),
      ...(person.relationshipType ? { relationshipType: person.relationshipType } : {}),
      direction, originalMessage: originalForAnalysis, ...(context.trim() ? { context: context.trim() } : {}), analysis,
      ...(selectedRewrite ? { selectedRewrite } : {}),
      ...(activeThreadId ? { threadId: activeThreadId } : {}),
      ...(sentMessageIds.length > 0 ? { messageIds: sentMessageIds } : {}),
    });
    if (saved.status !== 'ok') { setError('Could not save this analysis on this device.'); return; }
    if (owner && activeThreadId && sentMessageIds.length > 0) {
      linkThreadAnalysis(owner, activeThreadId, { recordId: saved.value.id, messageIds: sentMessageIds, direction });
      reloadThreads();
    }
    setNotice('Analysis saved on this device, alongside the messages it refers to.');
    reloadHistory();
  };

  const goPause = () => {
    window.dispatchEvent(new CustomEvent('bodysignal:pause-start', { detail: { purpose: 'cool-down' } }));
  };

  const openThreadDetail = (thread: MessageThread) => {
    setOpenThreadId(thread.id);
    setRenameTitle(thread.title);
    setPrivateLabel(thread.privateLabel ?? '');
    setView('threads');
  };

  const saveThreadMeta = () => {
    if (!owner || !openThread) return;
    const updated = updateThread(owner, openThread.id, {
      ...(renameTitle.trim() ? { title: renameTitle.trim() } : {}),
      privateLabel: privateLabel.trim(),
    });
    if (updated.status !== 'ok') { setError('Could not rename this thread.'); return; }
    reloadThreads();
    setNotice('Thread updated on this device.');
  };

  const removeThread = (id: string) => {
    if (!owner) return;
    if (deleteThread(owner, id).status !== 'ok') { setError('Could not delete this thread.'); return; }
    if (activeThreadId === id) { setActiveThreadId(''); setIncludedIds([]); }
    setOpenThreadId(null);
    reloadThreads();
    setNotice('Thread deleted from this device. Saved single analyses are untouched.');
  };

  const useInCompose = (thread: MessageThread) => {
    setActiveThreadId(thread.id);
    setIncludedIds(thread.messages.slice(-3).map((m) => m.id));
    if (thread.personId) { setPerson({ personId: thread.personId, ...(thread.relationshipType ? { relationshipType: thread.relationshipType } : {}) }); setPersonFilter(thread.personId); }
    setView('compose');
    setOpenThreadId(null);
    setNotice(`Thread “${thread.title}” attached. Choose which messages to include before analyzing.`);
  };

  const threadRecords = (thread: MessageThread) => {
    if (!owner) return [] as MessageLabRecord[];
    const out: MessageLabRecord[] = [];
    for (const ref of thread.analyses) {
      const found = getMessageLabRecord(owner, ref.recordId);
      if (found.status === 'ok') out.push(found.value);
    }
    return out;
  };
  const standaloneRecords = history.filter((r) => !r.threadId);

  return <main className="mx-auto w-full max-w-6xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
    <div>{onNavigate && <BackToLab onNavigate={onNavigate} />}</div>
    <header className="space-y-3"><p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-300"><MessageCircle size={16} /> Relationship Lab</p><h1 className="text-3xl font-black uppercase tracking-tight text-white sm:text-5xl">Message Lab</h1><p className="max-w-3xl text-sm leading-relaxed text-slate-300">Pause before reacting. Examine the words you wrote or received: what is observable, what may be happening, and what a message alone cannot establish.</p></header>

    <section aria-label="Conversation workspace actions" className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:grid-cols-3">
      <button type="button" onClick={() => { setView('compose'); setDirection('incoming'); setRewriteMode('none'); setAnalysis(null); setSelectedHistoryId(''); setOpenThreadId(null); }} aria-pressed={view === 'compose' && direction === 'incoming'} className={`min-h-14 rounded-xl border px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${view === 'compose' && direction === 'incoming' ? 'border-cyan-300/50 bg-cyan-300/10' : 'border-white/10'}`}><strong className="block text-sm font-semibold text-cyan-100">Analyze a message</strong><span className="mt-1 block text-xs leading-relaxed text-slate-400">Understand something they wrote, with thread context if you want it.</span></button>
      <button type="button" onClick={() => { setView('compose'); setDirection('outgoing'); setAnalysis(null); setSelectedHistoryId(''); setOpenThreadId(null); }} aria-pressed={view === 'compose' && direction === 'outgoing'} className={`min-h-14 rounded-xl border px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${view === 'compose' && direction === 'outgoing' ? 'border-cyan-300/50 bg-cyan-300/10' : 'border-white/10'}`}><strong className="block text-sm font-semibold text-cyan-100">Check a reply</strong><span className="mt-1 block text-xs leading-relaxed text-slate-400">Review what you are thinking of sending before you send it.</span></button>
      <button type="button" onClick={() => { setView('threads'); setOpenThreadId(null); }} aria-pressed={view === 'threads'} className={`min-h-14 rounded-xl border px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${view === 'threads' ? 'border-cyan-300/50 bg-cyan-300/10' : 'border-white/10'}`}><strong className="block text-sm font-semibold text-cyan-100">Saved threads</strong><span className="mt-1 block text-xs leading-relaxed text-slate-400">Reopen a conversation, rename it, or delete it. Counts show messages and analyses.</span></button>
    </section>

    {view === 'threads' ? (
      <div className="space-y-4">
        {openThread ? (
          <section className="space-y-4 rounded-2xl border border-white/10 bg-black/35 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setOpenThreadId(null)} className="min-h-10 rounded-xl border border-white/10 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">All threads</button>
              <h2 className="text-lg font-bold text-white">{openThread.privateLabel ? `${openThread.title} · ${openThread.privateLabel}` : openThread.title}</h2>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="block space-y-1 text-xs text-slate-400"><span>Rename thread</span><input value={renameTitle} onChange={(e) => setRenameTitle(e.target.value)} maxLength={120} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white" /></label>
              <label className="block space-y-1 text-xs text-slate-400"><span>Optional private label for the person <span className="text-slate-500">(only on this device)</span></span><input value={privateLabel} onChange={(e) => setPrivateLabel(e.target.value)} maxLength={80} placeholder="e.g. Sam — roommate" className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white placeholder:text-slate-500" /></label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={saveThreadMeta} className="min-h-10 rounded-xl border border-white/10 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Save name and label</button>
              <button type="button" onClick={() => useInCompose(openThread)} className="min-h-10 rounded-xl bg-cyan-800 px-3 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Continue in compose</button>
              <button type="button" onClick={() => removeThread(openThread.id)} className="min-h-10 rounded-xl border border-rose-300/20 px-3 text-xs text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300">Delete thread</button>
            </div>
            {openThread.messages.length === 0 && threadRecords(openThread).length === 0 && <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-slate-400">No messages yet. Continue in compose and add incoming messages, outgoing messages, or unsent drafts in order.</p>}
            <ol className="space-y-2">
              {openThread.messages.map((m) => {
                const linked = openThread.analyses.filter((a) => a.messageIds.includes(m.id));
                return (
                  <li key={m.id} className="rounded-xl border border-white/10 p-3">
                    <p className="text-[11px] font-mono uppercase tracking-widest text-slate-500">{m.kind === 'incoming' ? 'They wrote' : m.kind === 'outgoing' ? 'You sent or planned' : 'Unsent draft'} · {new Date(m.createdAt).toLocaleString()}</p>
                    <p className="mt-1 break-words text-sm leading-relaxed text-slate-200">{m.text}</p>
                    {linked.map((ref) => {
                      const rec = history.find((r) => r.id === ref.recordId);
                      return rec ? <button key={ref.recordId} type="button" onClick={() => openRecord(rec)} className="mt-2 min-h-10 rounded-lg border border-cyan-300/20 px-3 text-xs text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">View saved analysis of this message</button> : null;
                    })}
                  </li>
                );
              })}
            </ol>
          </section>
        ) : (
          <section className="space-y-3 rounded-2xl border border-white/10 bg-black/35 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h2 className="text-lg font-bold text-white">Saved threads</h2><p className="text-xs text-slate-500">Stored only on this device. Each thread keeps its messages and the analyses saved alongside them.</p></div>
              <button type="button" onClick={startNewThread} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><Plus size={15} /> New thread</button>
            </div>
            {threads.length === 0 && <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-slate-400">No threads yet. A thread lets you keep an exchange in order and come back to it later.</p>}
            <ul className="space-y-2">
              {threads.map((thread) => (
                <li key={thread.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 p-3">
                  <button type="button" onClick={() => openThreadDetail(thread)} className="min-w-0 flex-1 rounded-lg p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                    <span className="block truncate text-sm font-semibold text-white">{thread.privateLabel ? `${thread.title} · ${thread.privateLabel}` : thread.title}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{thread.messages.length} message{thread.messages.length === 1 ? '' : 's'} · {thread.analyses.length} saved {thread.analyses.length === 1 ? 'analysis' : 'analyses'} · {new Date(thread.updatedAt).toLocaleDateString()}</span>
                  </button>
                  <button type="button" onClick={() => useInCompose(thread)} className="min-h-10 shrink-0 rounded-lg border border-cyan-300/20 px-3 text-xs text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Continue</button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="space-y-4 rounded-2xl border border-white/10 bg-black/35 p-4 sm:p-5">
          <div><h2 className="text-lg font-bold text-white">Earlier saved analyses</h2><p className="text-xs text-slate-500">Single analyses saved before threads. They stay readable here.</p></div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-slate-400"><span>Person</span><select value={personFilter} onChange={(event) => setPersonFilter(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-white"><option value="">All people</option>{people.map((item) => <option key={item.id} value={item.id}>{item.displayName}</option>)}</select></label>
            <label className="space-y-1 text-xs text-slate-400"><span>Direction</span><select value={directionFilter} onChange={(event) => setDirectionFilter(event.target.value as '' | MessageDirection)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-white"><option value="">Incoming and outgoing</option><option value="incoming">Incoming</option><option value="outgoing">Outgoing</option></select></label>
          </div>
          {standaloneRecords.length === 0 ? <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-slate-400">Nothing here. Save an analysis when you want to keep it.</p> : <ul className="space-y-2">{standaloneRecords.map((record) => <li key={record.id}><button type="button" onClick={() => openRecord(record)} className="min-h-12 w-full rounded-xl border border-white/10 p-3 text-left hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><span className="block text-xs font-semibold text-cyan-100">{record.direction === 'outgoing' ? 'Outgoing' : 'Incoming'} · {new Date(record.createdAt).toLocaleDateString()}</span><span className="mt-1 block break-words text-xs text-slate-400">{record.originalMessage.slice(0, 140)}</span></button></li>)}</ul>}
        </section>
      </div>
    ) : (
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,.72fr)]">
        <form onSubmit={analyze} className="space-y-5 rounded-2xl border border-white/10 bg-black/40 p-4 sm:p-6">
          <section aria-label="Active thread" className="rounded-xl border border-white/10 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-200">{activeThread ? <>Thread: <strong className="text-white">{activeThread.privateLabel ? `${activeThread.title} · ${activeThread.privateLabel}` : activeThread.title}</strong> ({activeThread.messages.length})</> : 'Single message — no thread attached.'}</p>
              <div className="flex flex-wrap gap-2">
                {activeThreadId ? <button type="button" onClick={() => { setActiveThreadId(''); setIncludedIds([]); }} className="min-h-9 rounded-lg border border-white/10 px-2 text-xs text-slate-300">Detach</button> : null}
                <button type="button" onClick={startNewThread} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-white/10 px-2 text-xs text-slate-200"><Plus size={13} /> New thread</button>
                <button type="button" onClick={() => setView('threads')} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-white/10 px-2 text-xs text-slate-200"><History size={13} /> Open threads</button>
              </div>
            </div>
            {activeThread && activeThread.messages.length > 0 && (
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span>Include earlier context:</span>
                  <button type="button" onClick={() => setPreset('none')} className="min-h-8 rounded-lg border border-white/10 px-2">Just this message</button>
                  <button type="button" onClick={() => setPreset('last3')} className="min-h-8 rounded-lg border border-white/10 px-2">Last 3</button>
                  <button type="button" onClick={() => setPreset('all')} className="min-h-8 rounded-lg border border-white/10 px-2">All</button>
                </div>
                <ul className="max-h-56 space-y-1.5 overflow-y-auto">
                  {activeThread.messages.map((m) => (
                    <li key={m.id}>
                      <label className="flex cursor-pointer gap-2 rounded-lg border border-white/10 p-2 text-xs text-slate-300">
                        <input type="checkbox" checked={includedIds.includes(m.id)} onChange={() => setIncludedIds((current) => current.includes(m.id) ? current.filter((id) => id !== m.id) : [...current, m.id])} className="mt-0.5 accent-cyan-400" />
                        <span className="min-w-0"><strong className="text-slate-400">{m.kind === 'incoming' ? 'They wrote' : m.kind === 'outgoing' ? 'Outgoing' : 'Draft'} · {new Date(m.createdAt).toLocaleDateString()}</strong><span className="mt-0.5 block break-words">{m.text.slice(0, 160)}{m.text.length > 160 ? '…' : ''}</span></span>
                      </label>
                    </li>
                  ))}
                </ul>
                {includedIds.length > 0 && <p className="rounded-lg border border-cyan-300/20 bg-cyan-300/[0.04] p-2 text-xs leading-relaxed text-cyan-100/90">What will be sent for analysis: the {includedIds.length} selected message{includedIds.length === 1 ? '' : 's'} above plus the text below, in order. Saving and analyzing stay separate — nothing here is stored until you save.</p>}
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => addToThread('incoming')} className="min-h-9 rounded-lg border border-white/10 px-2 text-xs text-slate-200">Add below as incoming</button>
                  <button type="button" onClick={() => addToThread('outgoing')} className="min-h-9 rounded-lg border border-white/10 px-2 text-xs text-slate-200">Add below as outgoing</button>
                  <button type="button" onClick={() => addToThread('draft')} className="min-h-9 rounded-lg border border-white/10 px-2 text-xs text-slate-200">Add below as unsent draft</button>
                </div>
              </div>
            )}
            {activeThread && activeThread.messages.length === 0 && (
              <p className="mt-2 text-xs leading-relaxed text-slate-500">Write below, then add it as incoming, outgoing, or an unsent draft to keep this exchange in order. Analyzing stays a separate step.</p>
            )}
          </section>
          <label className="block space-y-2"><span className="text-sm font-semibold text-white">{direction === 'outgoing' ? 'What are you thinking of sending?' : 'What did they write?'}</span><textarea required maxLength={6000} value={message} onChange={(event) => setMessage(event.target.value)} rows={8} placeholder="Paste or write a message…" className="min-h-44 w-full resize-y break-words rounded-xl border border-white/10 bg-slate-950 p-3 text-sm leading-relaxed text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" /><span className="block text-right text-xs text-slate-500">{message.length}/6000</span></label>
          {draftRestored && <p role="status" className="rounded-xl border border-white/10 p-3 text-xs text-slate-400">Your in-progress text was restored — it survived the trip to the other tool and back, and it was never sent anywhere.</p>}
          <label className="block space-y-2"><span className="text-sm font-semibold text-slate-200">Context <span className="font-normal text-slate-500">(optional)</span></span><textarea maxLength={1200} rows={3} value={context} onChange={(event) => setContext(event.target.value)} placeholder="What happened around this message? Keep it brief; context can change how the words land." className="min-h-24 w-full resize-y break-words rounded-xl border border-white/10 bg-slate-950 p-3 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" /></label>
          <PersonContextSelector onChange={handlePersonChange} initialPersonId={initialPersonId ?? initialDraftPersonId} />
          {direction === 'outgoing' && <label className="block space-y-2"><span className="text-sm font-semibold text-slate-200">Rewrite option <span className="font-normal text-slate-500">(optional; original is preserved)</span></span><select value={rewriteMode} onChange={(event) => setRewriteMode(event.target.value as RewriteMode)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white"><option value="none">Do not rewrite, just analyze</option>{(['keep-voice', 'softer', 'more-direct', 'shorter', 'boundary-focused', 'repair-focused', 'vulnerable-clear', 'lower-pressure'] as const).map((mode) => <option key={mode} value={mode}>{REWRITE_LABELS[mode]}</option>)}</select></label>}
          <p className="rounded-xl border border-amber-300/20 bg-amber-300/[0.04] p-3 text-xs leading-relaxed text-amber-100/80">Your text stays in this form until you select Analyze. Analyze sends the message{activeThread && includedIds.length > 0 ? ', plus the selected thread messages shown above,' : ''} and optional context to BodySignal servers and its AI provider. Nothing is added to history unless you explicitly save.</p>
          <button type="submit" disabled={working || !message.trim()} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-700 px-4 text-sm font-bold text-white hover:bg-cyan-600 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><Sparkles size={17} />{working ? 'Analyzing message…' : 'Analyze message'}</button>
          <div className="flex flex-wrap gap-2">
            {direction === 'outgoing' && <button type="button" onClick={goPause} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><Pause size={15} /> I need to stop before I reply</button>}
            {direction === 'outgoing' && <PracticeHandoff situation="reactive-message" title="Pause before replying" description="Optional. A short practice can slow the moment down before you decide what to send. Your draft stays in this form either way, and nothing is analyzed until you press Analyze." onNavigate={(tab) => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: tab }))} />}
          </div>
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}{notice && <p role="status" className="text-sm text-emerald-200">{notice}</p>}
        </form>

        <div className="space-y-4">
          {analysis && <><AnalysisView analysis={analysis} direction={direction} onSave={saveAnalysis} onSelectRewrite={setSelectedRewrite} selectedRewrite={selectedRewrite} sentTranscript={sentTranscript} /><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setRelatedAction('attachment')} className="min-h-11 rounded-xl border border-violet-300/20 px-3 text-xs text-violet-100 focus-visible:ring-2 focus-visible:ring-violet-300">Open Attachment tools</button><button type="button" onClick={() => setRelatedAction('journal')} className="min-h-11 rounded-xl border border-cyan-300/20 px-3 text-xs text-cyan-100 focus-visible:ring-2 focus-visible:ring-cyan-300">Journal what happened</button></div>{relatedAction === 'attachment' && <div className="rounded-xl border border-violet-300/20 p-4"><h3 className="font-semibold text-white">Related Attachment tools</h3><p className="mt-1 text-xs leading-relaxed text-slate-400">Your communication analysis is separate from attachment scoring. The optional existing tools can help you reflect on relationship patterns.</p><button type="button" onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'attachment' }))} className="mt-3 min-h-11 rounded-lg bg-violet-800 px-3 text-xs text-white">Open Attachment Dynamics</button></div>}{relatedAction === 'journal' && <div className="rounded-xl border border-cyan-300/20 p-4"><h3 className="font-semibold text-white">Journal note</h3><p className="mt-1 text-xs leading-relaxed text-slate-400">Message analysis is not copied into your journal. Open your journal and decide what, if anything, you want to write there.</p><button type="button" onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'journal' }))} className="mt-3 min-h-11 rounded-lg bg-cyan-800 px-3 text-xs text-white">Open Somatic Journal</button></div>}</>}
        </div>
      </div>
    )}
  </main>;
}

function AnalysisView({ analysis, direction, onSave, onSelectRewrite, selectedRewrite, sentTranscript }: { analysis: MessageLabAnalysis; direction: MessageDirection; onSave: () => void; onSelectRewrite: (value: string) => void; selectedRewrite: string; sentTranscript: string }) {
  const renderList = (title: string, items: string[]) => items.length ? <section className="space-y-2"><h3 className="text-sm font-bold text-slate-100">{title}</h3><ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-300">{items.map((item, index) => <li key={`${title}-${index}`} className="break-words">{item}</li>)}</ul></section> : null;
  const renderCues = (title: string, items: MessageLabAnalysis['pressureOrConflictCues']) => items.length ? <section className="space-y-2"><h3 className="text-sm font-bold text-slate-100">{title}</h3><ul className="space-y-2">{items.map((cue, index) => <li key={`${cue.id}-${index}`} className="rounded-lg border border-amber-200/10 p-3"><span className="block break-words text-xs font-semibold text-amber-100">{cue.id.replace(/-/g, ' ')}</span><span className="mt-1 block break-words text-xs text-slate-400">“{cue.evidence}” — {cue.note}</span></li>)}</ul></section> : null;
  return <article className="space-y-4 rounded-2xl border border-cyan-300/20 bg-slate-950/80 p-4 sm:p-5" aria-live="polite">
    <header><p className="text-xs font-mono uppercase tracking-widest text-cyan-300">{direction === 'outgoing' ? 'Outgoing message reflection' : 'Incoming message reflection'}</p><h2 className="mt-1 text-lg font-bold text-white">What this message appears to be saying</h2><p className="mt-2 break-words text-sm leading-relaxed text-slate-200">{analysis.summary}</p></header>
    {sentTranscript && <section className="space-y-2"><h3 className="text-sm font-bold text-slate-100">What was sent, in order</h3><p className="break-words whitespace-pre-wrap rounded-xl border border-white/10 p-3 text-xs leading-relaxed text-slate-300">{sentTranscript}</p></section>}
    {analysis.safetyContext.present && <aside className="flex gap-3 rounded-xl border border-rose-300/30 bg-rose-950/25 p-3 text-sm leading-relaxed text-rose-100"><p>{analysis.safetyContext.note}</p></aside>}
    {renderList('Observed communication', analysis.observedCommunication)}{renderList('What is clear or constructive', analysis.clearOrConstructive)}{renderList('What may make communication harder', analysis.communicationChallenges)}{renderList('Possible interpretations (not facts)', analysis.possibleInterpretations)}
    {renderCues('Attachment / activation cues', analysis.attachmentOrActivationCues)}{renderCues('Pressure / conflict cues', analysis.pressureOrConflictCues)}
    {renderList('Ambiguity or contradictions', analysis.ambiguityOrContradictions)}{renderList('What cannot be determined from this message alone', analysis.cannotDetermine)}
    {direction === 'outgoing' && analysis.rewriteOptions.length > 0 && <section className="space-y-2"><h3 className="text-sm font-bold text-white">Optional rewrites · original preserved</h3>{analysis.rewriteOptions.map((rewrite) => <label key={rewrite.mode} className="flex cursor-pointer gap-3 rounded-xl border border-white/10 p-3 text-sm text-slate-200"><input type="radio" name="message-rewrite" checked={selectedRewrite === rewrite.text} onChange={() => onSelectRewrite(rewrite.text)} className="mt-1 accent-cyan-400" /><span className="min-w-0"><strong className="block text-xs text-cyan-100">{REWRITE_LABELS[rewrite.mode]}</strong><span className="mt-1 block break-words leading-relaxed">{rewrite.text}</span></span></label>)}</section>}
    <div className="border-t border-white/10 pt-3"><p className="mb-3 flex items-center gap-2 text-xs text-slate-400"><BookOpenCheck size={15} />Save is optional and stores the original text plus this analysis locally.</p><button type="button" onClick={onSave} className="min-h-11 rounded-xl bg-indigo-700 px-4 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300">Save analysis</button></div>
  </article>;
}
