// One handbook on the shared pages: the registry entry becomes a reader
// config, and the reader does the rest. The Martyr satire keeps its approved
// configuration (plates, films, satire-room links); every other handbook
// reads with the same pagination and its own storage, voice, and links.
//
// Ported from the experimental worktree. Two adaptations:
//   - entries come from the unified catalog (published always, DEV drafts);
//   - masthead links and the companion navigate in-tab via callbacks.
// Imprints stay honest: published books never carry a draft imprint.
//
// A library book is read with the SAME two presentations as a handbook opened
// from a pattern page: Book view (the paged reader) and Continuous view (the
// same manuscript's section reader). The view default and the reader's saved
// choice live in lib/guideMode/handbookView, and the current chapter is
// carried across a switch through the book's own stored place.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MARTYR_SATIRE_CONFIG,
  recoveryFooterNote,
  SynthesisBookReader,
  type HandbookReaderConfig,
} from '../../satire/SynthesisBookReader';
import {
  chapterKeyForSection,
  chapterTitleForSection,
  companionFor,
  loadHandbookCatalog,
  type HandbookEntry,
} from '../../lib/library/handbookCatalog';
import { readPlace, storageScopeForGuide, writePlace } from '../../satire/bookPrefs';
import { initialHandbookView, writeHandbookViewChoice, type HandbookView } from '../../lib/guideMode/handbookView';
import { HandbookViewSwitch } from '../patterns/dynamics/HandbookViewSwitch';
import { useSatireAcknowledgement } from '../../hooks/useSatireAcknowledgement';
import { SatireGate } from '../patterns/dynamics/SatireGate';
import { handbookEditionLabelFor } from '../../lib/patterns/handbookEditions';
import { BrutalGuideReader } from '../patterns/dynamics/BrutalGuideReader';
import { RecoveryGuideReader } from '../patterns/dynamics/RecoveryGuideReader';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { AppBackButton } from '../common/AppBackButton';
import { LibraryBar, type LibrarySection } from './LibraryBar';

export interface HandbookReaderNav {
  onBack: () => void;
  onOpenBook: (guideId: string) => void;
  onNavigateBar: (section: LibrarySection) => void;
  /** Non-library tabs, for the continuous reader's cross-links. */
  onNavigate: (tab: TabType) => void;
  /** The pattern behind a section link, opened in Pattern Dynamics. */
  onOpenPattern: (slug: string) => void;
}

/**
 * One handbook on the shared pages: the registry entry becomes a reader
 * config, and the reader does the rest. The Martyr satire keeps its approved
 * configuration (plates, films); every other handbook reads with the same
 * pagination and its own storage, voice, and links.
 */
function configForEntry(
  entry: HandbookEntry,
  entries: readonly HandbookEntry[],
  nav: HandbookReaderNav,
): HandbookReaderConfig {
  const tone = entry.kind;
  const companion = companionFor(entries, entry.guideId);
  const links: HandbookReaderConfig['links'] = [
    { href: '/library', label: 'Handbook Library', onOpen: () => nav.onNavigateBar('library') },
    { href: '/library/media', label: 'Media Center', onOpen: () => nav.onNavigateBar('media') },
  ];
  // The approved second edition keeps its own presentation (plates, chapter
  // films) wherever it is read; readability is not approval, so the entry's
  // real stage label rides along.
  const edition = handbookEditionLabelFor(entry.guideId);
  const editionNote = edition ? ` · ${edition.toLowerCase()}` : '';
  if (entry.guideId === MARTYR_SATIRE_CONFIG.guideId) {
    return {
      ...MARTYR_SATIRE_CONFIG,
      backHref: '/library',
      onBack: nav.onBack,
      draft: !entry.published,
      stageLabel: entry.stageLabel,
      imprint: `Facing-page edition · annotated${entry.published ? '' : ` · ${entry.stageLabel.toLowerCase()}`}${editionNote}`,
      links,
      companion: companion
        ? { href: `/library/book/${encodeURIComponent(companion.guideId)}`, label: `Companion: ${companion.title}`, onOpen: () => nav.onOpenBook(companion.guideId) }
        : null,
    };
  }
  // Seed fixtures shelve as readable demos: the imprint and footer say so.
  // Calling a fixture a manuscript — or the shelf complete — is what the
  // demo badge exists to prevent.
  const demo = entry.isSeedFixture;
  return {
    contentType: entry.contentType,
    guideId: entry.guideId,
    tone,
    editionEnabled: false,
    filmsEnabled: false,
    backHref: '/library',
    onBack: nav.onBack,
    draft: !entry.published,
    stageLabel: entry.stageLabel,
    imprint:
      (tone === 'recovery'
        ? demo
          ? 'Recovery handbook · demo fixture'
          : entry.published
            ? 'Recovery handbook · direct guidance'
            : `Recovery handbook · direct guidance · ${entry.stageLabel.toLowerCase()}`
        : demo
          ? 'Facing-page edition · satire · demo fixture'
          : entry.published
            ? 'Facing-page edition · satire'
            : `Facing-page edition · satire · ${entry.stageLabel.toLowerCase()}`) + editionNote,
    footerNote:
      demo
        ? `Demo fixture: a short sample of ${entry.title}, set into pages. The full handbook manuscript exists and is working through editorial review — this sample is not the complete guide.`
        : tone === 'recovery'
          ? recoveryFooterNote(entry.title)
          : `The ${entry.title} manuscript, set into pages. Satire throughout: it exaggerates a pattern on purpose so it is easier to recognize.`,
    links,
    companion: companion
      ? { href: `/library/book/${encodeURIComponent(companion.guideId)}`, label: `Companion: ${companion.title}`, onOpen: () => nav.onOpenBook(companion.guideId) }
      : null,
  };
}

export function HandbookReader({ guideId, nav }: { guideId: string; nav: HandbookReaderNav }) {
  const [entries, setEntries] = useState<HandbookEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The reader's saved choice (or the viewport default when they have none) and
  // the chapter both views stand on: a book chapter key, which is also the
  // lead section id the continuous reader can land on.
  const [view, setView] = useState<HandbookView>(() => initialHandbookView());
  const [chapterKey, setChapterKey] = useState<string | null>(() => {
    const stored = readPlace(storageScopeForGuide(guideId));
    return stored?.chapterKey ?? null;
  });
  const [landed, setLanded] = useState<string | null>(null);
  // Satire is acknowledged once per book, in BOTH presentations, and from BOTH
  // doors: the pattern page's Satire tab reads the same manuscript, so entering
  // through the library cannot be a shorter path past the notice — and having
  // acknowledged one door's copy does not ask again at the other. The shared
  // store is keyed by manuscript id, so a different book is still gated.
  const { acknowledged: satireAcknowledged, acknowledge: acknowledgeSatireNotice } =
    useSatireAcknowledgement(guideId);
  // The continuous reader reports every section it scrolls through. That is a
  // live position, not a remount key: tracking it in a ref keeps reading
  // uninterrupted, while a view switch can still carry the live chapter.
  const liveSection = useRef<string | null>(null);

  useEffect(() => {
    let live = true;
    loadHandbookCatalog().then(({ entries: next, error: nextError }) => {
      if (!live) return;
      setEntries(next);
      setError(nextError);
    });
    return () => {
      live = false;
    };
  }, []);

  const entry = entries?.find((candidate) => candidate.guideId === guideId) ?? null;
  const config = entry && entries ? configForEntry(entry, entries, nav) : null;
  const companion = useMemo(
    () => (entry && entries ? companionFor(entries, entry.guideId) : null),
    [entry, entries],
  );

  const scope = useMemo(() => storageScopeForGuide(guideId), [guideId]);
  const handleActiveSection = useCallback((sectionId: string | null) => {
    if (sectionId) liveSection.current = sectionId;
  }, []);

  const switchView = (next: HandbookView) => {
    if (next === view) return;
    // Only a reader action reaches here, so this is the explicit choice both
    // entry paths honor from now on.
    writeHandbookViewChoice(next);
    if (!entry) {
      setView(next);
      return;
    }
    if (next === 'book') {
      // Continuous → book: the live section becomes the chapter the book opens
      // on. A place is written before the reader mounts, which is how the paged
      // reader restores a chapter.
      const key = chapterKeyForSection(entry.book, liveSection.current ?? chapterKey);
      if (key) {
        writePlace({ chapterKey: key, unit: 0 }, scope);
        setChapterKey(key);
        const title = chapterTitleForSection(entry.book, key);
        setLanded(title ? `Book view · ${title}` : 'Book view');
      } else {
        setLanded('Book view');
      }
    } else {
      // Book → continuous: the stored place is where the paged reader actually
      // stopped, so it outranks the chapter this shell last saw.
      liveSection.current = null;
      const key = readPlace(scope)?.chapterKey ?? chapterKey;
      if (key) {
        setChapterKey(key);
        const title = chapterTitleForSection(entry.book, key);
        setLanded(title ? `Continuous view · ${title}` : 'Continuous view');
      } else {
        setLanded('Continuous view');
      }
    }
    setView(next);
  };

  if (entries === null && !error) {
    return (
      <div className="lib-room">
        <LibraryBar current="book" onNavigate={nav.onNavigateBar} />
        <div className="lib-state">
          <h1>Setting the chapter into pages…</h1>
        </div>
      </div>
    );
  }

  if (!config || !entry) {
    return (
      <div className="lib-room">
        <LibraryBar current="book" onNavigate={nav.onNavigateBar} />
        <div className="lib-state" role="alert">
          <h1>No handbook is printed here</h1>
          <p>
            {error ?? `There is no registered handbook with the id “${guideId}”.`}{' '}
            <button type="button" className="lib-btn" onClick={nav.onBack}>
              Back to the Handbook Library
            </button>
          </p>
        </div>
      </div>
    );
  }

  const backLabel = 'Handbook Library';
  const openCompanion = (target: HandbookEntry | null) => {
    if (target) nav.onOpenBook(target.guideId);
  };

  return (
    <div className="lib-room">
      {/* One row, not three: Back, the view switch and the landing note share
          the bar above the book. Stacked, they cost ~140px of a 768px window —
          a fifth of the desk — and pushed the page's foot and its turner below
          the fold. */}
      <div className="handbook-reader-head">
        <AppBackButton onBack={nav.onBack} label={backLabel} ariaLabel={`Back to the ${backLabel}`} />
        <HandbookViewSwitch view={view} onChange={switchView} />
        {landed && (
          <p role="status" data-handbook-landing className="handbook-reader-landed">
            {landed}
          </p>
        )}
      </div>
      {view === 'book' ? (
        entry.kind === 'satire' && !satireAcknowledged ? (
          <div className="px-4 py-6">
            <SatireGate onAcknowledge={acknowledgeSatireNotice} />
          </div>
        ) : (
          <React.Fragment key={`book-${guideId}-${chapterKey ?? 'start'}`}>
            <SynthesisBookReader config={config} />
          </React.Fragment>
        )
      ) : entry.kind === 'satire' ? (
        <React.Fragment key={`continuous-${guideId}-${chapterKey ?? 'start'}`}>
          <BrutalGuideReader
            slug={entry.slug}
            preview={!entry.published}
            stageLabel={entry.stageLabel}
            initialSectionId={chapterKey}
            backLabel={backLabel}
            // This room's own bar, directly above the reader, is the Back
            // control; printing the reader's too put two identical
            // "Handbook Library" buttons at the top of one scroll view.
            showBack={false}
            onActiveSectionChange={handleActiveSection}
            onBack={nav.onBack}
            onOpenRecovery={() => openCompanion(companion)}
            onOpenPattern={nav.onOpenPattern}
            onNavigate={nav.onNavigate}
            trackUrl={false}
          />
        </React.Fragment>
      ) : (
        <React.Fragment key={`continuous-${guideId}-${chapterKey ?? 'start'}`}>
          <RecoveryGuideReader
            slug={entry.slug}
            preview={!entry.published}
            stageLabel={entry.stageLabel}
            initialSectionId={chapterKey}
            backLabel={backLabel}
            showBack={false}
            onActiveSectionChange={handleActiveSection}
            onBack={nav.onBack}
            onOpenBrutal={() => openCompanion(companion)}
            onOpenPattern={nav.onOpenPattern}
            onNavigate={nav.onNavigate}
            trackUrl={false}
          />
        </React.Fragment>
      )}
    </div>
  );
}

export default HandbookReader;
