import React, { useEffect, useState } from 'react';
import { ArrowRight, Wind } from 'lucide-react';
import SomaticBreathingRegulator from '../breathing/SomaticBreathingRegulator';
import type { TabType } from '../../hooks/useDictionaryNavigation';

type NeedId = 'regret-send' | 'stop-argument' | 'checking-phone' | 'angry-leave' | 'shutdown' | 'figure-out' | 'repair' | 'unsafe' | 'unsure';
interface Need { id: NeedId; label: string; common: boolean }

const NEEDS: Need[] = [
  { id: 'regret-send', label: 'I’m about to send something I’ll regret', common: true },
  { id: 'stop-argument', label: 'I need to stop this argument for now', common: true },
  { id: 'checking-phone', label: 'I can’t stop checking my phone', common: true },
  { id: 'angry-leave', label: 'I’m angry and need to get away from the conversation', common: true },
  { id: 'shutdown', label: 'I feel shut down or numb', common: false },
  { id: 'figure-out', label: 'I need to figure out what actually happened', common: false },
  { id: 'repair', label: 'I’m ready to go back and repair it', common: false },
  { id: 'unsafe', label: 'I feel unsafe', common: false },
  { id: 'unsure', label: 'I don’t know what I need', common: false },
];

const EXIT_SCRIPT = 'I need to stop here before we both say things we don’t mean. I’m pausing this conversation. I’ll come back to it later.';
const REPAIR_STARTER = 'I want to repair what happened earlier. My part in it was [name one specific thing you did, in your own words]. I’m sorry for that part. I’d like to hear how it landed for you when you’re ready — no pressure to reply right away.';

export function RegulationHub({ onNavigate }: { onNavigate: (tab: TabType) => void }) {
  const [need, setNeed] = useState<NeedId | ''>('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [phoneMinutes, setPhoneMinutes] = useState(20);
  const [phoneLeft, setPhoneLeft] = useState<number | null>(null);
  const [reflectFacts, setReflectFacts] = useState('');
  const [reflectStories, setReflectStories] = useState('');
  const [repairText, setRepairText] = useState(REPAIR_STARTER);

  useEffect(() => {
    if (phoneLeft === null || phoneLeft <= 0) return;
    const id = window.setTimeout(() => setPhoneLeft((v) => (v === null ? v : v - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [phoneLeft]);

  const selected = NEEDS.find((n) => n.id === need) ?? null;
  const common = NEEDS.filter((n) => n.common);
  const rest = NEEDS.filter((n) => !n.common);

  return <main className="mx-auto w-full max-w-5xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
    <header className="space-y-3">
      <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-300"><Wind size={16} /> Regulation tools</p>
      <h1 className="text-3xl font-black uppercase text-white sm:text-5xl">What would help right now?</h1>
      <p className="max-w-3xl text-sm leading-relaxed text-slate-300">Choose what fits. Each answer opens something different — a draft space, a pause plan, a short exercise, or a way to figure out what to say. Nothing here measures you, and you can stop at any time.</p>
    </header>

    <section aria-label="Common needs" className="grid gap-2 sm:grid-cols-2">
      {common.map((item) => <button key={item.id} type="button" aria-pressed={need === item.id} onClick={() => setNeed(item.id)} className={`min-h-12 rounded-xl border px-3 py-3 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${need === item.id ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 bg-white/[0.025] text-slate-200'}`}>{item.label}</button>)}
    </section>
    <div>
      <button type="button" onClick={() => setMoreOpen((v) => !v)} aria-expanded={moreOpen} className="min-h-10 rounded-xl border border-white/10 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{moreOpen ? 'Hide more options' : 'More options'}</button>
      {moreOpen && <div className="mt-2 grid gap-2 sm:grid-cols-2">{rest.map((item) => <button key={item.id} type="button" aria-pressed={need === item.id} onClick={() => setNeed(item.id)} className={`min-h-12 rounded-xl border px-3 py-3 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${need === item.id ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 bg-white/[0.025] text-slate-200'}`}>{item.label}</button>)}</div>}
    </div>

    {selected && <section aria-live="polite" className="space-y-3 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.04] p-4 sm:p-5">
      <h2 className="text-lg font-bold text-white">{selected.label}</h2>
      {need === 'regret-send' && <><p className="text-sm leading-relaxed text-slate-300">Put the message down for a moment. You can keep it unsent, or check the wording before anything is sent — analyzing and saving stay separate steps.</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => onNavigate('speakToVoid')} className="min-h-11 rounded-xl border border-white/10 px-4 text-sm text-white">Save an unsent draft</button><button type="button" onClick={() => onNavigate('messageLab')} className="min-h-11 rounded-xl bg-cyan-800 px-4 text-sm font-bold text-white">Check the reply in Message Lab <ArrowRight size={15} className="ml-1 inline" /></button></div></>}
      {need === 'stop-argument' && <><p className="text-sm leading-relaxed text-slate-300">A short exit script you can copy or edit. Pausing is legitimate on its own.</p><p className="break-words rounded-xl border border-white/10 bg-slate-950 p-3 text-sm leading-relaxed text-slate-200">{EXIT_SCRIPT}</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => onNavigate('pause')} className="min-h-11 rounded-xl bg-violet-800 px-4 text-sm font-bold text-white">Plan a pause</button><button type="button" onClick={() => onNavigate('safeScripts')} className="min-h-11 rounded-xl border border-white/10 px-4 text-sm text-white">Open Safe Scripts</button></div></>}
      {need === 'checking-phone' && <><p className="text-sm leading-relaxed text-slate-300">Put the phone face-down for a set stretch. Decide now when you will check again, so the pause has an end.</p><div className="flex flex-wrap items-center gap-2"><span className="text-xs text-slate-400">Phone down for</span>{[10, 20, 30].map((m) => <button key={m} type="button" aria-pressed={phoneMinutes === m && phoneLeft === null} onClick={() => { setPhoneMinutes(m); setPhoneLeft(null); }} className={`min-h-10 rounded-lg border px-3 text-xs ${phoneMinutes === m && phoneLeft === null ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-200'}`}>{m} min</button>)}<button type="button" onClick={() => setPhoneLeft(phoneMinutes * 60)} className="min-h-10 rounded-lg bg-cyan-800 px-3 text-xs font-bold text-white">Start phone-down timer</button>{phoneLeft !== null && phoneLeft > 0 && <button type="button" onClick={() => setPhoneLeft(null)} className="min-h-10 rounded-lg border border-white/10 px-3 text-xs text-slate-300">Stop timer</button>}</div>{phoneLeft !== null && (phoneLeft > 0 ? <p role="timer" className="text-sm font-semibold text-cyan-100">{Math.floor(phoneLeft / 60)}:{String(phoneLeft % 60).padStart(2, '0')} left — check again after this, or extend it if you want more space.</p> : <p role="status" className="text-sm text-emerald-200">Time is up. Check once if you need to, then decide whether to reply, wait, or make a pause plan.</p>)}<div><button type="button" onClick={() => onNavigate('pause')} className="min-h-11 rounded-xl border border-white/10 px-4 text-sm text-white">Plan what happens after I check</button></div></>}
      {need === 'angry-leave' && <><p className="text-sm leading-relaxed text-slate-300">Create distance first. Step away from the conversation, then give the anger somewhere physical to go for a minute or two.</p><ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-300"><li>Step outside or into another room if you can.</li><li>Walk briskly, shake out your hands, or stretch your shoulders — about two minutes, only what feels okay.</li><li>Come back to words later, not while you are flooded.</li></ul><div className="flex flex-wrap gap-2"><button type="button" onClick={() => onNavigate('pause')} className="min-h-11 rounded-xl bg-violet-800 px-4 text-sm font-bold text-white">Make a step-away pause</button></div></>}
      {need === 'shutdown' && <><p className="text-sm leading-relaxed text-slate-300">Low-effort grounding. No breathing exercise required — just notice what is already there. Skip anything uncomfortable.</p><ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-300"><li>Notice temperature: warmth or coolness on your hands or face.</li><li>Notice texture: the surface under you, fabric, or something you can hold.</li><li>Notice support: the chair, floor, or wall holding your weight.</li></ul><p className="text-xs text-slate-500">Stay as long as you like. Words can wait until you feel a little more here.</p></>}
      {need === 'figure-out' && <><p className="text-sm leading-relaxed text-slate-300">Separate what happened from what you are assuming. Both columns stay on this screen unless you choose to move them.</p><div className="grid gap-2 sm:grid-cols-2"><label className="block space-y-1 text-xs text-slate-400"><span>What happened (observable, checkable)</span><textarea value={reflectFacts} onChange={(e) => setReflectFacts(e.target.value)} rows={4} maxLength={1200} placeholder="e.g. They texted at 9pm: “We need to talk.”" className="w-full resize-y rounded-xl border border-white/10 bg-slate-950 p-3 text-sm text-white" /></label><label className="block space-y-1 text-xs text-slate-400"><span>What I’m assuming or fearing (not facts yet)</span><textarea value={reflectStories} onChange={(e) => setReflectStories(e.target.value)} rows={4} maxLength={1200} placeholder="e.g. I’m assuming they’re angry and this is over." className="w-full resize-y rounded-xl border border-white/10 bg-slate-950 p-3 text-sm text-white" /></label></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => onNavigate('eventReflection')} className="min-h-11 rounded-xl border border-white/10 px-4 text-sm text-white">Reflect on the event</button></div></>}
      {need === 'repair' && <><p className="text-sm leading-relaxed text-slate-300">A repair starter with room to name your part. Edit it until it sounds like you — then check it before sending.</p><label className="block space-y-1 text-xs text-slate-400"><span>Edit your repair starter (stays here until you choose)</span><textarea value={repairText} onChange={(e) => setRepairText(e.target.value)} rows={5} maxLength={2000} className="w-full resize-y rounded-xl border border-white/10 bg-slate-950 p-3 text-sm leading-relaxed text-white" /></label><div className="flex flex-wrap gap-2"><button type="button" onClick={() => onNavigate('messageLab')} className="min-h-11 rounded-xl bg-cyan-800 px-4 text-sm font-bold text-white">Check it in Message Lab</button><button type="button" onClick={() => onNavigate('safeScripts')} className="min-h-11 rounded-xl border border-white/10 px-4 text-sm text-white">Browse Safe Scripts</button></div></>}
      {need === 'unsafe' && <><p className="text-sm leading-relaxed text-slate-300">If you may be unsafe, this app cannot assess that — reach real support directly. You do not need to analyze messages or repair anything first.</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => onNavigate('safetyConstructs')} className="min-h-11 rounded-xl bg-rose-900 px-4 text-sm font-bold text-white">Open safety support</button></div><p className="text-xs leading-relaxed text-slate-500">If there is immediate danger, contact your local emergency number. If you can, tell someone you trust where you are.</p></>}
      {need === 'unsure' && <><p className="text-sm leading-relaxed text-slate-300">Three simple doors — pick whichever feels closest:</p><div className="grid gap-2 sm:grid-cols-3"><button type="button" onClick={() => onNavigate('regulation')} className="min-h-12 rounded-xl border border-white/10 p-3 text-left text-sm text-white">Settle my body first</button><button type="button" onClick={() => onNavigate('pause')} className="min-h-12 rounded-xl border border-white/10 p-3 text-left text-sm text-white">Get some space</button><button type="button" onClick={() => onNavigate('messageLab')} className="min-h-12 rounded-xl border border-white/10 p-3 text-left text-sm text-white">Figure out what to say</button></div></>}
    </section>}

    <SomaticBreathingRegulator />
    <section className="grid gap-3 sm:grid-cols-3">
      <button type="button" onClick={() => onNavigate('pause')} className="flex min-h-12 items-center justify-between rounded-xl border border-white/10 p-3 text-left text-sm text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300">Make a pause plan <ArrowRight size={16} /></button>
      <button type="button" onClick={() => onNavigate('speakToVoid')} className="flex min-h-12 items-center justify-between rounded-xl border border-white/10 p-3 text-left text-sm text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300">Write without sending <ArrowRight size={16} /></button>
      <button type="button" onClick={() => onNavigate('eventReflection')} className="flex min-h-12 items-center justify-between rounded-xl border border-white/10 p-3 text-left text-sm text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300">Reflect on an event <ArrowRight size={16} /></button>
    </section>
    <p className="text-xs leading-relaxed text-slate-500">This is a self-guided exercise, not a measurement or treatment. Breathing is optional; return to your normal breath if uncomfortable.</p>
  </main>;
}
