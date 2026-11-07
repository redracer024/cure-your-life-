// PlatformHomepage — the unified BodySignal front door (Concept A: Atlas).
//
// Design: Interactive Behavioral Atlas. Dark incumbent world (Space Grotesk /
// Inter / JetBrains Mono, cyan/indigo on near-black), constellation hero,
// genre regions, specimen patterns, bookshelf, cinema rail. No kickers above
// headings; mono labels are data (counts, plate numbers), not decoration.
//
// Data honesty rules (enforced here, not just documented):
//  - patterns: published-only in production (filterPublishedPatterns)
//  - handbooks: published guides only (listPublished*Guides)
//  - media: the registered mediaCatalog entries only; <video preload="none">,
//    no autoplay, nothing fetched until the visitor presses play
//  - discovery: the assessment registry's live/development statuses, verbatim
//  - navigation: existing tabs + existing bodysignal:* events only — no new
//    navigation system. Genre cards dispatch a genre deep-link event the app
//    shell handles; pattern/guide cards reuse the dynamics-open event.

import React, { useEffect, useMemo } from 'react';
import { ArrowRight, BookOpen, Compass, Film, Map, PlayCircle, Sparkles } from 'lucide-react';
import { HomeUnifiedSearch } from '../dashboard/HomeUnifiedSearch';
import type { UnifiedSearchResult } from '../../lib/search/unifiedSearch';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import {
  PATTERN_DYNAMICS_CATALOG,
  filterPublishedPatterns,
  listPublishedBrutalGuides,
  listPublishedRecoveryGuides,
} from '../../lib/patterns/catalog';
import { BROWSE_GENRES } from '../../lib/patterns/genreBrowse';
import { mediaCatalog } from '../../data/mediaCatalog';
import { listAssessmentDefinitions } from '../../lib/assessments/registry';
import { resolveHandbookGuideIdBySlug } from '../../lib/library/handbookCatalog';
import { HELP_NOW_GROUPS } from '../../lib/profile/homeEntries';
import { HOME_TOOL_ROUTES, type HomeToolId } from '../../lib/profile/homePersonalization';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { listRecentContent } from '../../lib/recent/recentContent';
import { openDoor, recentRecordToDoor } from '../../lib/navigation/doorNavigation';
import { registerCurrentDoor } from '../../lib/navigation/explorationOrigin';
import { requestAccountSync } from '../../lib/sync/syncSignal';

export interface PlatformHomepageProps {
  onNavigateToTab: (tab: TabType) => void;
  onSearch: (result: UnifiedSearchResult) => void;
}

// Six published patterns chosen for range across the map (not a ranking:
// pursuit, distance, caretaking, shame, meta, and the push-pull between).
const FEATURED_SLUGS = [
  'avoider',
  'anxious-clinger',
  'self-abandoner',
  'perfectionist',
  'intellectualizer',
  'fearful-avoidant',
] as const;

interface SkyNode {
  slug: string;
  x: number;
  y: number;
  dy: number;
  color: string;
}

// Positions hand-placed in a 600x440 viewBox with ≥56px label clearance.
const SKY_NODES: SkyNode[] = [
  { slug: 'avoider', x: 300, y: 84, dy: -20, color: '#22d3ee' },
  { slug: 'stonewaller', x: 468, y: 130, dy: -20, color: '#a3e635' },
  { slug: 'anxious-clinger', x: 512, y: 252, dy: 28, color: '#818cf8' },
  { slug: 'fearful-avoidant', x: 424, y: 348, dy: 28, color: '#f472b6' },
  { slug: 'emotional-flooder', x: 262, y: 372, dy: 28, color: '#f472b6' },
  { slug: 'chronic-procrastinator', x: 120, y: 330, dy: 28, color: '#a3e635' },
  { slug: 'chronic-comparer', x: 76, y: 220, dy: 28, color: '#fbbf24' },
  { slug: 'shame-bearer', x: 130, y: 118, dy: -20, color: '#f472b6' },
  { slug: 'perfectionist', x: 352, y: 148, dy: -20, color: '#f472b6' },
  { slug: 'self-abandoner', x: 200, y: 250, dy: 28, color: '#818cf8' },
  { slug: 'intellectualizer', x: 392, y: 200, dy: -20, color: '#a3e635' },
];

// Genre co-membership links between published patterns (the map's honesty:
// lines only where two published patterns share a browse genre).
const SKY_LINKS: [string, string][] = [
  ['avoider', 'stonewaller'],
  ['anxious-clinger', 'fearful-avoidant'],
  ['self-abandoner', 'perfectionist'],
  ['chronic-comparer', 'shame-bearer'],
  ['chronic-procrastinator', 'emotional-flooder'],
  ['chronic-comparer', 'self-abandoner'],
];

const WAYS_IN: { label: string; detail: string; tab: TabType }[] = [
  { label: 'Explore', detail: 'Symptoms, patterns, relationships, attachment.', tab: 'dictionary' },
  { label: 'Help Me Right Now', detail: 'Practical tools for a current situation.', tab: 'guidedPractices' },
  { label: 'Relationship Lab', detail: 'Messages, timelines, dynamics, safety.', tab: 'relationshipLab' },
  { label: 'My BodySignal', detail: 'Saved patterns, journal, your space.', tab: 'myBodySignal' },
];

function nodeBySlug(slug: string): SkyNode {
  const found = SKY_NODES.find((node) => node.slug === slug);
  if (!found) throw new Error(`Sky node missing for published pattern: ${slug}`);
  return found;
}

export function PlatformHomepage({ onNavigateToTab, onSearch }: PlatformHomepageProps) {
  const auth = useAuth();
  const recentOwner = useMemo(
    () => resolveListOwner(auth.authResolved, auth.authUser),
    [auth.authResolved, auth.authUser],
  );

  useEffect(() => {
    registerCurrentDoor({ type: 'home', id: 'home', label: 'Home' });
    return () => registerCurrentDoor(null);
  }, []);

  const recent = useMemo(() => {
    if (!recentOwner) return [];
    const loaded = listRecentContent(recentOwner);
    return loaded.status === 'ok' ? loaded.value.slice(0, 3) : [];
  }, [recentOwner]);

  const published = useMemo(() => filterPublishedPatterns({}), []);
  const totalPatterns = PATTERN_DYNAMICS_CATALOG.patterns.length;
  const featured = useMemo(
    () =>
      FEATURED_SLUGS.map((slug) => published.find((pattern) => pattern.slug === slug)).filter(
        (pattern): pattern is NonNullable<typeof pattern> => Boolean(pattern),
      ),
    [published],
  );
  const brutalGuides = useMemo(() => listPublishedBrutalGuides(), []);
  const recoveryGuides = useMemo(() => listPublishedRecoveryGuides(), []);
  const openHandbook = (slug: string) => {
    // The unified Library reads the same manuscript as a paged book.
    // If the slug resolves to no known guide, fall back to the existing
    // handbook deep link so the card never dead-ends.
    void resolveHandbookGuideIdBySlug(slug).then((guideId) => {
      if (guideId) {
        window.dispatchEvent(new CustomEvent('bodysignal:library-book-open', { detail: guideId }));
        return;
      }
      window.dispatchEvent(new CustomEvent('bodysignal:dynamics-open', { detail: `guide:${slug}` }));
    });
  };
  const assessments = useMemo(() => listAssessmentDefinitions(), []);
  const liveAssessments = assessments.filter((entry) => entry.status === 'live');
  const devAssessments = assessments.filter((entry) => entry.status !== 'live');

  const openRecent = (item: { kind: Parameters<typeof recentRecordToDoor>[0]['kind']; refId: string; title: string; tab: TabType }) => {
    const door = recentRecordToDoor({ kind: item.kind, refId: item.refId, title: item.title });
    if (door) {
      openDoor(door);
      requestAccountSync();
      return;
    }
    onNavigateToTab(item.tab);
  };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-10 overflow-y-auto p-4 sm:p-6 md:p-10">
      <style>{`.hp-clamp-4{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}`}</style>
      {/* Hero: identity + constellation */}
      <header className="grid items-center gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <h1 className="font-display text-4xl font-black leading-[1.02] text-white sm:text-5xl xl:text-6xl">
            Human behavior is complicated. <span className="text-cyan-300">Understanding it shouldn't be boring.</span>
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-slate-300">
            BodySignal maps {totalPatterns} recurring behavioral patterns across {BROWSE_GENRES.length} genres — with
            satirical handbooks to recognize them, practical recovery guides to change them, and media that makes them
            click. Patterns are lenses for reflection, never diagnoses.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigateToTab('patternDynamics')}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-slate-950 hover:bg-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <Map size={16} aria-hidden="true" /> Explore Patterns
            </button>
            <button
              type="button"
              onClick={() => onNavigateToTab('assessments')}
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/20 px-6 text-sm font-bold text-white hover:border-cyan-300/50 hover:text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <Compass size={16} aria-hidden="true" /> Discover your patterns
            </button>
          </div>
          <div className="max-w-xl">
            <label className="sr-only" htmlFor="home-global-search">Search BodySignal</label>
            <HomeUnifiedSearch onSelect={onSearch} />
          </div>
        </div>
        <div
          role="img"
          aria-label={`Map of the ${published.length} published patterns orbiting the reader, linked where they share a genre`}
          className="rounded-3xl border border-cyan-300/20 bg-[#080b12] p-2"
        >
          <svg viewBox="0 0 600 440" className="h-auto w-full">
            {SKY_LINKS.map(([a, b]) => {
              const n1 = nodeBySlug(a);
              const n2 = nodeBySlug(b);
              return <line key={`${a}-${b}`} x1={n1.x} y1={n1.y} x2={n2.x} y2={n2.y} stroke="rgba(103,232,249,0.35)" strokeWidth="1.5" />;
            })}
            <circle cx="300" cy="228" r="10" fill="#0e7490" className="motion-safe:animate-pulse" />
            <text x="300" y="262" textAnchor="middle" fill="#67e8f9" fontSize="12" fontFamily="JetBrains Mono, monospace" letterSpacing="2">YOU ARE HERE</text>
            {SKY_NODES.map((node) => (
              <g key={node.slug}>
                <circle cx={node.x} cy={node.y} r={node.slug === 'avoider' || node.slug === 'self-abandoner' ? 13 : 9} fill={node.color} opacity="0.9" />
                <text x={node.x} y={node.y + node.dy} textAnchor="middle" fill="#e2e8f0" fontSize="13" fontFamily="Inter, sans-serif">
                  {published.find((pattern) => pattern.slug === node.slug)?.title ?? node.slug}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </header>

      {/* Ways in: the four primary doors (labels pinned by navigation specs) */}
      <section aria-labelledby="ways-in-heading" className="space-y-3">
        <h2 id="ways-in-heading" className="font-display text-2xl font-black text-white">Start where you are</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {WAYS_IN.map((entry) => (
            <button
              key={entry.label}
              type="button"
              onClick={() => onNavigateToTab(entry.tab)}
              className="flex min-h-24 flex-col items-start justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-left hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <span>
                <strong className="block text-base font-black uppercase tracking-wide text-white">{entry.label}</strong>
                <span className="mt-1 block text-sm leading-relaxed text-slate-400">{entry.detail}</span>
              </span>
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-200">
                Open <ArrowRight size={15} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {recent.length > 0 && (
        <section aria-labelledby="continue-heading" className="space-y-3 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.025] p-4 sm:p-5">
          <h2 id="continue-heading" className="text-lg font-bold text-white">You were exploring</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((item) => (
              <li key={`${item.kind}-${item.refId}`}>
                <button
                  type="button"
                  onClick={() => openRecent(item)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-left text-sm text-slate-200 hover:border-cyan-200/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <PlayCircle size={17} aria-hidden="true" className="shrink-0 text-cyan-200" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-white">{item.title}</span>
                    <span className="block truncate text-xs text-slate-400">{item.subtitle ?? item.kind}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Nine genres: the registry, each card opening its genre view */}
      <section aria-labelledby="genres-heading" className="space-y-3">
        <h2 id="genres-heading" className="font-display text-2xl font-black text-white">Nine regions of the map</h2>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          The nine content genres, as the registry defines them. Each region names patterns; none of them is a box
          people go into.
        </p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {BROWSE_GENRES.map((genre) => {
            const visible = genre.patternIds.filter((id) => published.some((pattern) => pattern.id === id)).length;
            return (
              <li key={genre.genreId}>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:genre-open', { detail: genre.genreId }))}
                  className="min-h-20 w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <span className="font-mono text-[11px] uppercase tracking-widest text-cyan-300">
                    Genre {String(genre.order).padStart(2, '0')} · {visible} of {genre.patternIds.length} patterns open
                  </span>
                  <strong className="mt-1 block text-base text-white">{genre.genreTitle}</strong>
                  <span className="mt-1 block text-sm leading-relaxed text-slate-400">{genre.genreDescription}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Featured patterns: six published specimens, deep-linked */}
      <section aria-labelledby="featured-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="featured-heading" className="font-display text-2xl font-black text-white">Start with a familiar pattern</h2>
          <button
            type="button"
            onClick={() => onNavigateToTab('patternDynamics')}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold uppercase tracking-wider text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            All {published.length} published patterns <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          Six specimens from the published set of {published.length} (of {totalPatterns} cataloged). No rankings, no
          verdicts — each opens its full page: education, handbooks, media.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((pattern) => (
            <li key={pattern.id}>
              <button
                type="button"
                onClick={() => openDoor({ type: 'pattern', id: pattern.slug, label: pattern.title })}
                className="w-full rounded-2xl border border-white/10 bg-gradient-to-b from-indigo-500/[0.12] to-transparent p-5 text-left hover:border-indigo-300/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <span className="rounded-full border border-cyan-300/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan-200">Published</span>
                <strong className="mt-2 block text-lg text-white">{pattern.title}</strong>
                {pattern.description && <span className="mt-1 block text-sm leading-relaxed text-slate-400 hp-clamp-4">{pattern.description}</span>}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Handbook library: satire exposes, recovery repairs */}
      <section aria-labelledby="library-heading" className="space-y-3">
        <h2 id="library-heading" className="font-display text-2xl font-black text-white">Satire exposes it. Recovery repairs it.</h2>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          The published handbook pairs. Draft manuscripts never appear here — the editorial gate holds them until a
          human approves publication.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {brutalGuides.map((guide) => (
            <article key={guide.id} className="flex gap-4 rounded-2xl border border-white/10 bg-[#0a0e17] p-5">
              <div aria-hidden="true" className="grid w-12 flex-none place-items-center rounded-lg bg-amber-800 py-3 text-[11px] font-black uppercase text-amber-100" style={{ writingMode: 'vertical-rl' }}>Satire</div>
              <div>
                <h3 className="text-lg font-bold text-white">{guide.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{guide.subtitle}</p>
                <button
                  type="button"
                  onClick={() => openHandbook(guide.slug)}
                  className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-xs font-bold text-white hover:border-amber-300/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <BookOpen size={14} aria-hidden="true" /> Read the satire
                </button>
              </div>
            </article>
          ))}
          {recoveryGuides.map((guide) => (
            <article key={guide.id} className="flex gap-4 rounded-2xl border border-white/10 bg-[#0a0e17] p-5">
              <div aria-hidden="true" className="grid w-12 flex-none place-items-center rounded-lg bg-teal-800 py-3 text-[11px] font-black uppercase text-teal-100" style={{ writingMode: 'vertical-rl' }}>Recovery</div>
              <div>
                <h3 className="text-lg font-bold text-white">{guide.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{guide.subtitle}</p>
                <button
                  type="button"
                  onClick={() => openHandbook(guide.slug)}
                  className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-xs font-bold text-white hover:border-teal-300/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <BookOpen size={14} aria-hidden="true" /> Read the recovery
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Watch & Listen: the registered media catalog, nothing else */}
      <section aria-labelledby="media-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="media-heading" className="font-display text-2xl font-black text-white">Watch &amp; Listen</h2>
          <button
            type="button"
            onClick={() => onNavigateToTab('mediaCenter')}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold uppercase tracking-wider text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            Open the Media Center <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          The registered media catalog, exactly as it stands. New films and episodes appear here the moment they
          publish — nothing is listed before it exists.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {mediaCatalog.map((media) => (
            <li key={media.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0a0e17]">
              <div className="grid place-items-center gap-2 bg-gradient-to-br from-slate-800 to-amber-950 p-8 text-center">
                <Film size={28} aria-hidden="true" className="text-amber-200" />
                <p className="font-mono text-[11px] uppercase tracking-widest text-amber-200">{media.type} · Media Center</p>
              </div>
              <div className="space-y-2 p-5">
                <h3 className="text-lg font-bold text-white">{media.title}</h3>
                {media.description && <p className="text-sm leading-relaxed text-slate-400">{media.description}</p>}
                {(media.type === 'video' || media.type === 'audio') ? (
                  media.type === 'video' ? (
                    <video controls preload="none" src={media.url} className="mt-1 w-full rounded-xl border border-white/10 bg-black" aria-label={media.title} />
                  ) : (
                    <audio controls preload="none" src={media.url} className="mt-1 w-full" aria-label={media.title} />
                  )
                ) : (
                  <p className="text-sm text-slate-400">This entry opens in its collection — nothing to preview inline.</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Discovery: the assessment registry, honestly framed */}
      <section aria-labelledby="discovery-heading" className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-6">
        <h2 id="discovery-heading" className="font-display text-2xl font-black text-white">Discover your patterns</h2>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          Assessments are a discovery mechanism for a large catalog — never a diagnosis, never a verdict. The live
          assessment returns suggestions to explore.
        </p>
        <ul className="grid gap-2 sm:grid-cols-3">
          {liveAssessments.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => onNavigateToTab('assessments')}
                className="min-h-20 w-full rounded-2xl border border-cyan-300/25 bg-cyan-300/[0.04] p-4 text-left hover:bg-cyan-300/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <span className="rounded-full border border-cyan-300/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan-200">Live</span>
                <strong className="mt-1 block text-sm text-white">{entry.title}</strong>
              </button>
            </li>
          ))}
          {devAssessments.map((entry) => (
            <li key={entry.id} className="min-h-20 rounded-2xl border border-dashed border-white/15 p-4" aria-label={`${entry.title}: in development`}>
              <span className="rounded-full border border-white/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">In development</span>
              <strong className="mt-1 block text-sm text-slate-300">{entry.title}</strong>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => onNavigateToTab('assessments')}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold uppercase tracking-wider text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <Sparkles size={14} aria-hidden="true" /> Open discovery
        </button>
      </section>

      {/* How it works + approach */}
      <section aria-labelledby="journey-heading" className="space-y-3">
        <h2 id="journey-heading" className="font-display text-2xl font-black text-white">How BodySignal works</h2>
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Recognize', 'Enter from a pattern, a genre, a search, or a film.'],
            ['Read the satire', 'The exaggerated handbook makes the familiar funny — and visible.'],
            ['Practice recovery', 'The companion guide: small honest steps instead of the pattern.'],
            ['Follow the links', 'Related patterns and media. Most people hold several at once.'],
          ].map(([title, detail], index) => (
            <li key={title} className="rounded-2xl border border-white/10 p-4">
              <span className="font-mono text-xs text-cyan-300">0{index + 1}</span>
              <strong className="mt-1 block text-sm text-white">{title}</strong>
              <span className="mt-1 block text-sm leading-relaxed text-slate-400">{detail}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="approach-heading" className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-6">
        <h2 id="approach-heading" className="font-display text-2xl font-black text-white">Lenses, not labels</h2>
        <div className="mt-2 grid gap-2 text-sm leading-relaxed text-slate-300 sm:grid-cols-2">
          <p>Patterns are not diagnoses. A pattern describes something people do — never who someone is.</p>
          <p>Most people recognize several patterns, in different strengths, in different rooms of their life.</p>
          <p>Behavior is shaped by many interacting influences: history, body, context, other people, chance.</p>
          <p>Recognition is for reflection, not for labeling or shaming anyone — including yourself.</p>
        </div>
      </section>

      {/* Quick tools: the same route table the dashboard renders, fixed order */}
      <section aria-labelledby="quick-tools-heading" className="space-y-3">
        <h2 id="quick-tools-heading" className="font-display text-2xl font-black text-white">Quick tools</h2>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(HOME_TOOL_ROUTES) as HomeToolId[]).map((toolId) => {
            const route = HOME_TOOL_ROUTES[toolId];
            return (
              <button
                key={toolId}
                type="button"
                onClick={() => onNavigateToTab((route.tab ?? 'home') as TabType)}
                className="min-h-11 rounded-xl border border-white/10 bg-white/[0.03] px-4 text-xs font-semibold text-slate-200 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                {route.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Help now: the four honest situations, same table Home renders */}
      <section aria-labelledby="help-heading" className="space-y-3">
        <h2 id="help-heading" className="font-display text-2xl font-black text-white">Help me right now</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {HELP_NOW_GROUPS.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => onNavigateToTab(group.tab)}
              className="min-h-14 rounded-xl border border-white/10 bg-black/25 px-4 py-3 text-left text-sm text-slate-200 hover:border-cyan-200/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <span className="block font-semibold text-white">{group.label}</span>
              <span className="block text-xs text-slate-400">{group.detail}</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
