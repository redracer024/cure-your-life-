// The open Handbook Library book (or media detail) as URL state.
//
// Reloading a book should reopen THAT book, not drop the reader on Home: the
// book's own stored place then restores the chapter, and the shared handbook
// view preference restores Book or Continuous. Two query parameters carry it:
//
//   ?book=brutal-controller-my-way
//   ?media=pain-reflects-emotions
//
// Only one is ever set. Writers replace (opening a book is not a history
// stack of its own — the app's own Back control is the way out), and clearing
// removes just these keys so the tab hash and unrelated parameters survive.

import { isBrowserRuntime } from '../env';

const BOOK_PARAM = 'book';
const MEDIA_PARAM = 'media';

export interface LibraryUrlState {
  book: string | null;
  media: string | null;
}

const EMPTY: LibraryUrlState = { book: null, media: null };

export function readLibraryUrlState(): LibraryUrlState {
  if (!isBrowserRuntime()) return EMPTY;
  const params = new URLSearchParams(window.location.search);
  const book = params.get(BOOK_PARAM);
  const media = params.get(MEDIA_PARAM);
  return {
    book: book && book.length > 0 ? book : null,
    media: media && media.length > 0 ? media : null,
  };
}

/** Records one open book/media detail (or clears both with nulls). */
export function writeLibraryUrlState(next: LibraryUrlState): void {
  if (!isBrowserRuntime()) return;
  const url = new URL(window.location.href);
  if (next.book) url.searchParams.set(BOOK_PARAM, next.book);
  else url.searchParams.delete(BOOK_PARAM);
  if (!next.book && next.media) url.searchParams.set(MEDIA_PARAM, next.media);
  else url.searchParams.delete(MEDIA_PARAM);
  if (url.search === window.location.search) return;
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

export function clearLibraryUrlState(): void {
  writeLibraryUrlState(EMPTY);
}
