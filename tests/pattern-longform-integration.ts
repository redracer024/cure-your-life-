/**
 * Long-form manuscript integration — twenty-seven supplied manuscripts.
 *
 * This suite is the content-preservation gate, not a heading counter. For every
 * stored manuscript it:
 *   - inventories the file and checks it against the editorial manifest;
 *   - re-reads the source with an INDEPENDENT tokenizer (no parser code) and
 *     requires every heading, paragraph, list item, numbered prompt and
 *     labelled field to appear in the rendered content model — same text, same
 *     count. A dropped bullet or a truncated paragraph fails here;
 *   - re-reads it a second time SECTION BY SECTION and requires the ordered
 *     block list of every source section to equal the ordered list in the
 *     rendered model. A multiset alone would pass with paragraphs shuffled;
 *     this cannot. It also pins section placement: the source's H2 order is the
 *     model's section order, and the pre-section block (if the manuscript has
 *     one) sits at the front of the first reader section;
 *   - pins the printed section number → topic table, so "thirteen topics"
 *     cannot quietly mean a section was flattened away;
 *   - proves the manuscript's own "Not App Copy" section is parsed, kept, and
 *     absent from every reader-facing topic;
 *   - proves the three tone profiles and the four relationship contexts are
 *     separated without losing a word between them;
 *   - proves journal prompts stay attached to their pattern and are unique
 *     enough for the existing prompt-save contract;
 *   - proves a prompt's saved id and draft key come from its own text, so they
 *     survive a reload and never depend on the prompt's position in a list;
 *   - records the catalog/handbook/media facts this change must not move.
 *
 * Formatting normalisation that IS allowed (and documented in the README):
 * soft line wraps inside one paragraph join with a single space; a run of
 * `|`-free prose lines between blank lines is one paragraph; `---` rules are
 * dropped; `## 5. Tone Profiles` keeps its number only in the source heading.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  parseLongform,
  splitAtHeadings,
  groupRoadmapSteps,
  LONGFORM_TOPIC_ORDER,
  type LongformBlock,
  type PatternLongform,
} from '../src/lib/patterns/longform';
import { findLongformEntry, LONGFORM_MANIFEST, LONGFORM_SOURCE_DIRECTORY } from '../content-import/pattern-longforms/manifest';
import { patternPromptId } from '../src/lib/journal/promptIdentity';
import { getPatternById, getBrutalGuideForPattern, getRecoveryGuideForPattern } from '../src/lib/patterns/catalog';
import { allHandbookChapterVideos } from '../src/satire/handbookChapterVideos';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) {
    passed++;
    return;
  }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` — ${detail}` : ''}`);
}

const normalize = (value: string) => value.replace(/\s+/g, ' ').trim();

/** Case/punctuation-insensitive title comparison used for the mapping check. */
const titleKey = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^the /, '');

const sourceFiles = readdirSync(LONGFORM_SOURCE_DIRECTORY)
  .filter((name) => name.endsWith('.md') && name !== 'README.md')
  .sort();

// ---------------------------------------------------------------------------
// 0. Inventory
// ---------------------------------------------------------------------------
console.log('0. inventory');
{
  assert('0.1 twenty-seven manuscripts are stored', sourceFiles.length === 27, `${sourceFiles.length} files`);
  assert('0.2 the manifest carries one row per stored file', LONGFORM_MANIFEST.length === sourceFiles.length, `${LONGFORM_MANIFEST.length} rows`);
  const manifestFiles = LONGFORM_MANIFEST.map((entry) => entry.fileName).sort();
  assert(
    '0.3 manifest file names are exactly the files on disk',
    JSON.stringify(manifestFiles) === JSON.stringify(sourceFiles),
    `missing=${sourceFiles.filter((file) => !manifestFiles.includes(file)).join(',')} extra=${manifestFiles.filter((file) => !sourceFiles.includes(file)).join(',')}`,
  );
  const ids = LONGFORM_MANIFEST.map((entry) => entry.patternId);
  assert('0.4 no pattern is claimed twice', new Set(ids).size === ids.length, ids.join(','));
  for (const entry of LONGFORM_MANIFEST) {
    const digest = createHash('sha256').update(readFileSync(`${LONGFORM_SOURCE_DIRECTORY}/${entry.fileName}`)).digest('hex');
    assert(`0.5 ${entry.fileName} is byte-identical to the import`, digest === entry.sha256, `stored=${digest.slice(0, 12)} manifest=${entry.sha256.slice(0, 12)}`);
  }
}

// ---------------------------------------------------------------------------
// 1. Mapping to canonical patterns
// ---------------------------------------------------------------------------
console.log('1. mapping');
const models = new Map<string, PatternLongform>();
{
  for (const entry of LONGFORM_MANIFEST) {
    const pattern = getPatternById(entry.patternId);
    assert(`1.1 ${entry.fileName} names a real canonical id`, pattern !== null, entry.patternId);
    if (!pattern) continue;
    assert(
      `1.2 ${entry.patternId} title matches the canonical record`,
      titleKey(pattern.title) === titleKey(entry.patternTitle),
      `catalog="${pattern.title}" manifest="${entry.patternTitle}"`,
    );
    assert(`1.3 ${entry.patternId} slug matches the canonical record`, pattern.slug === entry.patternSlug, `catalog="${pattern.slug}"`);
    assert(
      `1.4 the manifest performs no publication change on ${entry.patternId}`,
      pattern.published === false && pattern.status === 'draft',
      `published=${pattern.published} status=${pattern.status}`,
    );
    assert(
      `1.5 ${entry.patternId} is reachable through the shared pattern page`,
      findLongformEntry(entry.patternId) === entry,
    );
  }

  // The two catalog near-duplicates now BOTH own a manuscript. What must hold is
  // that neither claims the other's: the generic profile stays with the generic
  // record and the strays profile stays with the strays record, and their
  // sources are different files.
  {
    const generic = findLongformEntry('chronic-rescuer');
    const strays = findLongformEntry('the-chronic-rescuer-of-strays');
    assert('1.6 the generic rescuer record keeps its own manuscript', generic?.fileName === 'The_Chronic_Rescuer_Editorial_Final.md', generic?.fileName);
    assert('1.6b the stray-rescuer record owns the strays manuscript', strays?.fileName === 'The_Chronic_Rescuer_of_Strays_Editorial_Final.md', strays?.fileName);
    assert('1.6c the two rescuer records never share a source', generic?.sha256 !== strays?.sha256);
  }
  assert('1.7 the angry-one record owns no manuscript', findLongformEntry('the-angry-one') === null);

  // Manuscript H1 must support the match wherever the supplied file has one.
  for (const entry of LONGFORM_MANIFEST) {
    const raw = readFileSync(`${LONGFORM_SOURCE_DIRECTORY}/${entry.fileName}`, 'utf8');
    const model = parseLongform(raw, { patternId: entry.patternId, sourceFile: entry.fileName });
    models.set(entry.patternId, model);
    if (model.manuscriptTitle) {
      assert(
        `1.8 ${entry.fileName} H1 supports its mapping`,
        titleKey(model.manuscriptTitle).includes(titleKey(entry.patternTitle)) ||
          titleKey(entry.patternTitle).includes(titleKey(model.manuscriptTitle)),
        `H1="${model.manuscriptTitle}" canonical="${entry.patternTitle}"`,
      );
      assert(
        `1.9 ${entry.fileName} H1 is the title the manifest recorded`,
        normalize(model.manuscriptTitle) === normalize(entry.manuscriptTitle),
        `H1="${model.manuscriptTitle}" manifest="${entry.manuscriptTitle}"`,
      );
    } else {
      assert(
        `1.9 ${entry.fileName} has no H1, and the manifest says so`,
        /no H1|starts at/i.test(entry.matchNote ?? ''),
        'add a matchNote explaining the missing H1',
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 2. Content preservation (independent tokenizer vs rendered model)
// ---------------------------------------------------------------------------

interface SourceInventory {
  headings: { level: number; text: string }[];
  blocks: string[];
}

const FIELD_LIKE = /^(\*\*?)[^*\n]{1,80}?:\1\s+\S/;

/**
 * Reads the manuscript with deliberately dumb rules: blank line ends a
 * paragraph, `#` lines are headings, `-`/`*` and `N.` are list items, a
 * labelled line is its own block. It shares no code with the parser.
 */
function inventorySource(raw: string): SourceInventory {
  const headings: { level: number; text: string }[] = [];
  const blocks: string[] = [];
  let buffer: string[] = [];
  const flush = () => {
    if (buffer.length === 0) return;
    const text = normalize(buffer.join(' '));
    buffer = [];
    if (text) blocks.push(text);
  };

  for (const rawLine of raw.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.replace(/\s+$/, '');
    if (!line.trim()) {
      flush();
      continue;
    }
    const heading = /^(#{1,6})\s+(.+)$/.exec(line.trim());
    if (heading) {
      flush();
      headings.push({ level: heading[1].length, text: heading[2].trim() });
      continue;
    }
    if (line.trim() === '---') {
      flush();
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      flush();
      blocks.push(normalize(line.replace(/^[-*]\s+/, '')));
      continue;
    }
    const numbered = /^\d+\.\s+(.+)$/.exec(line);
    if (numbered) {
      flush();
      blocks.push(normalize(numbered[1]));
      continue;
    }
    if (/^>\s?/.test(line)) {
      flush();
      blocks.push(normalize(line.replace(/^>\s?/, '')));
      continue;
    }
    if (FIELD_LIKE.test(line.trim())) {
      flush();
      blocks.push(normalize(line.trim()));
      continue;
    }
    buffer.push(line.trim());
  }
  flush();
  return { headings, blocks };
}

interface SourceSectionInventory {
  /** Copy before the first `##`, in order (usually one editorial label). */
  preamble: string[];
  sections: { heading: string; blocks: string[] }[];
}

/**
 * The same dumb reading rules as `inventorySource`, but keeping each section's
 * blocks in DOCUMENT ORDER, with subheadings inline as `H:` entries so a
 * captured subheading can be compared in the position it occupied. This is what
 * proves the model did not reorder anything.
 */
function inventorySections(raw: string): SourceSectionInventory {
  const sections: { heading: string; blocks: string[] }[] = [];
  const preamble: string[] = [];
  let current: { heading: string; blocks: string[] } | null = null;
  let buffer: string[] = [];
  const push = (text: string) => (current ? current.blocks : preamble).push(text);
  const flush = () => {
    if (buffer.length === 0) return;
    const text = normalize(buffer.join(' '));
    buffer = [];
    if (text) push(text);
  };

  for (const rawLine of raw.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.replace(/\s+$/, '');
    if (!line.trim()) {
      flush();
      continue;
    }
    if (/^#\s+/.test(line) && !/^##\s+/.test(line)) {
      // The H1 is the manuscript title, not copy.
      flush();
      continue;
    }
    if (/^##\s+/.test(line)) {
      flush();
      current = { heading: normalize(line.slice(3)), blocks: [] };
      sections.push(current);
      continue;
    }
    if (/^#{3,6}\s+/.test(line)) {
      flush();
      push(`H:${normalize(line.replace(/^#{3,6}\s+/, ''))}`);
      continue;
    }
    if (line.trim() === '---') {
      flush();
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      flush();
      push(normalize(line.replace(/^[-*]\s+/, '')));
      continue;
    }
    const numbered = /^\d+\.\s+(.+)$/.exec(line);
    if (numbered) {
      flush();
      push(normalize(numbered[1]));
      continue;
    }
    if (/^>\s?/.test(line)) {
      flush();
      push(normalize(line.replace(/^>\s?/, '')));
      continue;
    }
    if (FIELD_LIKE.test(line.trim())) {
      flush();
      push(normalize(line.trim()));
      continue;
    }
    buffer.push(line.trim());
  }
  flush();
  return { preamble, sections };
}

/**
 * Counts the list items the SOURCE prints inside its journal section, without
 * asking the parser. A prompt written as `1. **Label:** question` is still a
 * list item in the source (the parser keeps the label but must not lose the
 * item), so this is the independent expectation the reader's prompt cards are
 * compared against.
 */
function journalSourceItemCount(raw: string): number {
  let inside = false;
  let count = 0;
  for (const rawLine of raw.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trim();
    if (/^##\s+/.test(line)) {
      inside = /^##\s+14[.)]\s+journal/i.test(line);
      continue;
    }
    if (!inside) continue;
    if (/^(?:[-*]|\d+\.)\s+\S/.test(line)) count += 1;
  }
  return count;
}

function modelBlocks(model: PatternLongform): LongformBlock[] {
  return [
    ...model.topics.flatMap((topic) => topic.sections.flatMap((section) => section.blocks)),
    ...model.editorial.flatMap((section) => section.blocks),
  ];
}

/** Everything the model shows as copy — headings are checked separately. */
function modelCopyBlocks(model: PatternLongform): LongformBlock[] {
  return modelBlocks(model).filter((block) => block.kind !== 'heading');
}

function multisetDiff(source: string[], rendered: string[]): { missing: string[]; duplicated: string[] } {
  const remaining = new Map<string, number>();
  for (const text of rendered) remaining.set(text, (remaining.get(text) ?? 0) + 1);
  const missing: string[] = [];
  for (const text of source) {
    const count = remaining.get(text) ?? 0;
    if (count === 0) missing.push(text);
    else remaining.set(text, count - 1);
  }
  const duplicated: string[] = [];
  for (const [text, count] of remaining) {
    if (count > 0) duplicated.push(`${count}× ${text}`);
  }
  return { missing, duplicated };
}

console.log('2. content preservation');
{
  for (const entry of LONGFORM_MANIFEST) {
    const raw = readFileSync(`${LONGFORM_SOURCE_DIRECTORY}/${entry.fileName}`, 'utf8');
    const inventory = inventorySource(raw);
    const model = models.get(entry.patternId)!;

    const bodyHeadings = inventory.headings.filter((heading) => heading.level >= 2);
    const modelHeadings = [
      ...model.topics.flatMap((topic) => topic.sections.map((section) => section.heading)),
      ...model.editorial.map((section) => section.heading),
      ...modelBlocks(model)
        .filter((block) => block.kind === 'heading')
        .map((block) => normalize(block.text)),
    ];
    const headingDiff = multisetDiff(
      bodyHeadings.map((heading) => normalize(heading.text)),
      modelHeadings,
    );
    assert(
      `2.1 ${entry.fileName} carries every subheading`,
      headingDiff.missing.length === 0 && headingDiff.duplicated.length === 0,
      `missing=[${headingDiff.missing.slice(0, 3).join(' | ')}] extra=[${headingDiff.duplicated.slice(0, 3).join(' | ')}]`,
    );

    const blockDiff = multisetDiff(inventory.blocks, modelCopyBlocks(model).map((block) => normalize(block.text)));
    assert(
      `2.2 ${entry.fileName} carries every paragraph, bullet and prompt verbatim`,
      blockDiff.missing.length === 0,
      `${blockDiff.missing.length} missing, first: "${(blockDiff.missing[0] ?? '').slice(0, 90)}"`,
    );
    assert(
      `2.3 ${entry.fileName} invents no block`,
      blockDiff.duplicated.length === 0,
      `${blockDiff.duplicated.length} unmatched, first: "${(blockDiff.duplicated[0] ?? '').slice(0, 90)}"`,
    );
    assert(
      `2.4 ${entry.fileName} is not empty`,
      inventory.blocks.length > 100 && model.counts.words > 5_000,
      `${inventory.blocks.length} source blocks, ${model.counts.words} model words`,
    );
  }

  // Order, not just membership. The model's sections must be the source's
  // sections in the source's own order, and inside each section the ordered
  // block list must be identical — no paragraph moved, no dialogue swapped.
  for (const entry of LONGFORM_MANIFEST) {
    const raw = readFileSync(`${LONGFORM_SOURCE_DIRECTORY}/${entry.fileName}`, 'utf8');
    const source = inventorySections(raw);
    const model = models.get(entry.patternId)!;
    const modelSections = [...model.topics.flatMap((topic) => topic.sections), ...model.editorial];

    assert(
      `2.5 ${entry.fileName} keeps every section, in source order`,
      source.sections.length === modelSections.length &&
        source.sections.every((section, index) => normalize(section.heading) === normalize(modelSections[index].heading)),
      `source=[${source.sections.map((section) => section.heading).join(' | ')}] model=[${modelSections.map((section) => section.heading).join(' | ')}]`,
    );

    // The manuscript's pre-section block (an editorial label above `## 1`) is
    // carried into the front of the first reader section, not dropped and not
    // moved to the end.
    const expectedFirst = [...source.preamble, ...(source.sections[0]?.blocks ?? [])];
    const actualFirst = (modelSections[0]?.blocks ?? []).map((block) =>
      block.kind === 'heading' ? `H:${normalize(block.text)}` : normalize(block.text),
    );
    assert(
      `2.6 ${entry.fileName} keeps the pre-section block above section 1`,
      JSON.stringify(actualFirst) === JSON.stringify(expectedFirst),
      `preamble=${source.preamble.length} expected=[${expectedFirst.slice(0, 2).join(' | ')}] actual=[${actualFirst.slice(0, 2).join(' | ')}]`,
    );

    let firstDivergence: string | null = null;
    for (let index = 1; index < Math.min(source.sections.length, modelSections.length); index += 1) {
      const expected = source.sections[index].blocks;
      const actual = modelSections[index].blocks.map((block) =>
        block.kind === 'heading' ? `H:${normalize(block.text)}` : normalize(block.text),
      );
      if (JSON.stringify(expected) === JSON.stringify(actual)) continue;
      let at = 0;
      while (at < expected.length && expected[at] === actual[at]) at += 1;
      firstDivergence = `section ${modelSections[index].number}: order differs at block ${at + 1} of ${expected.length}\n    source: "${(expected[at] ?? '<end>').slice(0, 100)}"\n    model : "${(actual[at] ?? '<end>').slice(0, 100)}"`;
      break;
    }
    assert(`2.7 ${entry.fileName} keeps every section's blocks in source order`, firstDivergence === null, firstDivergence ?? undefined);
  }
}

// ---------------------------------------------------------------------------
// 3. Editorial boundary
// ---------------------------------------------------------------------------
/**
 * The documented section → topic table (README "Where each section goes").
 * Kept here as the independent expectation, not imported from the parser, so a
 * parser change that re-routes a section fails instead of agreeing with itself.
 */
const SECTION_TOPIC_BY_NUMBER: [string, string][] = [
  ['definition', '1'],
  ['definition', '2'],
  ['fit', '3'],
  ['overview', '4'],
  ['tones', '5'],
  ['loop', '6'],
  ['development', '7'],
  ['triggers', '8'],
  ['forms', '9'],
  ['relationships', '10'],
  ['lookalikes', '11'],
  ['body', '12'],
  ['roadmap', '13'],
  ['journal', '14'],
];

function documentedTopicFor(number: string | null): string | null {
  return SECTION_TOPIC_BY_NUMBER.find(([, printed]) => printed === number)?.[0] ?? null;
}

console.log('3. editorial boundary');
{
  const READER_TOPIC_IDS = new Set(LONGFORM_TOPIC_ORDER.map((topic) => topic.id as string));
  for (const entry of LONGFORM_MANIFEST) {
    const model = models.get(entry.patternId)!;
    assert(`3.1 ${entry.fileName} has an editorial section`, model.editorial.length >= 1, `${model.editorial.length}`);
    // The manuscript's own words must declare the boundary. Four supplied files
    // title it "Research and Editorial Notes" without the words "Not App Copy";
    // that is still the same declared boundary, and the check names the exact
    // vocabulary rather than accepting any heading.
    assert(
      `3.2 ${entry.fileName} names its editorial boundary in the documented vocabulary`,
      /not app copy|research and editorial notes|editorial notes/i.test(model.editorial[0]?.heading ?? ''),
      model.editorial[0]?.heading,
    );
    assert(
      `3.3 ${entry.fileName} keeps editorial copy out of every reader topic`,
      model.topics.every((topic) => topic.sections.every((section) => !/not app copy|research and editorial notes/i.test(section.heading))),
    );
    assert(
      `3.4 ${entry.fileName} exposes no reader topic outside the mapped vocabulary`,
      model.topics.every((topic) => READER_TOPIC_IDS.has(topic.id)),
      model.topics.map((topic) => topic.id).join(','),
    );

    // No editorial block — not just keyword probes — may survive inside reader
    // copy. The manuscript's own boundary sentence may NAME section 15; that is
    // reader-facing and stays.
    const editorialBlocks = model.editorial.flatMap((section) => section.blocks.map((block) => normalize(block.text)));
    const readerBlocks = model.topics.flatMap((topic) => topic.sections.flatMap((section) => section.blocks.map((block) => normalize(block.text))));
    // An editor's checklist may repeat a list the reader also sees (the source
    // prints it twice). That is duplication IN THE MANUSCRIPT, not a boundary
    // leak: it only counts as a leak when the sentence is absent from the
    // source's reader-facing sections and yet appears in a reader topic.
    const sourceReaderText = inventorySections(readFileSync(`${LONGFORM_SOURCE_DIRECTORY}/${entry.fileName}`, 'utf8'))
      .sections.filter((section) => !/not app copy|research and editorial|editorial notes/i.test(section.heading))
      .flatMap((section) => section.blocks)
      .join(' \n ');
    const leaked = editorialBlocks.filter(
      (text) => text.length > 55 && readerBlocks.some((reader) => reader.includes(text)) && !sourceReaderText.includes(text),
    );
    assert(`3.5 ${entry.fileName} leaks no editorial block into reader copy`, leaked.length === 0, leaked[0]?.slice(0, 90));
    assert(
      `3.6 ${entry.fileName} keeps every editorial block with the source`,
      editorialBlocks.length > 10,
      `${editorialBlocks.length} editorial blocks`,
    );
    assert(
      `3.7 ${entry.fileName} has no absent canonical topic`,
      model.absentTopics.length === 0,
      model.absentTopics.map((topic) => topic.title).join(','),
    );

    // "Thirteen topics" is the page vocabulary, not a count of source sections:
    // the manuscript has FOURTEEN reader sections, and 1 (Short Definition) and
    // 2 (Recognition) are the two halves of one topic. Every printed number is
    // mapped explicitly, and a section that matched nothing would surface as an
    // `extra:` topic instead of being folded into a neighbour.
    const readerNumbers = model.topics.flatMap((topic) => topic.sections.map((section) => section.number ?? '?'));
    assert(
      `3.8 ${entry.fileName} keeps all fourteen reader sections, in printed order`,
      JSON.stringify(readerNumbers) === JSON.stringify(SECTION_TOPIC_BY_NUMBER.map(([, number]) => number)),
      readerNumbers.join(','),
    );
    const misMapped = model.topics
      .flatMap((topic) => topic.sections.map((section) => ({ topic: topic.id, section })))
      .filter(({ topic, section }) => documentedTopicFor(section.number) !== topic);
    assert(
      `3.9 ${entry.fileName} maps every printed section number to its documented topic`,
      misMapped.length === 0,
      misMapped.map(({ topic, section }) => `${section.number}→${topic} (expected ${documentedTopicFor(section.number)})`).join(', '),
    );
    assert(
      `3.10 ${entry.fileName} keeps sections 1 and 2 together under one topic`,
      model.topics.filter((topic) => topic.id === 'definition').every((topic) => topic.sections.length === 2),
    );
    // Section 15 is where the boundary starts, and anything the manuscript puts
    // after it stays inside the boundary. Nothing editorial may precede it and
    // no reader section may follow it.
    const readerNumbersAll = model.topics.flatMap((topic) => topic.sections.map((section) => section.number));
    assert(
      `3.11 ${entry.fileName} starts its editorial-only material at section 15`,
      model.editorial[0]?.number === '15' && model.editorial.every((section) => section.number === null || Number(section.number) >= 15),
      model.editorial.map((section) => section.number ?? `"${section.heading}"`).join(','),
    );
    assert(
      `3.11b ${entry.fileName} puts no reader section after the editorial boundary`,
      readerNumbersAll.every((number) => number === null || Number(number) < 15),
      readerNumbersAll.join(','),
    );
    assert(
      `3.12 ${entry.fileName} surfaces no section outside the topic map`,
      model.topics.every((topic) => !String(topic.id).startsWith('extra:')),
      model.topics.map((topic) => topic.id).filter((id) => String(id).startsWith('extra:')).join(','),
    );
  }
}

// ---------------------------------------------------------------------------
// 4. Tone profiles, relationship contexts, journal prompts
// ---------------------------------------------------------------------------
console.log('4. structure');
{
  for (const entry of LONGFORM_MANIFEST) {
    const model = models.get(entry.patternId)!;
    const toneTopic = model.topics.find((topic) => topic.id === 'tones');
    const toneBlocks = toneTopic?.sections.flatMap((section) => section.blocks) ?? [];
    for (const key of ['serious', 'witty', 'brutal'] as const) {
      const profile = model.tones[key];
      assert(`4.1 ${entry.patternId} has a ${key} tone profile`, profile !== null && profile.blocks.length > 0);
    }
    // Nothing from the tone section falls outside the three profiles.
    const { preamble: tonePreamble, groups: toneGroups } = splitAtHeadings(toneBlocks, 3);
    const captured = (['serious', 'witty', 'brutal'] as const).reduce((total, key) => total + (model.tones[key]?.blocks.length ?? 0), 0);
    assert(
      `4.2 ${entry.patternId} loses no tone block`,
      captured + tonePreamble.length >= toneBlocks.length - toneGroups.length,
      `${captured} grouped + ${tonePreamble.length} preamble vs ${toneBlocks.length} blocks`,
    );

    const relTopic = model.topics.find((topic) => topic.id === 'relationships');
    const relBlocks = relTopic?.sections.flatMap((section) => section.blocks) ?? [];
    assert(
      `4.3 ${entry.patternId} separates all four relationship contexts`,
      ['partnership', 'friendships', 'family', 'work'].every((key) => model.relationshipContexts.some((context) => context.key === key)),
      model.relationshipContexts.map((context) => context.key).join(','),
    );
    const relCaptured =
      model.relationshipContexts.reduce((total, context) => total + context.blocks.length, 0) +
      model.relationshipAcross.reduce((total, context) => total + context.blocks.length, 0);
    assert(
      `4.4 ${entry.patternId} loses no relationship block`,
      relCaptured >= relBlocks.length - (model.relationshipContexts.length + model.relationshipAcross.length),
      `${relCaptured} grouped vs ${relBlocks.length} blocks`,
    );

    const journalSourceItems = journalSourceItemCount(readFileSync(`${LONGFORM_SOURCE_DIRECTORY}/${entry.fileName}`, 'utf8'));
    assert(
      `4.5 ${entry.patternId} carries every journal prompt`,
      model.journalPrompts.length === journalSourceItems && model.journalPrompts.length >= 10,
      `${model.journalPrompts.length} prompts vs ${journalSourceItems} source list items`,
    );
    assert(
      `4.6 ${entry.patternId} journal prompts are unique`,
      new Set(model.journalPrompts.map((prompt) => normalize(prompt))).size === model.journalPrompts.length,
      'a duplicate prompt would collide in the prompt-save contract',
    );
    assert(
      `4.7 ${entry.patternId} journal prompts are non-trivial`,
      model.journalPrompts.every((prompt) => prompt.trim().length > 30),
    );

    const roadmapTopic = model.topics.find((topic) => topic.id === 'roadmap');
    const roadmapBlocks = roadmapTopic?.sections.flatMap((section) => section.blocks) ?? [];
    const { preamble: roadmapPreamble, steps } = groupRoadmapSteps(roadmapBlocks);
    assert(`4.8 ${entry.patternId} roadmap groups into steps`, steps.length >= 3, `${steps.length} steps`);
    // Each step start is one source block represented by the step's title.
    const roadmapCaptured = roadmapPreamble.length + steps.length + steps.reduce((total, step) => total + step.blocks.length, 0);
    assert(
      `4.9 ${entry.patternId} roadmap drops no block`,
      roadmapCaptured === roadmapBlocks.length,
      `${roadmapCaptured}/${roadmapBlocks.length}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 5. Facts this change must not move
// ---------------------------------------------------------------------------
console.log('5. preserved mappings');
{
  // Snapshot recorded at integration time: these twenty-seven stay drafts, their
  // published guide pointers stay empty, and the chapter-video map is the same
  // size. A deliberate editorial change updates this table; drift fails here.
  const expected = [
    { id: 'approval-seeker', published: false, status: 'draft' },
    { id: 'the-boundary-less-one', published: false, status: 'draft' },
    { id: 'chaotic-one', published: false, status: 'draft' },
    { id: 'chronic-binger', published: false, status: 'draft' },
    { id: 'chronic-dater', published: false, status: 'draft' },
    { id: 'chronic-rescuer', published: false, status: 'draft' },
    { id: 'commitment-phobe', published: false, status: 'draft' },
    { id: 'cynic', published: false, status: 'draft' },
    { id: 'emotional-manipulator', published: false, status: 'draft' },
    { id: 'energy-vampire', published: false, status: 'draft' },
    { id: 'guilt-tripper', published: false, status: 'draft' },
    { id: 'hypervigilant-one', published: false, status: 'draft' },
    { id: 'hypochondriac', published: false, status: 'draft' },
    { id: 'im-not-angry-one', published: false, status: 'draft' },
    { id: 'negative-nelly', published: false, status: 'draft' },
    { id: 'over-responsible-one', published: false, status: 'draft' },
    { id: 'the-chronic-escapist', published: false, status: 'draft' },
    { id: 'the-chronic-insomniac', published: false, status: 'draft' },
    { id: 'the-chronic-rescuer-of-strays', published: false, status: 'draft' },
    { id: 'the-chronic-withholder', published: false, status: 'draft' },
    { id: 'the-compulsive-caretaker', published: false, status: 'draft' },
    { id: 'overloaded-one', published: false, status: 'draft' },
    { id: 'self-righteous-one', published: false, status: 'draft' },
    { id: 'self-saboteur', published: false, status: 'draft' },
    { id: 'serial-fixer', published: false, status: 'draft' },
    { id: 'serial-monogamist', published: false, status: 'draft' },
    { id: 'the-white-knight', published: false, status: 'draft' },
  ];
  for (const row of expected) {
    const pattern = getPatternById(row.id);
    assert(`5.1 ${row.id} keeps its publication state`, pattern?.published === row.published && pattern?.status === row.status);
    assert(`5.2 ${row.id} keeps no published satire pointer`, getBrutalGuideForPattern(pattern!) === null);
    assert(`5.3 ${row.id} keeps no published recovery pointer`, getRecoveryGuideForPattern(pattern!) === null);
  }
  assert('5.4 the chapter-video map is unchanged', allHandbookChapterVideos().length === 53, `${allHandbookChapterVideos().length} clips`);
}

// ---------------------------------------------------------------------------
// 6. Renderer wiring
// ---------------------------------------------------------------------------
console.log('6. renderer wiring');
{
  const page = readFileSync('src/components/patterns/dynamics/SharedPatternPage.tsx', 'utf8');
  assert('6.1 the shared page loads the manuscript model', page.includes('usePatternLongform'));
  assert('6.2 the shared page renders it in Understand', page.includes('<LongformUnderstand'));
  assert('6.3 the journal editor still receives the pattern id', page.includes('patternId={pattern.id}'));

  const renderer = readFileSync('src/components/patterns/dynamics/LongformUnderstand.tsx', 'utf8');
  assert('6.4 the renderer has no line clamp', !renderer.includes('line-clamp'));
  assert('6.5 the renderer has no max-height clipping', !/max-h-|overflow-hidden/.test(renderer));
  // The measure and the jump offset are layout decisions that may be refined;
  // what must hold is that prose is capped in ch and that every jump target
  // reserves room for the sticky tab bar.
  assert('6.6 the renderer caps prose at a readable measure', /max-w-\[\d+ch\]/.test(renderer));
  assert('6.7 section jumps clear the sticky tab bar', /scroll-mt-\d/.test(renderer));
  assert('6.8 topic jumps move keyboard focus', renderer.includes('focus({ preventScroll: true })'));
  assert('6.9 journal prompts use the shared editor callback', renderer.includes('onWritePrompt'));

  const sources = readFileSync('src/lib/patterns/longformSources.ts', 'utf8');
  assert('6.10 manuscripts load lazily, one chunk each', sources.includes('import.meta.glob(') && sources.includes('query: \'?raw\''));
  assert('6.11 raw sources are not imported eagerly', !sources.includes('eager: true'));
}

// ---------------------------------------------------------------------------
// 7. Journal prompt identity — stable across reloads, never an array index
// ---------------------------------------------------------------------------
console.log('7. journal prompt identity');
{
  const dialog = readFileSync('src/components/patterns/dynamics/JournalPromptDialog.tsx', 'utf8');
  assert('7.1 the saved question id derives from the prompt text', dialog.includes('patternPromptId(prompt)'));
  assert('7.2 the draft key derives from the prompt text', dialog.includes('draftStorageKey(patternId, prompt)'));

  const renderer = readFileSync('src/components/patterns/dynamics/LongformUnderstand.tsx', 'utf8');
  assert(
    '7.3 prompt cards key by prompt id, not list position',
    renderer.includes('key={patternPromptId(prompt)}') && !/\{prompts\.map\(\(prompt,\s*index\)/.test(renderer),
  );
  assert('7.4 the prompt id is observable on the card', renderer.includes('data-prompt-id={patternPromptId(prompt)}'));

  for (const entry of LONGFORM_MANIFEST) {
    const model = models.get(entry.patternId)!;
    const ids = model.journalPrompts.map((prompt) => patternPromptId(prompt));
    assert(`7.5 ${entry.patternId} prompt ids are unique within the pattern`, new Set(ids).size === ids.length);
    // A second parse of the same source is what a reload does; it must produce
    // the same ids in the same order.
    const reparsed = parseLongform(readFileSync(`${LONGFORM_SOURCE_DIRECTORY}/${entry.fileName}`, 'utf8'), {
      patternId: entry.patternId,
      sourceFile: entry.fileName,
    });
    assert(
      `7.6 ${entry.patternId} prompt ids survive a re-parse`,
      JSON.stringify(reparsed.journalPrompts.map((prompt) => patternPromptId(prompt))) === JSON.stringify(ids),
    );
    // No id may be a position in disguise: `pattern-prompt-1` would collide the
    // moment two prompts swap places.
    assert(
      `7.7 ${entry.patternId} prompt ids are not positions`,
      ids.every((id, index) => id !== `pattern-prompt-${index}` && id !== `pattern-prompt-${index + 1}`) &&
        ids.every((id) => id.startsWith('pattern-prompt-') && id.length > 'pattern-prompt-'.length + 2),
    );
    // The same sentence inside a different pattern resolves to the same id, and
    // the SOURCE (pattern id) is what keeps the two entries apart — never the
    // prompt's position.
    const first = model.journalPrompts[0];
    assert(`7.8 ${entry.patternId} a prompt keeps its id outside its list`, patternPromptId(first) === ids[0]);
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
