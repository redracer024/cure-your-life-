// Long-form manuscript sources — the ONLY place that imports the manuscripts
// with Vite's `?raw` suffix.
//
// Same rule as ./draftSources: this module must never be imported statically by
// app code. Every manuscript is ~90 KB, so each one is its own lazy chunk
// fetched the first time a reader opens that pattern. `import.meta.glob` with
// `eager: false` emits one loader per file; the returned object carries URLs,
// not prose.
//
// The glob is the inventory: a file dropped into content-import/pattern-longforms/
// is reachable here, and the manifest decides which pattern (if any) owns it.

import { findLongformEntry } from '../../../content-import/pattern-longforms/manifest';
import { parseLongform, type PatternLongform } from './longform';

type RawLoader = () => Promise<string>;

const RAW_LOADERS = import.meta.glob('../../../content-import/pattern-longforms/*.md', {
  query: '?raw',
  import: 'default',
}) as Record<string, RawLoader>;

const cache = new Map<string, Promise<PatternLongform>>();

/** True when this build carries a stored manuscript for the pattern. */
export function hasLongformSource(patternId: string): boolean {
  return findLongformEntry(patternId) !== null;
}

/**
 * Loads and parses one pattern's manuscript. Resolves to null when the pattern
 * has no manuscript, or when the manifest names a file this build did not
 * bundle (a broken mapping, reported as missing rather than as empty content).
 */
export function loadPatternLongform(patternId: string): Promise<PatternLongform | null> {
  const cached = cache.get(patternId);
  if (cached) return cached;

  const entry = findLongformEntry(patternId);
  if (!entry) return Promise.resolve(null);

  const path = Object.keys(RAW_LOADERS).find((candidate) => candidate.endsWith(`/${entry.fileName}`));
  if (!path) return Promise.resolve(null);

  const pending = RAW_LOADERS[path]().then((raw) => parseLongform(raw, { patternId, sourceFile: entry.fileName }));
  cache.set(patternId, pending);
  return pending;
}
