// The Media Center — chapter films, explainer cartoons, pattern videos,
// spoken audio, and blueprint decks. One registry, every shelf.
//
// Ported from the experimental worktree. Two adaptations:
//   - items come from the unified media layer (main registries as the single
//     source; chapter films built from the actual paged Martyr book), and
//     handbook links resolve through the unified handbook catalog;
//   - tiles open in-tab via callbacks instead of full-page hrefs.
// Tiles, never players: the shelf must not download the library. The file
// loads only on the detail page, on purpose.

import React, { useEffect, useMemo, useState } from 'react';
import { loadHandbookCatalog, pairForPattern, type HandbookEntry } from '../../lib/library/handbookCatalog';
import { allMediaItems, martyrFilmItems, staticMediaItems, type MediaItem } from '../../lib/media/unifiedMedia';
import { LibraryBar, type LibrarySection } from './LibraryBar';

type TypeFilter = 'all' | 'video' | 'audio' | 'pdf';

const CATEGORY_LABEL: Record<string, string> = {
  'chapter-film': 'Chapter film',
  cartoon: 'Cartoon',
  'pattern-video': 'Pattern video',
  audio: 'Audio',
  slides: 'Blueprint',
};

function formatDuration(seconds?: number): string | null {
  if (seconds === undefined || !Number.isFinite(seconds)) return null;
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export interface MediaNav {
  onOpenBook: (guideId: string) => void;
  onOpenMedia: (mediaId: string) => void;
  onOpenPattern: (patternSlug: string) => void;
}

function handbookTarget(entries: readonly HandbookEntry[], item: MediaItem): { guideId: string; label: string } | null {
  if (item.handbookGuideId && item.chapterKey) {
    return {
      guideId: item.handbookGuideId,
      label: item.chapterTitle ? `Read ${item.chapterTitle}` : 'Open the handbook',
    };
  }
  if (!item.patternId) return null;
  const pair = pairForPattern(entries, item.patternId);
  const target = pair.satire ?? pair.recovery;
  if (!target) return null;
  return { guideId: target.guideId, label: `Open ${target.title}` };
}

function MediaCard({ item, entries, nav }: { item: MediaItem; entries: readonly HandbookEntry[]; nav: MediaNav }) {
  const link = handbookTarget(entries, item);
  return (
    <li className="lib-media-card">
      {/* Tiles, never players: the shelf must not download the library. */}
      <button type="button" className="lib-media-open" onClick={() => nav.onOpenMedia(item.id)} aria-label={`Open ${item.title}`}>
        <span className="lib-thumb">
          <span className="lib-thumb__glyph" aria-hidden="true">
            {item.kind === 'audio' ? '♪' : item.kind === 'pdf' ? '❏' : '▶'}
          </span>
          {(item.category === 'cartoon' || item.kind === 'video') && (
            <span className="lib-thumb__badge">{item.category === 'cartoon' ? 'Cartoon' : 'Video'}</span>
          )}
          {formatDuration(item.durationSeconds) && (
            <span className="lib-thumb__time">{formatDuration(item.durationSeconds)}</span>
          )}
        </span>
        <span className="lib-media-body">
          <span className="lib-media-sub">
            {CATEGORY_LABEL[item.category] ?? item.category}
            {item.patternId ? ` · ${item.patternId}` : ''}
          </span>
          <span className="lib-media-title">{item.title}</span>
        </span>
      </button>
      {link && (
        <button type="button" className="lib-media-sub lib-media-handbook" onClick={() => nav.onOpenBook(link.guideId)}>
          → {link.label}
        </button>
      )}
    </li>
  );
}

export interface MediaCenterProps extends MediaNav {
  onNavigateBar: (section: LibrarySection) => void;
}

export function MediaCenter({ onOpenBook, onOpenMedia, onOpenPattern: _onOpenPattern, onNavigateBar }: MediaCenterProps) {
  const nav: MediaNav = { onOpenBook, onOpenMedia, onOpenPattern: _onOpenPattern };
  const [entries, setEntries] = useState<HandbookEntry[] | null>(null);
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [query, setQuery] = useState('');
  const [type, setType] = useState<TypeFilter>('all');
  const [category, setCategory] = useState('all');

  useEffect(() => {
    let live = true;
    // Static shelves render immediately; films join when the book loads.
    setItems(allMediaItems());
    loadHandbookCatalog().then(({ entries: next }) => {
      if (!live) return;
      setEntries(next);
      // Films for the approved second edition resolve wherever the handbook
      // does — the lookup runs in every build but only development catalog
      // loads carry the unpublished entry, with its honest badges.
      const martyr = next.find((entry) => entry.guideId === 'brutal-martyr-ledger');
      setItems(allMediaItems(martyr ? martyrFilmItems(martyr.book) : []));
    });
    return () => {
      live = false;
    };
  }, []);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items ?? []) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    return [...counts.entries()].sort();
  }, [items]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items ?? []).filter((item) => {
      if (type !== 'all' && item.kind !== type) return false;
      if (category !== 'all' && item.category !== category) return false;
      if (q && !`${item.title} ${item.patternId ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, type, category, query]);

  const films = visible.filter((item) => item.category === 'chapter-film');
  const rest = visible.filter((item) => item.category !== 'chapter-film');

  return (
    <div className="lib-room">
      <LibraryBar current="media" onNavigate={onNavigateBar} />
      <div className="lib-shelf">
        <p className="lib-kicker">The Media Center · plays from Cloudflare R2, never bundled</p>
        <h1 className="lib-title">Watch and listen</h1>
        <p className="lib-deck">
          Chapter films, explainer cartoons, pattern videos, spoken audio, and blueprint decks — one
          registry, every shelf. Titles follow the uploaded filenames; descriptions appear only where
          the editors wrote them. Nothing autoplays: press play on purpose.
        </p>

        {/* Event comedy is its own series with its own publication gate, so it
            is a door rather than a shelf: the media registry stays untouched. */}
        <button
          type="button"
          className="lib-chip"
          data-testid="media-open-events"
          onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'events' }))}
        >
          → Event comedy: the Salem witch trials
        </button>

        {items === null && <p className="lib-empty">Shelving the media…</p>}

        {items !== null && (
          <>
            <div className="lib-controls">
              <input
                type="search"
                className="lib-search"
                placeholder="Search titles, patterns…"
                aria-label="Search media"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <div className="lib-chips" role="group" aria-label="Filter by type">
                {(
                  [
                    ['all', 'Everything'],
                    ['video', 'Video'],
                    ['audio', 'Audio'],
                    ['pdf', 'Blueprints'],
                  ] as [TypeFilter, string][]
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className="lib-chip"
                    aria-pressed={type === value}
                    onClick={() => setType(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {categories.length > 1 && (
                <select
                  className="lib-search"
                  aria-label="Filter by shelf"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="all">Every shelf</option>
                  {categories.map(([id, count]) => (
                    <option key={id} value={id}>
                      {CATEGORY_LABEL[id] ?? id} ({count})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {visible.length === 0 ? (
              <p className="lib-empty">Nothing on these shelves matches. Clear the search or the filters.</p>
            ) : (
              <>
                {films.length > 0 && (type === 'all' || type === 'video') && (
                  <section aria-label="Chapter films">
                    <h2 className="lib-section-title">Chapter films · Martyrdom, chapters I–XII</h2>
                    <ul className="lib-media-grid">
                      {films.map((item) => (
                        <React.Fragment key={item.id}>
                          <MediaCard item={item} entries={entries ?? []} nav={nav} />
                        </React.Fragment>
                      ))}
                    </ul>
                  </section>
                )}
                {rest.length > 0 && (
                  <section aria-label="Everything else">
                    {films.length > 0 && (type === 'all' || type === 'video') && (
                      <h2 className="lib-section-title">Cartoons, pattern videos, audio &amp; blueprints</h2>
                    )}
                    <ul className="lib-media-grid">
                      {rest.map((item) => (
                        <React.Fragment key={item.id}>
                          <MediaCard item={item} entries={entries ?? []} nav={nav} />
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

export default MediaCenter;
