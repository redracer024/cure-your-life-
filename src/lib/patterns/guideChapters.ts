// Chapter grouping for long-form Recovery handbooks.
//
// Long imported manuscripts use two heading levels: `## Chapter N: …` (the
// chapter) and `### …` (a subsection inside it). The parser keeps both, in
// order, with `level` on each section (see ./handbookImport). Rendering one
// card per parsed section therefore produces one card per SUB-heading — a
// 12-chapter guide becomes 48 cards — and a heading that only echoes the
// frontmatter subtitle becomes an empty card of its own.
//
// This module groups the parsed sections back into chapters so the reader can
// show one card per chapter with its subsections inside it. It is a pure
// regrouping of the EXISTING parsed sections:
//   - no prose is rewritten, reordered, or dropped
//   - every section keeps its own id (Field Notes stay bound to the same
//     section id, and the same storage key)
//   - every section keeps its original heading text
//
// Scope: chapter cards are an explicit, editorial opt-in per guide id. Heading
// levels exist on EVERY imported manuscript, so a structural auto-detect would
// silently restyle every other draft reader in the same batch. Adding a guide
// here is a presentation decision, not a parsing side effect.

import type { ContentBlock, ContentSections } from './canonicalPattern';

/**
 * Guides rendered as chapter cards. The Martyr Recovery pilot is the first
 * entry; the Chronic Procrastinator Recovery draft is the second — its flat
 * Chapter 1..12 manuscript gets one card per chapter plus an unnumbered
 * introduction card. Adding another guide is a separate, reviewed change.
 */
export const CHAPTER_CARD_GUIDE_IDS: readonly string[] = [
  'recovery-martyr-giving-without-a-receipt',
  'recovery-procrastinator-next-action',
];

/**
 * One card's worth of parsed sections, in original manuscript order.
 *
 * `opening` groups hold front-matter prose that sits before the first chapter
 * (an introduction). They are never numbered — numbering a preface as
 * "Chapter 1" would misstate the manuscript.
 */
export interface GuideChapterGroup {
  kind: 'opening' | 'chapter';
  /** 1-based chapter number; null for unnumbered opening content. */
  number: number | null;
  /** Section that supplies the card's own heading. */
  lead: ContentSections;
  /** Lead section first, then its level-3 children, in manuscript order. */
  sections: readonly ContentSections[];
  /**
   * Extra section ids that belong to this card as scroll anchors but render no
   * heading of their own (a document-title echo). They stay in the DOM so deep
   * links, saved reading positions, and old Field Notes still resolve.
   */
  anchors: readonly string[];
  /**
   * The sections behind those anchors. A card needs their heading text to keep
   * the section's Field Notes reachable by its original id — the id alone would
   * leave a stored note with nothing to label or open it.
   */
  echoes: readonly ContentSections[];
}

/** Ordered blocks for a section: `blocks` when imported, compact form otherwise. */
export function sectionBlocks(section: ContentSections): ContentBlock[] {
  return (
    section.blocks ?? [
      ...(section.paragraphs ?? []).map((text): ContentBlock => ({ kind: 'paragraph', text })),
      ...(section.bullets ?? []).map((text): ContentBlock => ({ kind: 'bullet', text })),
    ]
  );
}

export function sectionHasBody(section: ContentSections): boolean {
  return sectionBlocks(section).length > 0;
}

/**
 * Written-text presence per section, with each chapter lead answering for its
 * whole chapter.
 *
 * An imported chapter usually carries its prose in level-3 subsections and
 * only a heading in the level-2 lead ("Chapter 1: …" followed by "### The
 * history…"). Judging that lead on its own would tell a reader the chapter's
 * text "has not been added yet" while the text sits directly beneath it — a
 * false claim about real writing. The map therefore reports a chapter lead as
 * having body when the lead OR any of its subsections does; every subsection
 * reports only itself.
 */
export function chapterBodyPresence(sections: readonly ContentSections[]): Map<string, boolean> {
  const presence = new Map<string, boolean>();
  let leadId: string | null = null;
  let chapterHasBody = false;
  const flush = () => {
    if (leadId) presence.set(leadId, chapterHasBody);
  };
  for (const section of sections) {
    const level = section.level ?? 2;
    const body = sectionHasBody(section);
    if (level === 2) {
      flush();
      leadId = section.id;
      chapterHasBody = body;
      continue;
    }
    chapterHasBody = chapterHasBody || body;
    presence.set(section.id, body);
  }
  flush();
  return presence;
}

function normalizeHeading(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * True when a level-2 heading only repeats the guide's own title/subtitle.
 * Such a heading renders as the page header already, so it must not become a
 * second, empty card — but it may still be a scroll anchor.
 */
function isDocumentTitleEcho(section: ContentSections, meta: { title: string; subtitle?: string }): boolean {
  if ((section.level ?? 2) !== 2) return false;
  if (sectionHasBody(section)) return false;
  const heading = normalizeHeading(section.heading);
  if (heading.length === 0) return false;
  const candidates = [meta.subtitle, meta.title]
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .map(normalizeHeading);
  return candidates.includes(heading);
}

/** Chapter headings that already say "Chapter N" need no second number badge. */
export function hasOwnChapterNumber(heading: string): boolean {
  return /^\s*chapter\s+\d+\b/i.test(heading);
}

/** Extracts the manuscript's own chapter number ("Chapter 12: …" → 12). */
export function manuscriptChapterNumber(heading: string): number | null {
  const match = /^\s*chapter\s+(\d+)\b/i.exec(heading);
  if (!match) return null;
  const parsed = Number.parseInt(match[1] ?? '', 10);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/**
 * Regroups parsed sections into chapter cards.
 *
 * Rules (grounded in parsed heading levels, never in chapter text):
 *  - a level-2 section starts a chapter card, numbered by its manuscript
 *    "Chapter N" heading when it carries one (falling back to document
 *    order); the number shown is always the manuscript's own
 *  - a leading level-2 section with no chapter number — the manuscript's
 *    title opening, e.g. the CP "Name the Next Action. Do That Part."
 *    preamble — becomes the unnumbered introduction card, never Chapter 1
 *  - a level-3 section belongs to the open card; before any chapter it starts
 *    an unnumbered opening card (front-matter prose, e.g. an introduction)
 *  - an empty level-2 heading that only repeats the title/subtitle is dropped
 *    as a card and kept as an anchor on the next card
 *  - sections without a level are treated as level 2 (compact seed form)
 */
export function buildGuideChapters(
  sections: readonly ContentSections[],
  meta: { title: string; subtitle?: string },
): GuideChapterGroup[] {
  const groups: GuideChapterGroup[] = [];
  let pendingAnchors: string[] = [];
  let pendingEchoes: ContentSections[] = [];
  let open: {
    kind: 'opening' | 'chapter';
    lead: ContentSections;
    sections: ContentSections[];
    anchors: string[];
    echoes: ContentSections[];
  } | null = null;

  const flush = () => {
    if (!open) {
      pendingAnchors = [];
      pendingEchoes = [];
      return;
    }
    groups.push({
      kind: open.kind,
      number: null, // assigned below, in document order
      lead: open.lead,
      sections: open.sections,
      anchors: open.anchors,
      echoes: open.echoes,
    });
    pendingAnchors = [];
    pendingEchoes = [];
    open = null;
  };

  for (const section of sections) {
    const level = section.level ?? 2;
    if (level === 2) {
      if (isDocumentTitleEcho(section, meta)) {
        // No card. Keep the id navigable: it is attached to the next card, or
        // to the chapter already open when the echo appears mid-document.
        if (open) {
          open.anchors.push(section.id);
          open.echoes.push(section);
        } else {
          pendingAnchors.push(section.id);
          pendingEchoes.push(section);
        }
        continue;
      }
      flush();
      // A leading level-2 section with no "Chapter N" of its own is the
      // manuscript's introduction, not Chapter 1 — but only before any real
      // chapter has opened. Mid-document plain level-2 sections keep their
      // existing chapter-card behavior.
      const seenChapter = groups.some((group) => group.kind === 'chapter');
      if (!seenChapter && manuscriptChapterNumber(section.heading) === null) {
        open = { kind: 'opening', lead: section, sections: [section], anchors: [...pendingAnchors], echoes: [...pendingEchoes] };
        continue;
      }
      open = { kind: 'chapter', lead: section, sections: [section], anchors: [...pendingAnchors], echoes: [...pendingEchoes] };
      continue;
    }
    if (!open) {
      open = { kind: 'opening', lead: section, sections: [section], anchors: [...pendingAnchors], echoes: [...pendingEchoes] };
      continue;
    }
    open.sections.push(section);
  }
  flush();

  let order = 0;
  return groups.map((group) => {
    if (group.kind !== 'chapter') return group;
    // The manuscript's own number wins; document order is only the fallback
    // for chapter cards whose headings carry no number.
    order += 1;
    return { ...group, number: manuscriptChapterNumber(group.lead.heading) ?? order };
  });
}

/**
 * Whether a guide should render chapter cards. Requires the explicit opt-in
 * AND a real chapter structure: either grouped subsections (the Martyr shape)
 * or at least two "Chapter N" level-2 headings (the flat CP manuscript
 * shape — one card per chapter plus the introduction card). A single-chapter
 * or structureless guide keeps the existing per-section cards.
 */
export function shouldRenderChapterCards(guide: { id: string; sections: readonly ContentSections[] }): boolean {
  if (!CHAPTER_CARD_GUIDE_IDS.includes(guide.id)) return false;
  const level2 = guide.sections.filter((section) => (section.level ?? 2) === 2);
  const subLevel = guide.sections.filter((section) => section.level === 3).length;
  const numbered = level2.filter((section) => manuscriptChapterNumber(section.heading) !== null).length;
  // A flat chapter list (the CP manuscript shape) is all "Chapter N" level-2
  // headings plus at most one body-bearing preamble — the introduction. Any
  // further plain level-2 with body (e.g. demoted subsections) is not a
  // chapter list, so it keeps the flat per-section cards.
  const plainWithBody = level2.filter(
    (section) => manuscriptChapterNumber(section.heading) === null && sectionHasBody(section),
  ).length;
  return level2.length >= 2 && (subLevel >= 1 || (numbered >= 2 && plainWithBody <= 1));
}
