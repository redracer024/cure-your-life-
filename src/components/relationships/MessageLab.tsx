import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, BookOpenCheck, MessageCircle, ShieldAlert, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { authFetch } from '../../lib/supabaseClient';
import { PersonContextSelector, type PersonContextSelection } from './PersonContextSelector';
import { listPersonContexts } from '../../lib/relationships/personContext';
import type { RelationshipType } from '../../lib/relationships/personContext';
import { getMessageLabRecord } from '../../lib/relationships/messageLabStorage';
import { listMessageLabRecords, saveMessageLabRecord, type MessageLabRecord } from '../../lib/relationships/messageLabStorage';
import { MESSAGE_LAB_CONTRACT_VERSION, MESSAGE_MAX_LENGTH, MESSAGE_CONTEXT_MAX_LENGTH, REWRITE_MODES, validateMessageLabAnalysis, validateMessageLabRequest, type MessageDirection, type MessageLabAnalysis, type RewriteMode } from '../../lib/relationships/messageLabContract';
import { PracticeHandoff } from '../practices/PracticeHandoff';

const REWRITE_LABELS: Record<Exclude<RewriteMode, 'none'>, string> = {
  'keep-voice': 'Keep my voice', softer: 'Softer', 'more-direct': 'More direct', shorter: 'Shorter',
  'boundary-focused': 'Boundary-focused', 'repair-focused': 'Repair-focused', 'vulnerable-clear': 'Vulnerable but clear', 'lower-pressure': 'Lower-pressure',
};

export function MessageLab({ initialDirection = 'outgoing', initialMessage = '', onConsumeInitialMessage, initialRecordId, initialPersonId, initialDraftPersonId, onConsumeInitialRecord }: { initialDirection?: MessageDirection; initialMessage?: string; onConsumeInitialMessage?: () => void; initialRecordId?: string; initialPersonId?: string; initialDraftPersonId?: string; onConsumeInitialRecord?: () => void }) {
  const auth = useAuth();
  const owner = resolveListOwner(auth.authResolved, auth.authUser);
  const [direction, setDirection] = useState<MessageDirection>(initialDirection);
  const [message, setMessage] = useState('');
  const [context, setContext] = useState('');
  const [person, setPerson] = useState<PersonContextSelection>({});
  const handlePersonChange = (selection: PersonContextSelection) => setPerson((current) => current.personId === selection.personId && current.relationshipType === selection.relationshipType ? current : selection);
  const [initialPersonIdApplied, setInitialPersonIdApplied] = useState('');
  const [rewriteMode, setRewriteMode] = useState<RewriteMode>('none');
  const [analysis, setAnalysis] = useState<MessageLabAnalysis | null>(null);
  const [originalForAnalysis, setOriginalForAnalysis] = useState('');
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [history, setHistory] = useState<MessageLabRecord[]>([]);
  const [personFilter, setPersonFilter] = useState('');
  const [directionFilter, setDirectionFilter] = useState<'' | MessageDirection>('');
  const [selectedHistoryId, setSelectedHistoryId] = useState('');
  const [selectedRewrite, setSelectedRewrite] = useState('');
  const [relatedAction, setRelatedAction] = useState<'attachment' | 'journal' | null>(null);

  const reloadHistory = () => {
    if (!owner) { setHistory([]); return; }
    const loaded = listMessageLabRecords(owner, { ...(personFilter ? { personId: personFilter } : {}), ...(directionFilter ? { direction: directionFilter } : {}) });
    setHistory(loaded.status === 'ok' ? loaded.value : []);
  };
  useEffect(() => { reloadHistory(); }, [auth.authResolved, owner, personFilter, directionFilter]);
  const people = useMemo(() => owner ? listPersonContexts(owner).value ?? [] : [], [owner, history]);
  useEffect(() => {
    if (initialMessage) {
      setDirection('outgoing');
      setMessage(initialMessage);
      setAnalysis(null);
      setSelectedHistoryId('');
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
  }, [initialMessage, initialPersonId, initialDraftPersonId, initialRecordId, owner]);

  const analyze = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(''); setNotice(''); setAnalysis(null);
    const checked = validateMessageLabRequest({ direction, message, context, ...(person.personId ? { personId: person.personId } : {}), ...(person.relationshipType ? { relationshipType: person.relationshipType } : {}), ...(direction === 'outgoing' ? { rewriteMode } : {}) });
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
      setOriginalForAnalysis(message);
      setSelectedRewrite('');
      setNotice('Analysis received. Your original message remains unchanged and has not been saved.');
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
    });
    if (saved.status !== 'ok') { setError('Could not save this analysis on this device.'); return; }
    setNotice('Analysis saved on this device.');
    reloadHistory();
  };

  const openRecord = (record: MessageLabRecord) => {
    setPerson({ ...(record.personId ? { personId: record.personId } : {}), ...(record.relationshipType ? { relationshipType: record.relationshipType as RelationshipType } : {}) });
    setSelectedHistoryId(record.id);
    setDirection(record.direction);
    setMessage(record.originalMessage);
    setContext(record.context ?? '');
    setAnalysis(record.analysis);
    setOriginalForAnalysis(record.originalMessage);
    setSelectedRewrite(record.selectedRewrite ?? '');
  };

  return <main className="mx-auto w-full max-w-6xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
    <header className="space-y-3"><p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-300"><MessageCircle size={16}/> Relationship Lab</p><h1 className="text-3xl font-black uppercase tracking-tight text-white sm:text-5xl">Message Lab</h1><p className="max-w-3xl text-sm leading-relaxed text-slate-300">Pause before reacting. Examine the words you wrote or received: what is observable, what may be happening, and what a message alone cannot establish.</p></header>

    <section className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:grid-cols-2">          <button type="button" onClick={() => { setDirection('outgoing'); setAnalysis(null); setSelectedHistoryId(''); }} aria-pressed={direction === 'outgoing'} className={`min-h-14 rounded-xl border px-4 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${direction === 'outgoing' ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300'}`}><ArrowLeftRight className="mr-2 inline" size={16}/>Check an outgoing message</button>
      <button type="button" onClick={() => { setDirection('incoming'); setRewriteMode('none'); setAnalysis(null); setSelectedHistoryId(''); }} aria-pressed={direction === 'incoming'} className={`min-h-14 rounded-xl border px-4 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${direction === 'incoming' ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300'}`}><MessageCircle className="mr-2 inline" size={16}/>Understand an incoming message</button>
    </section>

    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,.72fr)]">
      <form onSubmit={analyze} className="space-y-5 rounded-2xl border border-white/10 bg-black/40 p-4 sm:p-6">
        <label className="block space-y-2"><span className="text-sm font-semibold text-white">{direction === 'outgoing' ? 'What are you thinking of sending?' : 'What did they write?'}</span><textarea required maxLength={MESSAGE_MAX_LENGTH} value={message} onChange={(event) => setMessage(event.target.value)} rows={8} placeholder="Paste or write a message…" className="min-h-44 w-full resize-y break-words rounded-xl border border-white/10 bg-slate-950 p-3 text-sm leading-relaxed text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" /><span className="block text-right text-xs text-slate-500">{message.length}/{MESSAGE_MAX_LENGTH}</span></label>
        <label className="block space-y-2"><span className="text-sm font-semibold text-slate-200">Context <span className="font-normal text-slate-500">(optional)</span></span><textarea maxLength={MESSAGE_CONTEXT_MAX_LENGTH} rows={3} value={context} onChange={(event) => setContext(event.target.value)} placeholder="What happened around this message? Keep it brief; context can change how the words land." className="min-h-24 w-full resize-y break-words rounded-xl border border-white/10 bg-slate-950 p-3 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" /></label>
        <PersonContextSelector onChange={handlePersonChange} initialPersonId={initialPersonId ?? initialDraftPersonId} />
        {direction === 'outgoing' && <label className="block space-y-2"><span className="text-sm font-semibold text-slate-200">Rewrite option <span className="font-normal text-slate-500">(optional; original is preserved)</span></span><select value={rewriteMode} onChange={(event) => setRewriteMode(event.target.value as RewriteMode)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white"><option value="none">Do not rewrite, just analyze</option>{REWRITE_MODES.filter((mode) => mode !== 'none').map((mode) => <option key={mode} value={mode}>{REWRITE_LABELS[mode]}</option>)}</select></label>}
        <p className="rounded-xl border border-amber-300/20 bg-amber-300/[0.04] p-3 text-xs leading-relaxed text-amber-100/80">Your text stays in this form until you select Analyze. Analyze sends the message and optional context to BodySignal servers and its AI provider. Nothing is added to history unless you explicitly save.</p>
        <button type="submit" disabled={working || !message.trim()} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-700 px-4 text-sm font-bold text-white hover:bg-cyan-600 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><Sparkles size={17}/>{working ? 'Analyzing message…' : 'Analyze message'}</button>
        {direction === 'outgoing' && <PracticeHandoff situation="reactive-message" title="Pause before replying" description="Optional. A short practice can slow the moment down before you decide what to send. Your draft stays in this form either way, and nothing is analyzed until you press Analyze." onNavigate={(tab) => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: tab }))} />}
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}{notice && <p role="status" className="text-sm text-emerald-200">{notice}</p>}
      </form>

      <div className="space-y-4">
        {analysis && <><AnalysisView analysis={analysis} direction={direction} onSave={saveAnalysis} onSelectRewrite={setSelectedRewrite} selectedRewrite={selectedRewrite} /><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setRelatedAction('attachment')} className="min-h-11 rounded-xl border border-violet-300/20 px-3 text-xs text-violet-100 focus-visible:ring-2 focus-visible:ring-violet-300">Open Attachment tools</button><button type="button" onClick={() => setRelatedAction('journal')} className="min-h-11 rounded-xl border border-cyan-300/20 px-3 text-xs text-cyan-100 focus-visible:ring-2 focus-visible:ring-cyan-300">Journal what happened</button></div>{relatedAction === 'attachment' && <div className="rounded-xl border border-violet-300/20 p-4"><h3 className="font-semibold text-white">Related Attachment tools</h3><p className="mt-1 text-xs leading-relaxed text-slate-400">Your communication analysis is separate from attachment scoring. The optional existing tools can help you reflect on relationship patterns.</p><button type="button" onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'attachment' }))} className="mt-3 min-h-11 rounded-lg bg-violet-800 px-3 text-xs text-white">Open Attachment Dynamics</button></div>}{relatedAction === 'journal' && <div className="rounded-xl border border-cyan-300/20 p-4"><h3 className="font-semibold text-white">Journal note</h3><p className="mt-1 text-xs leading-relaxed text-slate-400">Message analysis is not copied into your journal. Open your journal and decide what, if anything, you want to write there.</p><button type="button" onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'journal' }))} className="mt-3 min-h-11 rounded-lg bg-cyan-800 px-3 text-xs text-white">Open Somatic Journal</button></div>}</>}
        <section className="space-y-4 rounded-2xl border border-white/10 bg-black/35 p-4 sm:p-5">
          <div><h2 className="text-lg font-bold text-white">Saved analyses</h2><p className="text-xs text-slate-500">Stored only on this device when you choose Save.</p></div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-slate-400"><span>Person</span><select value={personFilter} onChange={(event) => setPersonFilter(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-white"><option value="">All people</option>{people.map((item) => <option key={item.id} value={item.id}>{item.displayName}</option>)}</select></label>
            <label className="space-y-1 text-xs text-slate-400"><span>Direction</span><select value={directionFilter} onChange={(event) => setDirectionFilter(event.target.value as '' | MessageDirection)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-white"><option value="">Incoming and outgoing</option><option value="incoming">Incoming</option><option value="outgoing">Outgoing</option></select></label>
          </div>
          {history.length === 0 ? <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-slate-400">No saved analyses match these filters. Save an analysis when you want to keep it.</p> : <ul className="space-y-2">{history.map((record) => <li key={record.id}><button type="button" onClick={() => openRecord(record)} aria-current={selectedHistoryId === record.id ? 'true' : undefined} className="min-h-12 w-full rounded-xl border border-white/10 p-3 text-left hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><span className="block text-xs font-semibold text-cyan-100">{record.direction === 'outgoing' ? 'Outgoing' : 'Incoming'} · {new Date(record.createdAt).toLocaleDateString()}</span><span className="mt-1 block break-words text-xs text-slate-400">{record.originalMessage.slice(0, 140)}</span></button></li>)}</ul>}
        </section>
      </div>
    </div>
  </main>;
}

function AnalysisView({ analysis, direction, onSave, onSelectRewrite, selectedRewrite }: { analysis: MessageLabAnalysis; direction: MessageDirection; onSave: () => void; onSelectRewrite: (value: string) => void; selectedRewrite: string }) {
  const renderList = (title: string, items: string[]) => items.length ? <section className="space-y-2"><h3 className="text-sm font-bold text-slate-100">{title}</h3><ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-300">{items.map((item, index) => <li key={`${title}-${index}`} className="break-words">{item}</li>)}</ul></section> : null;
  const renderCues = (title: string, items: MessageLabAnalysis['pressureOrConflictCues']) => items.length ? <section className="space-y-2"><h3 className="text-sm font-bold text-slate-100">{title}</h3><ul className="space-y-2">{items.map((cue, index) => <li key={`${cue.id}-${index}`} className="rounded-lg border border-amber-200/10 p-3"><span className="block break-words text-xs font-semibold text-amber-100">{cue.id.replace(/-/g, ' ')}</span><span className="mt-1 block break-words text-xs text-slate-400">“{cue.evidence}” — {cue.note}</span></li>)}</ul></section> : null;
  return <article className="space-y-4 rounded-2xl border border-cyan-300/20 bg-slate-950/80 p-4 sm:p-5" aria-live="polite">
    <header><p className="text-xs font-mono uppercase tracking-widest text-cyan-300">{direction === 'outgoing' ? 'Outgoing message reflection' : 'Incoming message reflection'}</p><h2 className="mt-1 text-lg font-bold text-white">What this message appears to be saying</h2><p className="mt-2 break-words text-sm leading-relaxed text-slate-200">{analysis.summary}</p></header>
    {analysis.safetyContext.present && <aside className="flex gap-3 rounded-xl border border-rose-300/30 bg-rose-950/25 p-3 text-sm leading-relaxed text-rose-100"><ShieldAlert className="mt-0.5 shrink-0" size={18}/><p>{analysis.safetyContext.note}</p></aside>}
    {renderList('Observed communication', analysis.observedCommunication)}{renderList('What is clear or constructive', analysis.clearOrConstructive)}{renderList('What may make communication harder', analysis.communicationChallenges)}{renderList('Possible interpretations (not facts)', analysis.possibleInterpretations)}
    {renderCues('Attachment / activation cues', analysis.attachmentOrActivationCues)}{renderCues('Pressure / conflict cues', analysis.pressureOrConflictCues)}
    {renderList('Ambiguity or contradictions', analysis.ambiguityOrContradictions)}{renderList('What cannot be determined from this message alone', analysis.cannotDetermine)}
    {direction === 'outgoing' && analysis.rewriteOptions.length > 0 && <section className="space-y-2"><h3 className="text-sm font-bold text-white">Optional rewrites · original preserved</h3>{analysis.rewriteOptions.map((rewrite) => <label key={rewrite.mode} className="flex cursor-pointer gap-3 rounded-xl border border-white/10 p-3 text-sm text-slate-200"><input type="radio" name="message-rewrite" checked={selectedRewrite === rewrite.text} onChange={() => onSelectRewrite(rewrite.text)} className="mt-1 accent-cyan-400"/><span className="min-w-0"><strong className="block text-xs text-cyan-100">{REWRITE_LABELS[rewrite.mode]}</strong><span className="mt-1 block break-words leading-relaxed">{rewrite.text}</span></span></label>)}</section>}
    <div className="border-t border-white/10 pt-3"><p className="mb-3 flex items-center gap-2 text-xs text-slate-400"><BookOpenCheck size={15}/>Save is optional and stores the original text plus this analysis locally.</p><button type="button" onClick={onSave} className="min-h-11 rounded-xl bg-indigo-700 px-4 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300">Save analysis</button></div>
  </article>;
}
