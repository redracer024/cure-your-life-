// LibraryExperience — the Handbook Library and Media Center inside the
// application's tab navigation.
//
// One container for both new tabs. The tab decides which shelf opens;
// books and media details open above their shelf and go back to it. Deep
// links (pattern pages, the homepage, media tiles) arrive as an initial
// book or media id and are consumed once, mirroring the existing
// initialDynamicsSlug / initialPracticeSlug plumbing.
//
// Back is entry-point aware: a book opened from the shelf returns to the
// shelf with its search and filters intact, and a book opened from a media
// detail returns to that detail rather than dropping the reader one level
// too far.

import React, { useEffect, useRef, useState } from 'react';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { getPatternById } from '../../lib/patterns/catalog';
import {
  EMPTY_LIBRARY_FILTERS,
  HandbookLibrary,
  type HandbookLibraryFilters,
} from './HandbookLibrary';
import { HandbookReader } from './HandbookReaderRoute';
import { MediaCenter } from './MediaCenter';
import { MediaDetail } from './MediaDetail';
import { HandbookVideoCoverage } from './HandbookVideoCoverage';
import type { LibrarySection } from './LibraryBar';
import { clearLibraryUrlState, readLibraryUrlState, writeLibraryUrlState } from '../../lib/navigation/libraryUrlState';
import './library.css';

export interface LibraryExperienceProps {
  section: 'library' | 'media';
  onSelectSection: (tab: TabType) => void;
  initialBookId?: string | null;
  initialMediaId?: string | null;
  onConsumeInitial?: () => void;
  onOpenPattern: (slug: string) => void;
}

export function LibraryExperience({
  section,
  onSelectSection,
  initialBookId = null,
  initialMediaId = null,
  onConsumeInitial,
  onOpenPattern,
}: LibraryExperienceProps) {
  // A reload reopens the book (or media detail) it was on; the reader's own
  // stored place then restores the chapter and view preference.
  const [urlOnMount] = useState(() => readLibraryUrlState());
  const [openBookId, setOpenBookId] = useState<string | null>(initialBookId ?? urlOnMount.book);
  const [openMediaId, setOpenMediaId] = useState<string | null>(initialMediaId ?? urlOnMount.media);
  // The shelf's search/filter state lives here, above the reader, so coming
  // back from a book restores the shelf the reader left.
  const [shelfFilters, setShelfFilters] = useState<HandbookLibraryFilters>(EMPTY_LIBRARY_FILTERS);
  // A book opened from a media detail returns there; a book opened from the
  // shelf returns to the shelf.
  const [mediaReturnId, setMediaReturnId] = useState<string | null>(null);
  // The coverage dashboard, when open. `guideId` focuses one handbook; null
  // shows every handbook. Closed is null for the whole object, so "all" and
  // "closed" stay distinct states.
  const [coverage, setCoverage] = useState<{ guideId: string | null } | null>(null);

  useEffect(() => {
    if (initialBookId) {
      setOpenBookId(initialBookId);
      setOpenMediaId(null);
      onConsumeInitial?.();
    } else if (initialMediaId) {
      setOpenMediaId(initialMediaId);
      setOpenBookId(null);
      onConsumeInitial?.();
    }
    // Consumed once per deep link, like the existing initial-slug plumbing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialBookId, initialMediaId]);

  // The URL names whatever is open, so a reload returns here.
  useEffect(() => {
    writeLibraryUrlState({ book: openBookId, media: openMediaId });
  }, [openBookId, openMediaId]);

  // Leaving the library room drops the deep link; the shelf is not a page
  // state worth carrying into another tab.
  useEffect(() => () => clearLibraryUrlState(), []);

  // A section switch lands on the shelf, never inside a stale overlay —
  // unless the switch itself carries a deep link, which the effect above
  // has already applied.
  const prevSection = useRef(section);
  useEffect(() => {
    if (prevSection.current !== section) {
      prevSection.current = section;
      if (!initialBookId && !initialMediaId) {
        setOpenBookId(null);
        setOpenMediaId(null);
        setMediaReturnId(null);
        setCoverage(null);
      }
    }
  }, [section, initialBookId, initialMediaId]);

  const navigateBar = (next: LibrarySection) => {
    // Development-only showcase for the approved second edition: the branch
    // folds away in production so the unpublished guide id never ships.
    if (next === 'coverage') {
      // Read-only room, opened for every handbook from the library bar.
      setOpenBookId(null);
      setOpenMediaId(null);
      setMediaReturnId(null);
      setCoverage({ guideId: null });
      if (section !== 'library') onSelectSection('library');
      return;
    }
    if (next === 'martyr') {
      if (import.meta.env.DEV) {
        setOpenMediaId(null);
        setMediaReturnId(null);
        setOpenBookId('brutal-martyr-ledger');
        if (section !== 'library') onSelectSection('library');
      }
      return;
    }
    // A room link leaves any open book or media detail: the masthead link is a
    // way out of the reader, not a re-render of it.
    setOpenBookId(null);
    setOpenMediaId(null);
    setMediaReturnId(null);
    setCoverage(null);
    onSelectSection(next === 'media' ? 'mediaCenter' : 'library');
  };

  const openPatternById = (patternId: string) => {
    const pattern = getPatternById(patternId);
    if (pattern) onOpenPattern(pattern.slug);
  };

  const openBookFromShelf = (guideId: string) => {
    setMediaReturnId(null);
    setOpenMediaId(null);
    setCoverage(null);
    setOpenBookId(guideId);
  };

  const openBookFromMediaDetail = (guideId: string) => {
    setMediaReturnId(openMediaId);
    setOpenMediaId(null);
    setOpenBookId(guideId);
  };

  const bookNav = {
    // Back restores the real entry point: the media detail the book was opened
    // from, or the Handbook Library shelf.
    onBack: () => {
      setOpenBookId(null);
      if (mediaReturnId) {
        setOpenMediaId(mediaReturnId);
        setMediaReturnId(null);
      }
    },
    onOpenBook: (guideId: string) => {
      setOpenMediaId(null);
      setOpenBookId(guideId);
    },
    onNavigateBar: navigateBar,
    onNavigate: onSelectSection,
    onOpenPattern,
  };

  if (section === 'media') {
    if (openMediaId) {
      return (
        <MediaDetail
          mediaId={openMediaId}
          nav={{
            onOpenBook: openBookFromMediaDetail,
            onOpenMedia: (mediaId) => setOpenMediaId(mediaId),
            onOpenPattern: openPatternById,
            onBack: () => {
              setOpenMediaId(null);
              setMediaReturnId(null);
            },
            onNavigateBar: navigateBar,
          }}
        />
      );
    }
    if (openBookId) {
      return <HandbookReader guideId={openBookId} nav={bookNav} />;
    }
    return (
      <MediaCenter
        onOpenBook={(guideId) => {
          setMediaReturnId(null);
          setOpenBookId(guideId);
        }}
        onOpenMedia={(mediaId) => setOpenMediaId(mediaId)}
        onOpenPattern={openPatternById}
        onNavigateBar={navigateBar}
      />
    );
  }

  if (openBookId) {
    return <HandbookReader guideId={openBookId} nav={bookNav} />;
  }
  // The coverage room is an editorial surface: it exists only where the room
  // link exists (development builds), and it is read-only everywhere.
  if (coverage && import.meta.env.DEV) {
    return (
      <HandbookVideoCoverage
        guideId={coverage.guideId}
        onNavigateBar={navigateBar}
        onOpenBook={openBookFromShelf}
        onShowAll={() => setCoverage({ guideId: null })}
      />
    );
  }
  return (
    <HandbookLibrary
      onOpenBook={openBookFromShelf}
      onNavigateBar={navigateBar}
      filters={shelfFilters}
      onFiltersChange={setShelfFilters}
      onOpenCoverage={import.meta.env.DEV ? (guideId) => setCoverage({ guideId }) : undefined}
    />
  );
}

export default LibraryExperience;
