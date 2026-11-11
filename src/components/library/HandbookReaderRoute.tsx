// One handbook on the shared pages: the registry entry becomes a reader
// config, and the reader does the rest. The Martyr satire keeps its approved
// configuration (plates, films, satire-room links); every other handbook
// reads with the same pagination and its own storage, voice, and links.
//
// Ported from the experimental worktree. Two adaptations:
//   - entries come from the unified catalog (published always, DEV drafts);
//   - masthead links and the companion navigate in-tab via callbacks.
// Imprints stay honest: published books never carry a draft imprint.

import React, { useEffect, useState } from 'react';
import {
  MARTYR_SATIRE_CONFIG,
  recoveryFooterNote,
  SynthesisBookReader,
  type HandbookReaderConfig,
} from '../../satire/SynthesisBookReader';
import { companionFor, loadHandbookCatalog, type HandbookEntry } from '../../lib/library/handbookCatalog';
import { LibraryBar, type LibrarySection } from './LibraryBar';

export interface HandbookReaderNav {
  onBack: () => void;
  onOpenBook: (guideId: string) => void;
  onNavigateBar: (section: LibrarySection) => void;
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
  if (entry.guideId === MARTYR_SATIRE_CONFIG.guideId) {
    return {
      ...MARTYR_SATIRE_CONFIG,
      backHref: '/library',
      onBack: nav.onBack,
      draft: !entry.published,
      stageLabel: entry.stageLabel,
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
      tone === 'recovery'
        ? demo
          ? 'Recovery handbook · demo fixture'
          : entry.published
            ? 'Recovery handbook · direct guidance'
            : `Recovery handbook · direct guidance · ${entry.stageLabel.toLowerCase()}`
        : demo
          ? 'Facing-page edition · satire · demo fixture'
          : entry.published
            ? 'Facing-page edition · satire'
            : `Facing-page edition · satire · ${entry.stageLabel.toLowerCase()}`,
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

  if (!config) {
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

  return <SynthesisBookReader config={config} />;
}

export default HandbookReader;
