// Handbook Production Board (§20–§25) — DEV/EDITORIAL ONLY.
//
// A section of the existing Pattern Content Dashboard, rendered only behind
// the dashboard's DEV gate. Production leak rules:
//   - the component is mounted ONLY from PatternContentDashboard, which is
//     never mounted outside development
//   - all editorial planning data (genres, priorities, planned concepts,
//     sensitive titles, recovery voice metadata) lives behind a POSITIVE
//     DEV-guarded dynamic import — the same build-time branch as
//     draftSources.ts, so the plan is tree-shaken out of every production
//     bundle and never searchable in production
//   - source paths/hashes and raw source text are never rendered here; rows
//     carry status labels only
//   - nothing on this board publishes, approves, or mutates anything
import React, { useEffect, useMemo, useState } from 'react';
import { PATTERN_DYNAMICS_CATALOG } from '../../../lib/patterns/catalog';
import { SEED_BRUTAL_GUIDES, SEED_RECOVERY_GUIDES } from '../../../lib/patterns/seed/guides';
import { loadDraftHandbookRecords } from '../../../lib/patterns/draftRegistry';
import { resolveSourceAnimalForPattern } from '../../../lib/patterns/seed/sourceAnimals';
import type { ParsedHandbookRecord } from '../../../lib/patterns/handbookImport';
import type {
  BoardGuideInput,
  HandbookBoard,
} from '../../../../content-import/pattern-library/handbookProductionBoard';
import type { HandbookProductionStatus } from '../../../../content-import/pattern-library/handbook-production-plan';

type HandbookProductionStatusLabelMap = Record<HandbookProductionStatus, string>;

type BoardTab = 'by-genre' | 'queue';

interface BoardState {
  board: HandbookBoard | null;
  labels: HandbookProductionStatusLabelMap | null;
  loading: boolean;
  error: string | null;
}

function useHandbookBoard(): BoardState {
  const [state, setState] = useState<BoardState>({ board: null, labels: null, loading: import.meta.env.DEV, error: null });

  useEffect(() => {
    let cancelled = false;
    async function run() {
      // POSITIVE DEV guard (same idiom as draftRegistry/useEditorialDrafts):
      // in production builds Vite replaces DEV with false and Rollup
      // tree-shakes this branch — including the dynamic imports of the
      // engine, the editorial plan, the ledger virtual module, and the raw
      // handbook sources — before any module resolution happens.
      if (import.meta.env.DEV) {
        try {
          const [engineMod, planMod, ledgerMod, loaded] = await Promise.all([
            import('../../../../content-import/pattern-library/handbookProductionBoard'),
            import('../../../../content-import/pattern-library/handbook-production-plan'),
            import('virtual:editorial-ledger'),
            loadDraftHandbookRecords(),
          ]);
          if (cancelled) return;
          if (loaded.error) {
            setState({ board: null, labels: null, loading: false, error: loaded.error });
            return;
          }
          const records: ParsedHandbookRecord[] = loaded.records;
          const importedGuides: BoardGuideInput[] = records.map((record) => ({
            contentType: record.contentType,
            origin: 'imported',
            id: record.guide.id,
            slug: record.guide.slug,
            title: record.guide.title,
            published: record.guide.published,
            patternIds: record.guide.patternIds,
            animalId: (record.guide as { animalId?: string }).animalId,
            sourceFile: record.sourceFile,
          }));
          const seedGuides: BoardGuideInput[] = [
            ...SEED_BRUTAL_GUIDES.map((guide): BoardGuideInput => ({
              contentType: 'brutal-guide',
              origin: 'seed',
              id: guide.id,
              slug: guide.slug,
              title: guide.title,
              published: guide.published,
              patternIds: guide.patternIds,
              animalId: (guide as { animalId?: string }).animalId,
              seedContentStatus: guide.contentStatus,
            })),
            ...SEED_RECOVERY_GUIDES.map((guide): BoardGuideInput => ({
              contentType: 'recovery-guide',
              origin: 'seed',
              id: guide.id,
              slug: guide.slug,
              title: guide.title,
              published: guide.published,
              patternIds: guide.patternIds,
              animalId: (guide as { animalId?: string }).animalId,
              seedContentStatus: guide.contentStatus,
            })),
          ];
          const board = engineMod.buildHandbookBoard({
            patterns: PATTERN_DYNAMICS_CATALOG.patterns,
            seedGuides,
            importedGuides,
            ledger: ledgerMod.default,
            knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
          });
          setState({ board, labels: planMod.HANDBOOK_PRODUCTION_STATUS_LABELS, loading: false, error: null });
        } catch (error) {
          if (cancelled) return;
          setState({ board: null, labels: null, loading: false, error: error instanceof Error ? error.message : String(error) });
        }
        return;
      }
      setState({ board: null, labels: null, loading: false, error: null });
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

function statusBadge(status: string): React.ReactNode {
  const cls =
    status === 'published' ? 'text-emerald-200 border-emerald-300/30'
    : status.startsWith('blocked') || status === 'superseded' ? 'text-red-200 border-red-300/30'
    : status === 'not-started' ? 'text-slate-400 border-white/10'
    : 'text-amber-200 border-amber-300/30';
  return <span className={`inline-block rounded border px-1.5 py-0.5 text-[9px] uppercase tracking-wide ${cls}`}>{status}</span>;
}

export function HandbookProductionBoard() {
  const { board, labels, loading, error } = useHandbookBoard();
  const [tab, setTab] = useState<BoardTab>('by-genre');

  if (loading) {
    return <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">Loading handbook production board…</p>;
  }
  if (error) {
    return <p role="alert" className="rounded-2xl border border-red-300/30 p-4 text-sm text-red-200">Handbook production board failed to load: {error}</p>;
  }
  if (!board || !labels) {
    return <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">Handbook production data unavailable.</p>;
  }

  const c = board.counts;
  return (
    <div className="space-y-4">
      <p className="text-xs leading-relaxed text-slate-400">
        Editorial production workflow for the handbook library — Satirical Guide + Recovery Guide per canonical pattern. Status labels describe EDITORIAL PRODUCTION only; they are not publication, not severity, and not person psychology. Source paths, hashes, and raw source text are never shown here. This board never imports, approves, or publishes anything.
      </p>

      <div className="flex flex-wrap gap-1.5">
        {([['by-genre', 'By genre'], ['queue', 'Production queue']] as const).map(([value, label]) => (
          <button key={value} type="button" onClick={() => setTab(value)} aria-pressed={tab === value} className={`min-h-9 rounded-lg border px-3 text-[11px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${tab === value ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-300 hover:bg-white/5'}`}>
            {label}
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500">{c.totalCanonicalPatterns} canonical records · {c.totalSatiricalGuides} Satirical Guides · {c.totalRecoveryGuides} Recovery Guides · {c.completePairs} complete imported pairs · {c.blockedTaxonomy} blocked (taxonomy) — post-ruling queue.</p>
      <p className="text-xs text-slate-500">Genre 10 (Relationship Dynamics, separate content class): {board.relationshipDynamics.total} plan rows · {board.relationshipDynamics.importedNeedsReview} imported-needs-review · {board.relationshipDynamics.approvedUnpublished} approved-unpublished · {board.relationshipDynamics.published} published · {board.relationshipDynamics.crossoverOnly} crossover-only · {board.relationshipDynamics.safetyClassPending} safety-class (0 pending — both implemented as Safety Constructs) · {board.relationshipDynamics.awaitPackage} awaiting package. No Satirical/Recovery pair rule applies to this class.</p>

      {tab === 'by-genre' && (
        <div className="space-y-4">
          {board.genres.map(({ genre, rows, progress }) => (
            <section key={genre.genreId} aria-label={`${genre.genreTitle} (genre ${genre.order})`} className="rounded-2xl border border-white/10 bg-black/25 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold text-white">{genre.order}. {genre.genreTitle}</h3>
                <span className="text-[10px] uppercase tracking-wider text-slate-500">{progress.done} done · {progress.inProgress} in progress · {progress.blocked} blocked · {progress.notStarted} not started</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{genre.genreDescription}</p>
              <ul className="mt-2 space-y-1.5">
                {rows.map((row) => (
                  <li key={`${row.genreId}-${row.priority}-${row.patternId ?? row.title}`} className="rounded-xl border border-white/5 bg-white/[0.02] p-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-100">{row.priority}. {row.title} {!row.patternId && <span className="ml-1 rounded border border-white/10 px-1 py-0.5 text-[9px] uppercase text-slate-400">{row.kind}</span>}</span>
                      {statusBadge(labels[row.productionStatus])}
                    </div>
                    {row.kind === 'relationship-dynamic' ? (
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-500">
                        <span>content class: {row.dynamicContentClass ?? '—'}</span>
                        <span>disposition: {row.dynamicDisposition ?? 'active-loop-await-package'}</span>
                        <span>modules: {row.dynamicModuleState ?? '—'}</span>
                        <span>pair rule: not applicable (module completeness is the unit)</span>
                        <span className="text-slate-400">next: {row.nextAction}</span>
                      </div>
                    ) : (
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-500">
                        <span>canonical: {row.canonicalStatus ? `${row.canonicalStatus.status}${row.canonicalStatus.published ? ' · published' : ' · draft'}` : '—'}</span>
                        <span>Satirical Guide: {row.satirical ? `${row.satirical.origin} · ${row.satirical.stage}` : row.seedCoverage.satirical ? 'seed (canonical-linked)' : 'missing'}</span>
                        <span>Recovery Guide: {row.recovery ? `${row.recovery.origin} · ${row.recovery.stage}` : row.seedCoverage.recovery ? 'seed (canonical-linked)' : 'missing'}</span>
                        <span>source: {row.sourceStatus}</span>
                        <span>animal: {row.animal?.guideAnimalId ?? (row.animal?.canonicalAnimalIds.length ? row.animal.canonicalAnimalIds.join(', ') : '—')}</span>
                        <span className="text-slate-400">next: {row.nextAction}</span>
                      </div>
                    )}
                    {row.pairIssues.length > 0 && <p className="mt-1 text-[10px] text-amber-300/80">pair issues: {row.pairIssues.join('; ')}</p>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {tab === 'queue' && (
        <div className="space-y-3">
          {([
            ['Ready to import', board.queue.readyToImport.map(({ source, targetPatternId }) => `${source.fileName} → ${targetPatternId ?? 'unresolved'}`)],
            ['Needs Recovery', board.queue.needsRecovery.map((row) => `${row.title}${row.patternId ? ` (${row.patternId})` : ''}`)],
            ['Needs Satirical Guide', board.queue.needsSatirical.map((row) => `${row.title}${row.patternId ? ` (${row.patternId})` : ''}`)],
            ['Needs editorial review', board.queue.needsEditorialReview.map((row) => `${row.title} (${row.patternId}) — imported pair`)],
            ['Approved / unpublished', board.queue.approvedUnpublished.map((row) => `${row.title} (${row.patternId})`)],
            ['Blocked', board.queue.blocked.map((row) => `${row.title}${row.patternId ? ` (${row.patternId})` : ''}`)],
            ['Done (published)', board.queue.done.map((row) => `${row.title} (${row.patternId}) — seed-architecture pair`)],
          ] as const).map(([label, entries]) => (
            <section key={label} aria-label={label} className="rounded-2xl border border-white/10 bg-black/25 p-3">
              <h3 className="text-sm font-bold text-white">{label} <span className="ml-1 text-[10px] font-normal text-slate-500">({entries.length})</span></h3>
              {entries.length > 0 ? (
                <ul className="mt-1.5 space-y-1">
                  {entries.map((entry) => <li key={entry} className="text-xs text-slate-300">{entry}</li>)}
                </ul>
              ) : (
                <p className="mt-1 text-[11px] text-slate-500">Empty.</p>
              )}
            </section>
          ))}
          <section aria-label="Next actions" className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <h3 className="text-sm font-bold text-white">Next 20 actions</h3>
            <ol className="mt-1.5 list-decimal space-y-1 pl-5">
              {board.nextActions.map((action) => <li key={action} className="text-xs text-slate-300">{action}</li>)}
            </ol>
          </section>
        </div>
      )}
    </div>
  );
}
