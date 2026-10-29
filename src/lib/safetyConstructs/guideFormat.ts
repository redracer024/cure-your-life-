// Safety-construct guide source format — pure string helpers shared by:
//   - the node-side import tooling (writes the manuscripts)
//   - the DEV-only draftRegistry loader (strips frontmatter at runtime)
//   - tests/safety-construct-import.ts (byte-exact fidelity checks)
//
// No hashing here (node:crypto must never enter the browser graph); hashes
// are computed with the same normalization the Genre 1–9 suites use
// (src/lib/patterns/handbookHash.ts) by the node-side callers.
//
// Source-fidelity contract (brief §14): the ONLY mechanical changes between a
// package-marked guide body and the stored reader manuscript are the marker
// removal, the frontmatter block, and a single trailing newline. The body
// bytes in between are identical — no prose rewriting, no profanity cleanup,
// no tone cleanup, no invented disclaimers.

import { SAFETY_GUIDE_KINDS, type SafetyGuideKind } from './types';

/** Marker names exactly as the companion packages define them. */
export const SAFETY_GUIDE_MARKER_NAMES: Record<SafetyGuideKind, string> = {
  satirical: 'BRUTAL GUIDE',
  recovery: 'RECOVERY GUIDE',
};

export function guideBeginMarker(kind: SafetyGuideKind): string {
  return `<!-- BEGIN ${SAFETY_GUIDE_MARKER_NAMES[kind]} BODY -->`;
}

export function guideEndMarker(kind: SafetyGuideKind): string {
  return `<!-- END ${SAFETY_GUIDE_MARKER_NAMES[kind]} BODY -->`;
}

export function isSafetyGuideKindString(value: string): value is SafetyGuideKind {
  return (SAFETY_GUIDE_KINDS as readonly string[]).includes(value);
}

/**
 * Exact bytes between the BEGIN and END marker lines of one marked guide
 * body. Returns null when the pair is missing or unordered. The slice starts
 * at the first byte after the BEGIN line's newline and ends just before the
 * END line, so marker lines themselves are never part of the body.
 */
export function extractMarkedGuideBody(packageRaw: string, kind: SafetyGuideKind): string | null {
  const begin = guideBeginMarker(kind);
  const end = guideEndMarker(kind);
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
export function hasMarkedGuideBody(packageRaw: string, kind: SafetyGuideKind): boolean {
  return extractMarkedGuideBody(packageRaw, kind) !== null;
}

/**
 * Build a guide manuscript file: string frontmatter followed by the verbatim
 * guide body plus one trailing newline.
 */
export function assembleGuideFile(frontmatter: Readonly<Record<string, string>>, body: string): string {
  const lines = Object.entries(frontmatter).map(([key, value]) => `${key}: ${value}`);
  return `---\n${lines.join('\n')}\n---\n${body}\n`;
}

/**
 * Split a guide manuscript into frontmatter and the stored body. The body is
 * the exact complement of assembleGuideFile (exactly one trailing newline is
 * consumed), so strip(assemble(fm, body)).body === body byte-for-byte.
 */
export function stripGuideFrontmatter(fileContent: string): { frontmatter: Record<string, string>; body: string } | null {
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
