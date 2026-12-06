// HANDBOOK VIDEO COVERAGE — the editorial dashboard for chapter clips.
//
// Pattern → Handbook → Chapter → assigned clip / candidate versions, from the
// artifacts the sync already writes. It answers the question the shelf could
// not: WHICH chapters have a clip, which do not, which have competing versions,
// and which object is actually being served.
//
// It is READ-ONLY on purpose. Curation stays in `scripts/handbook-video-curate.ts`
// (a reviewed, versioned change to `handbook-video-overrides.json`), never a
// click that silently rewrites a mapping. The one thing the room does write is
// its own session state: what a HEAD request found and what this browser
// actually decoded — observations, not decisions.
//
// The five status columns are deliberately separate, because they are five
// different facts and collapsing them is how a mapping starts lying:
//
//   Assignment  assigned · missing            (the chapter map)
//   Candidates  1 · 2 · 3 · 4                 (objects competing for it)
//   Selection   automatic · manual            (sync policy vs `--pin`)
//   Approval    unrecorded                    (nothing records a review yet)
//   Remote      unchecked · available · gone  (a HEAD against the exact key)
//   Playback    unverified · verified · failed(a real decoded frame here)
//
// The room is a development/editorial surface: it is offered in DEV builds
// only, never beside the reader in a public build (see LibraryBar).

import React, { useEffect, useMemo, useState } from 'react';
import {
  listHandbookEntries,
  loadHandbookCatalog,
  type HandbookEntry,
} from '../../lib/library/handbookCatalog';
import {
  buildHandbookCoverage,
  coveragePatterns,
  EMPTY_COVERAGE_QUERY,
  matchesCoverageQuery,
  type CoverageChapterRow,
  type CoverageQuery,
  type PlaybackState,
  type RemoteState,
} from '../../lib/media/handbookCoverage';
import { handbookVideoVersionLabel } from '../../satire/handbookChapterVideos';
import { LibraryBar, type LibrarySection } from './LibraryBar';

export interface HandbookVideoCoverageProps {
  /** Open the room filtered to one handbook, from its shelf card. */
  guideId?: string | null;
  onNavigateBar: (section: LibrarySection) => void;
  onOpenBook: (guideId: string) => void;
  onShowAll: () => void;
}

interface Observation {
  remote?: RemoteState;
  remoteDetail?: string;
  playback?: PlaybackState;
  playbackDetail?: string;
}

const rowId = (row: CoverageChapterRow) => `${row.guideId}:${row.chapter}`;

/**
 * HEAD the exact object key. A 200 proves the object is reachable — nothing more.
 *
 * The public media origin serves the clips to <video> without CORS headers, so a
 * cross-origin fetch is refused even for an object that plays perfectly. That
 * refusal is reported as `unobservable`, not as "unreachable": the honest answer
 * is that this browser cannot see the status. `npm run verify:handbook-video-inventory`
 * is the check that can, and "Verify playback" is the in-browser proof.
 */
async function probeRemote(url: string): Promise<{ state: RemoteState; detail: string }> {
  try {
    const response = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    if (response.type === 'opaque') {
      return { state: 'unobservable', detail: 'the origin answered without CORS headers' };
    }
    if (response.ok) {
      const length = response.headers.get('content-length');
      return { state: 'available', detail: length ? `HTTP ${response.status} · ${length} bytes` : `HTTP ${response.status}` };
    }
    return { state: 'unavailable', detail: `HTTP ${response.status}` };
  } catch {
    return {
      state: 'unobservable',
      detail: 'this browser cannot fetch the media origin (no CORS headers); the inventory check can',
    };
  }
}

function Metric({
  label,
  value,
  note,
  tone,
  testId,
}: {
  label: string;
  value: string | number;
  note?: string;
  tone?: 'warn' | 'good' | 'plain';
  testId: string;
}) {
  return (
    <div className={`lib-cov-metric${tone === 'warn' ? ' lib-cov-metric--warn' : tone === 'good' ? ' lib-cov-metric--good' : ''}`} data-coverage-metric={testId}>
      <span className="lib-cov-metric__value">{value}</span>
      <span className="lib-cov-metric__label">{label}</span>
      {note && <span className="lib-cov-metric__note">{note}</span>}
    </div>
  );
}

function ChapterRow({
  row,
  observation,
  onCheckRemote,
  onVerifyPlayback,
  onInspect,
}: {
  row: CoverageChapterRow;
  observation: Observation;
  onCheckRemote: (row: CoverageChapterRow) => void;
  onVerifyPlayback: (row: CoverageChapterRow) => void;
  onInspect: (row: CoverageChapterRow) => void;
}) {
  const status = row.bucketKey ? 'assigned' : 'missing';
  return (
    <li
      className={`lib-cov-chapter lib-cov-chapter--${status}`}
      data-coverage-chapter={row.chapter ?? 'unnumbered'}
      data-coverage-guide={row.guideId}
      data-coverage-status={status}
      data-coverage-selection={row.selection}
      data-coverage-approval={row.approval}
      data-coverage-candidates={row.candidateCount}
      data-coverage-remote={observation.remote ?? 'unchecked'}
      data-coverage-playback={observation.playback ?? 'unverified'}
    >
      <div className="lib-cov-chapter__head">
        <span className="lib-cov-chapter__num">{row.chapter}</span>
        <h4 className="lib-cov-chapter__title">{row.chapterTitle}</h4>
        <span className={`lib-cov-pill lib-cov-pill--${status}`}>{status === 'assigned' ? 'Assigned' : 'No clip'}</span>
        {row.hasAlternates && <span className="lib-cov-pill lib-cov-pill--alt">{row.candidateCount} candidates</span>}
      </div>

      {row.bucketKey ? (
        <>
          <dl className="lib-cov-facts">
            <div>
              <dt>R2 key</dt>
              <dd className="lib-cov-key">{row.bucketKey}</dd>
            </div>
            <div>
              <dt>File</dt>
              <dd>{row.filename}</dd>
            </div>
            <div>
              <dt>Version</dt>
              <dd>{handbookVideoVersionLabel(row.version ?? 0)}</dd>
            </div>
            <div>
              <dt>Matched by</dt>
              <dd>{row.matchSource === 'curated' ? 'curated pin' : row.matchSource === 'single-candidate' ? 'only candidate' : 'newest version'}</dd>
            </div>
            <div>
              <dt>Selection</dt>
              <dd>{row.selection === 'manual' ? 'Manual (--pin)' : 'Automatic (sync)'}</dd>
            </div>
            <div>
              <dt>Editorial approval</dt>
              <dd>Not recorded — no review exists for this clip</dd>
            </div>
            <div>
              <dt>Remote</dt>
              <dd>
                {observation.remote === 'available'
                  ? `Reachable${observation.remoteDetail ? ` · ${observation.remoteDetail}` : ''}`
                  : observation.remote === 'unavailable'
                    ? `Unreachable${observation.remoteDetail ? ` · ${observation.remoteDetail}` : ''}`
                    : observation.remote === 'unobservable'
                      ? `Not observable here — ${observation.remoteDetail ?? 'the origin refused a browser fetch'}`
                      : 'Not checked'}
              </dd>
            </div>
            <div>
              <dt>Playback</dt>
              <dd>
                {observation.playback === 'verified'
                  ? `Verified — this browser decoded it${observation.playbackDetail ? ` (${observation.playbackDetail})` : ''}`
                  : observation.playback === 'failed'
                    ? `Failed — ${observation.playbackDetail ?? 'the element errored'}`
                    : 'Not verified in this browser'}
              </dd>
            </div>
          </dl>

          <div className="lib-cov-actions">
            <button type="button" onClick={() => onInspect(row)}>
              Play assigned clip
            </button>
            <button type="button" onClick={() => onVerifyPlayback(row)}>
              Verify playback
            </button>
            <button type="button" onClick={() => onCheckRemote(row)}>
              Check remote
            </button>
            <a href={row.url ?? '#'} target="_blank" rel="noreferrer">
              Open object
            </a>
          </div>

          {row.candidates.length > 1 && (
            <details className="lib-cov-candidates">
              <summary>{row.candidates.length} objects compete for this chapter</summary>
              <ul>
                {row.candidates.map((candidate) => (
                  <li key={candidate.key} data-candidate-chosen={candidate.chosen}>
                    <span className="lib-cov-key">{candidate.key}</span>
                    <span className="lib-cov-cand-meta">
                      {handbookVideoVersionLabel(candidate.version)}
                      {candidate.chosen ? ' · assigned' : ' · alternate'}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      ) : (
        <p className="lib-cov-missing">
          No object in the bucket maps to this chapter. It is written, shelved, and reads without a player — nothing is
          substituted.
        </p>
      )}
    </li>
  );
}

export function HandbookVideoCoverage({ guideId = null, onNavigateBar, onOpenBook, onShowAll }: HandbookVideoCoverageProps) {
  const [entries, setEntries] = useState<HandbookEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState<CoverageQuery>(EMPTY_COVERAGE_QUERY);
  const [observations, setObservations] = useState<Record<string, Observation>>({});
  const [stage, setStage] = useState<{ url: string; label: string; row: CoverageChapterRow } | null>(null);

  useEffect(() => {
    let live = true;
    setEntries(listHandbookEntries(null));
    loadHandbookCatalog().then(({ entries: next, error: nextError }) => {
      if (!live) return;
      setEntries(next);
      setError(nextError);
    });
    return () => {
      live = false;
    };
  }, []);

  const model = useMemo(() => (entries ? buildHandbookCoverage(entries) : null), [entries]);

  // The room opens on one handbook when it was reached from that card.
  const focused = guideId && model ? model.byGuideId.get(guideId) ?? null : null;
  const scoped = Boolean(guideId);

  const handbooks = useMemo(() => {
    if (!model) return [];
    const list = focused ? [focused] : model.handbooks;
    return list
      .map((handbook) => ({
        handbook,
        rows: handbook.chapters.filter((row) => matchesCoverageQuery(row, query)),
      }))
      .filter((group) => group.rows.length > 0 || (query.filter === 'all' && !query.search && query.pattern === 'all' && query.kind === 'all'));
  }, [model, focused, query]);

  const observe = (row: CoverageChapterRow, patch: Observation) =>
    setObservations((current) => ({ ...current, [rowId(row)]: { ...(current[rowId(row)] ?? {}), ...patch } }));

  const checkRemote = async (row: CoverageChapterRow) => {
    if (!row.url) return;
    const result = await probeRemote(row.url);
    observe(row, { remote: result.state, remoteDetail: result.detail });
  };

  const verifyPlayback = (row: CoverageChapterRow) => {
    if (!row.url) return;
    observe(row, { playback: 'unverified', playbackDetail: 'opening the clip in the stage below' });
    setStage({ url: row.url, label: `${row.handbookTitle} · chapter ${row.chapter}`, row });
  };

  if (error && !entries) {
    return (
      <div className="lib-room">
        <LibraryBar current="coverage" onNavigate={onNavigateBar} />
        <div className="lib-state">
          <h1>The coverage dashboard could not load</h1>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="lib-room" data-coverage-room={guideId ? 'handbook' : 'all'}>
      <LibraryBar current="coverage" onNavigate={onNavigateBar} />
      <div className="lib-cov">
        <p className="lib-kicker">Editorial view · read-only</p>
        <h1 className="lib-title">Video coverage</h1>
        <p className="lib-deck">
          Which handbook chapters have a clip, which are still waiting, and which object is actually served. Counts come
          from the synced chapter map, not from a folder listing; alternate objects are candidates, never extra coverage.
        </p>

        {!model ? (
          <p className="lib-empty" role="status">
            Reading the chapter map…
          </p>
        ) : (
          <>
            {scoped && focused && (
              <div className="lib-cov-scope">
                <p>
                  Showing <strong>{focused.title}</strong> — {focused.coverageLabel.toLowerCase()}, {focused.missingChapters}{' '}
                  numbered {focused.missingChapters === 1 ? 'chapter is' : 'chapters are'} without a clip.
                </p>
                <div className="lib-cov-actions">
                  <button type="button" onClick={() => onOpenBook(focused.guideId)}>
                    Open the book
                  </button>
                  <button type="button" onClick={onShowAll}>
                    Show every handbook
                  </button>
                </div>
              </div>
            )}

            <section aria-labelledby="cov-overview" className="lib-cov-overview">
              <h2 id="cov-overview" className="lib-section-title">
                Coverage
              </h2>
              <div className="lib-cov-metrics">
                <Metric label="Handbooks shelved" value={model.overview.handbooks} testId="handbooks" />
                <Metric label="Numbered chapters" value={model.overview.chapters} testId="chapters" />
                <Metric label="Chapters with a clip" value={model.overview.chaptersWithVideo} tone="good" testId="with-video" />
                <Metric
                  label="Chapters without a clip"
                  value={model.overview.chaptersWithoutVideo}
                  note={`${model.overview.chaptersMissingInProgrammed} inside covered handbooks`}
                  tone="warn"
                  testId="without-video"
                />
                <Metric
                  label="Handbooks with clips"
                  value={model.overview.programmedHandbooks}
                  note={`of ${model.overview.handbooks} shelved`}
                  testId="programmed-handbooks"
                />
                <Metric label="Chapters with competing objects" value={model.overview.chaptersWithAlternates} tone="warn" testId="with-alternates" />
                <Metric label="Manually selected" value={model.overview.manuallySelected} testId="manual" />
                <Metric label="Editorially approved" value={model.overview.approvedVideos} note="no approval record exists" testId="approved" />
                <Metric label="Unmatched objects" value={model.overview.unmatchedObjects} tone="warn" testId="unmatched" />
                <Metric label="Objects in the bucket" value={model.overview.bucketObjects} note={`${model.overview.matchedObjects} matched to a chapter`} testId="objects" />
              </div>
              <p className="lib-cov-note" data-coverage-listed-at={model.overview.listedAt}>
                Bucket <code>{model.overview.bucket}</code> prefix <code>{model.overview.prefix}</code>, listed{' '}
                {model.overview.listedAt}. {model.overview.bucketObjects} objects are not {model.overview.chaptersWithVideo}{' '}
                covered chapters: {model.overview.competingObjects} objects compete for chapters that already have one, and{' '}
                {model.overview.unmatchedObjects} belong to no chapter at all.
              </p>
              <p className="lib-cov-note">
                Two different absences: {model.overview.chaptersMissingInProgrammed} chapters sit in handbooks the bucket
                already covers ({model.overview.programmedHandbooks} of {model.overview.handbooks} shelved handbooks have
                any clip at all), and {model.overview.chaptersWithoutVideo - model.overview.chaptersMissingInProgrammed}{' '}
                chapters belong to handbooks with no clip program yet. Only the first group is "nearly done"; the second has
                not started.
              </p>
            </section>

            {!scoped && (
              <section aria-labelledby="cov-filters" className="lib-cov-filters">
                <h2 id="cov-filters" className="lib-section-title">
                  Find
                </h2>
                <div className="lib-controls">
                  <label className="lib-cov-field">
                    <span>Search</span>
                    <input
                      className="lib-search"
                      type="search"
                      placeholder="handbook, chapter or file"
                      value={query.search}
                      onChange={(event) => setQuery({ ...query, search: event.target.value })}
                    />
                  </label>
                  <label className="lib-cov-field">
                    <span>Pattern</span>
                    <select value={query.pattern} onChange={(event) => setQuery({ ...query, pattern: event.target.value })}>
                      <option value="all">Every pattern</option>
                      {coveragePatterns(model).map((patternId) => (
                        <option key={patternId} value={patternId}>
                          {patternId}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="lib-chips" role="group" aria-label="Handbook type">
                  {(['all', 'satire', 'recovery'] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      className="lib-chip"
                      aria-pressed={query.kind === kind}
                      onClick={() => setQuery({ ...query, kind })}
                    >
                      {kind === 'all' ? 'Both channels' : kind === 'satire' ? 'Satire' : 'Recovery'}
                    </button>
                  ))}
                </div>
                <div className="lib-chips" role="group" aria-label="Coverage filter">
                  {(
                    [
                      ['all', 'Everything'],
                      ['missing', 'Missing videos'],
                      ['conflicts', 'Competing versions'],
                      ['manual', 'Manual selections'],
                      ['automatic', 'Automatic selections'],
                      ['unreviewed', 'Unreviewed'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      className="lib-chip"
                      aria-pressed={query.filter === value}
                      data-coverage-filter={value}
                      onClick={() => setQuery({ ...query, filter: value })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {stage && (
              <section aria-labelledby="cov-stage" className="lib-cov-stage">
                <h2 id="cov-stage" className="lib-section-title">
                  Inspection
                </h2>
                <p className="lib-cov-note">{stage.label} — {stage.url.replace(/^.*\/video\/handbooks\//, 'video/handbooks/')}</p>
                {/* The verification stage is the one player that loads on mount:
                    the reviewer pressed "Verify playback", so fetching the
                    metadata IS the request. Reader players keep preload="none".
                    The result is reported from what this browser decoded — a
                    HEAD 200 never sets it. */}
                <video
                  key={stage.url}
                  controls
                  playsInline
                  preload="metadata"
                  src={stage.url}
                  data-cov-stage-video
                  onLoadedMetadata={(event) => {
                    const video = event.currentTarget;
                    if (!video.videoWidth) return;
                    observe(stage.row, {
                      playback: 'verified',
                      playbackDetail: `${video.videoWidth}×${video.videoHeight} · ${video.duration ? `${video.duration.toFixed(1)}s` : 'duration unknown'}`,
                    });
                  }}
                  onError={() =>
                    observe(stage.row, { playback: 'failed', playbackDetail: 'the browser could not decode this object' })
                  }
                />
                <div className="lib-cov-actions">
                  <button type="button" onClick={() => setStage(null)}>
                    Close the inspection
                  </button>
                </div>
              </section>
            )}

            <p className="lib-cov-note">
              {model.overview.manuallySelected === 0
                ? 'No chapter is manually selected: every assignment follows the sync (the only candidate, or the newest version by filename).'
                : `${model.overview.manuallySelected} chapters are pinned by a person; the rest follow the sync.`}{' '}
              Curation is a reviewed change to <code>handbook-video-overrides.json</code>, not a button here.
            </p>

            <div className="lib-cov-tree" data-coverage-tree>
              {handbooks.map(({ handbook, rows }) => (
                <section
                  key={handbook.guideId}
                  className="lib-cov-book"
                  data-coverage-handbook={handbook.guideId}
                  data-coverage={`${handbook.coveredChapters}/${handbook.numberedChapters}`}
                >
                  <header className="lib-cov-book__head">
                    <div>
                      <h2 className="lib-cov-book__title">{handbook.title}</h2>
                      <p className="lib-cov-book__meta">
                        {handbook.kind === 'satire' ? 'Satire handbook' : 'Recovery handbook'} ·{' '}
                        {handbook.patternIds.join(' · ') || 'no pattern'} · {handbook.stageLabel}
                      </p>
                    </div>
                    <div className="lib-cov-book__nums">
                      <span className="lib-cov-book__score" data-coverage-score>
                        {handbook.coverageLabel}
                      </span>
                      {handbook.conflictChapters > 0 && (
                        <span className="lib-cov-pill lib-cov-pill--alt">{handbook.conflictChapters} with alternates</span>
                      )}
                      <button type="button" onClick={() => onOpenBook(handbook.guideId)}>
                        Open the book
                      </button>
                    </div>
                  </header>

                  <ol className="lib-cov-chapters">
                    {rows.map((row) => (
                      <React.Fragment key={`${row.guideId}:${row.chapter}`}>
                        <ChapterRow
                          row={row}
                          observation={observations[rowId(row)] ?? {}}
                          onCheckRemote={checkRemote}
                          onVerifyPlayback={verifyPlayback}
                          onInspect={(target) => setStage({ url: target.url!, label: `${target.handbookTitle} · chapter ${target.chapter}`, row: target })}
                        />
                      </React.Fragment>
                    ))}
                  </ol>

                  {rows.length === 0 && (
                    <p className="lib-empty">No chapter of this handbook matches the current filter.</p>
                  )}

                  {handbook.unnumbered.length > 0 && (
                    <p className="lib-cov-note">
                      Unnumbered matter (never counted as a covered chapter):{' '}
                      {handbook.unnumbered.map((chapter) => chapter.title).join(' · ')}
                    </p>
                  )}
                </section>
              ))}
            </div>

            <section aria-labelledby="cov-unmatched" className="lib-cov-unmatched">
              <h2 id="cov-unmatched" className="lib-section-title">
                Unmatched objects ({model.unmatched.length})
              </h2>
              <p className="lib-cov-note">
                These exist in the bucket and are assigned to no chapter. Nothing here is coverage, and nothing here is
                moved or renamed by this view.
              </p>
              <ul className="lib-cov-unmatched__list">
                {model.unmatched.slice(0, 200).map((object) => (
                  <li key={object.key} data-coverage-unmatched={object.reason}>
                    <span className="lib-cov-key">{object.key}</span>
                    <span className="lib-cov-cand-meta">{object.detail ? `${object.reason} — ${object.detail}` : object.reason}</span>
                  </li>
                ))}
              </ul>
              {model.unmatched.length > 200 && (
                <p className="lib-cov-note">
                  Showing the first 200 of {model.unmatched.length}. The full list is in{' '}
                  <code>docs/handbook-videos/coverage-report.md</code>.
                </p>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default HandbookVideoCoverage;
