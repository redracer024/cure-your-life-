// Long-form pattern manuscripts — parser and reader model.
//
// The manuscripts in content-import/pattern-longforms/ are the authoritative
// long-form copy. This module turns one of them into the model the shared
// pattern page renders. It is PURE (no fs, no Vite, no React) so the same rules
// run in the browser, in the node integration check, and in a future importer.
//
// What it does NOT do:
//   - no rewriting, summarising, or excerpt limits. Every heading, paragraph,
//     bullet, numbered prompt, and labelled roadmap field is carried into the
//     model, in document order, with its source text intact;
//   - no invented sections. A section the manuscript does not have produces no
//     topic, and the renderer says so rather than filling the gap.
//
// What it DOES do (all formatting-level, all reversible):
//   - groups the numbered H2 sections onto the page's own topics (the mapping
//     table below is the whole rule set);
//   - lifts the tone profile headings and the four relationship contexts into
//     their own selectors, leaving their text untouched;
//   - turns `*Purpose:* …` / `**Source:** …` lines into labelled rows instead
//     of a run-on paragraph;
//   - separates the manuscript's own "not app copy" section from reader copy.

import { deriveSectionId, disambiguateSectionIds } from './sectionIds';

export type LongformTopicId =
  | 'definition'
  | 'fit'
  | 'overview'
  | 'tones'
  | 'loop'
  | 'development'
  | 'triggers'
  | 'forms'
  | 'relationships'
  | 'lookalikes'
  | 'body'
  | 'roadmap'
  | 'journal'
  | `extra:${string}`;

export type LongformBlockKind = 'paragraph' | 'lead' | 'field' | 'bullet' | 'numbered' | 'heading';

export interface LongformBlock {
  kind: LongformBlockKind;
  /** Source text, verbatim (a paragraph's soft line wraps join with a space). */
  text: string;
  /** Heading depth, for `kind: 'heading'`. */
  level?: number;
  /** Stable anchor id, for `kind: 'heading'`. */
  id?: string;
  /** Field label without decoration, for `kind: 'field'`. */
  label?: string;
  /** Source list marker, for `kind: 'numbered'`. */
  marker?: string;
  /**
   * Set when a `**Label:** value` line was written as a LIST ITEM.
   *
   * The block still renders as a labelled row (that is what the editor wrote),
   * but the list it came from is not forgotten: a numbered journal prompt such
   * as `1. **Your own goal:** …` is a prompt, not a standalone field, and the
   * reader offers it for writing like every other prompt.
   */
  listKind?: 'bullet' | 'numbered';
}

export interface LongformSourceSection {
  /** Section number the manuscript printed ("1"…"15"), or null. */
  number: string | null;
  /** Verbatim H2 heading. */
  heading: string;
  /** Heading with its leading number removed — what the page shows. */
  title: string;
  blocks: LongformBlock[];
}

export interface LongformTopic {
  id: LongformTopicId;
  title: string;
  sections: LongformSourceSection[];
}

export interface LongformToneProfile {
  key: 'serious' | 'witty' | 'brutal';
  heading: string;
  blocks: LongformBlock[];
}

export type LongformContextKey = 'partnership' | 'friendships' | 'family' | 'work';

export interface LongformContextGroup {
  key: LongformContextKey | 'across';
  heading: string;
  blocks: LongformBlock[];
}

export interface PatternLongform {
  patternId: string;
  sourceFile: string;
  /** H1 of the manuscript, when it has one. */
  manuscriptTitle: string | null;
  /** Reader-facing topics, in reading order. */
  topics: LongformTopic[];
  /** The manuscript's own "not app copy" sections — never rendered as reader copy. */
  editorial: LongformSourceSection[];
  tones: Record<'serious' | 'witty' | 'brutal', LongformToneProfile | null>;
  relationshipContexts: LongformContextGroup[];
  /** Meaningful relationship subsections that belong to all four contexts. */
  relationshipAcross: LongformContextGroup[];
  journalPrompts: string[];
  /** Non-prompt copy inside the journal section (intro lines, optional groups). */
  journalNotes: LongformBlock[];
  /** The journal section in document order, so a group heading stays above its prompts. */
  journalItems: ({ kind: 'prompt'; text: string } | { kind: 'note'; block: LongformBlock })[];
  /** Canonical topics this manuscript does not carry, so the page can say so. */
  absentTopics: { id: LongformTopicId; title: string }[];
  counts: { sections: number; readerSections: number; blocks: number; words: number; editorialBlocks: number };
}

// ---------------------------------------------------------------------------
// Topic map — the fixed vocabulary the page draws, in reading order.
// ---------------------------------------------------------------------------

export const LONGFORM_TOPIC_ORDER: { id: LongformTopicId; title: string }[] = [
  { id: 'definition', title: 'Definition and recognition' },
  { id: 'fit', title: 'When the lens fits' },
  { id: 'overview', title: 'Overview' },
  { id: 'tones', title: 'Tone profiles' },
  { id: 'loop', title: 'The pattern loop' },
  { id: 'development', title: 'Developmental pathways' },
  { id: 'triggers', title: 'Present-day triggers' },
  { id: 'forms', title: 'Common forms' },
  { id: 'relationships', title: 'Relationships' },
  { id: 'lookalikes', title: 'Lookalikes and adjacent patterns' },
  { id: 'body', title: 'Body and inner experience' },
  { id: 'roadmap', title: 'Practical roadmap' },
  { id: 'journal', title: 'Journal prompts' },
];

/**
 * Heading keywords decide the topic; the printed section number is only the
 * fallback. Matching on the manuscript's own words keeps the mapping honest if
 * an editor renumbers, and the number fallback keeps it working if an editor
 * renames.
 */
const TOPIC_RULES: { id: LongformTopicId; match: RegExp; numbers: string[] }[] = [
  { id: 'definition', match: /^short definition$/i, numbers: ['1'] },
  { id: 'definition', match: /^recognition\b/i, numbers: ['2'] },
  { id: 'fit', match: /^when this lens fits\b/i, numbers: ['3'] },
  { id: 'overview', match: /^overview$/i, numbers: ['4'] },
  { id: 'tones', match: /^tone profiles$/i, numbers: ['5'] },
  { id: 'loop', match: /^the pattern loop$/i, numbers: ['6'] },
  { id: 'development', match: /^how it can develop$/i, numbers: ['7'] },
  { id: 'triggers', match: /^what can set it off now$/i, numbers: ['8'] },
  { id: 'forms', match: /^common forms$/i, numbers: ['9'] },
  { id: 'relationships', match: /^relationships$/i, numbers: ['10'] },
  { id: 'lookalikes', match: /^lookalikes and adjacent patterns$/i, numbers: ['11'] },
  { id: 'body', match: /^body and inner experience$/i, numbers: ['12'] },
  { id: 'roadmap', match: /^recovery roadmap$/i, numbers: ['13'] },
  { id: 'journal', match: /^journal prompts$/i, numbers: ['14'] },
];

/**
 * A manuscript's own boundary line. These headings declare the section is
 * editorial documentation, not reader copy; the section is kept with its
 * source and withheld from every reader surface.
 */
const EDITORIAL_HEADING = /(not app copy|editorial notes|research and editorial|editorial documentation)/i;

const NUMBERED_HEADING = /^(\d+)[.)]\s*(.+)$/;

/** `*Purpose:* …` and `**Source hierarchy:** …` — a label and its value. */
const FIELD_LINE = /^(\*\*?)([^*\n]{1,80}?):\1\s+(\S[\s\S]*)$/;

const LEAD_LINE = /^\*\*([^*\n]{1,200})\*\*$/;

const LEVEL_HEADING = /^(#{3,6})\s+(.+)$/;

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

export interface ParseLongformOptions {
  patternId: string;
  sourceFile: string;
}

/**
 * Parses one manuscript. Throws only on structurally impossible input (no
 * sections at all); every other oddity is carried through as content rather
 * than discarded.
 */
export function parseLongform(raw: string, options: ParseLongformOptions): PatternLongform {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n');

  let manuscriptTitle: string | null = null;
  const sections: { number: string | null; heading: string; title: string; blocks: LongformBlock[] }[] = [];
  let current: (typeof sections)[number] | null = null;
  let buffer: string[] = [];
  // Content before the first H2. Real manuscripts keep it empty (the H1 is a
  // title, not copy); if an editor ever writes an intro it is attached to the
  // first section instead of being dropped.
  const orphans: LongformBlock[] = [];

  const flush = () => {
    if (buffer.length === 0) return;
    const text = buffer.join(' ').replace(/\s+/g, ' ').trim();
    buffer = [];
    if (!text) return;
    if (!current) {
      orphans.push(classifyProse(text));
      return;
    }
    current.blocks.push(classifyProse(text));
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '');

    if (!line.trim()) {
      flush();
      continue;
    }

    if (line.startsWith('# ') && !line.startsWith('## ')) {
      flush();
      if (manuscriptTitle === null && sections.length === 0) {
        manuscriptTitle = line.slice(2).trim();
        continue;
      }
      // A second H1 mid-document is content, not a title.
      buffer.push(line.slice(2).trim());
      continue;
    }

    if (line.startsWith('## ')) {
      flush();
      const heading = line.slice(3).trim();
      const numbered = NUMBERED_HEADING.exec(heading);
      current = {
        number: numbered ? numbered[1] : null,
        heading,
        title: numbered ? numbered[2].trim() : heading,
        blocks: [],
      };
      sections.push(current);
      continue;
    }

    const level = LEVEL_HEADING.exec(line);
    if (level) {
      flush();
      const text = level[2].trim();
      const block: LongformBlock = { kind: 'heading', text, level: level[1].length };
      if (current) current.blocks.push(block);
      else orphans.push(block);
      continue;
    }

    if (line.trim() === '---') continue; // horizontal rule: formatting only

    if (/^[-*]\s+/.test(line)) {
      flush();
      const text = line.replace(/^[-*]\s+/, '').trim();
      if (current) current.blocks.push(classifyListItem({ kind: 'bullet', text }));
      continue;
    }

    const numberedItem = /^(\d+)\.\s+(.+)$/.exec(line);
    if (numberedItem) {
      flush();
      const block: LongformBlock = { kind: 'numbered', marker: numberedItem[1], text: numberedItem[2].trim() };
      if (current) current.blocks.push(classifyListItem(block));
      continue;
    }

    if (/^>\s?/.test(line)) {
      flush();
      const text = line.replace(/^>\s?/, '').trim();
      if (current) current.blocks.push({ kind: 'paragraph', text });
      continue;
    }

    // A labelled line (`*Purpose:* …`, `**Source:** …`) is its own block even
    // when the manuscript runs several of them together with no blank line —
    // exactly how every roadmap and pathway list is written. Batching them into
    // one paragraph would keep the words but lose every label.
    const fieldLine = FIELD_LINE.exec(line.trim());
    if (fieldLine) {
      flush();
      const block: LongformBlock = { kind: 'field', label: fieldLine[2].trim(), text: line.trim() };
      if (current) current.blocks.push(block);
      else orphans.push(block);
      continue;
    }

    buffer.push(line.trim());
  }
  flush();

  // Heading anchors are derived once, over the whole document, so two sections
  // with the same subheading cannot collide the way the source text does.
  const headingBlocks = sections.flatMap((section) => section.blocks.filter((block) => block.kind === 'heading'));
  const ids = disambiguateSectionIds(headingBlocks.map((block, index) => deriveSectionId(block.text, index + 1)));
  headingBlocks.forEach((block, index) => {
    block.id = ids[index];
  });

  const usable = sections.filter((section) => section.heading !== '');
  if (usable.length === 0) {
    throw new Error('Long-form manuscript has no `##` sections.');
  }
  if (orphans.length > 0) usable[0].blocks = [...orphans, ...usable[0].blocks];

  const readerSections: LongformSourceSection[] = [];
  const editorial: LongformSourceSection[] = [];
  const extras: LongformSourceSection[] = [];

  // Once a manuscript declares its editorial boundary, everything AFTER it is
  // inside that boundary too: a closing "Flags and Corrections Needed" section
  // is the editor talking to the editorial team, not to a reader. Such a
  // section is kept with the source and never becomes a reader topic (and
  // never disappears), while anything unfamiliar that appears BEFORE the
  // boundary still surfaces as its own `extra:` topic rather than being
  // silently absorbed.
  let editorialStarted = false;
  for (const section of usable) {
    if (editorialStarted || EDITORIAL_HEADING.test(section.heading)) {
      editorialStarted = true;
      editorial.push(section);
      continue;
    }
    const topicId = topicForSection(section.number, section.title);
    if (topicId) readerSections.push(section);
    else extras.push(section);
  }

  const topics: LongformTopic[] = [];
  for (const { id, title } of LONGFORM_TOPIC_ORDER) {
    const matching = readerSections.filter((section) => topicForSection(section.number, section.title) === id);
    if (matching.length > 0) topics.push({ id, title, sections: matching });
  }
  for (const section of extras) {
    topics.push({
      id: `extra:${deriveSectionId(section.title, topics.length + 1)}`,
      title: section.title,
      sections: [section],
    });
  }

  const tonesSection = topics.find((topic) => topic.id === 'tones');
  const tones = tonesSection ? extractTones(tonesSection) : { serious: null, witty: null, brutal: null };

  const relationshipsTopic = topics.find((topic) => topic.id === 'relationships');
  const { contexts: relationshipContexts, across: relationshipAcross } = relationshipsTopic
    ? extractRelationships(relationshipsTopic)
    : { contexts: [], across: [] };

  const journalTopic = topics.find((topic) => topic.id === 'journal');
  const { prompts: journalPrompts, notes: journalNotes, items: journalItems } = journalTopic
    ? extractJournal(journalTopic)
    : { prompts: [], notes: [], items: [] };

  const allReaderBlocks = topics.flatMap((topic) => topic.sections.flatMap((section) => section.blocks));
  const editorialBlocks = editorial.flatMap((section) => section.blocks);

  return {
    patternId: options.patternId,
    sourceFile: options.sourceFile,
    manuscriptTitle,
    topics,
    editorial,
    tones,
    relationshipContexts,
    relationshipAcross,
    journalPrompts,
    journalNotes,
    journalItems,
    absentTopics: LONGFORM_TOPIC_ORDER.filter((topic) => !topics.some((present) => present.id === topic.id)),
    counts: {
      sections: usable.length,
      readerSections: topics.flatMap((topic) => topic.sections).length,
      blocks: allReaderBlocks.length,
      words: allReaderBlocks.reduce((total, block) => total + wordCount(block.text), 0),
      editorialBlocks: editorialBlocks.length,
    },
  };
}

function classifyProse(text: string): LongformBlock {
  const field = FIELD_LINE.exec(text);
  if (field) return { kind: 'field', label: field[2].trim(), text };
  if (LEAD_LINE.test(text)) return { kind: 'lead', text };
  return { kind: 'paragraph', text };
}

function classifyListItem(block: LongformBlock): LongformBlock {
  const field = FIELD_LINE.exec(block.text);
  if (field) {
    return {
      kind: 'field',
      label: field[2].trim(),
      text: block.text,
      listKind: block.kind === 'numbered' ? 'numbered' : 'bullet',
      ...(block.marker ? { marker: block.marker } : {}),
    };
  }
  if (LEAD_LINE.test(block.text)) return { kind: 'lead', text: block.text };
  return block;
}

function topicForSection(number: string | null, title: string): LongformTopicId | null {
  const byTitle = TOPIC_RULES.find((rule) => rule.match.test(title));
  if (byTitle) return byTitle.id;
  if (number) {
    const byNumber = TOPIC_RULES.find((rule) => rule.numbers.includes(number));
    if (byNumber) return byNumber.id;
  }
  return null;
}

function wordCount(text: string): number {
  const stripped = text.replace(/[*_`#>]/g, ' ');
  return stripped.split(/\s+/).filter(Boolean).length;
}

// ---------------------------------------------------------------------------
// Splitting helpers (exported: the renderer and the checks share them)
// ---------------------------------------------------------------------------

export interface LongformBlockGroup {
  heading: string;
  blocks: LongformBlock[];
}

/** Splits a block stream at level-3 headings, keeping everything else in order. */
export function splitAtHeadings(blocks: LongformBlock[], level: number): { preamble: LongformBlock[]; groups: LongformBlockGroup[] } {
  const preamble: LongformBlock[] = [];
  const groups: LongformBlockGroup[] = [];
  for (const block of blocks) {
    if (block.kind === 'heading' && block.level === level) {
      groups.push({ heading: block.text, blocks: [] });
      continue;
    }
    if (groups.length === 0) preamble.push(block);
    else groups[groups.length - 1].blocks.push(block);
  }
  return { preamble, groups };
}

function toneSectionBlocks(topic: LongformTopic): LongformBlock[] {
  return topic.sections.flatMap((section) => section.blocks);
}

function extractTones(topic: LongformTopic): Record<'serious' | 'witty' | 'brutal', LongformToneProfile | null> {
  const { preamble, groups } = splitAtHeadings(toneSectionBlocks(topic), 3);
  const result: Record<'serious' | 'witty' | 'brutal', LongformToneProfile | null> = {
    serious: null,
    witty: null,
    brutal: null,
  };
  // A tone heading may carry an illustration title ("Serious — Tom's Thursday
  // Night"); a contrast or follow-on illustration ("A Serious Contrast…",
  // "Additional serious illustration", "The Serious Version…") belongs to the
  // tone it names, in document order, even when it is not first.
  let lastKey: 'serious' | 'witty' | 'brutal' | null = null;
  for (const group of groups) {
    const lowered = group.heading.toLowerCase();
    const key = /\bserious\b/.test(lowered)
      ? 'serious'
      : /\bwitty\b/.test(lowered)
        ? 'witty'
        : /\bbrutal\b/.test(lowered)
          ? 'brutal'
          : lastKey;
    if (!key) continue;
    lastKey = key;
    const existing = result[key];
    if (existing) {
      // Keep the follow-on illustration's own heading so the reader can see it
      // is a second scene, not a continuation of the first.
      existing.blocks.push({ kind: 'heading', level: 3, text: group.heading }, ...group.blocks);
    } else {
      result[key] = { key, heading: group.heading, blocks: [...group.blocks] };
    }
  }
  if (!result.serious && preamble.length > 0) {
    result.serious = { key: 'serious', heading: 'Serious', blocks: preamble };
  }
  return result;
}

const CONTEXT_MATCHERS: { key: LongformContextKey; match: RegExp }[] = [
  { key: 'partnership', match: /^partnership/i },
  { key: 'friendships', match: /^friendships?/i },
  { key: 'family', match: /^family/i },
  { key: 'work', match: /^work\b/i },
];

function extractRelationships(topic: LongformTopic): { contexts: LongformContextGroup[]; across: LongformContextGroup[] } {
  const blocks = topic.sections.flatMap((section) => section.blocks);
  const { preamble, groups } = splitAtHeadings(blocks, 3);
  const contexts: LongformContextGroup[] = [];
  const across: LongformContextGroup[] = [];
  for (const group of groups) {
    const matcher = CONTEXT_MATCHERS.find((candidate) => candidate.match.test(group.heading));
    if (matcher) contexts.push({ key: matcher.key, heading: group.heading, blocks: group.blocks });
    else across.push({ key: 'across', heading: group.heading, blocks: group.blocks });
  }
  // Four contexts in a fixed order; a context the manuscript does not have is
  // listed as absent by the page rather than invented.
  const order: LongformContextKey[] = ['partnership', 'friendships', 'family', 'work'];
  contexts.sort((a, b) => order.indexOf(a.key as LongformContextKey) - order.indexOf(b.key as LongformContextKey));
  if (preamble.length > 0) across.unshift({ key: 'across', heading: 'Before the four contexts', blocks: preamble });
  return { contexts, across };
}

function extractJournal(topic: LongformTopic): {
  prompts: string[];
  notes: LongformBlock[];
  items: ({ kind: 'prompt'; text: string } | { kind: 'note'; block: LongformBlock })[];
} {
  const blocks = topic.sections.flatMap((section) => section.blocks);
  const prompts: string[] = [];
  const notes: LongformBlock[] = [];
  const items: ({ kind: 'prompt'; text: string } | { kind: 'note'; block: LongformBlock })[] = [];
  for (const block of blocks) {
    // A labelled line that the manuscript printed as a list item is still a
    // prompt (`1. **Your own goal:** …`). Only a standalone labelled line is a
    // note, because it is an instruction, not a question.
    const isListItem = (block.kind === 'numbered' || block.kind === 'bullet') || Boolean(block.listKind);
    if (isListItem) {
      prompts.push(block.text);
      items.push({ kind: 'prompt', text: block.text });
      continue;
    }
    notes.push(block);
    items.push({ kind: 'note', block });
  }
  return { prompts, notes, items };
}

// ---------------------------------------------------------------------------
// Roadmap shape
// ---------------------------------------------------------------------------

export interface LongformRoadmapStep {
  title: string;
  blocks: LongformBlock[];
}

/**
 * Groups the roadmap into steps. Manuscripts start a step either with a
 * `### Step 4: …` heading or with a `**Step 4: …**` lead paragraph; both are
 * recognised, and everything between two step starts belongs to the step
 * above. No block is dropped: content before the first step is its own group.
 */
export function groupRoadmapSteps(blocks: LongformBlock[]): { preamble: LongformBlock[]; steps: LongformRoadmapStep[] } {
  const preamble: LongformBlock[] = [];
  const steps: LongformRoadmapStep[] = [];
  // Three shapes are in use across the supplied manuscripts: `### Step 4: …`,
  // `**Step 4:** …`, and a plainly numbered subheading `### 4. …`. All three
  // start a step; none of them loses its heading from the rendered roadmap.
  const isStepStart = (block: LongformBlock) =>
    (block.kind === 'heading' && (/^step\s+\d+\b/i.test(block.text) || /^\d+[.)]\s+\S/.test(block.text))) ||
    (block.kind === 'lead' && /^\*\*(step\s+)?\d+[.:]\s+/i.test(block.text));

  for (const block of blocks) {
    if (isStepStart(block)) {
      steps.push({ title: block.text.replace(/^\*\*|\*\*$/g, '').trim(), blocks: [] });
      continue;
    }
    if (steps.length === 0) preamble.push(block);
    else steps[steps.length - 1].blocks.push(block);
  }
  return { preamble, steps };
}
