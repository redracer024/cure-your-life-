// The open pattern, and its selected tab, as URL state.
//
// The app has no router: tabs live in React and the tab hash records the door
// (#/patternDynamics). A pattern page adds two plain query parameters on top of that:
//
//   ?pattern=the-controller&ptab=satire
//
// so a reload or a shared link reopens the SAME pattern on the SAME tab instead
// of dropping the reader on Home. Query parameters are used (not more hash
// segments) because the guide reader already owns ?guide/?mode/?section on this
// URL; the two never share a key.
//
// Rules:
//   - only a real canonical slug is ever written; an unknown one is ignored by
//     the reader and the app opens normally;
//   - tab changes replace the entry (reading tabs must not fill history);
//     opening or leaving a pattern is owned by the pattern view's own effect;
//   - clearing removes only these two keys, leaving the tab hash and any
//     unrelated parameters untouched.

import { isBrowserRuntime } from '../env';

const PATTERN_PARAM = 'pattern';
const TAB_PARAM = 'ptab';

export const PATTERN_TAB_IDS = [
  'understand',
  'witty',
  'brutal',
  'satire',
  'recovery',
  'practice',
  'related',
  'media',
] as const;

export type PatternTabId = (typeof PATTERN_TAB_IDS)[number];

export interface PatternUrlState {
  pattern: string | null;
  tab: PatternTabId | null;
}

const EMPTY: PatternUrlState = { pattern: null, tab: null };

export function readPatternUrlState(): PatternUrlState {
  if (!isBrowserRuntime()) return EMPTY;
  const params = new URLSearchParams(window.location.search);
  const pattern = params.get(PATTERN_PARAM);
  const rawTab = params.get(TAB_PARAM);
  const tab = rawTab && (PATTERN_TAB_IDS as readonly string[]).includes(rawTab) ? (rawTab as PatternTabId) : null;
  return { pattern: pattern && pattern.length > 0 ? pattern : null, tab };
}

function apply(next: PatternUrlState, historyMode: 'push' | 'replace' | 'clear'): void {
  if (!isBrowserRuntime()) return;
  const url = new URL(window.location.href);
  const enabled = historyMode !== 'clear' && Boolean(next.pattern);
  if (enabled && next.pattern) url.searchParams.set(PATTERN_PARAM, next.pattern);
  else url.searchParams.delete(PATTERN_PARAM);
  if (enabled && next.tab) url.searchParams.set(TAB_PARAM, next.tab);
  else url.searchParams.delete(TAB_PARAM);

  if (url.search === window.location.search) return;
  const target = `${url.pathname}${url.search}${url.hash}`;
  if (historyMode === 'push') window.history.pushState(window.history.state, '', target);
  else window.history.replaceState(window.history.state, '', target);
}

/** Records the open pattern (and its tab) without growing history. */
export function writePatternUrlState(next: PatternUrlState, historyMode: 'push' | 'replace' = 'replace'): void {
  apply(next, historyMode);
}

/** Removes the pattern parameters; the tab hash and other keys stay. */
export function clearPatternUrlState(): void {
  apply(EMPTY, 'clear');
}
