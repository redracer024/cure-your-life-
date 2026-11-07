// Genre detail view: one handbook genre — its patterns, each with its
// handbook and media availability — reusing the shared pattern card.
//
// A genre never duplicates a pattern record: a multi-genre pattern renders
// the same card here as in the family view and opens the same canonical
// detail page. Visibility follows the same rule as every other browse
// surface: published patterns in production, everything in DEV. A genre
// whose patterns are all still unpublished renders its honest empty state
// in production rather than a padded one.

import React, { useMemo } from 'react';
import { AppBackButton } from '../../common/AppBackButton';
import { getPatternById } from '../../../lib/patterns/catalog';
import { handbookAvailabilityForPattern } from '../../../lib/patterns/draftRegistry';
import { mediaForPattern } from '../../../data/patternMedia';
import type { BrowseGenre } from '../../../lib/patterns/genreBrowse';
import { PatternCard } from './PatternLibraryBrowse';

export interface GenreDetailViewProps {
  genre: BrowseGenre;
  onBack: () => void;
  onOpenPattern: (slug: string) => void;
}

export function GenreDetailView({ genre, onBack, onOpenPattern }: GenreDetailViewProps) {
  const patterns = useMemo(() => {
    const all = genre.patternIds
      .map((id) => getPatternById(id))
      .filter((pattern): pattern is NonNullable<typeof pattern> => pattern !== null);
    // Production keeps the published-only rule; DEV previews the drafts too.
    const visible = import.meta.env.DEV ? all : all.filter((pattern) => pattern.published);
    return [...visible].sort((a, b) => a.title.localeCompare(b.title));
  }, [genre]);

  const withHandbooks = useMemo(() => {
    return genre.patternIds.filter((id) => {
      const pattern = getPatternById(id);
      if (!pattern) return false;
      const availability = handbookAvailabilityForPattern(pattern);
      return availability.published.brutal || availability.published.recovery || availability.draft.brutal || availability.draft.recovery;
    }).length;
  }, [genre]);

  const withMedia = useMemo(() => genre.patternIds.filter((id) => mediaForPattern(id).length > 0).length, [genre]);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <AppBackButton onBack={onBack} label="Pattern Dynamics" ariaLabel="Back to Pattern Dynamics" />
      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-widest text-indigo-300">Handbook genre · {genre.order} of 9</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">{genre.genreTitle}</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-300">{genre.genreDescription}</p>
        <p className="text-xs text-slate-500">
          {patterns.length} pattern{patterns.length === 1 ? '' : 's'}
          {withHandbooks > 0 ? ` · ${withHandbooks} with handbooks` : ''}
          {withMedia > 0 ? ` · ${withMedia} with video or audio` : ''}
        </p>
      </header>

      {patterns.length === 0 ? (
        <p role="status" className="rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400">
          This genre&apos;s patterns are still in editorial draft, so there is nothing published to browse here yet. The
          manuscripts arrive through review — nothing is summarized or faked in the meantime.
        </p>
      ) : (
        <ul className="space-y-3">
          {patterns.map((pattern) => (
            <li key={pattern.id}>
              <PatternCard pattern={pattern} onOpen={onOpenPattern} showStatus />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
