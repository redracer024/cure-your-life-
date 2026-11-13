import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Compass, Search, Skull } from 'lucide-react';
import type { TabType } from '../../../hooks/useDictionaryNavigation';
import { useProfile } from '../../../hooks/useProfile';
import { setGuideMode, getGuideMode } from '../../../lib/guideMode/guideMode';
import {
  clearGuideViewUrlState,
  readGuideViewUrlState,
  subscribeGuideViewUrlState,
  writeGuideSectionUrlState,
  writeGuideViewUrlState,
} from '../../../lib/guideMode/guideUrlState';
import {
  PATTERN_DYNAMICS_CATALOG,
  getBrutalGuideBySlug,
  getPatternById,
  getPatternBySlug,
  getRecoveryGuideBySlug,
  listPublishedBrutalGuides,
  suggestPatternsFromDiscovery,
  type DiscoveryAnswers,
} from '../../../lib/patterns/catalog';
import { AvailabilityDots, allLibraryPatterns } from './PatternAvailability';
import { BROWSE_GENRES, getBrowseGenre } from '../../../lib/patterns/genreBrowse';
import { mediaForPattern } from '../../../data/patternMedia';
import { GenreDetailView } from './GenreDetailView';
import {
  rememberPatternNavContext,
  type PatternNavSourceType,
} from '../../../lib/patterns/patternNavigation';
import type { PatternDefinition } from '../../../lib/patterns/canonicalPattern';
import { SURVIVAL_STRATEGY_FRAMEWORK_NOTE } from '../../../lib/patterns/taxonomy';
import { resolveGuideDisplayStatus } from '../../../lib/patterns/editorialPromotion';
import type { PatternContentStatus } from '../../../lib/patterns/canonicalPattern';
import { useEditorialDrafts } from '../../../hooks/useEditorialDrafts';
import { handbookAvailabilityForPattern } from '../../../lib/patterns/draftRegistry';
import { PatternDynamicsDetail } from './PatternDynamicsDetail';
import { PatternHandbookView } from './PatternHandbookView';
import { initialHandbookView } from '../../../lib/guideMode/handbookView';
import type { PatternDetailTab } from './PatternDetailTabs';
import {
  clearPatternUrlState,
  readPatternUrlState,
  writePatternUrlState,
} from '../../../lib/navigation/patternUrlState';
import {
  clearLongformTopicParam,
  readLongformTopicParam,
  writeLongformTopicParam,
} from '../../../lib/navigation/longformTopicUrlState';
import { FamilyDetailView, BrowseAllView } from './PatternLibraryBrowse';
import { PatternContentDashboard } from './PatternContentDashboard';
import {
  ATTACHMENT_CONTEXT_IDS,
  ATTACHMENT_CONTEXT_LABELS,
  PATTERN_FAMILY_IDS,
  PATTERN_FAMILIES,
  SURVIVAL_STRATEGY_IDS,
  SURVIVAL_STRATEGY_LABELS,
} from '../../../lib/patterns/taxonomy';

// How many Pattern Dynamics surfaces are alive. Module scope, because the
// question is "is this component still on screen?" and the answer has to
// survive a remount of the same instance in development.
const LIVE_DOORS = { count: 0 };

type DynamicsView =
  | { kind: 'library' }
  | { kind: 'family'; familyId: string }
  | { kind: 'genre'; genreId: string }
  | { kind: 'browse' }
  | { kind: 'dashboard' }
  | { kind: 'pattern'; slug: string; preview?: boolean; fromFamily?: string; sourceType?: PatternNavSourceType; tab?: PatternDetailTab; topic?: string | null }
  | { kind: 'brutal'; slug: string; preview?: boolean; sectionId?: string | null; resume?: boolean; origin?: { patternSlug: string; tab: 'satire' | 'recovery' }; handbookView?: 'book' | 'continuous' }
  | { kind: 'recovery'; slug: string; preview?: boolean; sectionId?: string | null; resume?: boolean; origin?: { patternSlug: string; tab: 'satire' | 'recovery' }; handbookView?: 'book' | 'continuous' };

interface PatternDynamicsProps {
  onNavigate: (tab: TabType) => void;
  initialSlug?: string | null;
  onConsumeInitialSlug?: () => void;
  initialGenreId?: string | null;
  onConsumeInitialGenreId?: () => void;
}



/**
 * Which handbook presentation an Open action lands on: the reader's explicit
 * choice when they have made one, otherwise the paged book on desktop and the
 * continuous reader on phones. Shared with the Handbook Library reader, so an
 * explicit switch on one entry path is honored on the other.
 */
function defaultHandbookView(): 'book' | 'continuous' {
  return initialHandbookView();
}

export function PatternDynamics({ onNavigate, initialSlug, onConsumeInitialSlug, initialGenreId, onConsumeInitialGenreId }: PatternDynamicsProps) {
  const [view, setView] = useState<DynamicsView>({ kind: 'library' });
  // Responsive handbook default: the paged book on desktop, the continuous
  // reader on phones. Back returns to the originating pattern tab, never to
  // the library root, so the reader keeps its entry context.
  const backToHandbookOrigin = (origin: { patternSlug: string; tab: 'satire' | 'recovery' } | undefined, fallback: 'brutal' | 'recovery') => {
    if (origin) {
      setGuideMode(origin.tab === 'recovery' ? 'recovery' : 'brutal', true);
      setView({ kind: 'pattern', slug: origin.patternSlug, tab: origin.tab });
      return;
    }
    setView({ kind: 'library' });
    void fallback;
  };
  // Stage label for the currently previewed draft guide, resolved from the
  // editorial ledger once the DEV-only draft load has completed.
  const [previewStageLabel, setPreviewStageLabel] = useState('Draft');
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState<string>('all');
  const [strategy, setStrategy] = useState<string>('all');
  const [attachmentContext, setAttachmentContext] = useState<string>('all');
  const [showDiscovery, setShowDiscovery] = useState(false);
  const { drafts: editorialDrafts, loading: draftsLoading, error: draftsError } = useEditorialDrafts();
  const [discoveryAnswers, setDiscoveryAnswers] = useState<DiscoveryAnswers | null>(null);
  const { profileResult } = useProfile();

  // Enter directly into a pattern or guide via unified search / deep link.
  useEffect(() => {
    if (!initialSlug) return;
    if (initialSlug.startsWith('guide:')) {
      const slug = initialSlug.slice('guide:'.length);
      if (getBrutalGuideBySlug(slug)) setView({ kind: 'brutal', slug });
      else if (getRecoveryGuideBySlug(slug)) setView({ kind: 'recovery', slug });
    } else if (getPatternBySlug(initialSlug)) {
      setView({ kind: 'pattern', slug: initialSlug });
    }
    onConsumeInitialSlug?.();
  }, [initialSlug, onConsumeInitialSlug]);

  // Enter directly into a genre view (homepage genre cards, search doors).
  useEffect(() => {
    if (!initialGenreId) return;
    if (getBrowseGenre(initialGenreId)) setView({ kind: 'genre', genreId: initialGenreId });
    onConsumeInitialGenreId?.();
  }, [initialGenreId, onConsumeInitialGenreId]);

  // ---- Guide view ⇄ URL (§14): deep link on load, back/forward after that.
  const applyingHistory = useRef(false);
  useEffect(() => {
    const deepLink = readGuideViewUrlState();
    const patternLink = readPatternUrlState();
    if (deepLink.guide && (getBrutalGuideBySlug(deepLink.guide) || getRecoveryGuideBySlug(deepLink.guide))) {
      if (deepLink.mode) setGuideMode(deepLink.mode, true);
      setView({
        kind: deepLink.mode === 'recovery' || (!deepLink.mode && getRecoveryGuideBySlug(deepLink.guide)) ? 'recovery' : 'brutal',
        slug: deepLink.guide,
        sectionId: deepLink.section,
      });
    } else if (patternLink.pattern && getPatternBySlug(patternLink.pattern)) {
      // ?pattern=<slug>&ptab=<tab> survives a reload: reopen the same pattern
      // on the same tab. An unknown slug opens the library, never a blank page.
      // A `?topic=` link names the manuscript topic to land on; an id this
      // manuscript does not carry is ignored by the reader, not fatal.
      setView({
        kind: 'pattern',
        slug: patternLink.pattern,
        tab: patternLink.tab ?? undefined,
        topic: readLongformTopicParam(),
      });
    }
    const onPopState = () => {
      const state = readGuideViewUrlState();
      const patternState = readPatternUrlState();
      applyingHistory.current = true;
      if (state.guide && (getBrutalGuideBySlug(state.guide) || getRecoveryGuideBySlug(state.guide))) {
        if (state.mode) setGuideMode(state.mode, true);
        setView({
          kind: state.mode === 'recovery' || (!state.mode && getRecoveryGuideBySlug(state.guide)) ? 'recovery' : 'brutal',
          slug: state.guide,
          sectionId: state.section,
        });
      } else if (patternState.pattern && getPatternBySlug(patternState.pattern)) {
        setView({
          kind: 'pattern',
          slug: patternState.pattern,
          tab: patternState.tab ?? undefined,
          topic: readLongformTopicParam(),
        });
      } else {
        setView({ kind: 'library' });
      }
    };
    return subscribeGuideViewUrlState(onPopState);
  }, []);

  const firstViewSync = useRef(true);
  useEffect(() => {
    if (applyingHistory.current) {
      applyingHistory.current = false;
      return;
    }
    if (firstViewSync.current) {
      firstViewSync.current = false;
      // On the first commit a deep link has only *queued* the destination; the
      // URL already describes it. Treating the still-default library view as a
      // real navigation would delete the parameters we are about to use.
      if (view.kind === 'library') return;
    }
    if (view.kind === 'brutal' || view.kind === 'recovery') {
      // A handbook is a different destination from the pattern page; only one
      // of the two deep-link schemes may be in the URL at a time. The guide
      // entry is PUSHED first and the pattern parameters are removed from THAT
      // entry, so the pattern page the reader came from keeps its own address
      // and browser Back can return to it exactly as it was.
      writeGuideViewUrlState({ guide: view.slug, mode: view.kind, section: view.sectionId ?? null }, 'push');
      clearPatternUrlState();
      clearLongformTopicParam();
    } else if (view.kind === 'pattern') {
      // Mirror of the guide branch: push the pattern entry, then remove the
      // guide keys from it. The guide entry behind it keeps its own address,
      // so browser Back still returns to the handbook the reader left.
      writePatternUrlState({ pattern: view.slug, tab: view.tab ?? null }, 'push');
      clearGuideViewUrlState();
      // The view owns the landing topic; a jump made inside the reader has
      // already replaced this same parameter, so only a real view change
      // (another pattern, a tab, Back from a handbook) resets it here.
      if (view.topic) writeLongformTopicParam(view.topic);
      else clearLongformTopicParam();
    } else {
      clearPatternUrlState();
      clearLongformTopicParam();
    }
  }, [view]);

  // Leaving the door drops its deep-link parameters. A live-mount counter makes
  // that safe under React's development double-mount (mount → cleanup → mount):
  // the deferred clear only acts when nothing of this component is alive any
  // more, so it can never erase the `?pattern=` a reader arrived with.
  useEffect(() => {
    LIVE_DOORS.count += 1;
    return () => {
      LIVE_DOORS.count -= 1;
      window.setTimeout(() => {
        if (LIVE_DOORS.count > 0) return;
        clearGuideViewUrlState();
        clearPatternUrlState();
        clearLongformTopicParam();
      }, 0);
    };
  }, []);

  const darkHumor = profileResult?.status === 'ok' && profileResult.profile?.preferences.guideTone === 'dark-humor';
  // Complete-structure visibility: the search wall lists every canonical
  // record in every build, each behind its honest status badges.
  const results = useMemo(() => allLibraryPatterns().filter((pattern) => {
    if (family !== 'all' && !pattern.families.includes(family as never)) return false;
    if (strategy !== 'all' && !pattern.survivalStrategies.includes(strategy as never)) return false;
    if (attachmentContext !== 'all' && !pattern.attachmentContexts.includes(attachmentContext as never)) return false;
    const q = query.trim().toLowerCase();
    if (q) {
      const haystack = [pattern.title, pattern.shortTitle ?? '', pattern.description ?? '', ...pattern.aliases, ...pattern.families].join(' ').toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  }), [query, family, strategy, attachmentContext]);
  // The stage label of the open guide is derived from the editorial drafts
  // list at render time (ledger-authoritative), so entering the reader through
  // a pattern detail page shows the same honest stage as entering through the
  // drafts section. The click-time state is only a pre-load fallback.
  const previewedDraft =
    view.kind === 'brutal' || view.kind === 'recovery'
      ? editorialDrafts.find((entry) => (entry.kind === 'brutal-guide' || entry.kind === 'recovery-guide') && entry.slug === view.slug)
      : undefined;

  if (view.kind === 'family') {
    return (
      <FamilyDetailView
        familyId={view.familyId}
        onBack={() => setView({ kind: 'library' })}
        onOpenPattern={(slug) => {
          const ordered = allLibraryPatterns().filter((pattern) => pattern.families.includes(view.familyId as never)).map((pattern) => pattern.id);
          rememberPatternNavContext({ sourceType: 'family', orderedPatternIds: ordered, currentIndex: ordered.indexOf(getPatternBySlug(slug)?.id ?? '') });
          setView({ kind: 'pattern', slug, fromFamily: view.familyId });
        }}
      />
    );
  }
  if (view.kind === 'browse') {
    return (
      <BrowseAllView
        onBack={() => setView({ kind: 'library' })}
        onOpenPattern={(slug) => {
          const ordered = allLibraryPatterns().map((pattern) => pattern.id);
          rememberPatternNavContext({ sourceType: 'browse', orderedPatternIds: ordered, currentIndex: ordered.indexOf(getPatternBySlug(slug)?.id ?? '') });
          setView({ kind: 'pattern', slug });
        }}
      />
    );
  }
  if (view.kind === 'genre') {
    const genre = getBrowseGenre(view.genreId);
    if (!genre) {
      return (
        <main className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6 md:p-10">
          <p role="alert" className="rounded-2xl border border-red-300/30 bg-red-300/[0.05] p-4 text-sm text-red-200">Unknown genre. Back to the library to keep browsing.</p>
          <button type="button" onClick={() => setView({ kind: 'library' })} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Back to Pattern Dynamics</button>
        </main>
      );
    }
    // Neighbors walk the genre's own order (every record, honestly badged),
    // so ‹ Previous / Next › stays inside the genre the reader is browsing.
    const visibleIds = genre.patternIds.filter((id) => getPatternById(id) !== null);
    return (
      <GenreDetailView
        genre={genre}
        onBack={() => setView({ kind: 'library' })}
        onOpenPattern={(slug) => {
          rememberPatternNavContext({ sourceType: 'genre', orderedPatternIds: visibleIds, currentIndex: visibleIds.indexOf(getPatternBySlug(slug)?.id ?? '') });
          setView({ kind: 'pattern', slug });
        }}
      />
    );
  }
  if (view.kind === 'dashboard') {
    // §17: editorial tooling — DEV-only mount. Production never reaches this
    // branch (the only entry point is a DEV-gated button below).
    return (
      <PatternContentDashboard
        onBack={() => setView({ kind: 'library' })}
        onNavigate={onNavigate}
        onOpenPattern={(slug) => setView({ kind: 'pattern', slug, preview: true })}
      />
    );
  }
  if (view.kind === 'pattern') {
    return (
      <PatternDynamicsDetail
        slug={view.slug}
        preview={view.preview}
        initialTab={view.tab}
        initialTopic={view.topic ?? null}
        backLabel={view.fromFamily ? PATTERN_FAMILIES[view.fromFamily as keyof typeof PATTERN_FAMILIES]?.label ?? 'Family' : 'Pattern Dynamics'}
        onBack={() => setView(view.fromFamily ? { kind: 'family', familyId: view.fromFamily } : { kind: 'library' })}
        onOpenPattern={(slug) => setView({ kind: 'pattern', slug, fromFamily: view.fromFamily })}
        onOpenGenre={(genreId) => setView({ kind: 'genre', genreId })}
        onOpenBrutal={(slug, options) => {
          setGuideMode('brutal', true);
          setView({ kind: 'brutal', slug, preview: options?.preview, sectionId: options?.sectionId ?? null, resume: options?.resume, origin: { patternSlug: view.slug, tab: 'satire' }, handbookView: defaultHandbookView() });
        }}
        onOpenRecovery={(slug, options) => {
          setGuideMode('recovery', true);
          setView({ kind: 'recovery', slug, preview: options?.preview, sectionId: options?.sectionId ?? null, resume: options?.resume, origin: { patternSlug: view.slug, tab: 'recovery' }, handbookView: defaultHandbookView() });
        }}
        onNavigate={onNavigate}
      />
    );
  }
  if (view.kind === 'brutal') {
    return (
      <PatternHandbookView
        mode="brutal"
        slug={view.slug}
        preview={view.preview}
        stageLabel={previewedDraft?.stageLabel ?? previewStageLabel}
        initialSectionId={view.sectionId ?? null}
        resume={view.resume}
        origin={view.origin ?? { patternSlug: view.slug, tab: 'satire' }}
        defaultView={view.handbookView ?? defaultHandbookView()}
        onBack={() => backToHandbookOrigin(view.origin, 'brutal')}
        onViewChange={(next) => setView((previous) => (previous.kind === 'brutal' ? { ...previous, handbookView: next } : previous))}
        onSwitchMode={(next, slug, options) => {
          setGuideMode(next, true);
          setView({ kind: next, slug, preview: options?.preview ?? view.preview, sectionId: options?.sectionId ?? null, resume: options?.resume, origin: view.origin, handbookView: view.handbookView ?? defaultHandbookView() });
        }}
        onOpenPattern={(slug) => setView({ kind: 'pattern', slug })}
        onNavigate={onNavigate}
      />
    );
  }
  if (view.kind === 'recovery') {
    return (
      <PatternHandbookView
        mode="recovery"
        slug={view.slug}
        preview={view.preview}
        stageLabel={previewedDraft?.stageLabel ?? previewStageLabel}
        initialSectionId={view.sectionId ?? null}
        resume={view.resume}
        origin={view.origin ?? { patternSlug: view.slug, tab: 'recovery' }}
        defaultView={view.handbookView ?? defaultHandbookView()}
        onBack={() => backToHandbookOrigin(view.origin, 'recovery')}
        onViewChange={(next) => setView((previous) => (previous.kind === 'recovery' ? { ...previous, handbookView: next } : previous))}
        onSwitchMode={(next, slug, options) => {
          setGuideMode(next, true);
          setView({ kind: next, slug, preview: options?.preview ?? view.preview, sectionId: options?.sectionId ?? null, resume: options?.resume, origin: view.origin, handbookView: view.handbookView ?? defaultHandbookView() });
        }}
        onOpenPattern={(slug) => setView({ kind: 'pattern', slug })}
        onNavigate={onNavigate}
      />
    );
  }

  const brutalGuides = darkHumor ? listPublishedBrutalGuides() : [];
  const suggestions = discoveryAnswers ? suggestPatternsFromDiscovery(discoveryAnswers) : [];

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-widest text-indigo-300">Pattern Dynamics</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">Patterns, guides, and what to do instead</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
          Recognize a pattern, see what may drive it, read the satirical version if you want it, then flip to the recovery counterpart. Patterns here are reflection lenses — never diagnoses, and never a list of who you are.
        </p>
      </header>

      {darkHumor && brutalGuides.length > 0 && (
        <section aria-labelledby="brutal-shortcut-heading" className="space-y-3 rounded-2xl border border-amber-300/20 bg-amber-300/[0.03] p-4 sm:p-5">
          <h2 id="brutal-shortcut-heading" className="flex items-center gap-2 text-lg font-bold text-white"><Skull size={18} className="text-amber-300" /> Brutal guides <span className="rounded-full border border-amber-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">Satire</span></h2>
          <p className="text-xs text-slate-400">Shown more prominently because you picked dark humor in your profile. Always labeled as satire.</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {brutalGuides.map((guide) => (
              <li key={guide.id}>
                <button type="button" onClick={() => setView({ kind: 'brutal', slug: guide.slug })} className="min-h-11 w-full rounded-xl border border-white/10 px-3 text-left text-sm text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                  {guide.title} <span className="block text-xs text-slate-500">{guide.subtitle}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="family-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="family-heading" className="text-lg font-bold text-white">Explore by family</h2>
          <button type="button" onClick={() => setView({ kind: 'browse' })} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold uppercase tracking-wider text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            Browse all patterns <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
        <p className="max-w-2xl text-xs leading-relaxed text-slate-400">Families are loose lenses for browsing — a pattern can live in more than one, and none of them describes a type of person.</p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {PATTERN_FAMILY_IDS.map((familyId) => {
            const familyPatterns = allLibraryPatterns().filter((pattern) => pattern.families.includes(familyId));
            const family = PATTERN_FAMILIES[familyId];
            // Handbook coverage is resolved per pattern (published guides, then
            // the DEV-only draft registry), so the family card can state how
            // much of the family already has manuscripts attached instead of
            // making that discoverable only pattern by pattern.
            const withHandbooks = familyPatterns.filter((pattern) => {
              const availability = handbookAvailabilityForPattern(pattern);
              return availability.published.brutal || availability.published.recovery || availability.draft.brutal || availability.draft.recovery;
            }).length;
            return (
              <li key={familyId}>
                <button type="button" onClick={() => setView({ kind: 'family', familyId })} className="min-h-20 w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                  <strong className="text-sm text-white">{family.label}</strong>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-400">{family.blurb}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-slate-300">{familyPatterns.length} pattern{familyPatterns.length === 1 ? '' : 's'}</span>
                    {withHandbooks > 0 && (
                      <span className="rounded-full border border-amber-300/25 px-2 py-0.5 text-[10px] text-amber-200">{withHandbooks} with handbooks</span>
                    )}
                    {familyPatterns.slice(0, 2).map((sample) => <span key={sample.id} className="text-[10px] text-slate-500">{sample.shortTitle ?? sample.title}</span>)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="genre-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="genre-heading" className="text-lg font-bold text-white">Explore by handbook genre</h2>
          <button type="button" onClick={() => setView({ kind: 'browse' })} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold uppercase tracking-wider text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            Browse all patterns <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
        <p className="max-w-2xl text-xs leading-relaxed text-slate-400">Genres are the handbook production collections — pick one to see its patterns, their handbooks, and their video and audio.</p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {BROWSE_GENRES.map((genre) => {
            // Complete-structure visibility: every genre record, honestly badged.
            const genrePatterns = genre.patternIds
              .map((id) => getPatternById(id))
              .filter((pattern): pattern is NonNullable<typeof pattern> => pattern !== null);
            const withHandbooks = genrePatterns.filter((pattern) => {
              const availability = handbookAvailabilityForPattern(pattern);
              return availability.published.brutal || availability.published.recovery || availability.draft.brutal || availability.draft.recovery;
            }).length;
            const withMedia = genrePatterns.filter((pattern) => mediaForPattern(pattern.id).length > 0).length;
            return (
              <li key={genre.genreId}>
                <button type="button" onClick={() => {
                  rememberPatternNavContext({ sourceType: 'genre', orderedPatternIds: genrePatterns.map((pattern) => pattern.id), currentIndex: 0 });
                  setView({ kind: 'genre', genreId: genre.genreId });
                }} className="min-h-20 w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                  <strong className="text-sm text-white">{genre.genreTitle}</strong>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-400">{genre.genreDescription}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-slate-300">{genrePatterns.length} pattern{genrePatterns.length === 1 ? '' : 's'}</span>
                    {withHandbooks > 0 && (
                      <span className="rounded-full border border-amber-300/25 px-2 py-0.5 text-[10px] text-amber-200">{withHandbooks} with handbooks</span>
                    )}
                    {withMedia > 0 && (
                      <span className="rounded-full border border-cyan-300/25 px-2 py-0.5 text-[10px] text-cyan-200">{withMedia} with media</span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="library-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="library-heading" className="text-lg font-bold text-white">Search all patterns</h2>
          <button type="button" onClick={() => setShowDiscovery((open) => !open)} aria-expanded={showDiscovery} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold uppercase tracking-wider text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            <Compass size={15} aria-hidden="true" /> Help me find what fits
          </button>
        </div>
        {!showDiscovery && !query && family === 'all' && strategy === 'all' && attachmentContext === 'all' && (
          <p className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-xs leading-relaxed text-slate-400">
            You can browse by family above, search directly, or start with what happens when you feel stressed or disconnected. Nothing is scored, saved, or diagnosed — orientation only.
          </p>
        )}

        {showDiscovery && (
          <div className="space-y-4 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.03] p-4 sm:p-5">
            <p className="text-sm text-slate-300">Two quick questions. This returns suggestions to explore — never results, never a diagnosis.</p>
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-slate-200">When something feels threatening, do you tend to move…</legend>
              {(['toward', 'away', 'against', 'within', 'varies'] as const).map((option) => (
                <label key={option} className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 focus-within:ring-2 focus-within:ring-cyan-300">
                  <input type="radio" name="dynamics-discovery-direction" checked={discoveryAnswers?.direction === option} onChange={() => setDiscoveryAnswers((prev) => ({ ...(prev ?? { aim: 'keep-the-peace' as const }), direction: option }))} className="h-4 w-4 accent-cyan-400" />
                  <span>{option === 'toward' ? 'Toward it' : option === 'away' ? 'Away from it' : option === 'against' ? 'Against it' : option === 'within' ? 'Inward, on myself' : 'It varies'}</span>
                </label>
              ))}
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-slate-200">And the move is mostly trying to…</legend>
              {([['keep-the-peace', 'Keep the peace'], ['stay-out-of-reach', 'Stay out of reach'], ['hold-the-line', 'Hold the line'], ['make-sense-of-it', 'Make sense of it'], ['get-closer', 'Get closer']] as const).map(([value, label]) => (
                <label key={value} className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 focus-within:ring-2 focus-within:ring-cyan-300">
                  <input type="radio" name="dynamics-discovery-aim" checked={discoveryAnswers?.aim === value} onChange={() => setDiscoveryAnswers((prev) => ({ ...(prev ?? { direction: 'varies' as const }), aim: value }))} className="h-4 w-4 accent-cyan-400" />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
            {suggestions.length > 0 ? (
              <ul className="space-y-2">
                {suggestions.map(({ pattern, reason }) => (
                  <li key={pattern.id}>
                    <button type="button" onClick={() => { rememberPatternNavContext({ sourceType: 'discovery', orderedPatternIds: suggestions.map((entry) => entry.pattern.id), currentIndex: suggestions.findIndex((entry) => entry.pattern.slug === pattern.slug) }); setView({ kind: 'pattern', slug: pattern.slug }); }} className="min-h-14 w-full rounded-xl border border-white/10 px-3 py-2 text-left hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                      <strong className="text-sm text-white">{pattern.title}</strong>
                      <span className="block text-xs text-slate-400">{reason} Suggestion, not a result.</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">Pick both answers to see suggestions.</p>
            )}
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1 text-xs text-slate-400">
            <span>Search</span>
            <span className="flex min-h-11 items-center gap-2 rounded-lg border border-white/10 bg-slate-950 px-2">
              <Search size={15} aria-hidden="true" className="text-cyan-200" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. fawn, distance, comparing" className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white focus:outline-none" />
            </span>
          </label>
          <label className="space-y-1 text-xs text-slate-400">
            <span>Family</span>
            <select aria-label="Filter patterns by family" value={family} onChange={(event) => setFamily(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
              <option value="all">All families</option>
              {PATTERN_FAMILY_IDS.map((id) => <option key={id} value={id}>{PATTERN_FAMILIES[id].label}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs text-slate-400">
            <span>Survival strategy (lens)</span>
            <select aria-label="Filter patterns by survival strategy lens" value={strategy} onChange={(event) => setStrategy(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
              <option value="all">All strategies</option>
              {SURVIVAL_STRATEGY_IDS.map((id) => <option key={id} value={id}>{SURVIVAL_STRATEGY_LABELS[id]}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs text-slate-400">
            <span>Attachment context</span>
            <select aria-label="Filter patterns by attachment context" value={attachmentContext} onChange={(event) => setAttachmentContext(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
              <option value="all">All contexts</option>
              {ATTACHMENT_CONTEXT_IDS.map((id) => <option key={id} value={id}>{ATTACHMENT_CONTEXT_LABELS[id]}</option>)}
            </select>
          </label>
        </div>
        <p className="text-xs leading-relaxed text-slate-500">{SURVIVAL_STRATEGY_FRAMEWORK_NOTE}</p>

        {results.length === 0 ? (
          <p role="status" className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">No patterns match those filters. Try removing one.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {results.map((pattern) => (
              <li key={pattern.id}>
                <button type="button" onClick={() => { rememberPatternNavContext({ sourceType: 'search', orderedPatternIds: results.map((entry) => entry.id), currentIndex: results.findIndex((entry) => entry.slug === pattern.slug) }); setView({ kind: 'pattern', slug: pattern.slug }); }} className="min-h-16 w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-sm text-white">{pattern.title}</strong>
                    <span className="flex flex-wrap gap-1">{pattern.families.slice(0, 2).map((id) => <span key={id} className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-slate-300">{PATTERN_FAMILIES[id]?.label ?? id}</span>)}</span>
                  </span>
                  {pattern.description && <span className="mt-1 block text-xs leading-relaxed text-slate-400">{pattern.description}</span>}
                  {!pattern.published && <span className="mt-1 block text-[10px] uppercase tracking-wider text-slate-400">Not published</span>}
                  {resolveGuideDisplayStatus({ published: pattern.published, contentStatus: pattern.status }).reviewPending && pattern.editorialReviewRequired && <span className="mt-1 block text-[10px] uppercase tracking-wider text-amber-300">Draft — editorial review pending</span>}
                  <AvailabilityDots pattern={pattern} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Rendered while the drafts are still loading too: the section is the
          only honest signal that the imported preview exists at all, and
          parsing the whole imported library takes a moment in development
          (148 manuscripts, one module each). */}
      {(draftsLoading || draftsError !== null || editorialDrafts.length > 0) && (
        <section aria-labelledby="editorial-drafts-heading" className="space-y-3 rounded-2xl border border-dashed border-amber-300/30 bg-amber-300/[0.02] p-4 sm:p-5">
          <h2 id="editorial-drafts-heading" className="text-lg font-bold text-white">Editorial drafts <span className="rounded-full border border-amber-300/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">Review preview</span></h2>
          <p className="text-xs leading-relaxed text-slate-400">Unpublished editorial imports — each badge shows its editorial-ledger stage. Drafts render with the same honest badges everywhere; nothing here is approved or published.</p>
          {draftsError !== null && (
            <p role="alert" className="rounded-xl border border-red-300/30 bg-red-300/[0.05] p-3 text-xs leading-relaxed text-red-200">
              Editorial draft sources failed to load — preview unavailable, no fallback shown: {draftsError}
            </p>
          )}
          {draftsLoading && <p role="status" className="text-xs text-slate-500">Loading editorial drafts…</p>}
          <ul className="grid gap-2 sm:grid-cols-2">
            {editorialDrafts.map((draft) => (
              <li key={`${draft.kind}:${draft.id}`}>
                <button
                  type="button"
                  onClick={() => {
                    if (draft.kind === 'brutal-guide') {
                      setPreviewStageLabel(draft.stageLabel);
                      setView({ kind: 'brutal', slug: draft.slug, preview: true });
                    } else if (draft.kind === 'recovery-guide') {
                      // A recovery manuscript is a GUIDE slug, never a pattern
                      // slug: opening it as a pattern would resolve nothing.
                      setPreviewStageLabel(draft.stageLabel);
                      setView({ kind: 'recovery', slug: draft.slug, preview: true });
                    } else {
                      setView({ kind: 'pattern', slug: draft.slug, preview: true });
                    }
                  }}
                  className="min-h-16 w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm text-white">{draft.title}</strong>
                    <span className="rounded-full border border-amber-300/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">{draft.kind === 'brutal-guide' ? 'Satirical guide' : draft.kind === 'recovery-guide' ? 'Recovery guide' : 'Pattern'}</span>
                  </span>
                  {draft.subtitle && <span className="mt-1 block text-xs leading-relaxed text-slate-400">{draft.subtitle}</span>}
                  <span className="mt-1 flex flex-wrap gap-1">
                    <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-slate-300">{draft.stageLabel}</span>
                    {draft.editorialReviewRequired && resolveGuideDisplayStatus({ published: draft.published, contentStatus: draft.contentStatus as PatternContentStatus }).reviewPending && <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-slate-300">Editorial review required</span>}
                    {!draft.published && <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-slate-300">Not published</span>}
                    {draft.sectionCount !== undefined && <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-slate-300">{draft.sectionCount} sections</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {import.meta.env.DEV && (
        <section aria-labelledby="editorial-dashboard-heading" className="rounded-2xl border border-dashed border-amber-300/30 bg-amber-300/[0.02] p-4 sm:p-5">
          <h2 id="editorial-dashboard-heading" className="text-lg font-bold text-white">Pattern content dashboard <span className="rounded-full border border-amber-300/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">Development preview</span></h2>
          <p className="mb-3 mt-1 text-xs leading-relaxed text-slate-400">Editorial completeness for every canonical record — page content status, never person psychology. Not visible in production.</p>
          <button type="button" onClick={() => setView({ kind: 'dashboard' })} className="min-h-11 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold uppercase tracking-wider text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Open the content dashboard</button>
        </section>
      )}

      <section aria-labelledby="classic-heading" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 p-4 sm:p-5">
        <div>
          <h2 id="classic-heading" className="text-lg font-bold text-white">Classic Pattern Dictionary</h2>
          <p className="text-sm text-slate-400">The long-form editorial library with tone profiles, pairings, and roadmaps.</p>
        </div>
        <button type="button" onClick={() => onNavigate('patterns')} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          Open the classic library <ArrowRight size={14} aria-hidden="true" />
        </button>
      </section>
    </main>
  );
}
