import React, { useMemo, useState } from 'react';
import { Activity, ArrowRight, BookOpen, HeartHandshake, MessageCircle, ShieldCheck, Sparkles, Wind } from 'lucide-react';
import { HomeUnifiedSearch } from './HomeUnifiedSearch';
import type { UnifiedSearchResult } from '../../lib/search/unifiedSearch';
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '../../lib/brand';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { useProfile, notifyProfileUpdated } from '../../hooks/useProfile';
import { buildGreeting } from '../../lib/profile/greeting';
import { resolveHomeOrdering, HOME_TOOL_ROUTES, type HomeToolId } from '../../lib/profile/homePersonalization';
import { deferOnboarding, resolveOnboardingOffer } from '../../lib/profile/onboarding';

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

const QUICK_TOOL_ACCENTS: Partial<Record<HomeToolId, string>> = {
  'check-a-message': 'bg-cyan-800/35 text-cyan-100 focus-visible:ring-cyan-300',
  'calm-reset': 'bg-indigo-800/25 text-indigo-100 focus-visible:ring-indigo-300',
  'use-a-script': 'bg-violet-800/25 text-violet-100 focus-visible:ring-violet-300',
  'speak-to-void': 'bg-violet-800/25 text-violet-100 focus-visible:ring-violet-300',
  'journal-what-happened': 'bg-indigo-800/25 text-indigo-100 focus-visible:ring-indigo-300',
  'explore-attachment': 'bg-violet-800/25 text-violet-100 focus-visible:ring-violet-300',
  'explore-patterns': 'bg-indigo-800/25 text-indigo-100 focus-visible:ring-indigo-300',
  'look-up-symptom': 'bg-cyan-800/35 text-cyan-100 focus-visible:ring-cyan-300',
  'record-what-im-noticing': 'bg-indigo-800/25 text-indigo-100 focus-visible:ring-indigo-300',
};

export function BodySignalDashboard({ onNavigateToTab, onOpenDecoder, onSearch }: BodySignalDashboardProps) {
  const { owner, profileResult, onboardingResult, version } = useProfile();
  const [offerDismissed, setOfferDismissed] = useState(false);

  const profile = profileResult?.status === 'ok' ? profileResult.profile : null;
  const greeting = profile && profile.preferences.personalizationEnabled && profile.preferences.greetingEnabled && profile.onboarding.completed
    ? buildGreeting(profile.preferredName)
    : null;

  const ordering = useMemo(() => resolveHomeOrdering(profile), [profile]);

  const offer = useMemo(() => {
    if (!owner || offerDismissed) return 'none' as const;
    return resolveOnboardingOffer(owner).offer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, version, offerDismissed]);

  const quickTools = ordering.order.map((toolId) => {
    const route = HOME_TOOL_ROUTES[toolId];
    return { toolId, label: route.label, action: () => onNavigateToTab((route.tab ?? 'home') as TabType) };
  });

  return <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 md:p-10">
    <div className="mx-auto w-full max-w-6xl space-y-6 md:space-y-8">
      <header className="signal-hero relative overflow-hidden rounded-[2rem] border border-white/10 p-5 sm:p-7 md:p-10">
        <div className="signal-hero-grid" aria-hidden="true" />
        <div className="relative z-10 space-y-4">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-300">{PRODUCT_NAME} · {PRODUCT_TAGLINE}</p>
          {greeting && <p className="text-base font-semibold text-slate-200 sm:text-lg">{greeting}</p>}
          <h1 className="max-w-3xl text-3xl font-black uppercase leading-tight tracking-tight text-white sm:text-4xl md:text-6xl">Why did you open BodySignal right now?</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">Look something up, get help with a moment, explore relationship communication, or return to your own notes.</p>
          <div className="flex flex-col gap-2 pt-1 sm:flex-row"><label className="sr-only" htmlFor="home-global-search">Search BodySignal</label><HomeUnifiedSearch onSelect={onSearch}/></div>
          <p className="flex items-center gap-2 text-xs text-slate-400"><ShieldCheck size={15} className="text-emerald-300"/>Browsing does not require an account or AI analysis.</p>
        </div>
      </header>

      {offer !== 'none' && (
        <section aria-labelledby="setup-offer-heading" className="flex flex-col gap-3 rounded-2xl border border-cyan-300/25 bg-cyan-300/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 id="setup-offer-heading" className="text-base font-bold text-white">{offer === 'personalize' ? 'Personalize BodySignal' : 'Set up BodySignal — about a minute'}</h2>
            <p className="text-sm leading-relaxed text-slate-300">
              {offer === 'personalize'
                ? 'You already have saved work here. Five optional questions let BodySignal order tools around what you’re working on. Your existing data is never touched.'
                : 'Five optional questions — name, goals, focus, and where to start. Everything is skippable and stored only on this device.'}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button type="button" onClick={() => onNavigateToTab('onboarding')} className="min-h-11 rounded-xl bg-cyan-800 px-4 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
              {offer === 'personalize' ? 'Personalize' : 'Start setup'}
            </button>
            <button
              type="button"
              onClick={() => { if (owner) deferOnboarding(owner); notifyProfileUpdated(); setOfferDismissed(true); }}
              className="min-h-11 rounded-xl border border-white/15 px-4 text-xs text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Not now
            </button>
          </div>
        </section>
      )}

      <section aria-labelledby="home-modes-heading" className="space-y-3"><div><p className="text-xs font-mono uppercase tracking-widest text-slate-500">Choose a way in</p><h2 id="home-modes-heading" className="mt-1 text-xl font-bold text-white">What would help?</h2></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{PRIMARY_MODES.map((mode) => <button key={mode.title} type="button" onClick={() => onNavigateToTab(mode.tab)} className="group flex min-h-32 flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-left transition-colors hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:min-h-36 sm:p-5"><span><strong className="block text-base font-black uppercase tracking-wide text-white sm:text-lg">{mode.title}</strong><span className="mt-2 block text-sm leading-relaxed text-slate-400">{mode.description}</span></span><span className="inline-flex min-h-10 items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-200">Open <ArrowRight size={15}/></span></button>)}</div></section>

      <section aria-labelledby="help-now-heading" className="space-y-3 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.025] p-4 sm:p-5"><div><p className="text-xs font-mono uppercase tracking-widest text-cyan-300">Help Me Right Now</p><h2 id="help-now-heading" className="mt-1 text-lg font-bold text-white">Choose what is happening</h2></div><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{[
        ['I’m triggered or overwhelmed', () => onNavigateToTab('guidedPractices'), Wind],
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

      <section aria-labelledby="quick-tools-heading" className="space-y-3"><div><p className="text-xs font-mono uppercase tracking-widest text-slate-500">Quick Tools</p><h2 id="quick-tools-heading" className="mt-1 text-lg font-bold text-white">A useful next step</h2>{ordering.source !== 'default' && <p className="mt-1 text-xs text-slate-500">{ordering.explanation}</p>}</div><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{quickTools.map(({ toolId, label, action }) => <button key={toolId} type="button" onClick={action} className={`min-h-12 rounded-xl px-3 text-left text-sm focus-visible:ring-2 ${QUICK_TOOL_ACCENTS[toolId] ?? 'bg-white/5 text-slate-100 focus-visible:ring-cyan-300'}`}>{label}</button>)}</div></section>

      <section aria-labelledby="explore-heading" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 p-4 sm:p-5"><div><p className="text-xs font-mono uppercase tracking-widest text-indigo-300">Explore</p><h2 id="explore-heading" className="mt-1 text-lg font-bold text-white">Go deeper when you’re ready</h2></div><div className="flex flex-wrap gap-2">{[['Medical Dictionary','dictionary'],['Pattern Dictionary','patterns'],['Attachment Dynamics','attachment'],['Perspectives','lenses']].map(([label, tab]) => <button type="button" key={tab} onClick={() => onNavigateToTab(tab as TabType)} className="min-h-11 rounded-xl border border-white/10 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{label}</button>)}</div></section>
    </div>
  </main>;
}
