// HANDBOOK SOURCE DISCOVERY — NODE-ONLY editorial utility.
//
// Scans ONLY the approved handbook import location
// (content-import/pattern-handbooks/) — never the home directory, never the
// whole repo tree. The fixtures/ subdirectory is test scaffolding and is
// excluded from discovery.
//
// Marker support (§26): detects BEGIN/END body markers for the satirical
// layer under BOTH terminologies — the historical
// BRUTAL GUIDE BODY markers (backward compatibility; existing files are
// never renamed) and the new SATIRICAL GUIDE BODY markers. Recovery uses
// RECOVERY GUIDE BODY. Marker presence is a strengthening signal, not a
// readiness requirement: current sources carry complete frontmatter and no
// body markers, so readiness is frontmatter-driven (see
// scripts/check-handbook-import-readiness.ts).
//
// NEVER imports browser code; safe under tsx/node only. Nothing here writes
// to disk, mutates canonical data, or publishes anything.

import * as fs from 'node:fs';
import * as path from 'node:path';

/** The single approved drop/import location for handbook sources. */
export const HANDBOOK_IMPORT_DIR = 'content-import/pattern-handbooks';

const EXCLUDED_DIRS = new Set(['fixtures', 'node_modules', 'incoming']);

export interface BodyMarkers {
  hasBegin: boolean;
  hasEnd: boolean;
  /** Which marker terminology matched the begin line. */
  beginTerm: 'brutal' | 'satirical' | 'recovery' | null;
}

const MARKER_SETS: { term: 'brutal' | 'satirical' | 'recovery'; begin: RegExp; end: RegExp }[] = [
  { term: 'brutal', begin: /<!--\s*BEGIN BRUTAL GUIDE BODY\s*-->/i, end: /<!--\s*END BRUTAL GUIDE BODY\s*-->/i },
  { term: 'satirical', begin: /<!--\s*BEGIN SATIRICAL GUIDE BODY\s*-->/i, end: /<!--\s*END SATIRICAL GUIDE BODY\s*-->/i },
  { term: 'recovery', begin: /<!--\s*BEGIN RECOVERY GUIDE BODY\s*-->/i, end: /<!--\s*END RECOVERY GUIDE BODY\s*-->/i },
];

/** Detect BEGIN/END body markers for one guide layer in a raw source string. */
export function detectBodyMarkers(source: string, term: 'brutal' | 'satirical' | 'recovery'): BodyMarkers {
  const set = MARKER_SETS.find((entry) => entry.term === term);
  if (!set) return { hasBegin: false, hasEnd: false, beginTerm: null };
  const hasBegin = set.begin.test(source);
  const hasEnd = set.end.test(source);
  return { hasBegin, hasEnd, beginTerm: hasBegin ? term : null };
}

export interface DiscoveredSource {
  /** Path relative to the repo root. */
  relativePath: string;
  fileName: string;
  raw: string;
}

/**
 * List candidate handbook sources in the approved import directory only.
 * Non-recursive except one level; fixtures/ and hidden dirs are excluded.
 * Never mutates anything.
 */
export function discoverHandbookSources(dir: string = HANDBOOK_IMPORT_DIR): DiscoveredSource[] {
  const resolved = path.resolve(dir);
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) return [];
  const out: DiscoveredSource[] = [];
  for (const entry of fs.readdirSync(resolved, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
      continue; // discovery is intentionally flat: one level, .md files only
    }
    if (!entry.isFile() || !entry.name.endsWith('.md') || entry.name.startsWith('.')) continue;
    const relativePath = path.join(dir, entry.name);
    out.push({ relativePath, fileName: entry.name, raw: fs.readFileSync(path.join(resolved, entry.name), 'utf8') });
  }
  return out;
}

/**
 * Summary of the marker/layer state of a raw source, for the readiness
 * validator and the production report. Pure string analysis.
 */
export interface SourceLayerSummary {
  satirical: BodyMarkers; // 'brutal' terminology satisfies the satirical layer
  recovery: BodyMarkers;
  satiricalComplete: boolean;
  recoveryComplete: boolean;
}

export function summarizeSourceLayers(source: string): SourceLayerSummary {
  const brutal = detectBodyMarkers(source, 'brutal');
  const satirical = detectBodyMarkers(source, 'satirical');
  const recovery = detectBodyMarkers(source, 'recovery');
  const satiricalEffective: BodyMarkers = {
    hasBegin: brutal.hasBegin || satirical.hasBegin,
    hasEnd: brutal.hasEnd || satirical.hasEnd,
    beginTerm: brutal.hasBegin ? 'brutal' : satirical.hasBegin ? 'satirical' : null,
  };
  return {
    satirical: satiricalEffective,
    recovery,
    satiricalComplete: satiricalEffective.hasBegin && satiricalEffective.hasEnd,
    recoveryComplete: recovery.hasBegin && recovery.hasEnd,
  };
}
