import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Compass, Heart, ListFilter, Search, Sparkles } from 'lucide-react';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import {
  PRACTICE_ATTACHMENT_CONTEXT_LABELS,
  PRACTICE_ATTACHMENT_CONTEXTS,
  PRACTICE_CATEGORIES,
  PRACTICE_CATEGORY_LABELS,
  PRACTICE_DURATION_BAND_LABELS,
  PRACTICE_INTENSITY_LABELS,
  PRACTICE_SITUATIONS,
  practiceDurationBand,
  type GuidedPractice,
  type PracticeAttachmentContext,
  type PracticeDurationBand,
  type PracticeSituationId,
} from '../../lib/practices/guidedPractice';
import { PRACTICE_LIBRARY, getLibraryPracticeBySlug } from '../../lib/practices/library/index';
import { pickPractices, type PracticeRecommendation } from '../../lib/practices/practiceRecommendations';
import { useAuth } from '../../context/AuthContext';
import { MicroFeedback } from '../feedback/MicroFeedback';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { listPracticeFavorites, listPracticeHistory, togglePracticeFavorite } from '../../lib/practices/practiceStorage';
import { PracticePlayer, type PracticePlayerMode } from './PracticePlayer';

type View = 'chooser' | 'browse';

interface GuidedPracticesProps {
  onNavigate: (tab: TabType) => void;
  /** Slug passed down from a search result or handoff; opened once, then consumed. */
  initialSlug?: string;
  onConsumeInitialSlug?: () => void;
}

const TIME_CHOICES: { band: PracticeDurationBand; label: string }[] = [
  { band: 'short', label: 'Under 2 minutes' },
  { band: 'medium', label: 'About 5 minutes' },
  { band: 'long', label: '10+ minutes' },
];

// The chooser's second question, phrased as a need rather than a state.
const NEED_SITUATIONS: PracticeSituationId[] = [
  'slow-down',
  'flooded',
  'spiraling',
  'reassurance-again',
  'angry',
  'reactive-message',
  'need-space',
  'shutdown',
  'pulling-away',
  'boundary',
  'repair',
  'symptom-stress',
];

// The chooser's first question: a small, concrete set of what is strongest now.
const STRONGEST_SITUATIONS: PracticeSituationId[] = [
  'flooded',
  'spiraling',
  'angry',
  'shutdown',
  'numb-disconnected',
  'pulling-away',
  'trapped-overwhelmed',
  'slow-down',
];

export function GuidedPractices({ onNavigate, initialSlug, onConsumeInitialSlug }: GuidedPracticesProps) {
  const auth = useAuth();
  const owner = useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);
  const [view, setView] = useState<View>('chooser');
  const [situation, setSituation] = useState<PracticeSituationId | undefined>(undefined);
  const [need, setNeed] = useState<PracticeSituationId | undefined>(undefined);
  const [context, setContext] = useState<PracticeAttachmentContext>('none');
  const [band, setBand] = useState<PracticeDurationBand | undefined>(undefined);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<{ practice: GuidedPractice; mode: PracticePlayerMode } | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);

  const reloadFavorites = useCallback(() => {
    if (!owner) { setFavoriteIds([]); return; }
    const favorites = listPracticeFavorites(owner);
    setFavoriteIds(favorites.status === 'ok' ? favorites.value.map((favorite) => favorite.practiceId) : []);
  }, [owner]);

  useEffect(() => { reloadFavorites(); }, [reloadFavorites]);

  // Deep link from unified search or a contextual handoff: open a specific practice once.
  useEffect(() => {
    if (!initialSlug) return;
    const match = getLibraryPracticeBySlug(initialSlug);
    if (match) setActive({ practice: match, mode: 'read' });
    onConsumeInitialSlug?.();
  }, [initialSlug, onConsumeInitialSlug]);

  // "Need" is more specific than "strongest", so it takes precedence when both are set.
  const effectiveSituation = need ?? situation;

  const recommendations: PracticeRecommendation[] = useMemo(
    () => pickPractices(PRACTICE_LIBRARY, {
      ...(effectiveSituation ? { situation: effectiveSituation } : {}),
      ...(context !== 'none' ? { attachmentContext: context } : {}),
      ...(band ? { durationBand: band } : {}),
    }),
    [effectiveSituation, context, band],
  );

  const browseList = useMemo(() => {
    const term = query.trim().toLowerCase();
    return PRACTICE_LIBRARY
      .filter((practice) => categoryFilter === 'all' || practice.category === categoryFilter)
      .filter((practice) => {
        if (!term) return true;
        const haystack = `${practice.title} ${practice.shortTitle ?? ''} ${practice.description} ${practice.keywords.join(' ')}`.toLowerCase();
        return haystack.includes(term);
      })
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [categoryFilter, query]);

  const favorites = useMemo(
    () => favoriteIds.map((id) => PRACTICE_LIBRARY.find((practice) => practice.id === id)).filter((practice): practice is GuidedPractice => Boolean(practice)),
    [favoriteIds],
  );

  const recentIds = useMemo(() => {
    if (!owner) return [] as string[];
    const history = listPracticeHistory(owner);
    if (history.status !== 'ok') return [];
    const seen = new Set<string>();
    const ordered: string[] = [];
    for (const entry of history.value) {
      if (seen.has(entry.practiceId)) continue;
      seen.add(entry.practiceId);
      ordered.push(entry.practiceId);
    }
    return ordered.slice(0, 5);
  }, [owner, refreshTick]);

  const recent = useMemo(
    () => recentIds.map((id) => PRACTICE_LIBRARY.find((practice) => practice.id === id)).filter((practice): practice is GuidedPractice => Boolean(practice)),
    [recentIds],
  );

  const handleFavorite = useCallback((practiceId: string) => {
    if (!owner) return;
    const result = togglePracticeFavorite(owner, practiceId);
    if (result.status === 'ok') reloadFavorites();
  }, [owner, reloadFavorites]);

  const open = (practice: GuidedPractice, mode: PracticePlayerMode) => setActive({ practice, mode });

  const card = (practice: GuidedPractice, keyPrefix = '') => {
    const favorited = favoriteIds.includes(practice.id);
    return (
      <li key={`${keyPrefix}${practice.id}`} className="rounded-2xl border border-white/10 bg-black/25 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">{PRACTICE_CATEGORY_LABELS[practice.category]} · {PRACTICE_DURATION_BAND_LABELS[practiceDurationBand(practice)]}</p>
            <h3 className="mt-1 text-base font-bold text-white">{practice.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">{practice.description}</p>
            <p className="mt-1 text-xs text-slate-500">{PRACTICE_INTENSITY_LABELS[practice.intensity]} · {practice.steps.length} steps</p>
          </div>
          <button type="button" onClick={() => handleFavorite(practice.id)} disabled={!owner} aria-pressed={favorited} aria-label={favorited ? `Remove ${practice.title} from saved practices` : `Save ${practice.title}`} className={`grid min-h-11 min-w-11 place-items-center rounded-xl border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:opacity-50 ${favorited ? 'border-rose-300/40 bg-rose-400/10 text-rose-200' : 'border-white/10 text-slate-300'}`}><Heart size={16} fill={favorited ? 'currentColor' : 'none'} /></button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => open(practice, 'read')} className="min-h-11 rounded-xl bg-cyan-800/50 px-4 text-xs font-bold text-cyan-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Read it</button>
          <button type="button" onClick={() => open(practice, 'guided')} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Guide me</button>
        </div>
      </li>
    );
  };

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-300"><Compass size={16} /> Guided Practices</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-5xl">What could help right now?</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-300">Short, specific practices you can read or be walked through. Regulation helps you respond more clearly. It does not require you to tolerate conditions that keep harming you.</p>
        <div role="tablist" aria-label="Practice view" className="flex gap-2">
          <button type="button" role="tab" aria-selected={view === 'chooser'} onClick={() => setView('chooser')} className={`min-h-11 rounded-xl px-4 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${view === 'chooser' ? 'bg-white/10 text-white' : 'border border-white/10 text-slate-300'}`}>Help me pick</button>
          <button type="button" role="tab" aria-selected={view === 'browse'} onClick={() => setView('browse')} className={`min-h-11 rounded-xl px-4 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${view === 'browse' ? 'bg-white/10 text-white' : 'border border-white/10 text-slate-300'}`}>Browse all</button>
        </div>
      </header>

      {(favorites.length > 0 || recent.length > 0) && (
        <section className="grid gap-4 lg:grid-cols-2">
          {favorites.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-rose-300/15 bg-rose-300/[0.03] p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-white"><Heart size={15} /> Saved practices</h2>
              <ul className="space-y-2">{favorites.map((practice) => <li key={`fav-${practice.id}`}><button type="button" onClick={() => open(practice, 'read')} className="min-h-11 w-full rounded-xl border border-white/10 px-3 text-left text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{practice.title}</button></li>)}</ul>
            </div>
          )}
          {recent.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <h2 className="text-sm font-bold text-white">Recently opened</h2>
              <ul className="space-y-2">{recent.map((practice) => <li key={`recent-${practice.id}`}><button type="button" onClick={() => open(practice, 'guided')} className="min-h-11 w-full rounded-xl border border-white/10 px-3 text-left text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{practice.title}</button></li>)}</ul>
            </div>
          )}
        </section>
      )}

      {view === 'chooser' ? (
        <>
          <section aria-labelledby="situation-heading" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-4 sm:p-5">
            <div>
              <h2 id="situation-heading" className="text-lg font-bold text-white">What’s strongest right now?</h2>
              <p className="text-xs text-slate-500">Pick the closest thing. This filters the library — it is not an assessment, and it is not sent anywhere.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {STRONGEST_SITUATIONS.map((id) => {
                const label = PRACTICE_SITUATIONS.find((entry) => entry.id === id)?.label ?? id;
                return <button key={id} type="button" aria-pressed={situation === id} onClick={() => setSituation(situation === id ? undefined : id)} className={`min-h-11 rounded-xl border px-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${situation === id ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-200'}`}>{label}</button>;
              })}
            </div>
          </section>

          <section aria-labelledby="need-heading" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-4 sm:p-5">
            <div>
              <h2 id="need-heading" className="text-lg font-bold text-white">What do you need most?</h2>
              <p className="text-xs text-slate-500">Optional. Pick one, or leave it blank.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {NEED_SITUATIONS.map((id) => {
                const label = PRACTICE_SITUATIONS.find((entry) => entry.id === id)?.label ?? id;
                return <button key={id} type="button" aria-pressed={need === id} onClick={() => setNeed(need === id ? undefined : id)} className={`min-h-11 rounded-xl border px-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${need === id ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-200'}`}>{label}</button>;
              })}
            </div>
          </section>

          <section aria-labelledby="time-heading" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-4 sm:p-5">
            <div>
              <h2 id="time-heading" className="text-lg font-bold text-white">How much time do you have?</h2>
              <p className="text-xs text-slate-500">Optional. Longer is not better — short practices count.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {TIME_CHOICES.map((choice) => (
                <button key={choice.band} type="button" aria-pressed={band === choice.band} onClick={() => setBand(band === choice.band ? undefined : choice.band)} className={`min-h-11 rounded-xl border px-4 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${band === choice.band ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-200'}`}>{choice.label}</button>
              ))}
            </div>
            <label className="block space-y-1 text-xs text-slate-400 sm:max-w-sm">
              <span>Anything else about the situation? (optional)</span>
              <select aria-label="Optional context" value={context} onChange={(event) => setContext(event.target.value as PracticeAttachmentContext)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
                {PRACTICE_ATTACHMENT_CONTEXTS.map((value) => <option key={value} value={value}>{PRACTICE_ATTACHMENT_CONTEXT_LABELS[value]}</option>)}
              </select>
            </label>
          </section>

          <section aria-labelledby="suggested-heading" className="space-y-3">
            <h2 id="suggested-heading" className="flex items-center gap-2 text-lg font-bold text-white"><Sparkles size={17} /> Suggestions</h2>
            {effectiveSituation || context !== 'none' || band ? (
              <ul className="space-y-3">{recommendations.map((entry) => card(entry.practice, 'rec-'))}</ul>
            ) : (
              <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">Choose what is happening above, or browse everything. Nothing is suggested until you choose.</p>
            )}
            <p className="text-xs text-slate-500">These are BodySignal-authored practices tagged for what you selected. They are not a diagnosis, and none of your choices are sent anywhere.</p>
            <MicroFeedback surfaceId="guided-practices-chooser" question="Were these suggestions useful?" />
            <button type="button" onClick={() => setView('browse')} className="min-h-11 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Browse everything</button>
          </section>
        </>
      ) : (
        <section aria-labelledby="browse-heading" className="space-y-4">
          <h2 id="browse-heading" className="flex items-center gap-2 text-lg font-bold text-white"><ListFilter size={17} /> Browse all practices</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-slate-400">
              <span>Filter by category</span>
              <select aria-label="Filter practices by category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
                <option value="all">All categories</option>
                {PRACTICE_CATEGORIES.map((value) => <option key={value} value={value}>{PRACTICE_CATEGORY_LABELS[value]}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-xs text-slate-400">
              <span>Search practices</span>
              <span className="flex min-h-11 items-center gap-2 rounded-lg border border-white/10 bg-slate-950 px-2">
                <Search size={15} aria-hidden="true" className="text-cyan-200" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. space, flooding, repair" className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white focus:outline-none" />
              </span>
            </label>
          </div>
          {browseList.length === 0 ? (
            <p role="status" className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">No practices match that filter. Try a different word or category.</p>
          ) : (
            <ul className="space-y-3">{browseList.map((practice) => card(practice))}</ul>
          )}
        </section>
      )}

      <p className="pb-4 text-xs leading-relaxed text-slate-500">Practices are not a substitute for urgent medical or safety action. If you are in danger or something may not be safe, go to safety first.</p>

      {active && <PracticePlayer practice={active.practice} initialMode={active.mode} onClose={() => { setActive(null); reloadFavorites(); setRefreshTick((value) => value + 1); }} onNavigate={onNavigate} />}
    </main>
  );
}
