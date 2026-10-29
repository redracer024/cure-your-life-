// Genre 10 module source format — pure string helpers shared by:
//   - the node-side import tooling (writes the manuscripts)
//   - the DEV-only draftRegistry loader (strips frontmatter at runtime)
//   - tests/relationship-dynamics-import.ts (byte-exact fidelity checks)
//
// No hashing here (node:crypto must never enter the browser graph); hashes
// are computed with the same normalization the Genre 1–9 suites use
// (src/lib/patterns/handbookHash.ts) by the node-side callers.
//
// Source-fidelity contract (brief §13): the ONLY mechanical changes between a
// package-marked module body and the stored reader module are the marker
// removal, the frontmatter block, and a single trailing newline. The body
// bytes in between are identical.

import type { DynamicModuleKind } from './types';
import { DYNAMIC_MODULE_KINDS } from './types';

/** Marker names exactly as the Genre 10 package template defines them. */
export const DYNAMIC_MODULE_MARKER_NAMES: Record<DynamicModuleKind, string> = {
  understand: 'UNDERSTAND',
  'loop-map': 'LOOP MAP',
  positions: 'POSITIONS',
  'reality-check': 'REALITY CHECK',
  repair: 'REPAIR',
  safety: 'SAFETY',
  'satirical-dynamic': 'SATIRICAL DYNAMIC',
  'conversation-examples': 'CONVERSATION EXAMPLES',
  practice: 'PRACTICE',
};

export function moduleBeginMarker(kind: DynamicModuleKind): string {
  return `<!-- BEGIN ${DYNAMIC_MODULE_MARKER_NAMES[kind]} BODY -->`;
}

export function moduleEndMarker(kind: DynamicModuleKind): string {
  return `<!-- END ${DYNAMIC_MODULE_MARKER_NAMES[kind]} BODY -->`;
}

export function isDynamicModuleKind(value: string): value is DynamicModuleKind {
  return (DYNAMIC_MODULE_KINDS as readonly string[]).includes(value);
}

/**
 * Exact bytes between the BEGIN and END marker lines of one marked module
 * body. Returns null when the pair is missing or unordered. The slice starts
 * at the first byte after the BEGIN line's newline and ends just before the
 * END line, so marker lines themselves are never part of the body.
 */
export function extractMarkedModuleBody(packageRaw: string, kind: DynamicModuleKind): string | null {
  const begin = moduleBeginMarker(kind);
  const end = moduleEndMarker(kind);
  const beginIndex = packageRaw.indexOf(begin);
  if (beginIndex === -1) return null;
  const bodyStart = packageRaw.indexOf('\n', beginIndex);
  if (bodyStart === -1) return null;
  const endIndex = packageRaw.indexOf(end, bodyStart);
  if (endIndex === -1) return null;
  const lineStart = packageRaw.lastIndexOf('\n', endIndex - 1) + 1;
  if (lineStart <= bodyStart + 1) return null; // empty body
  return packageRaw.slice(bodyStart + 1, lineStart);
}

/** True when both markers for the kind exist and enclose a non-empty body. */
export function hasMarkedModuleBody(packageRaw: string, kind: DynamicModuleKind): boolean {
  return extractMarkedModuleBody(packageRaw, kind) !== null;
}

/**
 * Build a module manuscript file: YAML-ish string frontmatter (string values
 * only) followed by the verbatim module body plus one trailing newline.
 */
export function assembleModuleFile(frontmatter: Readonly<Record<string, string>>, body: string): string {
  const lines = Object.entries(frontmatter).map(([key, value]) => `${key}: ${value}`);
  return `---\n${lines.join('\n')}\n---\n${body}\n`;
}

/**
 * Split a module manuscript into frontmatter and the stored body. The body is
 * the exact complement of assembleModuleFile (exactly one trailing newline is
 * consumed), so strip(assemble(fm, body)).body === body byte-for-byte.
 */
export function stripModuleFrontmatter(fileContent: string): { frontmatter: Record<string, string>; body: string } | null {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(fileContent);
  if (!match) return null;
  const frontmatter: Record<string, string> = {};
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue;
    const colon = line.indexOf(':');
    if (colon === -1) return null;
    frontmatter[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  let body = fileContent.slice(match[0].length);
  if (body.endsWith('\n')) body = body.slice(0, -1);
  return { frontmatter, body };
}
