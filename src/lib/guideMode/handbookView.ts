// Book view ⇄ Continuous view — one preference, shared by every handbook
// reader.
//
// Handbook Library opens and pattern-page opens are the SAME reading surface:
// they must offer the same two presentations, open on the same default, and
// remember the same choice. Keeping the default and the stored choice here
// means the two entry paths cannot drift.
//
// Rules:
//   - with no saved choice, phones open the continuous reader and desktop
//     opens the paged book (one breakpoint, mirroring the book's own layout);
//   - once the reader EXPLICITLY switches, that choice is honored on later
//     opens in either entry path, and resizing never silently overrides it;
//   - the choice is a view preference, never a per-book reading position —
//     places stay in each handbook's own storage scope (see satire/bookPrefs).

import { isBrowserRuntime } from '../env';

export type HandbookView = 'book' | 'continuous';

const STORAGE_KEY = 'bodysignal.handbook-view.v1';

/** The book's own single/mobile breakpoint: below it, one continuous column. */
const PHONE_QUERY = '(max-width: 899px)';

/** The first-open default for this viewport. */
export function viewportHandbookView(): HandbookView {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(PHONE_QUERY).matches
  ) {
    return 'continuous';
  }
  return 'book';
}

/** The reader's explicit choice, or null when they have never switched. */
export function readHandbookViewChoice(): HandbookView | null {
  if (!isBrowserRuntime()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === 'book' || raw === 'continuous' ? raw : null;
  } catch {
    return null;
  }
}

/** Records an explicit switch. Only a reader action calls this. */
export function writeHandbookViewChoice(view: HandbookView): void {
  if (!isBrowserRuntime()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, view);
  } catch {
    // A preference that cannot be stored still holds for this visit.
  }
}

/**
 * The view a reader should open with: their explicit choice when they have
 * made one, otherwise the viewport default.
 */
export function initialHandbookView(): HandbookView {
  return readHandbookViewChoice() ?? viewportHandbookView();
}
