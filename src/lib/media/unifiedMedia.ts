// Unified media registry — the Media Center's single source of truth.
//
// One asset, one entry. Composed from the authoritative registries, never
// re-typed:
//
//   - static shelves (74): the main application's `data/patternMedia`
//     (bucket-verified videos, audio, slides) — the same registry the pattern
//     pages already read, so an asset cannot drift between the two surfaces;
//   - cartoons (4): `data/patternCartoons` (curated clips, exact URLs);
//   - chapter films (12): built from the actual paged Martyr book — real
//     chapter titles, real chapter keys — never re-typed. Present only when
//     the book loads (an unpublished draft in development), exactly like the
//     reader's own embedded player.
//
// Stable ids match the experimental worktree's Media Center (`cartoon-<id>-<n>`,
// `martyr-film-<n>`); static shelves keep the main registry's stable unique
// ids (one deck pair carries a folder suffix to stay unique). Asset existence
// is not editorial approval: titles stay filename-derived and the UI says so.
//
// The curated homepage rail (`data/mediaCatalog`) is not a separate entry:
// its one video is the same public asset as a static-shelf item (same URL),
// deduplicated here by URL.

import type { Book } from '../../compare/twoBooks';
import { PATTERN_MEDIA } from '../../data/patternMedia';
import { PATTERN_CARTOONS } from '../../data/patternCartoons';
import { filmForCardKey } from '../../satire/chapterFilms';

export type MediaKind = 'video' | 'audio' | 'pdf';
export type MediaCategory = 'chapter-film' | 'cartoon' | 'pattern-video' | 'audio' | 'slides';

export interface MediaItem {
  /** Stable id, never a filename: `martyr-film-1`, `cartoon-the-white-knight-0`. */
  id: string;
  /** Filename-derived display title (the UI says so); cartoons keep their authored titles. */
  title: string;
  kind: MediaKind;
  category: MediaCategory;
  /** Exact public object URL. */
  url: string;
  mime: string;
  /** Related behavioral pattern id, for handbook links. Absent when the media
   * folder matches no known pattern — an unlinked item is still browsable. */
  patternId?: string;
  /** Measured seconds, where the registry already knows them (cartoons). */
  durationSeconds?: number;
  /** Measured pixels, where known — reserves the frame before the file loads. */
  width?: number;
  height?: number;
  /** The cartoon's own authored alt text. Only cartoons carry descriptions. */
  description?: string;
  /** Handbook + chapter links, filled at runtime from the handbook catalog. */
  handbookGuideId?: string;
  chapterKey?: string;
  chapterTitle?: string;
}

function cartoonItems(): MediaItem[] {
  return PATTERN_CARTOONS.map((cartoon, index) => ({
    id: `cartoon-${cartoon.patternId}-${index}`,
    title: cartoon.title,
    kind: 'video' as const,
    category: 'cartoon' as const,
    url: cartoon.url,
    mime: 'video/mp4',
    patternId: cartoon.patternId,
    durationSeconds: cartoon.durationSeconds,
    width: cartoon.width,
    height: cartoon.height,
    description: cartoon.description,
  }));
}

function staticItems(): MediaItem[] {
  return PATTERN_MEDIA.map((item) => ({
    id: item.id,
    title: item.title,
    kind: item.kind,
    category: item.category,
    url: item.url,
    mime: item.mime,
    ...(item.patternId ? { patternId: item.patternId } : {}),
    filenameDerived: true as const,
  })).map(({ filenameDerived: _omit, ...rest }) => rest);
}

/**
 * The twelve chapter films as independent items, built from the actual paged
 * book — real chapter titles, real chapter keys — never re-typed. One asset,
 * one entry: the same film the reader embeds on the opening leaf.
 */
export function martyrFilmItems(book: Book): MediaItem[] {
  const films: MediaItem[] = [];
  for (const chapter of book.chapters) {
    const film = filmForCardKey(chapter.cardKey);
    if (!film) continue;
    films.push({
      id: `martyr-film-${film.chapter}`,
      title: chapter.title,
      kind: 'video',
      category: 'chapter-film',
      url: film.url,
      mime: 'video/mp4',
      patternId: 'martyr',
      handbookGuideId: book.id,
      chapterKey: chapter.key,
      chapterTitle: chapter.title,
    });
  }
  films.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  return films;
}

/** The static shelves: cartoons, pattern videos, audio, slides. */
export function staticMediaItems(): MediaItem[] {
  return [...cartoonItems(), ...staticItems()];
}

/** Every media item by id, static shelves first. Films appended when a book loads. */
export function allMediaItems(films: MediaItem[] = []): MediaItem[] {
  const seen = new Set<string>();
  const out: MediaItem[] = [];
  for (const item of [...films, ...staticMediaItems()]) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    out.push(item);
  }
  return out;
}
