// Editorial Production Workspace — DEV/EDITORIAL ONLY.
//
// Practical triage across all 148 manuscripts: inventory, substantive
// assessment, readiness batches, human-gated publishing, and coverage.
// Nothing here publishes, approves, or mutates anything: publication
// decisions stay in the explicit promotion tool + source-controlled ledger.
// The workspace surfaces the exact commands a human runs.
import React, { useMemo, useState } from 'react';
import { PATTERN_DYNAMICS_CATALOG, getPatternById } from '../../../lib/patterns/catalog';
import { BROWSE_GENRES } from '../../../lib/patterns/genreBrowse';
import { mediaForPattern } from '../../../data/patternMedia';
import {
  getDraftBrutalGuideForPattern,
  getDraftRecoveryGuideForPattern,
} from '../../../lib/patterns/draftRegistry';
import { useEditorialDrafts } from '../../../hooks/useEditorialDrafts';
import { assessManuscript, READINESS_TIER_LABELS, type ReadinessTier } from '../../../lib/patterns/manuscriptAssessment';
import { buildGenreCoverage, buildPatternCoverage, findCoverageGaps } from '../../../lib/patterns/coverageReport';
import { unifiedSystemCensus } from '../../../lib/patterns/unifiedPatternSystem';
import { AppBackButton } from '../../common/AppBackButton';

type WorkspaceTab = 'inventory' | 'batches' | 'coverage' | 'publish';

const TABS: { id: WorkspaceTab; label: string }[] = [
  { id: 'inventory', label: 'Manuscript inventory' },
  { id: 'batches', label: 'Review batches' },
  { id: 'coverage', label: 'Coverage + gaps' },
  { id: 'publish', label: 'Human approval' },
];

const TIER_ORDER: ReadinessTier[] = ['ready-for-approval', 'minor-revisions', 'substantial-revisions', 'incomplete', 'blocked'];

export function EditorialProductionWorkspace({ onBack, onOpenPattern }: { onBack: () => void; onOpenPattern: (slug: string) => void }) {
  const { drafts, loading, error } = useEditorialDrafts();
  const [tab, setTab] = useState<WorkspaceTab>('inventory');
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | ReadinessTier>('all');
  const [genreFilter, setGenreFilter] = useState('all');

  const stageByGuideId = useMemo(() => {
    const m = new Map<string, string>();
    for (const d of drafts) {
      if (d.kind !== 'pattern') m.set(d.id, d.stageLabel);
    }
    return m;
  }, [drafts]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out: {
      patternId: string; title: string; genreIds: string[];
      satire: ReturnType<typeof assessManuscript> | null;
      recovery: ReturnType<typeof assessManuscript> | null;
      pairTier: ReadinessTier;
      mediaCount: number;
    }[] = [];
    for (const p of PATTERN_DYNAMICS_CATALOG.patterns) {
      const sb = getDraftBrutalGuideForPattern(p.id);
      const rc = getDraftRecoveryGuideForPattern(p.id);
      if (!sb && !rc) continue;
      const satire = sb ? assessManuscript(sb, 'brutal-guide') : null;
      const recovery = rc ? assessManuscript(rc, 'recovery-guide') : null;
      const tiers = [satire?.tier, recovery?.tier].filter(Boolean) as ReadinessTier[];
      const pairTier: ReadinessTier =
        !satire || !recovery ? 'incomplete'
        : tiers.includes('blocked') ? 'blocked'
        : tiers.includes('incomplete') ? 'incomplete'
        : tiers.includes('substantial-revisions') ? 'substantial-revisions'
        : tiers.includes('minor-revisions') ? 'minor-revisions'
        : 'ready-for-approval';
      const genreIds = BROWSE_GENRES.filter((g) => g.patternIds.includes(p.id)).map((g) => g.genreId);
      if (tierFilter !== 'all' && pairTier !== tierFilter) continue;
      if (genreFilter !== 'all' && !genreIds.includes(genreFilter)) continue;
      if (q && ![p.title, p.id, sb?.title ?? '', rc?.title ?? ''].join(' ').toLowerCase().includes(q)) continue;
      out.push({ patternId: p.id, title: p.title, genreIds, satire, recovery, pairTier, mediaCount: mediaForPattern(p.id).length });
    }
    const rank = (t: ReadinessTier) => TIER_ORDER.indexOf(t);
    return out.sort((a, b) => rank(a.pairTier) - rank(b.pairTier) || a.title.localeCompare(b.title));
  }, [drafts, query, tierFilter, genreFilter]);

  const batches = useMemo(() => {
    const byTier = new Map<ReadinessTier, typeof rows>();
    for (const r of rows) byTier.set(r.pairTier, [...(byTier.get(r.pairTier) ?? []), r]);
    // Prioritize complete pairs with media inside ready/minor tiers.
    for (const tier of (['ready-for-approval', 'minor-revisions'] as ReadinessTier[])) {
      byTier.set(tier, [...(byTier.get(tier) ?? [])].sort((a, b) => b.mediaCount - a.mediaCount));
    }
    return byTier;
  }, [rows]);

  const coverage = useMemo(() => {
    const draftPairs = new Map<string, { satire: boolean; recovery: boolean }>();
    for (const p of PATTERN_DYNAMICS_CATALOG.patterns) {
      draftPairs.set(p.id, {
        satire: getDraftBrutalGuideForPattern(p.id) !== null,
        recovery: getDraftRecoveryGuideForPattern(p.id) !== null,
      });
    }
    const patterns = buildPatternCoverage(draftPairs);
    const genres = buildGenreCoverage(patterns);
    return { patterns, genres, gaps: findCoverageGaps(patterns, genres) };
  }, [drafts]);

  const census = unifiedSystemCensus();
  const readyCount = batches.get('ready-for-approval')?.length ?? 0;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-1">
      <AppBackButton onBack={onBack} label="Editorial dashboard" ariaLabel="Back to editorial dashboard" />
      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-widest text-amber-300">Editorial tooling — development only · never auto-publishes</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">Editorial production workspace</h1>
        <p className="max-w-3xl text-xs leading-relaxed text-slate-400">
          {rows.length} patterns with draft manuscripts · {readyCount} ready for human approval · {census.canonicalTotal} canonical patterns, one registry · legacy Dictionary resolves through the unified system ({census.exact} exact, {census.nonExact} non-exact).
          Drafts stay drafts until a human runs the promotion tool.
        </p>
      </header>

      {loading && <p role="status" className="text-xs text-slate-400">Loading draft manuscripts…</p>}
      {error && <p role="alert" className="rounded-2xl border border-red-300/30 p-3 text-xs text-red-200">{error}</p>}

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Workspace sections">
        {TABS.map(({ id, label }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`min-h-9 rounded-lg border px-3 text-[11px] font-bold ${tab === id ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300 hover:bg-white/5'}`}>
            {label}
          </button>
        ))}
      </div>

      {(tab === 'inventory' || tab === 'batches') && (
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="space-y-1 text-xs text-slate-400"><span>Search</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="pattern or handbook title…" className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white" />
          </label>
          <label className="space-y-1 text-xs text-slate-400"><span>Readiness</span>
            <select aria-label="Filter by readiness" value={tierFilter} onChange={(e) => setTierFilter(e.target.value as never)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
              <option value="all">All tiers</option>
              {TIER_ORDER.map((t) => <option key={t} value={t}>{READINESS_TIER_LABELS[t]}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs text-slate-400"><span>Genre</span>
            <select aria-label="Filter by genre" value={genreFilter} onChange={(e) => setGenreFilter(e.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-2 text-sm text-white">
              <option value="all">All genres</option>
              {BROWSE_GENRES.map((g) => <option key={g.genreId} value={g.genreId}>{g.genreTitle}</option>)}
            </select>
          </label>
        </div>
      )}

      {tab === 'inventory' && (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.patternId} className="rounded-2xl border border-white/10 bg-black/25 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" onClick={() => { const p = getPatternById(r.patternId); if (p) onOpenPattern(p.slug); }}
                  className="min-h-10 text-left text-sm font-bold text-white underline-offset-2 hover:underline">
                  {r.title}
                </button>
                <span className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-300">{READINESS_TIER_LABELS[r.pairTier]}</span>
              </div>
              <div className="mt-1 grid gap-2 sm:grid-cols-2">
                {(['satire', 'recovery'] as const).map((side) => {
                  const a = side === 'satire' ? r.satire : r.recovery;
                  if (!a) return <p key={side} className="text-[11px] text-red-300">Missing {side} manuscript.</p>;
                  const blockers = a.findings.filter((f) => f.severity === 'blocker');
                  const concerns = a.findings.filter((f) => f.severity === 'concern');
                  return (
                    <div key={side} className="rounded-xl border border-white/5 p-2">
                      <p className="text-[11px] font-bold text-slate-200">{side === 'satire' ? 'Satire' : 'Recovery'} · {a.wordCount.toLocaleString()} words · {a.chapterCount} ch · {READINESS_TIER_LABELS[a.tier]}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        {stageByGuideId.get(a.guideId) ? `Ledger: ${stageByGuideId.get(a.guideId)} · ` : ''}{a.guideId}
                      </p>
                      {blockers.slice(0, 2).map((f, i) => <p key={i} className="mt-1 text-[11px] text-red-200">Blocker: {f.detail}{f.evidence ? ` — “${f.evidence.slice(0, 90)}…”` : ''}</p>)}
                      {concerns.slice(0, 2).map((f, i) => <p key={i} className="mt-1 text-[11px] text-amber-200/90">{f.detail}{f.evidence ? ` — “${f.evidence.slice(0, 90)}…”` : ''}</p>)}
                      {a.findings.filter((f) => f.severity === 'strength').slice(0, 1).map((f, i) => <p key={i} className="mt-1 text-[11px] text-emerald-200/90">Strength: {f.detail}</p>)}
                    </div>
                  );
                })}
              </div>
              <p className="mt-1 text-[10px] text-slate-500">
                {r.genreIds.join(' · ') || 'no genre'} · {r.mediaCount} media item{r.mediaCount === 1 ? '' : 's'} · {r.satire?.readinessReasons.join('; ') ?? ''}{r.recovery ? ` / ${r.recovery.readinessReasons.join('; ')}` : ''}
              </p>
            </li>
          ))}
          {rows.length === 0 && !loading && <li className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">No manuscripts match those filters.</li>}
        </ul>
      )}

      {tab === 'batches' && (
        <div className="space-y-3">
          {TIER_ORDER.map((tier) => {
            const list = batches.get(tier) ?? [];
            if (list.length === 0) return null;
            return (
              <section key={tier} className="rounded-2xl border border-white/10 bg-black/25 p-3">
                <h2 className="text-sm font-black uppercase text-white">{READINESS_TIER_LABELS[tier]} <span className="text-slate-500">({list.length})</span></h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {tier === 'ready-for-approval' && 'Strongest pairs first (media-backed first). Human approval still required per pair — see the Human approval tab.'}
                  {tier === 'minor-revisions' && 'Focused polish passes; re-assess after edits.'}
                  {tier === 'substantial-revisions' && 'Needs a real revision pass — thin drafts and multi-concern manuscripts live here.'}
                  {tier === 'incomplete' && 'Single-sided or fragment drafts; complete the missing half before review.'}
                  {tier === 'blocked' && 'Clinical-claim flags or structural blockers; resolve before any review.'}
                </p>
                <ul className="mt-2 space-y-1">
                  {list.slice(0, 20).map((r) => (
                    <li key={r.patternId} className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <button type="button" onClick={() => { const p = getPatternById(r.patternId); if (p) onOpenPattern(p.slug); }} className="text-left text-slate-100 underline-offset-2 hover:underline">
                        {r.title}
                      </button>
                      <span className="text-[10px] text-slate-500">
                        {(r.satire?.wordCount ?? 0).toLocaleString()}+{(r.recovery?.wordCount ?? 0).toLocaleString()} words · {r.mediaCount} media · {r.genreIds.slice(0, 2).join(', ')}
                      </span>
                    </li>
                  ))}
                </ul>
                {list.length > 20 && <p className="mt-1 text-[11px] text-slate-500">+ {list.length - 20} more in this tier — narrow with search/genre filters.</p>}
              </section>
            );
          })}
        </div>
      )}

      {tab === 'coverage' && (
        <div className="space-y-3">
          {coverage.genres.map((g) => (
            <section key={g.genreId} className="rounded-2xl border border-white/10 bg-black/25 p-3">
              <h2 className="text-sm font-black uppercase text-white">{g.genreTitle} <span className="text-slate-500">({g.publishedCount}/{g.patterns.length} published · {g.withAnyMedia} with media · {g.withCompleteDraftPair} complete draft pairs)</span></h2>
              <ul className="mt-2 space-y-1">
                {g.patterns.map((p) => (
                  <li key={p.patternId} className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-slate-300">
                    <span>{p.title} {p.published ? '' : <span className="text-slate-500">(draft)</span>}</span>
                    <span className="text-[10px] text-slate-500">
                      edu {p.hasEducationalContent ? '✓' : '—'} · satire {p.hasSatirePublished ? 'pub' : p.hasDraftSatire ? 'draft' : '—'} · recovery {p.hasRecoveryPublished ? 'pub' : p.hasDraftRecovery ? 'draft' : '—'} · media {p.videoCount + p.audioCount + p.pdfCount}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <section className="rounded-2xl border border-amber-300/20 bg-amber-950/20 p-3">
            <h2 className="text-sm font-black uppercase text-amber-100">Significant gaps (no placeholders created)</h2>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-[12px] text-amber-100/90">
              <li>{coverage.gaps.patternsWithoutDrafts.length} canonical patterns have no draft manuscript at all.</li>
              <li>{coverage.gaps.patternsWithSingleSidedDrafts.length} patterns have only one half of the pair (incomplete).</li>
              <li>{coverage.gaps.publishedWithoutMedia.length} published patterns ship without any video/audio/blueprint.</li>
              <li>{coverage.gaps.genresWithoutPublishedPatterns.length} genres have zero published patterns (thin production surface).</li>
              <li>{coverage.gaps.ambiguousUnifications.length} patterns carry ambiguous legacy unifications needing a human ruling.</li>
            </ul>
          </section>
        </div>
      )}

      {tab === 'publish' && (
        <div className="space-y-3">
          <section className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <h2 className="text-sm font-black uppercase text-white">How approval works (human-gated)</h2>
            <ol className="mt-1 list-decimal space-y-1 pl-5 text-[12px] text-slate-300">
              <li>Review the pair in this workspace (findings link to source passages).</li>
              <li>Run the explicit promotion tool for ONE guide at a time — it validates before every transition and writes the source-controlled ledger.</li>
              <li>Only <code>approved</code> guides can be promoted to <code>published</code>, and publication itself is a separate deliberate step.</li>
              <li>Nothing here auto-publishes: automated assessment passing never changes the ledger.</li>
            </ol>
          </section>
          <section className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <h2 className="text-sm font-black uppercase text-white">Strongest candidates (review packets)</h2>
            <ul className="mt-2 space-y-2">
              {(batches.get('ready-for-approval') ?? []).slice(0, 10).map((r) => (
                <li key={r.patternId} className="rounded-xl border border-white/5 p-2 text-[12px] text-slate-300">
                  <p className="font-bold text-slate-100">{r.title} — {(r.satire?.wordCount ?? 0).toLocaleString()}+{(r.recovery?.wordCount ?? 0).toLocaleString()} words, {r.mediaCount} media</p>
                  <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                    npm run promote:pattern-handbook -- --guide {r.satire?.guideId} --to needs-review
                    <br />npm run promote:pattern-handbook -- --guide {r.recovery?.guideId} --to needs-review
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Ledger stages today: satire {stageByGuideId.get(r.satire?.guideId ?? '') ?? 'draft'} · recovery {stageByGuideId.get(r.recovery?.guideId ?? '') ?? 'draft'}. Verify each transition output before the next.</p>
                </li>
              ))}
              {(batches.get('ready-for-approval') ?? []).length === 0 && <li className="text-[12px] text-slate-500">No ready-for-approval pairs under current filters — loosen filters or work the minor-revisions batch.</li>}
            </ul>
          </section>
          <p className="text-[11px] text-slate-500">Ledger: content-import/pattern-handbooks/editorial-status.json (source-controlled, traceable, reversible via the promotion tool's explicit transitions).</p>
        </div>
      )}
    </div>
  );
}

export function draftPairCounts(): Map<string, { satire: boolean; recovery: boolean }> {
  const m = new Map<string, { satire: boolean; recovery: boolean }>();
  for (const p of PATTERN_DYNAMICS_CATALOG.patterns) {
    m.set(p.id, {
      satire: getDraftBrutalGuideForPattern(p.id) !== null,
      recovery: getDraftRecoveryGuideForPattern(p.id) !== null,
    });
  }
  return m;
}


