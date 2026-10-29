import React, { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowRight, HeartHandshake, MessageCircle, PlayCircle, ShieldCheck, Sparkles, Wind } from 'lucide-react';
import { HomeUnifiedSearch } from './HomeUnifiedSearch';
import type { UnifiedSearchResult } from '../../lib/search/unifiedSearch';
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '../../lib/brand';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { useProfile, notifyProfileUpdated } from '../../hooks/useProfile';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { buildGreeting } from '../../lib/profile/greeting';
import { resolveHomeOrdering, HOME_TOOL_ROUTES, type HomeToolId } from '../../lib/profile/homePersonalization';
import { resolveHomeLayout, prioritizeContinue, HOME_ENTRIES, type HomeSectionId, type HomeEntryId } from '../../lib/profile/homeLayout';
import { resolveHomePreferencesOrDefault } from '../../lib/profile/homePreferencesStorage';
import { HELP_NOW_GROUPS, type HelpNowGroupId } from '../../lib/profile/homeEntries';
import { listRecentContent, RECENT_CONTENT_SURFACE_LIMIT, RECENT_KIND_LABELS, type RecentContentRecord } from '../../lib/recent/recentContent';
import { formatProgressSummary, listMediaProgress } from '../../lib/media/mediaProgress';
import { openDoor, recentRecordToDoor } from '../../lib/navigation/doorNavigation';
import { registerCurrentDoor } from '../../lib/navigation/explorationOrigin';
import { deferOnboarding, resolveOnboardingOffer } from '../../lib/profile/onboarding';
import { markSetupSkipped } from '../../lib/profile/setupState';
import { requestAccountSync } from '../../lib/sync/syncSignal';
import { useAccountSync } from '../../hooks/useAccountSync';

interface BodySignalDashboardProps {
  onNavigateToTab: (tab: TabType) => void;
  onOpenDecoder: () => void;
  onSearch: (result: UnifiedSearchResult) => void;
}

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

// The choice table itself lives in the pure `homeEntries` module so the
// information-architecture suite asserts the SAME list Home renders; the icons
// stay here, in the component, keyed by that table's ids.
const HELP_NOW_ICONS: Record<HelpNowGroupId, typeof Wind> = {
  calm: Wind,
  conflict: HeartHandshake,
  message: MessageCircle,
  pattern: Sparkles,
};

const ENTRY_ROUTES: Record<HomeEntryId, TabType> = {
  explore: 'dictionary',
  'help-now': 'guidedPractices',
  journal: 'journal',
  home: 'home',
};

export function BodySignalDashboard({ onNavigateToTab, onOpenDecoder, onSearch }: BodySignalDashboardProps) {
  const { owner, profileResult, version } = useProfile();
  const auth = useAuth();
  const recentOwner = useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);
  const [offerDismissed, setOfferDismissed] = useState(false);
  const [showExplore, setShowExplore] = useState(false);
  // Continuity belongs where the Continue list is, not three screens away in
  // My BodySignal: this is the switch that decides whether that list travels.
  const sync = useAccountSync();

  // Local-only read: Home never waits on the network (see docs/BodySignal-cross-device-state.md).
  const homePreferences = useMemo(
    () => resolveHomePreferencesOrDefault(owner),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [owner, version],
  );

  const recent = useMemo<RecentContentRecord[]>(
    () => {
      if (!recentOwner) return [];
      const loaded = listRecentContent(recentOwner);
      return loaded.status === 'ok' ? loaded.value : [];
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recentOwner, version],
  );

  // Where the reader is, so anything opened from Home can offer "← Back to Home".
  useEffect(() => {
    registerCurrentDoor({ type: 'home', id: 'home', label: 'Home' });
    return () => registerCurrentDoor(null);
  }, []);

  /**
   * Reopens the exact item, not just the tab that holds it (Part F). A record
   * with no door of its own (media, guides) still lands on its tab, so the
   * button is never worse than it was.
   */
  const openRecentItem = (item: RecentContentRecord) => {
    const door = recentRecordToDoor(item);
    if (door) {
      openDoor(door);
      return;
    }
    onNavigateToTab(item.tab as TabType);
  };

  // Progress is merged onto recent items so "Continue" can say something true
  // about the position (Part G): "Resume from 14:21", never a percentage.
  const continueItems = useMemo(() => {
    if (!recentOwner) return [];
    const progress = listMediaProgress(recentOwner);
    const byMedia = new Map(progress.status === 'ok' ? progress.value.map((record) => [record.mediaId, record]) : []);
    return recent
      .filter((item) => !item.progressRef || !byMedia.get(item.progressRef)?.completed)
      .map((item) => {
        const record = item.progressRef ? byMedia.get(item.progressRef) : undefined;
        const summary = record ? formatProgressSummary(record) : null;
        const context = summary ?? item.subtitle;
        return {
          ...item,
          contextLine: [RECENT_KIND_LABELS[item.kind], context].filter(Boolean).join(' · '),
        };
      })
      .slice(0, RECENT_CONTENT_SURFACE_LIMIT);
  }, [recent, recentOwner, version]);

  const profile = profileResult?.status === 'ok' ? profileResult.profile : null;
  const greeting = profile && profile.preferences.personalizationEnabled && profile.preferences.greetingEnabled && profile.onboarding.completed
    ? buildGreeting(profile.preferredName)
    : null;

  const ordering = useMemo(() => resolveHomeOrdering(profile), [profile]);

  const layout = useMemo(
    () => resolveHomeLayout({
      focusAreas: homePreferences.focusAreas,
      personalizationEnabled: profile ? profile.preferences.personalizationEnabled : true,
    }),
    [homePreferences, profile],
  );

  const offer = useMemo(() => {
    if (!owner || offerDismissed) return 'none' as const;
    return resolveOnboardingOffer(owner).offer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, version, offerDismissed]);

  const quickTools = ordering.order.map((toolId) => {
    const route = HOME_TOOL_ROUTES[toolId];
    return { toolId, label: route.label, action: () => onNavigateToTab((route.tab ?? 'home') as TabType) };
  });

  const sections: Record<HomeSectionId, React.ReactNode> = {
    continue: continueItems.length > 0 ? (
      <section key="continue" aria-labelledby="continue-heading" className="space-y-3 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.025] p-4 sm:p-5">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-cyan-300">Continue exploring</p>
          <h2 id="continue-heading" className="mt-1 text-lg font-bold text-white">You were exploring</h2>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {continueItems.map((item) => (
            <li key={`${item.kind}-${item.refId}`}>
              <button
                type="button"
                onClick={() => openRecentItem(item)}
                className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-left text-sm text-slate-200 hover:border-cyan-200/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <PlayCircle size={17} aria-hidden="true" className="shrink-0 text-cyan-200" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-white">{item.title}</span>
                  <span className="block truncate text-xs text-slate-400">{item.contextLine}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    ) : null,

    modes: (
      <section key="modes" aria-labelledby="home-modes-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-slate-500">Choose a way in</p>
            <h2 id="home-modes-heading" className="mt-1 text-xl font-bold text-white">What would help?</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowExplore((open) => !open)}
            aria-expanded={showExplore}
            className="min-h-11 rounded-xl border border-white/10 px-3 text-xs text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            {showExplore ? 'Hide the full list' : 'Show all destinations'}
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {(Object.keys(HOME_ENTRIES) as HomeEntryId[]).map((id) => {
            const entry = HOME_ENTRIES[id];
            const emphasised = layout.source === 'focused' && homePreferences.preferredEntry === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigateToTab(ENTRY_ROUTES[id])}
                className={`group flex min-h-28 flex-col items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${emphasised ? 'border-cyan-300/40 bg-cyan-300/[0.06]' : 'border-white/10 bg-white/[0.035] hover:bg-white/[0.07]'}`}
              >
                <span>
                  <strong className="block text-base font-black uppercase tracking-wide text-white">{entry.label}</strong>
                  <span className="mt-1 block text-sm leading-relaxed text-slate-400">{entry.description}</span>
                </span>
                <span className="inline-flex min-h-10 items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-200">Open <ArrowRight size={15} /></span>
              </button>
            );
          })}
        </div>
        {showExplore && (
          <div className="flex flex-wrap gap-2 rounded-2xl border border-white/10 p-3">
            {([['Medical Dictionary', 'dictionary'], ['Pattern Dictionary', 'patterns'], ['Pattern Dynamics', 'patternDynamics'], ['Attachment Dynamics', 'attachment'], ['Assessments', 'assessments'], ['Perspectives', 'lenses'], ['Relationship Dynamics', 'relationshipDynamics'], ['Safety Constructs', 'safetyConstructs']] as const).map(([label, tab]) => (
              <button
                type="button"
                key={tab}
                onClick={() => onNavigateToTab(tab as TabType)}
                className="min-h-11 rounded-xl border border-white/10 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </section>
    ),

    'help-now': (
      <section key="help-now" aria-labelledby="help-now-heading" className="space-y-3 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.025] p-4 sm:p-5">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-cyan-300">Help Me Right Now</p>
          <h2 id="help-now-heading" className="mt-1 text-lg font-bold text-white">Choose what is happening</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {HELP_NOW_GROUPS.map(({ id, label, detail, tab }) => {
            const Icon = HELP_NOW_ICONS[id];
            return (
              <button
                key={label}
                type="button"
                onClick={() => onNavigateToTab(tab)}
                className="flex min-h-14 items-center gap-3 rounded-xl border border-white/10 bg-black/25 px-3 py-3 text-left text-sm text-slate-200 hover:border-cyan-200/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <Icon size={17} aria-hidden="true" className="shrink-0 text-cyan-200" />
                <span>
                  <span className="block font-semibold text-white">{label}</span>
                  <span className="block text-xs text-slate-400">{detail}</span>
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onOpenDecoder}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <Activity size={15} aria-hidden="true" /> I’m having a symptom flare — analyze a symptom
        </button>
      </section>
    ),

    'relationship-lab': (
      <section key="relationship-lab" className="space-y-3 rounded-2xl border border-violet-300/15 bg-violet-300/[0.025] p-4 sm:p-5">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-violet-300">Relationship Lab</p>
          <h2 className="mt-1 text-lg font-bold text-white">Communication and patterns</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {([['Check outgoing message', 'messageLab'], ['Understand incoming message', 'messageLab'], ['Attachment Dynamics & Pairings', 'attachment'], ['Event Reflection', 'eventReflection'], ['Attachment Journey', 'attachment']] as const).map(([label, tab]) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigateToTab(tab as TabType)}
              className="min-h-12 rounded-xl border border-white/10 px-3 text-left text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
            >
              {label}
            </button>
          ))}
        </div>
      </section>
    ),

    'my-body-signal': (
      <section key="my-body-signal" className="space-y-3 rounded-2xl border border-emerald-300/15 bg-emerald-300/[0.025] p-4 sm:p-5">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-300">My BodySignal</p>
          <h2 className="mt-1 text-lg font-bold text-white">Your saved work</h2>
        </div>
        <p className="text-sm leading-relaxed text-slate-300">Open your Somatic Journal for entries and saved reflections, or My BodySignal for saved patterns, assessments, and people. Nothing is shown there unless you saved it.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onNavigateToTab('myBodySignal')} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-emerald-100 focus-visible:ring-2 focus-visible:ring-emerald-300">Open My BodySignal</button>
          <button type="button" onClick={() => onNavigateToTab('journal')} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-emerald-100 focus-visible:ring-2 focus-visible:ring-emerald-300">Open journal</button>
        </div>
      </section>
    ),

    'quick-tools': (
      <section key="quick-tools" aria-labelledby="quick-tools-heading" className="space-y-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-slate-500">Quick Tools</p>
          <h2 id="quick-tools-heading" className="mt-1 text-lg font-bold text-white">A useful next step</h2>
          {ordering.source !== 'default' && <p className="mt-1 text-xs text-slate-500">{ordering.explanation}</p>}
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {quickTools.map(({ toolId, label, action }) => (
            <button key={toolId} type="button" onClick={action} className={`min-h-12 rounded-xl px-3 text-left text-sm focus-visible:ring-2 ${QUICK_TOOL_ACCENTS[toolId] ?? 'bg-white/5 text-slate-100 focus-visible:ring-cyan-300'}`}>{label}</button>
          ))}
        </div>
      </section>
    ),

    // Part E — decision fatigue: this footer section offered ONE button
    // ("Browse all destinations") that the way-in section already offers as
    // "Show all destinations", so it repeated a control instead of helping
    // anyone decide. The doors it pointed at are unchanged and still reachable
    // from that control, from navigation, and from search. The section id stays
    // in the ordering contract so saved preferences keep resolving.
    explore: null,
  };

  return (
    <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 md:p-8">
      <div className="mx-auto w-full max-w-6xl space-y-4 sm:space-y-5 md:space-y-6">
        {/* Compact hero: a compact entry surface, not a full-viewport statement. */}
        <header className="signal-hero relative overflow-hidden rounded-2xl border border-white/10 p-4 sm:p-5">
          {/* Part K: on a phone the hero is a way in, not a statement — the
              spacing above is deliberately tight so a choice is reachable fast. */}
          <div className="signal-hero-grid" aria-hidden="true" />
          <div className="relative z-10 space-y-3">
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-cyan-300">{PRODUCT_NAME} · {PRODUCT_TAGLINE}</p>
            {greeting && <p className="text-sm font-semibold text-slate-200">{greeting}</p>}
            <h1 className="text-2xl font-black uppercase leading-tight tracking-tight text-white sm:text-3xl">What feels most important today?</h1>
            <label className="sr-only" htmlFor="home-global-search">Search BodySignal</label>
            <HomeUnifiedSearch onSelect={onSearch} />
            <p className="flex items-center gap-2 text-xs text-slate-400"><ShieldCheck size={15} className="text-emerald-300" />Browsing does not require an account or AI analysis.</p>
          </div>
        </header>

        {layout.source === 'focused' && (
          <p className="text-xs text-slate-500">
            {layout.explanation}{' '}
            <button type="button" onClick={() => onNavigateToTab('profile')} className="underline decoration-dotted underline-offset-2 hover:text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Change what matters most</button>
          </p>
        )}

        {offer !== 'none' && (
          <section aria-labelledby="setup-offer-heading" className="flex flex-col gap-3 rounded-2xl border border-cyan-300/25 bg-cyan-300/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="setup-offer-heading" className="text-base font-bold text-white">{offer === 'personalize' ? 'Personalize Home' : 'Set up BodySignal — about a minute'}</h2>
              <p className="text-sm leading-relaxed text-slate-300">
                {offer === 'personalize'
                  ? 'Two optional questions reorder Home around what you’re working on. Your existing data is never touched, and nothing is hidden either way.'
                  : 'Two optional questions — what matters most, and where to start. Everything is skippable and stored only on this device.'}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button type="button" onClick={() => onNavigateToTab('onboarding')} className="min-h-11 rounded-xl bg-cyan-800 px-4 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                {offer === 'personalize' ? 'Personalize' : 'Start setup'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (owner) {
                    // "Not now" is a deliberate decline, so it follows the account:
                    // the offer must not return as first-run setup on another device.
                    deferOnboarding(owner);
                    markSetupSkipped(owner);
                    requestAccountSync();
                  }
                  notifyProfileUpdated();
                  setOfferDismissed(true);
                }}
                className="min-h-11 rounded-xl border border-white/15 px-4 text-xs text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                Not now
              </button>
            </div>
          </section>
        )}

        {sync.signedIn && (
          <section aria-label="Continue across devices" className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-0.5 h-5 w-5 shrink-0 accent-cyan-400"
                checked={sync.recentActivitySyncEnabled}
                onChange={(event) => { void sync.setRecentActivitySync(event.target.checked); }}
                aria-label="Continue on my other devices"
                aria-describedby="home-continuity-help"
              />
              <span className="space-y-0.5">
                <span className="block text-sm font-semibold text-white">Continue on my other devices</span>
                <span id="home-continuity-help" className="block text-xs leading-relaxed text-slate-400">
                  {sync.recentActivitySyncEnabled
                    ? 'On. Your Continue list follows you to your other signed-in devices.'
                    : 'Off. Your Continue list stays on this device.'}{' '}
                  Journal entries, assessments, and your profile are not affected either way.
                </span>
              </span>
            </label>
            {sync.pendingWork && <p role="status" className="mt-2 text-xs text-amber-200">Some activity hasn’t synced yet. BodySignal retries on its own.</p>}
          </section>
        )}

        {prioritizeContinue(layout.order, continueItems.length > 0).map((sectionId) => sections[sectionId])}
      </div>
    </main>
  );
}
