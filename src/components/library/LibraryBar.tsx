// Library section bar — in-tab navigation between the Library rooms.
//
// Ported from the experimental worktree. The only adaptation: sections render
// as buttons driven by the tab router instead of full-page hrefs, so the
// Library and Media Center live inside the application's existing navigation
// instead of a competing URL-room system. The comparison-gallery link is
// intentionally gone — that DEV gallery stays in `.lab`.

import React from 'react';

export type LibrarySection = 'library' | 'media' | 'martyr' | 'book';

const LINKS: { id: LibrarySection; label: string }[] = [
  { id: 'library', label: 'Handbook Library' },
  { id: 'media', label: 'Media Center' },
  // Development-only showcase for the approved second edition. The entry is
  // eliminated in production so the room never offers an unpublished book.
  ...(import.meta.env.DEV ? [{ id: 'martyr', label: 'Martyr reader' } as const] : []),
];

export function LibraryBar({ current, onNavigate }: { current: LibrarySection; onNavigate: (section: LibrarySection) => void }) {
  // A book is read inside the library; the bar keeps the library door lit.
  const active: LibrarySection = current === 'book' ? 'library' : current;
  return (
    <header className="lib-bar">
      <button type="button" className="lib-brand" onClick={() => onNavigate('library')} aria-label="BodySignal Handbook Library">
        Body<em>Signal</em>
      </button>
      <nav aria-label="Library">
        {LINKS.map((link) => (
          <button
            key={link.id}
            type="button"
            aria-current={active === link.id ? 'page' : undefined}
            onClick={() => onNavigate(link.id)}
          >
            {link.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
