// Series discovery.
//
// The first slice modelled two event series (SALEM, TITANIC) in a hand-written
// table. That is the wrong shape for this archive: it holds event batches for
// the Last Supper, COVID, HOA, time travel and the Garden of Eden, plus a dozen
// handbook batches. Requiring a code change per event made every other batch
// import as "not modelled" while its prompts and files sat on disk.
//
// Everything here is parsed from the evidence itself. A reference is:
//
//   SALEM-01 WHITE KNIGHT |            event, code + subject label
//   TITANIC-12 OVER RESPONSIBLE |
//   TIME-01-CHRONIC_PROCRASTINATOR |   event, code with a subject slug
//   APP-B01A |                         event, `B` chapter code
//   MAR-B01<TAB>…                      event, code only
//   [HOA_01_CONTROLLER_…_10s]          event, bracket label form
//   [hypervigilant-one-b01-p01-v03]    handbook chapter/part/version
//
// A handbook tag is recognised before an event code, because
// `negative-nelly-b01-v01` also looks like `prefix + B01`. The tag's own case
// and its `-vNN` version are what settle it.
//
// Nothing here decides that a label *is* a canonical pattern. That resolution
// stays in `patternLabel.ts`; an unknown or ambiguous label is imported with
// its literal words and no link.

export type CollectionKind = 'event' | 'handbook';

export interface EventReference {
  kind: 'event';
  /** `SALEM`, `TIME`, `HOA` — the archive's own series token, verbatim. */
  prefix: string;
  /** `01`, `B01A`. */
  number: string;
  code: string;
  /** Literal subject words, e.g. `WHITE KNIGHT`. Empty when the code is all there is. */
  label: string;
  /** `HOA_01_CONTROLLER_…` form: the words were the only human-readable part. */
  bracket: boolean;
}

export interface HandbookReference {
  kind: 'handbook';
  /** `hypervigilant-one` — the pattern slug the batch was generated from. */
  slug: string;
  chapter: string;
  part: string | null;
  version: string | null;
  tag: string;
  code: string;
}

export interface ChapterReference {
  kind: 'chapter';
  /** `Conflict-Avoidant` — the pattern name from the prompt header. */
  pattern: string;
  /** `Satire`, `Recovery`, … the guide the chapter belongs to. */
  guide: string;
  chapter: string;
  /** `CONFLICT-AVOIDANT-S01`: guide initial plus chapter, so Satire 01 and Recovery 01 differ. */
  code: string;
  label: string;
  tag: null;
}

export type Reference = EventReference | HandbookReference | ChapterReference;

export interface DiscoveredSeries {
  key: string;
  kind: CollectionKind;
  slug: string;
  title: string;
  subtitle: string | null;
  eventYear: number | null;
  /** True only for the hand-entered seeds with a known historical year. */
  seeded: boolean;
}

/** Curated facts only: a title and a year nobody can parse out of a prompt. */
const SEEDED: Record<string, { slug: string; title: string; subtitle: string; eventYear: number }> = {
  SALEM: { slug: 'salem-witch-trials', title: 'The Salem Witch Trials', subtitle: 'Twenty-five sketches, one gallows', eventYear: 1692 },
  TITANIC: { slug: 'sinking-of-the-titanic', title: 'The Sinking of the Titanic', subtitle: 'Twenty-five sketches, one iceberg', eventYear: 1912 },
};

export function isSeededSeries(prefix: string): boolean {
  return Object.prototype.hasOwnProperty.call(SEEDED, prefix.toUpperCase());
}

export function kebab(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/(\s+|-|_)/)
    .map((part) => (/^[a-z0-9]/.test(part) ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join('');
}

/** `THE LAST SUPPER` → `The Last Supper`, but `HOA` is left as written. */
function smartTitle(value: string): string {
  const trimmed = value.replace(/^[-–—\s]+/, '').replace(/\s+/g, ' ').trim();
  if (!trimmed) return '';
  if (trimmed === trimmed.toUpperCase() && /[A-Z]{4,}/.test(trimmed)) return titleCase(trimmed);
  return trimmed;
}

// ---------------------------------------------------------------------------
// Handbook tags
// ---------------------------------------------------------------------------

// `hypervigilant-one-b01-v01`, `avoider-b02-p03-v20`, `boundary-less-one-b01-p01-v03`.
// The slug is lazy so `negative-nelly-b01` keeps its own hyphen instead of
// treating `nelly` as part of the chapter token.
// The chapter token is one or two letters: `b01` (base), `r03` (recovery),
// `bs07` (bonus scene), `rs05` (recovery scene). The letter group is part of
// the sketch code, so `b01` and `bs01` can never collapse into one sketch.
const HANDBOOK_TAG = /^([a-z0-9][a-z0-9-]*?)-([a-z]{1,2})(\d{2,3})(?:-p(\d{1,2}))?(?:-v(\d{1,3}))?$/i;

export function parseHandbookTag(raw: string): HandbookReference | null {
  const tag = raw.trim().toLowerCase();
  const match = HANDBOOK_TAG.exec(tag);
  if (!match) return null;
  const slug = match[1].replace(/-+$/g, '');
  if (!slug) return null;
  // A three-digit number after a two-letter guide group is still a chapter
  // (`bs007`), so only the guide letters are uppercased.
  const chapter = match[2].toUpperCase() + match[3];
  return {
    kind: 'handbook',
    slug,
    chapter,
    part: match[4] ? `p${match[4]}` : null,
    version: match[5] ? `v${match[5]}` : null,
    tag,
    code: `${slug.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}-${chapter}`,
  };
}

// ---------------------------------------------------------------------------
// Event codes
// ---------------------------------------------------------------------------

const EVENT_CODE = /^([A-Za-z]{2,12})[-_](\d{1,3}|[BR]\d{1,3}[A-Z]?)(?:[-_ ]+(.+))?$/;

export function parseEventCode(raw: string): EventReference | null {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed) return null;
  const match = EVENT_CODE.exec(trimmed);
  if (!match) return null;
  const prefix = match[1].toUpperCase();
  const number = match[2].toUpperCase();
  const label = (match[3] ?? '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return {
    kind: 'event',
    prefix,
    number,
    code: `${prefix}-${number}`,
    label,
    bracket: false,
  };
}

/**
 * A bracket tag. `[hypervigilant-one-b01-v01]` is a handbook chapter;
 * `[HOA_01_CONTROLLER_…]` is an event code whose words carry the subject;
 * `[02_THE_APPLE_MICROMANAGER_10s]` has no series token at all, so it is
 * returned as `null` — its label is kept by the caller, never invented into a
 * series.
 */
export function parseBracketTag(raw: string): Reference | null {
  const content = raw.trim().replace(/^\[|\]$/g, '');
  if (!content) return null;
  const handbook = parseHandbookTag(content);
  if (handbook) return handbook;
  const words = content.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const event = parseEventCode(words.replace(/ (_?10s|10 second|ten second)$/i, ''));
  if (event) return { ...event, bracket: true };
  return null;
}

// `Conflict-Avoidant / Satire chapter 01 — 10 seconds…`. This batch type has no
// code at all, yet the header still says exactly which pattern and chapter the
// prompt is for. Satire and Recovery both restart at chapter 01, so the guide
// initial is part of the sketch code.
const CHAPTER_HEADER = /^([A-Za-z][A-Za-z0-9 &'.-]{2,40})\s*\/\s*([A-Za-z][A-Za-z -]{2,20}?)\s+chapter\s+(\d{1,3})\b/i;

export function parseChapterHeader(text: string): ChapterReference | null {
  const line = text.replace(/^\uFEFF/, '').split('\n')[0]?.trim() ?? '';
  const match = CHAPTER_HEADER.exec(line);
  if (!match) return null;
  const pattern = match[1].replace(/\s+/g, ' ').trim();
  const guide = match[2].replace(/\s+/g, ' ').trim();
  if (!pattern || !guide) return null;
  const chapter = match[3].padStart(2, '0');
  return {
    kind: 'chapter',
    pattern,
    guide,
    chapter,
    code: `${pattern.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}-${guide.charAt(0).toUpperCase()}${chapter}`,
    label: pattern,
    tag: null,
  };
}

const PIPE = /\s*\|\s*/;
const TAB = /\t/;

/** The leading reference of a prompt or export block's first line. */
export function parseLeadingReference(text: string): Reference | null {
  const line = text.replace(/^\uFEFF/, '').split('\n')[0]?.trim() ?? '';
  if (!line) return null;
  const bracket = /^\[([^\]]{2,120})\]/.exec(line);
  if (bracket) {
    const parsed = parseBracketTag(bracket[1]);
    if (parsed) return parsed;
    return null;
  }
  // `SERIES-01 LABEL | prose`, `MAR-B01\tprose`, `TIME-01-SLUG | prose`.
  const head = line.split(PIPE)[0].split(TAB)[0].trim();
  if (!head) return null;
  // Handbook tags may appear unbracketed in a bare filename; the prompt form is
  // always bracketed, so an unbracketed lowercase `-bNN-vNN` token is not a
  // prompt reference.
  const event = parseEventCode(head);
  if (event) return event;
  return null;
}

/** Every event reference in a block (a merged prompt can carry two). */
export function parseEventReferences(text: string): EventReference[] {
  const firstLine = text.replace(/^\uFEFF/, '').split('\n')[0] ?? '';
  const head = firstLine.split(PIPE)[0].split(TAB)[0];
  const found: EventReference[] = [];
  const seen = new Set<string>();
  const push = (reference: EventReference | null) => {
    if (!reference || seen.has(reference.code)) return;
    seen.add(reference.code);
    found.push(reference);
  };
  const leading = parseLeadingReference(head);
  if (leading?.kind === 'event') push(leading);
  // The merged Salem #54 form glues a second reference onto the prose:
  // `…flies awayTITANIC-01 WHITE KNIGHT |`. Scan the whole first line for
  // additional `PREFIX-NN LABEL |` tokens.
  const glued = /(?<![A-Z0-9])([A-Z][A-Z ]{2,30}?)-(\d{2,3})\s+([A-Z][A-Z0-9 &'\-]{1,60}?)\s*\|/g;
  for (const match of firstLine.matchAll(glued)) {
    const prefix = match[1].trim().toUpperCase();
    const number = match[2];
    push({
      kind: 'event',
      prefix,
      number,
      code: `${prefix}-${number}`,
      label: match[3].trim().replace(/\s+/g, ' '),
      bracket: false,
    });
  }
  return found;
}

// ---------------------------------------------------------------------------
// Collections
// ---------------------------------------------------------------------------

/** The human words a handbook prompt gives its pattern, e.g. `The Avoider`. */
export function handbookPatternLabel(text: string): string | null {
  const pattern = /Pattern:\s*([^|;\n.]{2,60})/i.exec(text);
  if (pattern) return pattern[1].trim();
  const handbook = /Handbook:\s*BodySignal\s*[—–-]\s*The\s+([^;|\n.]{2,60})/i.exec(text);
  if (handbook) return `The ${handbook[1].trim()}`;
  const file = /Handbook:\s*BodySignal[_-]([A-Za-z0-9_-]{2,60})/i.exec(text);
  if (file) {
    const words = file[1].replace(/[_-]*(Editorial[_-]?Package|Package|Editorial)[_-]*/gi, '').replace(/[_-]+/g, ' ').trim();
    if (words) return titleCase(words);
  }
  return null;
}

/** `Chapter 4: Read the Unreadable` → `Read the Unreadable`. */
export function chapterTitle(text: string): string | null {
  const match = /Chapter\s+\d+\s*:\s*([^|;\n]{2,90})/i.exec(text);
  if (!match) return null;
  const cleaned = match[1].replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();
  return cleaned.length >= 2 ? cleaned : null;
}

/**
 * A title for an event series. The folder name is the operator's own words and
 * often names the event (the archive keeps folders literally called
 * `- THE LAST SUPPER`, `- AREA 51 - COVID`). Only a line that actually contains
 * the series token is used; otherwise the token itself is the honest title.
 */
export function eventCollection(sourceName: string, prefix: string, chapterCode = false): DiscoveredSeries {
  const seed = SEEDED[prefix.toUpperCase()];
  if (seed) {
    return { key: prefix, kind: 'event', slug: seed.slug, title: seed.title, subtitle: seed.subtitle, eventYear: seed.eventYear, seeded: true };
  }
  // A `PREFIX-B01` / `PREFIX-R03` code is the archive's chapter convention
  // (pattern and handbook material), while `SALEM-01` is an event instance.
  // Chapter codes therefore enter the handbook catalogue; a human can still
  // flip the kind when confirming the collection.
  if (chapterCode) {
    const series = handbookCollection(prefix, null);
    return { ...series, key: prefix };
  }
  const needle = prefix.toLowerCase();
  const line = sourceName
    .split(/\r?\n/)
    .map((entry) => entry.replace(/^[-–—*\s]+/, '').trim())
    .find((entry) => entry.toLowerCase().includes(needle));
  const title = smartTitle(line ?? prefix) || prefix;
  return {
    key: prefix,
    kind: 'event',
    slug: kebab(title) || kebab(prefix),
    title,
    subtitle: null,
    eventYear: null,
    seeded: false,
  };
}

export function handbookCollection(slug: string, patternLabel: string | null): DiscoveredSeries {
  const label = patternLabel?.trim();
  const title = label && label.length > 1 ? label : titleCase(slug.replace(/-/g, ' '));
  return {
    key: slug,
    kind: 'handbook',
    slug: `handbook-${kebab(slug)}`,
    title,
    subtitle: null,
    eventYear: null,
    seeded: false,
  };
}
