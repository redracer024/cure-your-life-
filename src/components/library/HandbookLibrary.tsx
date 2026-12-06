// The Handbook Library — every handbook, satirical and practical, shelved
// to be read, not summarized.
//
// Ported from the experimental worktree. Two adaptations:
//   - entries come from the unified catalog (published guides plus readable
//     drafts with honest stage badges), so approval stays a separate status
//     from whether the manuscript can be read;
//   - books open in-tab via callback instead of full-page hrefs.
// Search, kind/pattern filters, satire/recovery pairing, and Continue Reading
// (per-handbook stored places, keys unchanged) are preserved.

import React, { useEffect, useMemo, useState } from 'react';
import {
  companionFor,
  entryPlaceKey,
  listHandbookEntries,
  loadHandbookCatalog,
  pairsByPattern,
  type HandbookEntry,
} from '../../lib/library/handbookCatalog';
import { LibraryBar, type LibrarySection } from './LibraryBar';
import { buildHandbookCoverage, coverageLabelFor } from '../../lib/media/handbookCoverage';

export type KindFilter = 'all' | 'satire' | 'recovery' | 'continue';

/** The shelf's search/filter state. Owned above the shelf so opening a book
 * and coming back restores the search and filters the reader left behind. */
export interface HandbookLibraryFilters {
  query: string;
  kind: KindFilter;
  pattern: string;
}

export const EMPTY_LIBRARY_FILTERS: HandbookLibraryFilters = { query: '', kind: 'all', pattern: 'all' };

function readStoredPlace(guideId: string): { chapterKey: string; unit: number; at?: string } | null {
  try {
    const raw = window.localStorage.getItem(entryPlaceKey(guideId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { chapterKey?: string; unit?: number; at?: string };
    if (!parsed || typeof parsed.chapterKey !== 'string') return null;
    return { chapterKey: parsed.chapterKey, unit: typeof parsed.unit === 'number' ? parsed.unit : 0, at: parsed.at };
  } catch {
    return null;
  }
}

function resumeLabel(entry: HandbookEntry): string | null {
  const stored = readStoredPlace(entry.guideId);
  if (!stored) return null;
  const index = entry.book.chapters.findIndex((chapter) => chapter.key === stored.chapterKey);
  if (index < 0) return 'Continue reading';
  const label = stored.at === 'opening' ? 'the opening' : stored.at === 'end' ? 'the end' : null;
  const title = entry.book.chapters[index]?.title ?? '';
  return label ? `Continue reading · ${title}, ${label}` : `Continue reading · ${title}`;
}

function StageBadge({ entry }: { entry: HandbookEntry }) {
  // Published seed fixtures are readable demos, not complete handbooks: they
  // carry a Demo fixture badge so the shelf never presents them as finished.
  if (entry.isSeedFixture) return <span className="lib-card__draft">Demo fixture</span>;
  if (entry.published) return null;
  return <span className="lib-card__draft">{entry.stageLabel}</span>;
}

function BookCard({
  entry,
  onOpen,
  coverage,
  onOpenCoverage,
}: {
  entry: HandbookEntry;
  onOpen: (guideId: string) => void;
  coverage: string | null;
  onOpenCoverage?: (guideId: string | null) => void;
}) {
  const resume = resumeLabel(entry);
  return (
    <li>
      <button
        type="button"
        className={`lib-card${entry.kind === 'recovery' ? ' lib-card--recovery' : ''}`}
        onClick={() => onOpen(entry.guideId)}
      >
        <span className="lib-card__kind">
          <span className="lib-dot" aria-hidden="true" />
          {entry.kind === 'satire' ? 'Satire handbook' : 'Recovery handbook'}
        </span>
        <h3 className="lib-card__title">{entry.title}</h3>
        {entry.subtitle && <p className="lib-card__sub">{entry.subtitle}</p>}
        <p className="lib-card__meta">
          {entry.book.chapterCount} {entry.book.chapterCount === 1 ? 'chapter' : 'chapters'} ·{' '}
          {entry.book.words.toLocaleString()} words
          {/* Chapter coverage from the chapter map — chapters, never files.
              An alternate object for a chapter is not a second covered
              chapter, so this line cannot be gamed by extra uploads. */}
          {coverage && (
            <>
              {' · '}
              <span className="lib-card__coverage" data-card-coverage={coverage}>
                {coverage}
              </span>
            </>
          )}
        </p>
        <StageBadge entry={entry} />
        {entry.sharedPatternIds.length > 1 && (
          <p className="lib-card__meta">
            Shared book — it is the same fixture for {entry.sharedPatternIds.join(' · ')}, not a separate manuscript.
          </p>
        )}
        {resume && <p className="lib-card__resume">{resume}</p>}
        <span className="lib-card__open">Open the book →</span>
      </button>
      {onOpenCoverage && coverage && (
        <button
          type="button"
          className="lib-card__coverage-link"
          onClick={() => onOpenCoverage(entry.guideId)}
          aria-label={`Video coverage for ${entry.title}`}
        >
          Inspect chapter videos →
        </button>
      )}
    </li>
  );
}

export interface HandbookLibraryProps {
  onOpenBook: (guideId: string) => void;
  onNavigateBar: (section: LibrarySection) => void;
  filters: HandbookLibraryFilters;
  onFiltersChange: (next: HandbookLibraryFilters) => void;
  /** Opens the coverage dashboard, optionally focused on one handbook.
   *  Absent in public builds. */
  onOpenCoverage?: (guideId: string | null) => void;
}

export function HandbookLibrary({ onOpenBook, onNavigateBar, filters, onFiltersChange, onOpenCoverage }: HandbookLibraryProps) {
  const [entries, setEntries] = useState<HandbookEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const query = filters.query;
  const filter = filters.kind;
  const pattern = filters.pattern;
  const setQuery = (next: string) => onFiltersChange({ ...filters, query: next });
  const setFilter = (next: KindFilter) => onFiltersChange({ ...filters, kind: next });
  const setPattern = (next: string) => onFiltersChange({ ...filters, pattern: next });

  // `settled` is what the shelf's coverage sentence is allowed to depend on:
  // the fast path below renders the PUBLISHED catalog first, and claiming
  // "every shelved handbook is published" before the manuscript registry has
  // answered would be a false statement about the very drafts this shelf is
  // meant to include.
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    let live = true;
    // Synchronous fast path: the published catalog needs no loading state.
    setEntries(listHandbookEntries(null));
    loadHandbookCatalog().then(({ entries: next, error: nextError }) => {
      if (!live) return;
      setEntries(next);
      setError(nextError);
      setSettled(true);
    });
    return () => {
      live = false;
    };
  }, []);

  const patterns = useMemo(() => {
    const ids = new Map<string, number>();
    for (const entry of entries ?? []) for (const id of entry.patternIds) ids.set(id, (ids.get(id) ?? 0) + 1);
    return [...ids.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [entries]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (entries ?? []).filter((entry) => {
      if (filter === 'satire' && entry.kind !== 'satire') return false;
      if (filter === 'recovery' && entry.kind !== 'recovery') return false;
      if (filter === 'continue' && !readStoredPlace(entry.guideId)) return false;
      if (pattern !== 'all' && !entry.patternIds.includes(pattern)) return false;
      if (q && !`${entry.title} ${entry.subtitle} ${entry.guideId} ${entry.patternIds.join(' ')}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [entries, filter, pattern, query]);

  const pairs = useMemo(() => pairsByPattern(visible), [visible]);
  // Chapter coverage for the cards, from the same model the dashboard uses:
  // one computation, so a card can never show a different count than the room
  // it opens.
  const coverageModel = useMemo(() => (entries ? buildHandbookCoverage(entries) : null), [entries]);
  const pairCount = pairs.filter((pair) => pair.satire && pair.recovery).length;
  const draftCount = useMemo(() => visible.filter((entry) => !entry.published).length, [visible]);
  // Entries without a pattern still shelve: an ungrouped handbook is shown,
  // never silently dropped.
  const ungrouped = useMemo(() => visible.filter((entry) => entry.patternIds.length === 0), [visible]);

  return (
    <div className="lib-room">
      <LibraryBar current="library" onNavigate={onNavigateBar} />
      <div className="lib-shelf">
        <p className="lib-kicker">The Handbook Library · set to be read, not summarized</p>
        <h1 className="lib-title">Unusual field guides</h1>
        <p className="lib-deck">
          Every handbook, satirical and practical. Satire exaggerates a pattern so it is easier to
          recognize; recovery states the terms and changes what is unfair. The two channels never
          mix.{' '}
          {draftCount > 0
            ? `${draftCount} unpublished manuscript${draftCount === 1 ? '' : 's'} shelved and readable — each badge states its editorial stage.`
            : settled
              ? 'Every shelved handbook is published; short demo fixtures are badged as such.'
              : 'Reading the manuscript registry…'}
        </p>
        {onOpenCoverage && coverageModel && (
          <p className="lib-cov-entry">
            <button type="button" onClick={() => onOpenCoverage(null)}>
              Video coverage — which chapters have a clip
            </button>
            <span>
              {' '}
              {coverageModel.overview.chaptersWithVideo}/{coverageModel.overview.chapters} numbered chapters have a
              clip in {coverageModel.overview.programmedHandbooks} of {coverageModel.overview.handbooks} handbooks;{' '}
              {coverageModel.overview.unmatchedObjects} bucket objects are assigned to nothing.
            </span>
          </p>
        )}

        {error && (
          <p className="lib-empty" role="alert">
            The manuscript registry could not be read: {error}
          </p>
        )}
        {entries === null && !error && <p className="lib-empty">Reading the registry…</p>}

        {entries !== null && (
          <>
            <div className="lib-controls">
              <input
                type="search"
                className="lib-search"
                placeholder="Search titles, patterns…"
                aria-label="Search handbooks"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <div className="lib-chips" role="group" aria-label="Filter by kind">
                {(
                  [
                    ['all', `All (${entries.length})`],
                    ['satire', 'Satire'],
                    ['recovery', 'Recovery'],
                    ['continue', 'Continue reading'],
                  ] as [KindFilter, string][]
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className="lib-chip"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {patterns.length > 1 && (
                <select
                  className="lib-search"
                  aria-label="Filter by pattern"
                  value={pattern}
                  onChange={(event) => setPattern(event.target.value)}
                >
                  <option value="all">Every pattern</option>
                  {patterns.map(([id, count]) => (
                    <option key={id} value={id}>
                      {id} ({count})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {visible.length === 0 ? (
              <p className="lib-empty">No handbooks match. Clear the search or the filters.</p>
            ) : (
              <>
                <p className="lib-deck" style={{ marginBottom: 8 }}>
                  {visible.length} {visible.length === 1 ? 'handbook' : 'handbooks'}
                  {pairCount > 0 ? ` · ${pairCount} satire + recovery pair${pairCount === 1 ? '' : 's'}` : ''}.
                </p>
                {(() => {
                  // One handbook can name several patterns (e.g. avoider +
                  // stonewaller): shelve it under its first matching pattern
                  // so the same book never appears twice. Pair counts above
                  // still reflect the satire/recovery relationship.
                  const seen = new Set<string>();
                  const sections: { patternId: string; entries: HandbookEntry[] }[] = [];
                  for (const pair of pairs) {
                    const fresh: HandbookEntry[] = [];
                    for (const entry of [pair.satire, pair.recovery]) {
                      if (!entry || seen.has(entry.guideId)) continue;
                      seen.add(entry.guideId);
                      fresh.push(entry);
                    }
                    if (fresh.length > 0) sections.push({ patternId: pair.patternId, entries: fresh });
                  }
                  return sections.map(({ patternId, entries }) => (
                    <section key={patternId} aria-label={patternId}>
                      <h2 className="lib-section-title">{patternId}</h2>
                      <ul className="lib-grid">
                        {entries.map((entry) => (
                          <React.Fragment key={entry.guideId}>
                            <BookCard
                              entry={entry}
                              onOpen={onOpenBook}
                              coverage={coverageModel ? coverageLabelFor(coverageModel, entry.guideId) : null}
                              onOpenCoverage={onOpenCoverage}
                            />
                          </React.Fragment>
                        ))}
                      </ul>
                    </section>
                  ));
                })()}
                {ungrouped.length > 0 && (
                  <section aria-label="Field guides">
                    <h2 className="lib-section-title">Field guides</h2>
                    <ul className="lib-grid">                        {ungrouped.map((entry) => (
                          <React.Fragment key={entry.guideId}>
                            <BookCard
                              entry={entry}
                              onOpen={onOpenBook}
                              coverage={coverageModel ? coverageLabelFor(coverageModel, entry.guideId) : null}
                              onOpenCoverage={onOpenCoverage}
                            />
                          </React.Fragment>
                        ))}
                    </ul>
                  </section>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Re-exported for tests: the companion of a guide id, resolved without rendering.
export { companionFor };
