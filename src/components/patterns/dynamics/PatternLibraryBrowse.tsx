import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  PATTERN_DYNAMICS_CATALOG,
  filterPublishedPatterns,
  listPublishedPatterns,
} from '../../../lib/patterns/catalog';
import { PATTERN_FAMILIES, PATTERN_FAMILY_IDS } from '../../../lib/patterns/taxonomy';
import { AppBackButton } from '../../common/AppBackButton';
import type { PatternDefinition } from '../../../lib/patterns/canonicalPattern';
import { handbookAvailabilityForPattern, handbookAvailabilityLabel } from '../../../lib/patterns/draftRegistry';
import { FamilyCompletenessStrip } from './PatternContentDashboard';

// ---------------------------------------------------------------------------
// Shared pattern card — one implementation used by the family view, Browse All,
// and search results. Never duplicates records: a multi-family pattern renders
// one card per location but always opens the same canonical detail page.
// ---------------------------------------------------------------------------

export interface PatternCardProps {
  pattern: PatternDefinition;
  onOpen: (slug: string) => void;
  /** Show the drift badge always (Browse All); the family view shows contextual overlap chips instead. */
  showStatus?: boolean;
}

export function PatternCard({ pattern, onOpen, showStatus = true }: PatternCardProps) {
  const isDraft = pattern.status === 'draft' || pattern.status === 'needs-review';
  // The imported handbook pair is the reason most of these records exist, so a
  // card says whether handbooks are attached instead of leaving that fact
  // discoverable only by opening the page. Resolves published guides first,
  // then the DEV-only draft registry (production never sees the latter).
  const handbookLabel = handbookAvailabilityLabel(handbookAvailabilityForPattern(pattern));
  return (
    <button
      type="button"
      onClick={() => onOpen(pattern.slug)}
      className="min-h-16 w-full rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
    >
      <span className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-sm text-white">{pattern.title}</strong>
        <span className="flex flex-wrap gap-1">
          {showStatus && pattern.families.slice(0, 2).map((id) => (
            <span key={id} className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] text-slate-300">
              {PATTERN_FAMILIES[id]?.label ?? id}
            </span>
          ))}
          {isDraft && (
            <span className="rounded-full border border-amber-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">
              {pattern.status === 'draft' ? 'Draft' : 'Needs review'}
            </span>
          )}
        </span>
      </span>
      {pattern.description && <span className="mt-1 block text-xs leading-relaxed text-slate-400">{pattern.description}</span>}
      {handbookLabel && (
        <span className="mt-2 inline-flex items-center rounded-full border border-amber-300/25 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">{handbookLabel}</span>
      )}
      {isDraft && (
        <span className="mt-1 block text-[10px] text-slate-500">
          {handbookLabel
            ? 'Pattern record draft — the attached handbooks carry the long-form content.'
            : pattern.observed?.looksLike?.length
              ? 'Partial record — deeper content still in development.'
              : 'Metadata only — detailed explanation is still being developed.'}
        </span>
      )}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Family detail view: one family, all its canonical patterns, shared cards.
// ---------------------------------------------------------------------------

export interface FamilyDetailViewProps {
  familyId: string;
  onBack: () => void;
  onOpenPattern: (slug: string) => void;
}

export function FamilyDetailView({ familyId, onBack, onOpenPattern }: FamilyDetailViewProps) {
  const family = PATTERN_FAMILIES[familyId as keyof typeof PATTERN_FAMILIES];
  const familyLabel = family?.label ?? familyId;
  // Derived from the registry; a multi-family pattern counts in every family
  // it belongs to (counts are never hard-coded).
  const familyPatterns = useMemo(() => listPublishedPatterns().concat(
    // Draft expansion records: include unpublished drafts in DEV/editorial
    // visibility. listPublishedPatterns filters to published; drafts are
    // appended in dev only so the production bundle surfaces them nowhere.
    import.meta.env.DEV ? unpublishedDrafts() : [],
  ).filter((pattern) => pattern.families.includes(familyId as never)), [familyId]);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <AppBackButton onBack={onBack} label="Pattern Dynamics" ariaLabel="Back to Pattern Dynamics" />
      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-widest text-indigo-300">Family</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">{familyLabel}</h1>
        {family && <p className="max-w-2xl text-sm leading-relaxed text-slate-300">{family.blurb}</p>}
        <p className="text-xs text-slate-500">
          {familyPatterns.length} pattern{familyPatterns.length === 1 ? '' : 's'} · a lens for browsing, not a category of person.
        </p>
        {import.meta.env.DEV && <FamilyCompletenessStrip familyId={familyId} />}
      </header>
      <ul className="space-y-3">
        {familyPatterns.map((pattern) => (
          <li key={pattern.id}>
            <PatternCard pattern={pattern} onOpen={onOpenPattern} showStatus={false} />
          </li>
        ))}
      </ul>
      {familyPatterns.length === 0 && (
        <p role="status" className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">
          No patterns registered in this family yet.
        </p>
      )}
    </main>
  );
}

/** Unpublished canonicals (all currently-existing draft expansion records). DEV-only by call-site. */
function unpublishedDrafts(): PatternDefinition[] {
  return PATTERN_DYNAMICS_CATALOG.patterns.filter((pattern) => !pattern.published);
}

function fullCatalogPatterns(): PatternDefinition[] {
  // Editorial/DEV visibility only: every call-site of this helper sits behind
  // an `import.meta.env.DEV` guard; production paths use
  // filterPublishedPatterns/listPublishedPatterns.
  return PATTERN_DYNAMICS_CATALOG.patterns;
}

// ---------------------------------------------------------------------------
// Browse All: alphabetical by default, family filter, status filter, search.
// ---------------------------------------------------------------------------

export interface BrowseAllViewProps {
  onBack: () => void;
  onOpenPattern: (slug: string) => void;
}

export function BrowseAllView({ onBack, onOpenPattern }: BrowseAllViewProps) {
  const [query, setQuery] = useState('');
  const [familyFilter, setFamilyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const results = useMemo(() => {
    // In DEV, browse everything (editorial library mode). In production, the
    // published filter stands.
    const all = import.meta.env.DEV ? fullCatalogPatterns() : listPublishedPatterns();
    const q = query.trim().toLowerCase();
    return all
      .filter((pattern) => (familyFilter === 'all' ? true : pattern.families.includes(familyFilter as never)))
      .filter((pattern) => (statusFilter === 'all' ? true : statusFilter === 'draft' ? pattern.status === 'draft' : pattern.status === 'needs-review'))
      .filter((pattern) => {
        if (!q) return true;
        const haystack = [pattern.title, pattern.shortTitle ?? '', pattern.description ?? '', ...pattern.aliases, ...pattern.families]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [query, familyFilter, statusFilter]);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <AppBackButton onBack={onBack} label="Pattern Dynamics" ariaLabel="Back to Pattern Dynamics" />
      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-widest text-indigo-300">Browse all</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">All patterns</h1>
        <p className="text-xs text-slate-500">{results.length} pattern{results.length === 1 ? '' : 's'} · alphabetical · search covers title, aliases, description, and family names.</p>
      </header>

      <div className="grid gap-2 sm:grid-cols-3">
        <label className="space-y-1 text-xs text-slate-400">
          <span>Search</span>
          <span className="flex min-h-11 items-center gap-2 rounded-lg border border-white/10 bg-slate-950 px-2">
            <Search size={15} aria-hidden="true" className="text-cyan-200" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="title, alias, family…" className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white focus:outline-none" />
          </span>
        </label>
        <label className="space-y-1 text-xs text-slate-400">
          <span>Family</span>
          <select aria-label="Filter by family" value={familyFilter} onChange={(event) => setFamilyFilter(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
            <option value="all">All families</option>
            {PATTERN_FAMILY_IDS.map((id) => (
              <option key={id} value={id}>{PATTERN_FAMILIES[id].label}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs text-slate-400">
          <span>Status</span>
          <select aria-label="Filter by content status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="needs-review">Needs review</option>
          </select>
        </label>
      </div>

      <ul className="space-y-3">
        {results.map((pattern) => (
          <li key={pattern.id}>
            <PatternCard pattern={pattern} onOpen={onOpenPattern} showStatus />
          </li>
        ))}
      </ul>
      {results.length === 0 && (
        <p role="status" className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">No patterns match those filters. Try removing one.</p>
      )}
    </main>
  );
}
