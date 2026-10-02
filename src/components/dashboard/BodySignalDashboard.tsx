import React from 'react';
import { Activity, ArrowRight, BookOpen, HeartHandshake, MessageCircle, ShieldCheck, Sparkles, Wind } from 'lucide-react';
import { HomeUnifiedSearch } from './HomeUnifiedSearch';
import type { UnifiedSearchResult } from '../../lib/search/unifiedSearch';
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '../../lib/brand';
import type { TabType } from '../../hooks/useDictionaryNavigation';

interface BodySignalDashboardProps {
  onNavigateToTab: (tab: TabType) => void;
  onOpenDecoder: () => void;
  onSearch: (result: UnifiedSearchResult) => void;
}

const PRIMARY_MODES: Array<{ title: string; description: string; tab: TabType; accent: string }> = [
  { title: 'Explore', description: 'Learn about symptoms, patterns, attachment, and the body.', tab: 'dictionary', accent: 'indigo' },
  { title: 'Help Me Right Now', description: 'Pause, understand a message, or find a tool for this moment.', tab: 'relationshipLab', accent: 'cyan' },
  { title: 'Relationship Lab', description: 'Check a message and reach relationship-focused tools.', tab: 'relationshipLab', accent: 'violet' },
  { title: 'My BodySignal', description: 'Return to your journal and saved Journey on this device.', tab: 'myBodySignal', accent: 'emerald' },
];

export function BodySignalDashboard({ onNavigateToTab, onOpenDecoder, onSearch }: BodySignalDashboardProps) {
  return <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 md:p-10">
    <div className="mx-auto w-full max-w-6xl space-y-6 md:space-y-8">
      <header className="signal-hero relative overflow-hidden rounded-[2rem] border border-white/10 p-5 sm:p-7 md:p-10">
        <div className="signal-hero-grid" aria-hidden="true" />
        <div className="relative z-10 space-y-4">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-300">{PRODUCT_NAME} · {PRODUCT_TAGLINE}</p>
          <h1 className="max-w-3xl text-3xl font-black uppercase leading-tight tracking-tight text-white sm:text-4xl md:text-6xl">Why did you open BodySignal right now?</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">Look something up, get help with a moment, explore relationship communication, or return to your own notes.</p>
          <div className="flex flex-col gap-2 pt-1 sm:flex-row"><label className="sr-only" htmlFor="home-global-search">Search BodySignal</label><HomeUnifiedSearch onSelect={onSearch}/></div>
          <p className="flex items-center gap-2 text-xs text-slate-400"><ShieldCheck size={15} className="text-emerald-300"/>Browsing does not require an account or AI analysis.</p>
        </div>
      </header>

      <section aria-labelledby="home-modes-heading" className="space-y-3"><div><p className="text-xs font-mono uppercase tracking-widest text-slate-500">Choose a way in</p><h2 id="home-modes-heading" className="mt-1 text-xl font-bold text-white">What would help?</h2></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{PRIMARY_MODES.map((mode) => <button key={mode.title} type="button" onClick={() => onNavigateToTab(mode.tab)} className="group flex min-h-32 flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-left transition-colors hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:min-h-36 sm:p-5"><span><strong className="block text-base font-black uppercase tracking-wide text-white sm:text-lg">{mode.title}</strong><span className="mt-2 block text-sm leading-relaxed text-slate-400">{mode.description}</span></span><span className="inline-flex min-h-10 items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-200">Open <ArrowRight size={15}/></span></button>)}</div></section>

      <section aria-labelledby="help-now-heading" className="space-y-3 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.025] p-4 sm:p-5"><div><p className="text-xs font-mono uppercase tracking-widest text-cyan-300">Help Me Right Now</p><h2 id="help-now-heading" className="mt-1 text-lg font-bold text-white">Choose what is happening</h2></div><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{[
        ['I’m triggered or overwhelmed', () => onNavigateToTab('regulation'), Wind],
        ['I’m in a conflict', () => onNavigateToTab('relationshipLab'), HeartHandshake],
        ['I need to send a message', () => onNavigateToTab('messageLab'), MessageCircle],
        ['I received a confusing message', () => onNavigateToTab('messageLab'), MessageCircle],
        ['I’m having a symptom flare', onOpenDecoder, Activity],
        ['I keep repeating a pattern', () => onNavigateToTab('attachment'), Sparkles],
        ['I want to reflect on one event', () => onNavigateToTab('eventReflection'), BookOpen],
        ['I need to write without sending', () => onNavigateToTab('speakToVoid'), BookOpen],
      ].map(([label, action, Icon]) => { const Action = action as () => void; const IconComponent = Icon as typeof Activity; return <button key={label as string} type="button" onClick={Action} className="flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-black/25 px-3 py-3 text-left text-sm text-slate-200 hover:border-cyan-200/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><IconComponent size={17} aria-hidden="true" className="shrink-0 text-cyan-200"/><span>{label as string}</span></button>; })}</div></section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-violet-300/15 bg-violet-300/[0.025] p-4 sm:p-5"><div><p className="text-xs font-mono uppercase tracking-widest text-violet-300">Relationship Lab</p><h2 className="mt-1 text-lg font-bold text-white">Communication and patterns</h2></div><div className="grid gap-2 sm:grid-cols-2"><button type="button" onClick={() => onNavigateToTab('messageLab')} className="min-h-12 rounded-xl border border-white/10 px-3 text-left text-sm text-slate-200 focus-visible:ring-2 focus-visible:ring-violet-300">Check outgoing message</button><button type="button" onClick={() => onNavigateToTab('messageLab')} className="min-h-12 rounded-xl border border-white/10 px-3 text-left text-sm text-slate-200 focus-visible:ring-2 focus-visible:ring-violet-300">Understand incoming message</button><button type="button" onClick={() => onNavigateToTab('attachment')} className="min-h-12 rounded-xl border border-white/10 px-3 text-left text-sm text-slate-200 focus-visible:ring-2 focus-visible:ring-violet-300">Attachment Dynamics &amp; Pairings</button><button type="button" onClick={() => onNavigateToTab('eventReflection')} className="min-h-12 rounded-xl border border-white/10 px-3 text-left text-sm text-slate-200 focus-visible:ring-2 focus-visible:ring-violet-300">Event Reflection</button><button type="button" onClick={() => onNavigateToTab('attachment')} className="min-h-12 rounded-xl border border-white/10 px-3 text-left text-sm text-slate-200 focus-visible:ring-2 focus-visible:ring-violet-300">Attachment Journey</button></div><p className="text-xs leading-relaxed text-slate-500">Relationship Timeline is planned; other tools open their current MVPs.</p></div>
        <div className="space-y-3 rounded-2xl border border-emerald-300/15 bg-emerald-300/[0.025] p-4 sm:p-5"><div><p className="text-xs font-mono uppercase tracking-widest text-emerald-300">My BodySignal</p><h2 className="mt-1 text-lg font-bold text-white">Your saved work</h2></div><p className="text-sm leading-relaxed text-slate-300">Open your Somatic Journal for entries and saved reflections, or Attachment Journey for assessment snapshots. Nothing is shown here unless you have saved it.</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => onNavigateToTab('journal')} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-emerald-100 focus-visible:ring-2 focus-visible:ring-emerald-300">Open journal</button><button type="button" onClick={() => onNavigateToTab('attachment')} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-emerald-100 focus-visible:ring-2 focus-visible:ring-emerald-300">Open Attachment Journey</button></div></div>
      </section>

      <section aria-labelledby="quick-tools-heading" className="space-y-3"><div><p className="text-xs font-mono uppercase tracking-widest text-slate-500">Quick Tools</p><h2 id="quick-tools-heading" className="mt-1 text-lg font-bold text-white">A useful next step</h2></div><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5"><button type="button" onClick={() => onNavigateToTab('messageLab')} className="min-h-12 rounded-xl bg-cyan-800/35 px-3 text-left text-sm text-cyan-100 focus-visible:ring-2 focus-visible:ring-cyan-300">Check a message</button><button type="button" onClick={() => onNavigateToTab('regulation')} className="min-h-12 rounded-xl bg-indigo-800/25 px-3 text-left text-sm text-indigo-100 focus-visible:ring-2 focus-visible:ring-indigo-300">Calm my body</button><button type="button" onClick={() => onNavigateToTab('safeScripts')} className="min-h-12 rounded-xl bg-violet-800/25 px-3 text-left text-sm text-violet-100 focus-visible:ring-2 focus-visible:ring-violet-300">Use a script</button><button type="button" onClick={() => onNavigateToTab('speakToVoid')} className="min-h-12 rounded-xl bg-violet-800/25 px-3 text-left text-sm text-violet-100 focus-visible:ring-2 focus-visible:ring-violet-300">Speak to the Void</button><button type="button" onClick={() => onNavigateToTab('journal')} className="min-h-12 rounded-xl bg-indigo-800/25 px-3 text-left text-sm text-indigo-100 focus-visible:ring-2 focus-visible:ring-indigo-300">Journal what happened</button></div></section>

      <section aria-labelledby="explore-heading" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 p-4 sm:p-5"><div><p className="text-xs font-mono uppercase tracking-widest text-indigo-300">Explore</p><h2 id="explore-heading" className="mt-1 text-lg font-bold text-white">Go deeper when you’re ready</h2></div><div className="flex flex-wrap gap-2">{[['Medical Dictionary','dictionary'],['Pattern Dictionary','patterns'],['Attachment Dynamics','attachment'],['Perspectives','lenses']].map(([label, tab]) => <button type="button" key={tab} onClick={() => onNavigateToTab(tab as TabType)} className="min-h-11 rounded-xl border border-white/10 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{label}</button>)}</div></section>
    </div>
  </main>;
}
