// The long-form topic in view, as URL state.
//
// The pattern page already records `?pattern=<slug>&ptab=<tab>` (see
// ./patternUrlState). A long-form manuscript adds one more plain parameter:
//
//   ?pattern=the-chronic-binger&ptab=understand&topic=roadmap
//
// Rules, matching the guide reader's own contract:
//   - a deliberate topic jump replaces the entry, never pushes it: thirteen
//     topics must not become thirteen history entries between the reader and
//     the catalog;
//   - ordinary scrolling never writes the URL, so the address does not churn
//     while somebody reads and the current-topic indicator stays a display
//     concern;
//   - the parameter is a topic id, not a pixel offset. A link is stable across
//     viewports and manuscript revisions;
//   - an unknown or absent id is ignored by the reader, which still opens the
//     manuscript from the top. Nothing here throws on a bad link.

import { isBrowserRuntime } from '../env';

const TOPIC_PARAM = 'topic';

/** The topic id named by the URL, or null. */
export function readLongformTopicParam(): string | null {
  if (!isBrowserRuntime()) return null;
  const value = new URLSearchParams(window.location.search).get(TOPIC_PARAM);
  return value && value.trim().length > 0 ? value.trim() : null;
}

function apply(topic: string | null): void {
  if (!isBrowserRuntime()) return;
  const url = new URL(window.location.href);
  if (topic) url.searchParams.set(TOPIC_PARAM, topic);
  else url.searchParams.delete(TOPIC_PARAM);
  if (url.search === window.location.search) return;
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

/** Records the topic the reader deliberately jumped to, without growing history. */
export function writeLongformTopicParam(topic: string | null): void {
  apply(topic);
}

/** Removes the topic parameter (leaving every other key untouched). */
export function clearLongformTopicParam(): void {
  apply(null);
}
