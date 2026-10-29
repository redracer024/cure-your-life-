// Reflection question integrity — BodySignal Connected Exploration (Part LI).
//
// Run: npx tsx tests/reflection-question-registry.ts
//
// Pins Parts VII / XLVII / XLVIII:
//  - structural integrity (ids, versions, options, provenance shape)
//  - source-supported wording is verbatim (recomputed sha256 of the raw
//    stored source value) — no silent paraphrase
//  - source ids resolve against the real pattern registry
//  - the production accessor never exposes draft/needs-review questions

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
  findQuestionIntegrityIssues,
  getReflectionQuestion,
  getQuestionsForSource,
  listReflectionQuestions,
} from '../src/lib/questions/registry';
import type { ReflectionQuestionDefinition, QuestionSourceType } from '../src/lib/questions/types';
import { QUESTION_SOURCE_TYPES, QUESTION_RESPONSE_TYPES, QUESTION_STATUSES } from '../src/lib/questions/types';
import { PATTERNS_DATA } from '../src/data/patterns';
import { stripOuterDisplayQuotes } from '../src/lib/patternText';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else { failures++; console.error('  FAIL -', message); }
}

console.log('--- Reflection Question Registry ---\n');

const all = listReflectionQuestions({ includeUnpublished: true });
const publicList = listReflectionQuestions();

// 1. Structural integrity
assert(findQuestionIntegrityIssues().length === 0, `structural integrity issues: ${JSON.stringify(findQuestionIntegrityIssues())}`);

// 2. Uniqueness + versions
const ids = all.map((q) => q.id);
assert(new Set(ids).size === ids.length, 'question ids are unique');
assert(all.every((q) => /^v\d+$/.test(q.version)), 'every question carries a version');

// 3. Production accessor excludes non-approved statuses
assert(
  publicList.every((q) => q.status === 'published' || q.status === 'approved'),
  'production accessor returns only published/approved questions (draft leak gate)',
);
assert(
  all.every((q) => (QUESTION_STATUSES as readonly string[]).includes(q.status)),
  'statuses use the shared editorial lifecycle vocabulary',
);

// 4. Enum vocabulary sanity
assert(
  all.every((q) => (QUESTION_SOURCE_TYPES as readonly string[]).includes(q.sourceType)),
  'sourceType uses the shared vocabulary',
);
assert(
  all.every((q) => (QUESTION_RESPONSE_TYPES as readonly string[]).includes(q.responseType)),
  'responseType uses the journal response vocabulary',
);

// 5. Source-supported provenance: file exists, wording verbatim (recomputed hash)
for (const q of all.filter((x) => x.provenance.level === 'source-supported')) {
  assert(!!q.provenance.sourceFile && existsSync(q.provenance.sourceFile), `${q.id}: source file exists (${q.provenance.sourceFile})`);
  if (q.sourceType !== 'pattern') continue;
  const pattern = PATTERNS_DATA.find((p) => p.id === q.sourceId);
  assert(!!pattern, `${q.id}: source pattern "${q.sourceId}" exists in PATTERNS_DATA`);
  if (!pattern) continue;
  const raw = pattern.journalPrompts.find((p) => stripOuterDisplayQuotes(p) === q.prompt);
  assert(!!raw, `${q.id}: prompt found verbatim in source (after display-quote stripping)`);
  if (!raw) continue;
  const hash = createHash('sha256').update(raw, 'utf8').digest('hex');
  assert(hash === q.provenance.sourceHash, `${q.id}: sha256 of raw source value matches provenance.sourceHash`);
}

// 6. Non-source-supported provenance never claims a source hash
for (const q of all.filter((x) => x.provenance.level !== 'source-supported')) {
  assert(!q.provenance.sourceFile && !q.provenance.sourceHash, `${q.id}: framework/editorial provenance carries no source file/hash`);
}

// 7. Content sources resolve to real registries (shared is self-resolving)
for (const q of all) {
  const st: QuestionSourceType = q.sourceType;
  if (st === 'shared') {
    assert(q.sourceId === q.id, `${q.id}: shared question sourceId resolves to itself`);
    continue;
  }
  if (st === 'pattern') {
    const exists = PATTERNS_DATA.some((p) => p.id === q.sourceId);
    assert(exists, `${q.id}: pattern sourceId "${q.sourceId}" resolves in PATTERNS_DATA`);
  }
}

// 8. Lookup helpers
assert(getReflectionQuestion('quick-body-check') !== null, 'getReflectionQuestion resolves a known id');
assert(getReflectionQuestion('does-not-exist') === null, 'getReflectionQuestion returns null for unknown id');
assert(
  getQuestionsForSource('pattern', 'people-pleaser').length >= 2,
  'getQuestionsForSource returns the people-pleaser questions',
);

// 9. Body-check option set (Part VI contract)
const bodyCheck = getReflectionQuestion('quick-body-check');
assert(!!bodyCheck && bodyCheck.options!.length >= 12, 'quick-body-check exposes the full chip set');
assert(!!bodyCheck && bodyCheck.options!.some((o) => o.id === 'didnt-notice'), "quick-body-check includes \"didn't notice\"");
assert(!!bodyCheck && bodyCheck.journalBehavior === 'save-on-answer', 'quick-body-check saves on answer');

if (failures > 0) {
  console.error(`\n${failures} failure(s)`);
  process.exit(1);
}
console.log('\nAll reflection question integrity checks passed.');
