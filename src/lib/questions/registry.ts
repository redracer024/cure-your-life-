// Reflection question registry — the production-facing runtime set
// (BodySignal Connected Exploration, Parts VII, VIII, XLVII).
//
// LEAK GATE: this module statically holds ONLY approved/published questions.
// Draft/needs-review questions never live here — source/draft wording is held
// in content-import/reflection-questions/editorial-review-manifest.json
// (Part XLIX), which is content-import data never imported by the browser
// graph. If a future DEV preview of draft questions is needed, add a
// DEV-guarded dynamic-import module following the draftSources.ts idiom
// (static `import.meta.env.DEV` branch so Rollup tree-shakes the draft text
// out of production builds) — never inline drafts here.
//
// Statuses below were chosen deliberately:
//  - `pp-softened-preference` migrates wording that ALREADY ships in the
//    runtime Journal tab (people-pleaser journalPrompts), so it is published
//    with source-supported provenance (file + sha256 + locator).
//  - `pp-hidden-preference` and `quick-body-check` are framework-authored
//    (Connected Exploration brief Parts XXXIII / VI) — bodysignal-framework
//    provenance, no external source file.

import type { ReflectionQuestionDefinition } from './types';

export * from './types';

/** sha256 of the RAW stored value (with display quotes) in people-pleaser.ts. */
const PP_SOFTENED_RAW_PROMPT_HASH =
  '0d5314b0fb55baa5ae13951af82594098a4c6cb0089e83078977b137e33f22da';

export const QUICK_BODY_CHECK_OPTIONS = [
  { id: 'jaw-face', label: 'jaw / face' },
  { id: 'chest', label: 'chest' },
  { id: 'breathing', label: 'breathing' },
  { id: 'stomach-gut', label: 'stomach / gut' },
  { id: 'heart-pulse', label: 'heart / pulse' },
  { id: 'shoulders-neck', label: 'shoulders / neck' },
  { id: 'headache', label: 'headache' },
  { id: 'numb-shut-down', label: 'numb / shut down' },
  { id: 'restless-keyed-up', label: 'restless / keyed up' },
  { id: 'tired-heavy', label: 'tired / heavy' },
  { id: 'other', label: 'other' },
  { id: 'didnt-notice', label: "didn't notice" },
] as const;

const REGISTRY: readonly ReflectionQuestionDefinition[] = [
  {
    id: 'pp-softened-preference',
    version: 'v1',
    prompt: "What preference did I soften, and what was I afraid would happen if I didn't?",
    sourceType: 'pattern',
    sourceId: 'people-pleaser',
    sectionId: 'journal-prompts',
    responseType: 'long-text',
    placement: 'field-notes',
    journalBehavior: 'offer-save',
    status: 'published',
    provenance: {
      level: 'source-supported',
      sourceFile: 'src/data/patterns/strategies/people-pleaser.ts',
      sourceHash: PP_SOFTENED_RAW_PROMPT_HASH,
      section: 'journalPrompts[3]',
    },
  },
  {
    id: 'pp-hidden-preference',
    version: 'v1',
    prompt:
      "When somebody asks what you want, do you sometimes say 'whatever' even when you actually have a preference?",
    sourceType: 'pattern',
    sourceId: 'people-pleaser',
    sectionId: 'after-intro',
    responseType: 'frequency',
    placement: 'after-intro',
    journalBehavior: 'save-on-answer',
    status: 'published',
    provenance: {
      level: 'bodysignal-framework',
      section: 'Connected Exploration brief, Part XXXIII example question',
    },
  },
  {
    id: 'quick-body-check',
    version: 'v1',
    prompt: 'What did you notice in your body, if anything?',
    sourceType: 'shared',
    sourceId: 'quick-body-check',
    responseType: 'body-check',
    options: QUICK_BODY_CHECK_OPTIONS.map((o) => ({ id: o.id, label: o.label })),
    journalBehavior: 'save-on-answer',
    status: 'published',
    provenance: {
      level: 'bodysignal-framework',
      section: 'Connected Exploration brief, Part VI QuickBodyCheck',
    },
  },
];

export function listReflectionQuestions(
  options: { includeUnpublished?: boolean } = {},
): readonly ReflectionQuestionDefinition[] {
  if (options.includeUnpublished) return REGISTRY;
  return REGISTRY.filter((q) => q.status === 'published' || q.status === 'approved');
}

export function getReflectionQuestion(id: string): ReflectionQuestionDefinition | null {
  return listReflectionQuestions().find((q) => q.id === id) ?? null;
}

/** All questions attached to a content source (for page placement). */
export function getQuestionsForSource(
  sourceType: ReflectionQuestionDefinition['sourceType'],
  sourceId: string,
): readonly ReflectionQuestionDefinition[] {
  return listReflectionQuestions().filter((q) => q.sourceType === sourceType && q.sourceId === sourceId);
}

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VERSION_RE = /^v\d+(?:\.\d+)*$/;
const HEX64_RE = /^[0-9a-f]{64}$/;
const CHOICE_TYPES = new Set(['chips', 'single-choice', 'multi-choice', 'body-check']);

/**
 * Structural integrity issues (Part LI). Source-content resolution (ids that
 * must exist in pattern/symptom registries) is checked by the integrity test,
 * which has access to those registries.
 */
export function findQuestionIntegrityIssues(
  questions: readonly ReflectionQuestionDefinition[] = listReflectionQuestions({ includeUnpublished: true }),
): string[] {
  const issues: string[] = [];
  const seenIds = new Set<string>();
  for (const q of questions) {
    const where = q.id || '<missing id>';
    if (!q.id || !ID_RE.test(q.id)) issues.push(`${where}: id must be kebab-case`);
    if (seenIds.has(q.id)) issues.push(`${where}: duplicate id`);
    seenIds.add(q.id);
    if (!q.version || !VERSION_RE.test(q.version)) issues.push(`${where}: version must look like "v1"`);
    if (!q.prompt || q.prompt.trim().length < 10) issues.push(`${where}: prompt too short`);
    if (q.prompt !== q.prompt.trim()) issues.push(`${where}: prompt has surrounding whitespace`);
    if (!q.sourceId) issues.push(`${where}: sourceId required`);
    if (CHOICE_TYPES.has(q.responseType) && (!q.options || q.options.length < 2)) {
      issues.push(`${where}: response type "${q.responseType}" requires at least 2 options`);
    }
    if (q.options) {
      const optIds = new Set<string>();
      for (const opt of q.options) {
        if (!opt.id || !opt.label) issues.push(`${where}: option missing id/label`);
        if (optIds.has(opt.id)) issues.push(`${where}: duplicate option id "${opt.id}"`);
        optIds.add(opt.id);
      }
    }
    if (!CHOICE_TYPES.has(q.responseType) && q.options) {
      issues.push(`${where}: options are not allowed on response type "${q.responseType}"`);
    }
    if (q.provenance.level === 'source-supported') {
      if (!q.provenance.sourceFile) issues.push(`${where}: source-supported provenance needs sourceFile`);
      if (!q.provenance.sourceHash || !HEX64_RE.test(q.provenance.sourceHash)) {
        issues.push(`${where}: source-supported provenance needs a sha256 hex sourceHash`);
      }
      if (!q.provenance.section) issues.push(`${where}: source-supported provenance needs a section locator`);
    }
    if (q.status === 'published' && q.provenance.level === 'editorial' && !q.provenance.section) {
      issues.push(`${where}: published editorial questions need a section note`);
    }
  }
  return issues;
}
