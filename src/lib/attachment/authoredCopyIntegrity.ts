import { createHash } from 'node:crypto';
import type { AttachmentContentModule } from '../../types/attachment';

/**
 * COPY-INTEGRITY CONTRACT for authored Attachment Dynamics modules.
 *
 * Approved production copy is user-facing contractual text. Future coding
 * agents must not paraphrase, shorten, "tidy", or re-word it. This module turns
 * each authored module into a small deterministic fingerprint so a test can
 * detect an unexpected change and say precisely what kind of change it was.
 *
 * Three fingerprints per module, on purpose:
 *
 *  - `structureHash` — the skeleton: module/section ids, title, subsection
 *    titles, paragraph counts, per-subsection framing, prompt count. Catches
 *    headings/ordering/framing edits.
 *  - `wordingHash`    — every copy line in document order. Catches any wording
 *    change AND any move/reorder of existing lines.
 *  - `copySetHash`    — the same copy lines as an order-independent set. If
 *    `wordingHash` differs but `copySetHash` matches, the wording is untouched
 *    and only the arrangement moved. If `copySetHash` differs, the words
 *    themselves changed.
 *
 * Normalisation is deliberately typographic, not semantic: line endings, whitespace
 * runs, non-breaking spaces, smart quotes/dashes and the ellipsis character are
 * collapsed so re-escaping copy (or a formatter) cannot raise a false positive.
 * Any change to actual words still fails.
 *
 * This file is imported by tests only; it is never part of the app bundle.
 * `tests/attachment-copy-integrity.ts` owns the snapshot and the update
 * procedure (see that file's header before regenerating anything).
 */

export const ATTACHMENT_COPY_INTEGRITY_VERSION = 1;
export const ATTACHMENT_COPY_INTEGRITY_ALGORITHM = 'sha256/attachment-authored-copy-v1';

/** Marker used so subsection titles are never confused with body paragraphs. */
const TITLE_MARKER = '\u00a7title: ';
const PROMPT_MARKER = '\u00a7prompt: ';

/**
 * Typographic normalisation only. Collapses whitespace, normalises line endings,
 * and maps smart punctuation to its ASCII equivalent. Never removes or reorders
 * words.
 */
export function normalizeAuthoredCopy(text: string): string {
  return text
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u2018\u2019\u201a\u201b\u2032]/g, "'")
    .replace(/[\u201c\u201d\u201e\u201f\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every copy line of a module, in document order, normalised. */
export function authoredCopyLines(module: AttachmentContentModule): string[] {
  const lines: string[] = [normalizeAuthoredCopy(module.title)];
  for (const paragraph of module.body ?? []) lines.push(normalizeAuthoredCopy(paragraph));
  for (const subsection of module.subsections ?? []) {
    lines.push(TITLE_MARKER + normalizeAuthoredCopy(subsection.title));
    for (const paragraph of subsection.paragraphs) lines.push(normalizeAuthoredCopy(paragraph));
  }
  for (const prompt of module.reflectionPrompts ?? []) lines.push(PROMPT_MARKER + normalizeAuthoredCopy(prompt));
  return lines;
}

/** The structural skeleton of a module, as a stable JSON string. */
export function authoredCopyStructure(module: AttachmentContentModule): string {
  return JSON.stringify({
    id: module.id,
    sectionId: module.sectionId,
    title: normalizeAuthoredCopy(module.title),
    bodyCount: (module.body ?? []).length,
    subsections: (module.subsections ?? []).map((subsection) => ({
      title: normalizeAuthoredCopy(subsection.title),
      framing: subsection.framing,
      paragraphCount: subsection.paragraphs.length,
    })),
    promptCount: (module.reflectionPrompts ?? []).length,
  });
}

export interface AttachmentCopyIntegrityEntry {
  id: string;
  structureHash: string;
  wordingHash: string;
  copySetHash: string;
  bodyCount: number;
  subsectionCount: number;
  promptCount: number;
}

export interface AttachmentCopyIntegritySnapshot {
  version: number;
  algorithm: string;
  moduleCount: number;
  /** Fingerprint of the module ids in registry order. */
  registryHash: string;
  modules: AttachmentCopyIntegrityEntry[];
}

function hash(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

export function attachmentCopyIntegrityEntry(module: AttachmentContentModule): AttachmentCopyIntegrityEntry {
  const lines = authoredCopyLines(module);
  return {
    id: module.id,
    structureHash: hash(authoredCopyStructure(module)),
    wordingHash: hash(lines.join('\n')),
    copySetHash: hash([...lines].sort().join('\n')),
    bodyCount: (module.body ?? []).length,
    subsectionCount: (module.subsections ?? []).length,
    promptCount: (module.reflectionPrompts ?? []).length,
  };
}

/** Builds the full snapshot deterministically (module ids sorted). */
export function computeAttachmentCopyIntegrity(
  modules: readonly AttachmentContentModule[],
): AttachmentCopyIntegritySnapshot {
  const entries = [...modules]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((module) => attachmentCopyIntegrityEntry(module));
  return {
    version: ATTACHMENT_COPY_INTEGRITY_VERSION,
    algorithm: ATTACHMENT_COPY_INTEGRITY_ALGORITHM,
    moduleCount: entries.length,
    registryHash: hash(entries.map((entry) => entry.id).join('\n')),
    modules: entries,
  };
}

/** Stable on-disk form of a snapshot (2-space JSON with a trailing newline). */
export function serializeAttachmentCopyIntegrity(snapshot: AttachmentCopyIntegritySnapshot): string {
  return `${JSON.stringify(snapshot, null, 2)}\n`;
}

/** Human-readable description of what actually changed, for the failure message. */
function describeChange(expected: AttachmentCopyIntegrityEntry, actual: AttachmentCopyIntegrityEntry): string {
  if (expected.copySetHash !== actual.copySetHash) {
    return 'wording changed (copy text differs)';
  }
  if (expected.wordingHash !== actual.wordingHash) {
    return 'copy moved or reordered without a wording change';
  }
  if (expected.structureHash !== actual.structureHash) {
    return 'structure changed (titles, framing, paragraph or prompt counts)';
  }
  return 'counts changed';
}

export interface AttachmentCopyIntegrityResult {
  ok: boolean;
  issues: string[];
}

/**
 * Compares the live authored modules against a stored snapshot. Returns every
 * mismatch with a description of the kind of change, never a bare hash diff.
 */
export function checkAttachmentCopyIntegrity(
  modules: readonly AttachmentContentModule[],
  snapshot: AttachmentCopyIntegritySnapshot,
): AttachmentCopyIntegrityResult {
  const issues: string[] = [];
  const expected = computeAttachmentCopyIntegrity(modules);

  if (snapshot.version !== expected.version) {
    issues.push(`snapshot version ${snapshot.version} != expected ${expected.version}`);
  }
  if (snapshot.algorithm !== expected.algorithm) {
    issues.push(`snapshot algorithm '${snapshot.algorithm}' != expected '${expected.algorithm}'`);
  }

  const storedById = new Map(snapshot.modules.map((entry) => [entry.id, entry]));
  const liveById = new Map(expected.modules.map((entry) => [entry.id, entry]));

  const missing = expected.modules.filter((entry) => !storedById.has(entry.id)).map((entry) => entry.id);
  const extra = snapshot.modules.filter((entry) => !liveById.has(entry.id)).map((entry) => entry.id);
  if (missing.length > 0) {
    issues.push(`module(s) present in the registry but absent from the snapshot: ${missing.join(', ')}`);
  }
  if (extra.length > 0) {
    issues.push(`module(s) in the snapshot but no longer authored: ${extra.join(', ')}`);
  }

  for (const actual of expected.modules) {
    const stored = storedById.get(actual.id);
    if (!stored) continue;
    if (
      stored.structureHash !== actual.structureHash ||
      stored.wordingHash !== actual.wordingHash ||
      stored.copySetHash !== actual.copySetHash
    ) {
      issues.push(`${actual.id}: ${describeChange(stored, actual)}`);
    }
  }

  if (snapshot.registryHash !== expected.registryHash) {
    issues.push('registry order/ids changed');
  }
  if (snapshot.moduleCount !== expected.moduleCount) {
    issues.push(`snapshot moduleCount ${snapshot.moduleCount} != expected ${expected.moduleCount}`);
  }

  return { ok: issues.length === 0, issues };
}
