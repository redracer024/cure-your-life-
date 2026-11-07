// Chapter navigation, shared so the three contenders cannot disagree about
// which chapters exist. The list is the manuscript's own order; the numeral is
// the manuscript's own chapter number; nothing is summarised.
//
// Visual identity is the contender's: the list and the drawer are unstyled here
// apart from a few structural classes. What is fixed is the markup the reader
// gets — a real navigation landmark, one button per piece, `aria-current` on the
// open one, and a drawer that closes on Escape.

import React, { useEffect, useRef } from 'react';
import type { ManuscriptChapter } from '../compare/compareData';
import { railNumeral } from './satireReader';

interface ChapterListProps {
  skin: string;
  chapters: readonly ManuscriptChapter[];
  index: number;
  onSelect: (index: number) => void;
  /** Drawer lists close the drawer after a choice; the rail does not. */
  onAfterSelect?: () => void;
}

export function ChapterList({ skin, chapters, index, onSelect, onAfterSelect }: ChapterListProps) {
  return (
    <ol className={`${skin}__chapters`}>
      {chapters.map((chapter, position) => (
        <li key={chapter.key}>
          <button
            type="button"
            className={`${skin}__chapter`}
            aria-current={position === index ? 'page' : undefined}
            data-chapter-index={position}
            data-chapter-key={chapter.key}
            onClick={() => {
              onSelect(position);
              onAfterSelect?.();
            }}
            title={chapter.title}
          >
            <span className={`${skin}__chapter-num`} aria-hidden="true">
              {railNumeral(chapter)}
            </span>
            <span className={`${skin}__chapter-title`}>{chapter.title}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

interface DrawerProps {
  skin: string;
  open: boolean;
  onClose: () => void;
  heading: string;
  subheading: string;
  chapters: readonly ManuscriptChapter[];
  index: number;
  onSelect: (index: number) => void;
}

/** The phone-length contents: same list, on its own sheet. */
export function ChapterDrawer({ skin, open, onClose, heading, subheading, chapters, index, onSelect }: DrawerProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <button type="button" className={`${skin}__scrim`} aria-label="Close the contents" onClick={onClose} />
      <div className={`${skin}__drawer`} role="dialog" aria-modal="true" aria-label={heading}>
        <div className={`${skin}__drawer-head`}>
          <div>
            <p className={`${skin}__drawer-kicker`}>{subheading}</p>
            <h2>{heading}</h2>
          </div>
          <button ref={closeRef} type="button" className={`${skin}__drawer-close`} onClick={onClose}>
            Close
          </button>
        </div>
        <div className={`${skin}__drawer-body`}>
          <ChapterList skin={skin} chapters={chapters} index={index} onSelect={onSelect} onAfterSelect={onClose} />
        </div>
      </div>
    </>
  );
}

/** Every contender returns to the top of a new chapter, as a book would. */
export function useChapterScroll(index: number) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [index]);
}
