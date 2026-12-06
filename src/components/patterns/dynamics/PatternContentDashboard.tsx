// Pattern Content Dashboard (Phase 3 §17–§18, §36).
//
// EDITORIAL TOOLING — DEV-ONLY. Every consumer renders this behind
// import.meta.env.DEV; the component itself asserts nothing at runtime in
// production because it is never mounted there. Production leak rules:
// the dashboard reads the full canonical registry, which is why it may never
// appear outside development.
import React, { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { TabType } from '../../../hooks/useDictionaryNavigation';
import { PATTERN_DYNAMICS_CATALOG } from '../../../lib/patterns/catalog';
import type { PatternDefinition } from '../../../lib/patterns/canonicalPattern';
import {
  COMPLETENESS_COLUMN_LABELS,
  COMPLETENESS_STATE_LABELS,
  computePatternGaps,
  evaluatePatternCompleteness,
  type PatternCompleteness,
} from '../../../lib/patterns/contentCompleteness';
import { handbookAvailabilityForPattern } from '../../../lib/patterns/draftRegistry';
import { resolveSourceAnimalForPattern } from '../../../lib/patterns/seed/sourceAnimals';
import { PATTERN_FAMILIES, PATTERN_FAMILY_IDS } from '../../../lib/patterns/taxonomy';
import { AppBackButton } from '../../common/AppBackButton';
import { HandbookProductionBoard } from './HandbookProductionBoard';
import { HandbookChapterVideoPanel } from './HandbookChapterVideoPanel';
import { EditorialProductionWorkspace } from './EditorialProductionWorkspace';
import type { PatternContentStatus } from '../../../lib/patterns/canonicalPattern';

type DashboardSection = 'completeness' | 'handbook' | 'videos' | 'production';

const SECTION_TABS: { id: DashboardSection; label: string }[] = [
  { id: 'completeness', label: 'Content completeness' },
  { id: 'handbook', label: 'Handbook production' },
  { id: 'videos', label: 'Chapter videos' },
  { id: 'production', label: 'Production workspace' },
];

type SortKey = 'least-complete' | 'most-complete' | 'alphabetical' | 'family' | 'source-status';

const SORT_OPTIONS: { id: SortKey; label: string }[] = [
  { id: 'least-complete', label: 'Least complete' },
  { id: 'most-complete', label: 'Most complete' },
  { id: 'alphabetical', label: 'Alphabetical' },
  { id: 'family', label: 'Family' },
  { id: 'source-status', label: 'Source status' },
];

interface DashboardRow {
  pattern: PatternDefinition;
  completeness: PatternCompleteness;
  familyLabel: string;
  sourceStatus: string;
}

function buildRows(): DashboardRow[] {
  return PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => {
    const hasSourceAnimal = Boolean(resolveSourceAnimalForPattern(pattern.id));
    const familyLabel = PATTERN_FAMILIES[pattern.families[0] as keyof typeof PATTERN_FAMILIES]?.label ?? '—';
    return {
      pattern,
      completeness: evaluatePatternCompleteness(pattern, { hasSourceAnimal }),
      familyLabel,
      sourceStatus: pattern.sourceMaterialStatus ?? 'unknown',
    };
  });
}

function stateBadge(state: PatternCompleteness['metadata']): React.ReactNode {
  const cls =
    state === 'complete' ? 'text-emerald-200 border-emerald-300/30'
    : state === 'partial' ? 'text-amber-200 border-amber-300/30'
    : state === 'missing' ? 'text-red-200 border-red-300/30'
    : 'text-slate-500 border-white/10';
  return <span className={`inline-block rounded border px-1.5 py-0.5 text-[9px] uppercase tracking-wide ${cls}`}>{COMPLETENESS_STATE_LABELS[state]}</span>;
}

export interface PatternContentDashboardProps {
  onBack: () => void;
  onNavigate: (tab: TabType) => void;
  /** Opens the canonical detail page for a row (DEV/editorial route). */
  onOpenPattern: (slug: string) => void;
}

export function PatternContentDashboard({ onBack, onNavigate, onOpenPattern }: PatternContentDashboardProps) {
  const [section, setSection] = useState<DashboardSection>('completeness');
  const [query, setQuery] = useState('');
  const [familyFilter, setFamilyFilter] = useState('all');
  const [publicationFilter, setPublicationFilter] = useState('all');
  const [gapFilter, setGapFilter] = useState('all');
  const [sort, setSort] = useState<SortKey>('least-complete');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = buildRows().filter(({ pattern }) => {
      if (familyFilter !== 'all' && !pattern.families.includes(familyFilter as never)) return false;
      if (publicationFilter === 'draft' && pattern.published) return false;
      if (publicationFilter === 'published' && !pattern.published) return false;
      if (q) {
        const hay = [pattern.title, pattern.id, ...pattern.aliases].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const withGaps = filtered.map((row) => {
      const labels = COMPLETENESS_COLUMN_LABELS;
      const gaps = labels.filter(({ key }) => row.completeness[key] === 'missing' || row.completeness[key] === 'partial').map(({ label }) => label);
      return { ...row, gapLabels: gaps };
    });

    const gapFiltered = withGaps.filter((row) => {
      if (gapFilter === 'all') return true;
      if (gapFilter === 'missing-overview') return row.completeness.overview !== 'complete';
      if (gapFilter === 'missing-relationships') return row.completeness.relationships === 'missing';
      if (gapFilter === 'no-animal') return row.completeness.animal === 'not-applicable';
      if (gapFilter === 'no-tone') return row.completeness.seriousTone !== 'complete';
      if (gapFilter === 'no-brutal') return row.completeness.brutalGuide === 'missing';
      if (gapFilter === 'no-recovery') return row.completeness.recoveryGuide === 'missing';
      return true;
    });

    return gapFiltered.sort((a, b) => {
      if (sort === 'alphabetical') return a.pattern.title.localeCompare(b.pattern.title);
      if (sort === 'family') return a.familyLabel.localeCompare(b.familyLabel) || a.pattern.title.localeCompare(b.pattern.title);
      if (sort === 'source-status') {
        const order = ['written', 'written-thin', 'written-redo', 'written-rewrite', 'unwritten', 'mixed', 'unknown'];
        return order.indexOf(a.sourceStatus) - order.indexOf(b.sourceStatus) || a.pattern.title.localeCompare(b.pattern.title);
      }
      const cmp = a.completeness.aggregate - b.completeness.aggregate || a.pattern.title.localeCompare(b.pattern.title);
      return sort === 'least-complete' ? cmp : -cmp;
    });
  }, [query, familyFilter, publicationFilter, gapFilter, sort]);

  const published = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.published).length;
  const drafts = PATTERN_DYNAMICS_CATALOG.patterns.length - published;

  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 overflow-y-auto p-4 sm:p-6 md:p-10">
      <AppBackButton onBack={onBack} label="Pattern Dynamics" ariaLabel="Back to Pattern Dynamics" />
      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-widest text-amber-300">Editorial tooling — development only</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">Pattern content dashboard</h1>
        <p className="max-w-2xl text-xs leading-relaxed text-slate-400">
          Page completeness, never person psychology. Columns describe the PATTERN PAGE content state; they are not health, severity, progress, or risk of any person.
        </p>
        <p className="text-xs text-slate-500">{PATTERN_DYNAMICS_CATALOG.patterns.length} canonical records · {published} published · {drafts} draft · {PATTERN_FAMILY_IDS.length} families.</p>
      </header>

      <div className="flex flex-wrap gap-1.5">
        {SECTION_TABS.map(({ id, label }) => (
          <button key={id} type="button" onClick={() => setSection(id)} aria-pressed={section === id} className={`min-h-9 rounded-lg border px-3 text-[11px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${section === id ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300 hover:bg-white/5'}`}>
            {label}
          </button>
        ))}
      </div>

      {section === 'handbook' && <HandbookProductionBoard />}

      {section === 'videos' && <HandbookChapterVideoPanel />}

      {section === 'production' && <EditorialProductionWorkspace onBack={onBack} onOpenPattern={onOpenPattern} />}

      {section === 'completeness' && (<>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-xs text-slate-400">
          <span>Search</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="title or id…" className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white" />
        </label>
        <label className="space-y-1 text-xs text-slate-400">
          <span>Family</span>
          <select aria-label="Filter by family" value={familyFilter} onChange={(e) => setFamilyFilter(e.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
            <option value="all">All families</option>
            {PATTERN_FAMILY_IDS.map((id) => <option key={id} value={id}>{PATTERN_FAMILIES[id].label}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-xs text-slate-400">
          <span>Publication</span>
          <select aria-label="Filter by publication state" value={publicationFilter} onChange={(e) => setPublicationFilter(e.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
            <option value="all">All</option>
            <option value="draft">Draft only</option>
            <option value="published">Published only</option>
          </select>
        </label>
        <label className="space-y-1 text-xs text-slate-400">
          <span>Sorting</span>
          <select aria-label="Sort dashboard rows" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
            {SORT_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {([
          ['all', 'All gaps'],
          ['missing-overview', 'Missing overview'],
          ['missing-relationships', 'Missing relationships'],
          ['no-animal', 'No animal'],
          ['no-tone', 'No tone profile'],
          ['no-brutal', 'No Satirical Guide'],
          ['no-recovery', 'No Recovery'],
        ] as const).map(([value, label]) => (
          <button key={value} type="button" onClick={() => setGapFilter(value)} aria-pressed={gapFilter === value} className={`min-h-9 rounded-lg border px-3 text-[11px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${gapFilter === value ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300 hover:bg-white/5'}`}>
            {label}
          </button>
        ))}
      </div>

      <ul className="space-y-2">
        {rows.map(({ pattern, completeness }) => (
          <li key={pattern.id} className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" onClick={() => onOpenPattern(pattern.slug)} className="min-h-10 text-left text-sm font-bold text-white underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                {pattern.title} {!pattern.published && <span className="ml-1 rounded border border-amber-300/30 px-1.5 py-0.5 text-[9px] uppercase text-amber-200">draft</span>}
              </button>
              <span className="text-xs text-slate-400">Editorial completeness: <strong className="text-slate-200">{completeness.aggregate}%</strong> · {completeness.familyLabel ?? ''}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {COMPLETENESS_COLUMN_LABELS.map(({ key, label }) => (
                <span key={key} className="flex items-center gap-1 rounded border border-white/10 px-1.5 py-0.5">
                  <span className="text-[9px] text-slate-500">{label}</span> {stateBadge(completeness[key])}
                </span>
              ))}
            </div>
          </li>
        ))}
        {rows.length === 0 && <li className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">No rows match those filters.</li>}
      </ul>
      </>)}

      <p className="text-xs text-slate-500">
        <button type="button" onClick={() => onNavigate('patternDynamics')} className="inline-flex items-center gap-1 underline-offset-2 hover:underline"><ArrowLeft size={11} aria-hidden="true" /> Back to Pattern Dynamics landing</button>
      </p>
    </main>
  );
}

/**
 * §36 family completeness strip: DEV/editorial only. Normal production omits
 * it entirely; the caller gates on import.meta.env.DEV.
 */
export function FamilyCompletenessStrip({ familyId }: { familyId: string }) {
  const familyPatterns = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.families.includes(familyId as never));
  const published = familyPatterns.filter((p) => p.published).length;
  const drafts = familyPatterns.length - published;
  // "Guide slots" are the seed-era record pointers; "handbooks" are the
  // manuscripts actually on file (published guides, then the DEV-only draft
  // registry). They are different facts, and reporting only the first made this
  // strip say "0 with guides" beneath a grid of cards that all had handbooks.
  const withGuideSlots = familyPatterns.filter((p) => p.brutalGuideId || p.recoveryGuideId).length;
  const withHandbooks = familyPatterns.filter((p) => {
    const availability = handbookAvailabilityForPattern(p);
    return availability.published.brutal || availability.published.recovery || availability.draft.brutal || availability.draft.recovery;
  }).length;
  const withAnimals = familyPatterns.filter((p) => p.animals.length > 0 || resolveSourceAnimalForPattern(p.id)).length;
  return (
    <p className="text-[10px] uppercase tracking-wider text-slate-500" role="note">
      {familyPatterns.length} patterns · {published} published · {drafts} draft · {withGuideSlots} with guide slots · {withHandbooks} with handbooks · {withAnimals} with animals
    </p>
  );
}
