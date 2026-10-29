/**
 * Shared editorial package locator for the handbook import test suites.
 *
 * Why this exists: the import tests historically pinned one exact package
 * path per pattern (e.g. `/home/ni/Downloads/BodySignal_Chronic_Comparer_
 * Editorial_Package.md`) and silently SKIPPED the live body-fidelity
 * comparison when that exact filename was absent — even when numbered copies
 * of the very same package (…Package(1).md) sat in the same folder. A skipped
 * fidelity comparison looks green and proves nothing.
 *
 * Resolution rules (Genre 5 closeout, A2):
 *   1. Prefer the exact expected filename when it is present.
 *   2. If the exact file is absent, gather numbered-copy variants for the SAME
 *      expected package basename — `Name(N).md`, `Name (N).md`, `Name-N.md`,
 *      `Name N.md`.
 *   3. Verify each candidate actually represents the intended pattern: both
 *      marked-body marker pairs must exist and the pattern name derived from
 *      the expected filename must appear in the content.
 *   4. Compare the marked Satirical body, Recovery body, title (H1) and the
 *      canonical-center metadata across candidates.
 *   5. If all valid candidates are substantively identical for those fields,
 *      select deterministically (ASCII sort of the full path — never mtime,
 *      filename number, or length).
 *   6. If candidates differ substantively, stop that pattern's resolution and
 *      report the conflict — no selection is made.
 *
 * The resolver never reads or writes anything outside the package directory it
 * is given, never renames files, and is pure verification plumbing.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';

export type PackageResolutionStatus = 'exact' | 'variant' | 'missing' | 'conflict';

export interface PackageResolution {
  /** `exact`/`variant` carry a usable `path`; `missing`/`conflict` never do. */
  status: PackageResolutionStatus;
  /** Deterministically selected source path (exact or verified variant). */
  path?: string;
  /** Every candidate path considered, including rejected ones. */
  candidates: string[];
  /** Candidates that failed the intended-pattern gate, with the reason. */
  rejected?: { path: string; reason: string }[];
  /** Human-readable explanation for missing/conflict (and selection notes). */
  detail?: string;
}

const SATIRICAL_MARKERS = ['<!-- BEGIN BRUTAL GUIDE BODY -->', '<!-- END BRUTAL GUIDE BODY -->'] as const;
const RECOVERY_MARKERS = ['<!-- BEGIN RECOVERY GUIDE BODY -->', '<!-- END RECOVERY GUIDE BODY -->'] as const;

const collapse = (text: string): string => text.replace(/\s+/g, ' ').trim();
const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** `BodySignal_Chronic_Comparer_Editorial_Package.md` → `Chronic Comparer`. */
function expectedPatternName(expectedPath: string): string {
  return basename(expectedPath, '.md')
    .replace(/^BodySignal_/, '')
    .replace(/_Editorial_Package.*$/, '')
    .replace(/_/g, ' ')
    .trim();
}

function markedBody(raw: string, begin: string, end: string): string | null {
  const i = raw.indexOf(begin);
  const j = raw.indexOf(end);
  if (i === -1 || j === -1 || j < i) return null;
  return raw.slice(i + begin.length, j).trim();
}

function bodies(raw: string): { sat: string; rec: string } | null {
  const sat = markedBody(raw, ...SATIRICAL_MARKERS);
  const rec = markedBody(raw, ...RECOVERY_MARKERS);
  if (sat === null || rec === null) return null;
  return { sat: collapse(sat), rec: collapse(rec) };
}

/** Structural gate: markers present + pattern identity present. */
function identityGate(raw: string, expectedPath: string): string | null {
  if (bodies(raw) === null) return 'missing satirical/recovery body markers';
  const name = expectedPatternName(expectedPath);
  if (!name) return 'could not derive expected pattern name';
  if (!raw.toLowerCase().includes(name.toLowerCase())) {
    return `content does not mention the expected pattern "${name}"`;
  }
  return null;
}

interface SubstantiveFields {
  h1: string;
  center: string;
  sat: string;
  rec: string;
}

/**
 * Substantive content signature over the marked Satirical body, marked Recovery
 * body, the package H1 title and the canonical-center metadata. Whitespace is
 * collapsed so only content differences count.
 */
function substantiveFields(raw: string): SubstantiveFields | null {
  const body = bodies(raw);
  if (body === null) return null;
  const h1 = collapse(raw.split('\n').find((line) => /^#\s+/.test(line.trim()))?.trim() ?? '');
  const lines = raw.split('\n');
  const centerIndex = lines.findIndex((line) => /^##\s+Canonical pattern center/i.test(line.trim()));
  const center = centerIndex === -1 ? '' : collapse(lines.slice(centerIndex, centerIndex + 3).join(' '));
  return { h1, center, sat: body.sat, rec: body.rec };
}

function firstDivergence(a: string, b: string): string {
  let i = 0;
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i += 1;
  return a.slice(Math.max(0, i - 40), i + 80);
}

export function resolveEditorialPackage(expectedPath: string): PackageResolution {
  const dir = dirname(expectedPath);
  const base = basename(expectedPath, '.md');

  if (existsSync(expectedPath)) {
    return { status: 'exact', path: expectedPath, candidates: [expectedPath] };
  }

  if (!existsSync(dir)) {
    return { status: 'missing', candidates: [], detail: `package directory not found: ${dir}` };
  }

  // Numbered-copy variants of the SAME expected package basename.
  const variantPattern = new RegExp(`^${escapeRegExp(base)}(?:\\s*\\(\\d+\\)|[\\s-]\\d+)\\.md$`);
  const variants = readdirSync(dir)
    .filter((name) => variantPattern.test(name))
    .map((name) => `${dir}/${name}`)
    .sort();

  if (variants.length === 0) {
    return { status: 'missing', candidates: [], detail: `no numbered copy of ${base}.md found in ${dir}` };
  }

  const rejected: { path: string; reason: string }[] = [];
  const valid: { path: string; raw: string }[] = [];
  for (const candidate of variants) {
    const raw = readFileSync(candidate, 'utf8');
    const gate = identityGate(raw, expectedPath);
    if (gate) rejected.push({ path: candidate, reason: gate });
    else valid.push({ path: candidate, raw });
  }

  if (valid.length === 0) {
    return {
      status: 'missing',
      candidates: variants,
      rejected,
      detail: `${variants.length} numbered candidate(s) failed the intended-pattern gate: ${rejected.map((r) => `${basename(r.path)} (${r.reason})`).join('; ')}`,
    };
  }

  const fieldByPath = new Map<string, SubstantiveFields>();
  for (const candidate of valid) {
    const fields = substantiveFields(candidate.raw);
    if (fields === null) {
      rejected.push({ path: candidate.path, reason: 'marked bodies unreadable' });
      continue;
    }
    fieldByPath.set(candidate.path, fields);
  }
  const usable = valid.filter((candidate) => fieldByPath.has(candidate.path));

  if (usable.length === 0) {
    return { status: 'missing', candidates: variants, rejected, detail: 'no candidate carried readable marked bodies' };
  }

  const reference = fieldByPath.get(usable[0].path)!;
  const differingFields = (['h1', 'center', 'sat', 'rec'] as const).filter((field) =>
    usable.some((candidate) => fieldByPath.get(candidate.path)![field] !== reference[field]),
  );

  if (differingFields.length > 0) {
    const signatures = usable
      .map((candidate) => `${basename(candidate.path)}: ${sha256(JSON.stringify(fieldByPath.get(candidate.path))).slice(0, 12)}`)
      .join(' | ');
    let hint = '';
    if (differingFields.includes('sat') || differingFields.includes('rec')) {
      const other = usable.find((candidate) => fieldByPath.get(candidate.path)!.sat !== reference.sat || fieldByPath.get(candidate.path)!.rec !== reference.rec);
      if (other) {
        const a = fieldByPath.get(other.path)!;
        const fieldKey = a.sat !== reference.sat ? 'sat' : 'rec';
        hint = ` first divergence (${fieldKey}): “${firstDivergence(a[fieldKey], reference[fieldKey])}”`;
      }
    }
    return {
      status: 'conflict',
      candidates: variants,
      rejected,
      detail: `candidates differ substantively in ${differingFields.join(', ')} — ${signatures}.${hint}`,
    };
  }

  // Content-equivalent: deterministic selection (ASCII-sorted full path).
  const selected = usable.map((candidate) => candidate.path).sort()[0];
  const note =
    usable.length > 1
      ? `${usable.length} numbered copies verified substantively identical (marked satirical body, recovery body, H1, canonical center); selected deterministically`
      : 'single numbered copy verified against the intended-pattern gate';
  return { status: 'variant', path: selected, candidates: variants, rejected: rejected.length ? rejected : undefined, detail: note };
}
