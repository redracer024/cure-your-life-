// Handbook chapter videos — the editorial read-out for the R2 sync.
//
// DEV/EDITORIAL ONLY: mounted from PatternContentDashboard, which never renders
// outside development. This panel is read-only and never mutates the bucket.
//
// What an editor can do here:
//   • see which chapter of which handbook has a clip, and which R2 object it is;
//   • preview that clip inline, exactly as the reading experience plays it;
//   • see every conflict (more than one upload for a chapter — the newest was
//     kept, nothing was replaced silently) with the exact pin command;
//   • see every object the sync refused to place, and why;
//   • re-run the sync command and refresh this report.
//
// Changing a chapter's clip is a two-step, explicit operation:
//   1. npx tsx scripts/handbook-video-curate.ts --pin <guideId>:<chapter>=<key>
//      (or --clear <guideId>:<chapter> to remove the association)
//   2. npx tsx scripts/sync-handbook-videos.ts && npm run verify:handbook-videos
// The object itself is never deleted, renamed, or re-uploaded.

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Play, RefreshCw, TriangleAlert } from 'lucide-react';
import { ChapterVideo } from '../../media/ChapterVideo';
import {
  handbookChapterVideo,
  handbookChapterVideoDetail,
  handbookVideoChapters,
  handbookVideoVersionLabel,
} from '../../../satire/handbookChapterVideos';

interface SyncReport {
  listedAt: string;
  bucket: string;
  prefix: string;
  totals: {
    objects: number;
    folders: number;
    matched: number;
    brutalMatched: number;
    recoveryMatched: number;
    unmatched: number;
    ambiguous: number;
    chaptersWithVideo: number;
    chaptersWithoutVideo: number;
  };
  coverage: {
    guideId: string;
    contentType: string;
    patternId: string;
    chapters: number;
    withVideo: number;
    withoutVideo: number[];
  }[];
  conflicts: { guideId: string; chapter: number; kept: string; candidates: { key: string; version: number }[] }[];
  unmatched: { key: string; reason: string; detail: string }[];
}

const REPORT_URL = '/handbook-videos/sync-report.json';
const SYNC_COMMAND = 'npx tsx scripts/sync-handbook-videos.ts';
const CURATE = 'npx tsx scripts/handbook-video-curate.ts';

function shortKey(key: string): string {
  return key.split('/').slice(-1)[0] ?? key;
}

export function HandbookChapterVideoPanel() {
  const [report, setReport] = useState<SyncReport | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState<{ guideId: string; chapter: number } | null>(null);
  const [filter, setFilter] = useState('');

  const load = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const response = await fetch(`${REPORT_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      setReport((await response.json()) as SyncReport);
      setStatus('ready');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const coverage = useMemo(() => {
    if (!report) return [];
    const needle = filter.trim().toLowerCase();
    return report.coverage
      .filter((row) => !needle || row.guideId.includes(needle) || row.patternId.includes(needle))
      .sort((a, b) => a.guideId.localeCompare(b.guideId));
  }, [report, filter]);

  const unmatchedByReason = useMemo(() => {
    const groups = new Map<string, SyncReport['unmatched']>();
    for (const item of report?.unmatched ?? []) {
      const list = groups.get(item.reason) ?? [];
      list.push(item);
      groups.set(item.reason, list);
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [report]);

  return (
    <div className="space-y-4" data-testid="handbook-video-panel">
      <p className="text-xs leading-relaxed text-slate-400">
        Chapter videos are synced from the bucket, not assigned by hand. The sync reads every object under{' '}
        <code className="rounded bg-white/5 px-1">{report?.prefix ?? 'video/handbooks/'}</code>, parses the folder, mode
        (b = Satirical, r = Recovery), chapter and version, and matches the chapter against the manuscript&apos;s own
        headings. Objects are never deleted, renamed, or re-uploaded from here.
      </p>

      <div className="rounded-2xl border border-white/10 bg-black/25 p-3 text-xs text-slate-300">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-white">Sync</span>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <RefreshCw size={12} aria-hidden="true" /> Refresh report
          </button>
        </div>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-black/40 p-2 text-[11px] leading-relaxed text-slate-300">{`${SYNC_COMMAND}\nnpm run verify:handbook-videos`}</pre>
        <p className="mt-1.5 text-[11px] text-slate-500">
          Re-running is idempotent: a chapter is keyed by (handbook, chapter), so a second run cannot create a second
          clip. Multiple uploads for one chapter keep the newest and are listed below as conflicts.
        </p>
      </div>

      {status === 'error' && (
        <p role="alert" className="rounded-2xl border border-red-300/30 p-4 text-sm text-red-200">
          The sync report could not be loaded ({error}). Run <code>{SYNC_COMMAND}</code> to write{' '}
          <code>public/handbook-videos/sync-report.json</code>.
        </p>
      )}

      {status === 'loading' && !report && (
        <p className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">Loading the last sync…</p>
      )}

      {report && (
        <>
          <p className="text-xs text-slate-500" data-testid="handbook-video-totals">
            {report.totals.objects} objects · {report.totals.folders} folders · {report.totals.brutalMatched} Satirical
            chapters · {report.totals.recoveryMatched} Recovery chapters · {report.totals.ambiguous} conflicts ·{' '}
            {report.totals.unmatched} unmatched · {report.totals.chaptersWithoutVideo} chapters with no clip. Listed{' '}
            {new Date(report.listedAt).toLocaleString()}.
          </p>

          <label className="block text-xs text-slate-400">
            <span>Filter handbooks</span>
            <input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="guide id or pattern id…"
              className="mt-1 min-h-10 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white"
            />
          </label>

          <ul className="space-y-2">
            {coverage.map((row) => {
              const chapters = handbookVideoChapters(row.guideId);
              return (
                <li key={row.guideId} className="rounded-2xl border border-white/10 bg-black/25 p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-white">{row.guideId}</span>
                    <span className="text-[11px] text-slate-400">
                      {row.contentType === 'brutal-guide' ? 'Satirical' : 'Recovery'} · pattern {row.patternId} ·{' '}
                      {row.withVideo}/{row.chapters} chapters with video
                      {row.withoutVideo.length > 0 ? ` · no clip: ${row.withoutVideo.join(', ')}` : ''}
                    </span>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[11px] uppercase tracking-wider text-slate-400">
                      {chapters.length} assigned chapter{chapters.length === 1 ? '' : 's'}
                    </summary>
                    <ul className="mt-2 space-y-1.5">
                      {chapters.map((chapter) => {
                        const detail = handbookChapterVideoDetail(row.guideId, chapter);
                        const clip = handbookChapterVideo(row.guideId, chapter);
                        if (!detail || !clip) return null;
                        const isPlaying = playing?.guideId === row.guideId && playing.chapter === chapter;
                        return (
                          <li key={chapter} className="rounded-xl border border-white/5 bg-white/[0.02] p-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs text-slate-200">
                                Chapter {chapter}{' '}
                                <span className="text-slate-500">
                                  · {handbookVideoVersionLabel(detail.version)} · {detail.resolvedBy.replace('-', ' ')}
                                </span>
                                {detail.candidates > 1 && (
                                  <span className="ml-1 rounded border border-amber-300/30 px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-amber-200">
                                    {detail.candidates} candidates
                                  </span>
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={() => setPlaying(isPlaying ? null : { guideId: row.guideId, chapter })}
                                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                              >
                                <Play size={11} aria-hidden="true" /> {isPlaying ? 'Hide' : 'Preview'}
                              </button>
                            </div>
                            <p className="mt-1 break-all font-mono text-[10px] text-slate-500" data-testid="handbook-video-key">
                              {detail.key}
                            </p>
                            {isPlaying && (
                              <div className="mt-2">
                                <ChapterVideo url={clip.url} title={clip.label} chapterLabel={clip.label} poster={clip.poster} />
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                </li>
              );
            })}
            {coverage.length === 0 && (
              <li className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">
                No synced handbook matches that filter.
              </li>
            )}
          </ul>

          <section className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-white">
              <TriangleAlert size={13} aria-hidden="true" className="text-amber-300" /> Conflicts ({report.conflicts.length})
            </h3>
            <p className="mt-1 text-[11px] text-slate-500">
              More than one object covers the same chapter. The newest version is kept; the others stay in the bucket and
              are listed here. Pin a different one with the command shown.
            </p>
            <ul className="mt-2 space-y-1.5">
              {report.conflicts.slice(0, 40).map((conflict) => (
                <li key={`${conflict.guideId}-${conflict.chapter}`} className="rounded-xl border border-white/5 bg-white/[0.02] p-2">
                  <p className="text-[11px] text-slate-200">
                    {conflict.guideId} chapter {conflict.chapter} — kept <span className="font-mono text-[10px]">{shortKey(conflict.kept)}</span>
                  </p>
                  <p className="mt-0.5 break-all font-mono text-[10px] text-slate-500">
                    {conflict.candidates
                      .filter((candidate) => candidate.key !== conflict.kept)
                      .map((candidate) => `${shortKey(candidate.key)} (${handbookVideoVersionLabel(candidate.version)})`)
                      .join(' · ')}
                  </p>
                  <p className="mt-0.5 break-all font-mono text-[10px] text-cyan-200/80">
                    {CURATE} --pin {conflict.guideId}:{conflict.chapter}=&lt;key&gt;
                  </p>
                </li>
              ))}
              {report.conflicts.length > 40 && (
                <li className="text-[11px] text-slate-500">
                  …and {report.conflicts.length - 40} more in docs/handbook-videos/sync-report.md.
                </li>
              )}
              {report.conflicts.length === 0 && <li className="text-[11px] text-slate-500">None.</li>}
            </ul>
          </section>

          <section className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <h3 className="text-sm font-bold text-white">Unmatched objects ({report.unmatched.length})</h3>
            <p className="mt-1 text-[11px] text-slate-500">
              These are in the bucket but were not attached to a chapter. Nothing was guessed to place them, and the
              objects are untouched.
            </p>
            {unmatchedByReason.map(([reason, items]) => (
              <div key={reason} className="mt-2">
                <h4 className="text-[11px] uppercase tracking-wider text-slate-400">
                  {reason.replace(/-/g, ' ')} ({items.length})
                </h4>
                <ul className="mt-1 space-y-1">
                  {items.slice(0, 12).map((item) => (
                    <li key={item.key} className="break-all font-mono text-[10px] text-slate-500">
                      {item.key} — {item.detail}
                    </li>
                  ))}
                  {items.length > 12 && <li className="text-[10px] text-slate-500">…and {items.length - 12} more.</li>}
                </ul>
              </div>
            ))}
            {report.unmatched.length === 0 && <p className="mt-1 text-[11px] text-slate-500">None.</p>}
          </section>

          <p className="text-[11px] leading-relaxed text-slate-500">
            Removing a clip from a chapter does not delete the video: <code className="rounded bg-white/5 px-1">{CURATE} --clear &lt;guideId&gt;:&lt;chapter&gt;</code>{' '}
            records the decision, and the next sync leaves that chapter without a player. Copy the object key above to pin a
            different upload.
          </p>
        </>
      )}
    </div>
  );
}
