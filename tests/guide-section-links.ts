/**
 * Guide section-link audit tests (Part III §17–§19, Part XI §75–§76).
 *
 * Rules pinned here:
 *   - the audit runs over every imported Satirical + Recovery pair
 *   - structural damage fails the run: invalid refs, duplicate mappings,
 *     malformed link files, orphan links
 *   - COVERAGE is never a gate: incomplete editorial mappings report fine
 *   - the generated reports exist and are machine + human readable
 *   - the seed pair (Chronic Interrupter) keeps its reviewed/suggested split
 *
 * Node-side only (tsx).
 */
import * as fs from 'node:fs';

import { runGuideLinkAudit } from '../scripts/audit-guide-section-links';

let failures = 0;
let checks = 0;
function assert(condition: unknown, message: string) {
  checks += 1;
  if (condition) return;
  failures += 1;
  console.error(`  FAIL — ${message}`);
}

console.log('1. audit runs clean over the imported pairs');
const audit = runGuideLinkAudit();
assert(audit.malformedLinkFiles.length === 0, `no malformed link files (${audit.malformedLinkFiles.join('; ')})`);
for (const report of audit.patterns) {
  assert(report.invalidRefs.length === 0, `${report.patternId}: no invalid section references (${report.invalidRefs.join('; ')})`);
  assert(report.duplicateMappings.length === 0, `${report.patternId}: no duplicate mappings`);
  assert(report.orphanLinks.length === 0, `${report.patternId}: no orphan links (${report.orphanLinks.join('; ')})`);
}
assert(audit.totals.invalidRefs === 0, 'total invalid refs is zero');
assert(audit.totals.duplicateMappings === 0, 'total duplicate mappings is zero');
assert(audit.totals.orphanLinks === 0, 'total orphan links is zero');

console.log('2. coverage is reported, not gated (§19, §76)');
assert(audit.pairedPatternCount >= 1, 'at least one paired pattern has a link file');
assert(audit.totals.unmappedBrutalSections > 0, 'incomplete coverage exists and still exits cleanly (unmapped brutal sections reported)');
assert(audit.totals.reviewedMappings >= 1, 'reviewed mappings are counted');
assert(audit.unpairedBrutalGuideIds.length === 0 && audit.unpairedRecoveryGuideIds.length === 0, 'every imported guide currently has a partner pattern');

console.log('3. the Chronic Interrupter seed pair is complete and honest');
const seed = audit.patterns.find((report) => report.patternId === 'the-chronic-interrupter');
assert(Boolean(seed), 'seed pattern present in the report');
assert(seed?.brutalSectionCount === 10, `brutal sections = 10 (got ${seed?.brutalSectionCount})`);
assert(seed?.recoverySectionCount === 13, `recovery sections = 13 (got ${seed?.recoverySectionCount})`);
assert(seed?.reviewedMappings === 7, `7 reviewed mappings (got ${seed?.reviewedMappings})`);
assert(seed?.suggestedMappings === 1, `1 suggested mapping (got ${seed?.suggestedMappings})`);
assert(seed?.unmappedBrutalSectionIds.length === 2, `2 unmapped brutal sections (got ${seed?.unmappedBrutalSectionIds.length})`);
assert(seed?.unmappedRecoverySectionIds.length === 3, `3 unmapped recovery sections (got ${seed?.unmappedRecoverySectionIds.length})`);
assert(
  seed?.unmappedBrutalSectionIds.includes('chatter-speaks') === true,
  'the brutal coda is honestly reported as unmapped',
);

console.log('4. generated reports exist and carry the editorial workflow');
assert(fs.existsSync('docs/guide-section-link-status.md'), 'docs/guide-section-link-status.md is written');
assert(fs.existsSync('content-import/guide-section-links/status.json'), 'content-import/guide-section-links/status.json is written');
const markdown = fs.readFileSync('docs/guide-section-link-status.md', 'utf8');
assert(markdown.startsWith('# Guide Section Link Status'), 'markdown report has its title');
assert(markdown.includes('`reviewed`') && markdown.includes('`suggested`') && markdown.includes('`unmapped`'), 'status meanings are documented');
assert(markdown.includes('"patternId": "the-chronic-interrupter"'), 'the editorial JSON format example is included');
assert(markdown.includes('npm run audit:guide-links'), 'the regeneration command is documented');
assert(markdown.includes('The toggle works with zero mappings'), 'incomplete coverage is explicitly not a gate');
const json = JSON.parse(fs.readFileSync('content-import/guide-section-links/status.json', 'utf8')) as {
  generatedAt: string;
  totals: Record<string, number>;
  patterns: { patternId: string }[];
};
assert(typeof json.generatedAt === 'string' && !Number.isNaN(Date.parse(json.generatedAt)), 'status.json carries a parseable timestamp');
assert(typeof json.totals.reviewedMappings === 'number', 'status.json carries totals');
assert(json.patterns.some((entry) => entry.patternId === 'the-chronic-interrupter'), 'status.json carries per-pattern rows');

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL GUIDE SECTION-LINK AUDIT TESTS PASSED');
process.exit(0);
