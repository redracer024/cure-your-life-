// Guide view as URL state (§14).
//
// The app has no router — tab and view state live in React — so deep linking
// uses plain query parameters on the current URL:
//
//   ?guide=give-the-floor-back&mode=recovery&section=chapter-10-repair-the-lost-point
//
// That keeps browser back/forward meaningful (opening or switching a guide is
// a real history entry; moving between sections replaces it) without
// duplicating routes or inventing a router. Nothing here derives behaviour
// from scroll position.

import type { GuideMode } from './guideMode';
import { isBrowserRuntime } from '../env';

const GUIDE_PARAM = 'guide';
const MODE_PARAM = 'mode';
const SECTION_PARAM = 'section';

export interface GuideViewUrlState {
  guide: string | null;
  mode: GuideMode | null;
  section: string | null;
}

const EMPTY_STATE: GuideViewUrlState = { guide: null, mode: null, section: null };

export function readGuideViewUrlState(): GuideViewUrlState {
  if (!isBrowserRuntime()) return EMPTY_STATE;
  const params = new URLSearchParams(window.location.search);
  const guide = params.get(GUIDE_PARAM);
  const rawMode = params.get(MODE_PARAM);
  const section = params.get(SECTION_PARAM);
  return {
    guide: guide && guide.length > 0 ? guide : null,
    mode: rawMode === 'brutal' || rawMode === 'recovery' ? rawMode : null,
    section: section && section.length > 0 ? section : null,
  };
}

function applyGuideViewUrlState(next: GuideViewUrlState, historyMode: 'push' | 'replace' | 'clear'): void {
  if (!isBrowserRuntime()) return;
  const url = new URL(window.location.href);
  if (next.guide) url.searchParams.set(GUIDE_PARAM, next.guide);
  else url.searchParams.delete(GUIDE_PARAM);
  if (next.mode) url.searchParams.set(MODE_PARAM, next.mode);
  else url.searchParams.delete(MODE_PARAM);
  if (next.section) url.searchParams.set(SECTION_PARAM, next.section);
  else url.searchParams.delete(SECTION_PARAM);

  if (url.search === window.location.search) return;
  const target = `${url.pathname}${url.search}${url.hash}`;
  if (historyMode === 'push') window.history.pushState(window.history.state, '', target);
  else window.history.replaceState(window.history.state, '', target);
}

/** Opens/switches a guide (a real history entry) or updates it in place. */
export function writeGuideViewUrlState(next: GuideViewUrlState, historyMode: 'push' | 'replace' = 'replace'): void {
  applyGuideViewUrlState(next, historyMode);
}

/** Records the section currently in view without growing history. */
export function writeGuideSectionUrlState(guide: string, mode: GuideMode, section: string | null): void {
  applyGuideViewUrlState({ guide, mode, section }, 'replace');
}

/** Removes guide params (leaving unrelated query params untouched). */
export function clearGuideViewUrlState(): void {
  applyGuideViewUrlState(EMPTY_STATE, 'clear');
}

/** Fires on browser back/forward so the visible guide follows history. */
export function subscribeGuideViewUrlState(listener: () => void): () => void {
  if (!isBrowserRuntime()) return () => undefined;
  window.addEventListener('popstate', listener);
  return () => window.removeEventListener('popstate', listener);
}
