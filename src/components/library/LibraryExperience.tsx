// LibraryExperience — the Handbook Library and Media Center inside the
// application's tab navigation.
//
// One container for both new tabs. The tab decides which shelf opens;
// books and media details open above their shelf and go back to it. Deep
// links (pattern pages, the homepage, media tiles) arrive as an initial
// book or media id and are consumed once, mirroring the existing
// initialDynamicsSlug / initialPracticeSlug plumbing.

import React, { useEffect, useRef, useState } from 'react';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { getPatternById } from '../../lib/patterns/catalog';
import { HandbookLibrary } from './HandbookLibrary';
import { HandbookReader } from './HandbookReaderRoute';
import { MediaCenter } from './MediaCenter';
import { MediaDetail } from './MediaDetail';
import type { LibrarySection } from './LibraryBar';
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
  const [openBookId, setOpenBookId] = useState<string | null>(initialBookId);
  const [openMediaId, setOpenMediaId] = useState<string | null>(initialMediaId);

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
      }
    }
  }, [section, initialBookId, initialMediaId]);

  const navigateBar = (next: LibrarySection) => {
    // Development-only showcase for the approved second edition: the branch
    // folds away in production so the unpublished guide id never ships.
    if (next === 'martyr') {
      if (import.meta.env.DEV) {
        setOpenMediaId(null);
        setOpenBookId('brutal-martyr-ledger');
        if (section !== 'library') onSelectSection('library');
      }
      return;
    }
    onSelectSection(next === 'media' ? 'mediaCenter' : 'library');
  };

  const openPatternById = (patternId: string) => {
    const pattern = getPatternById(patternId);
    if (pattern) onOpenPattern(pattern.slug);
  };

  const bookNav = {
    onBack: () => setOpenBookId(null),
    onOpenBook: (guideId: string) => {
      setOpenMediaId(null);
      setOpenBookId(guideId);
    },
    onNavigateBar: navigateBar,
  };

  if (section === 'media') {
    if (openMediaId) {
      return (
        <MediaDetail
          mediaId={openMediaId}
          nav={{
            onOpenBook: (guideId) => {
              setOpenMediaId(null);
              setOpenBookId(guideId);
            },
            onOpenMedia: (mediaId) => setOpenMediaId(mediaId),
            onOpenPattern: openPatternById,
            onBack: () => setOpenMediaId(null),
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
  return <HandbookLibrary onOpenBook={(guideId) => setOpenBookId(guideId)} onNavigateBar={navigateBar} />;
}

export default LibraryExperience;
