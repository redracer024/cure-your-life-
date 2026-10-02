import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ATTACHMENT_ASSESSMENT_DEFINITION } from '../src/data/attachment/assessment';
import { checkAttachmentItemIntegrity, computeAttachmentItemIntegrity, serializeAttachmentItemIntegrity, type AttachmentItemIntegritySnapshot } from '../src/lib/attachment/assessmentItemIntegrity';
import type { AttachmentAssessmentDefinition } from '../src/types/attachment';

const path = join(process.cwd(), 'tests/fixtures/attachment-assessment-items.integrity.json');
const confirmation = process.env.ATTACHMENT_ITEM_INTEGRITY_UPDATE === 'reviewed-assessment-copy-approved';
const live = computeAttachmentItemIntegrity(ATTACHMENT_ASSESSMENT_DEFINITION);
if (confirmation) {
  const previous = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) as AttachmentItemIntegritySnapshot : null;
  writeFileSync(path, serializeAttachmentItemIntegrity(live), 'utf8');
  console.log(`Approved assessment-item fingerprint written (${live.itemCount} items, ${live.assessmentVersion}).`);
  if (previous) {
    const before = new Map(previous.items.map((entry) => [entry.id, entry.fingerprint]));
    for (const item of live.items) if (!before.has(item.id)) console.log(`  + ${item.id}`);
    for (const item of previous.items) if (!live.items.some((current) => current.id === item.id)) console.log(`  - ${item.id}`);
    for (const item of live.items) if (before.has(item.id) && before.get(item.id) !== item.fingerprint) console.log(`  ~ wording/metadata ${item.id}`);
    if (previous.assessmentVersion !== live.assessmentVersion) console.log(`  ~ assessment version ${previous.assessmentVersion} -> ${live.assessmentVersion}`);
  }
  process.exit(0);
}

let failures = 0;
const assert = (condition: unknown, message: string) => { if (condition) console.log(`  ok - ${message}`); else { failures++; console.error(`  FAIL - ${message}`); } };
if (!existsSync(path)) {
  console.error(`Missing ${path}; after copy review, use ATTACHMENT_ITEM_INTEGRITY_UPDATE=reviewed-assessment-copy-approved npx tsx tests/attachment-assessment-item-integrity.ts`);
  process.exit(1);
}
const snapshot = JSON.parse(readFileSync(path, 'utf8')) as AttachmentItemIntegritySnapshot;
assert(serializeAttachmentItemIntegrity(live) === serializeAttachmentItemIntegrity(computeAttachmentItemIntegrity(ATTACHMENT_ASSESSMENT_DEFINITION)), 'the item fingerprint is deterministic');
const integrity = checkAttachmentItemIntegrity(ATTACHMENT_ASSESSMENT_DEFINITION, snapshot);
assert(integrity.ok, `all approved wording and metadata match the snapshot${integrity.ok ? '' : `: ${integrity.issues.join('; ')}`}`);
const clone = (): AttachmentAssessmentDefinition => JSON.parse(JSON.stringify(ATTACHMENT_ASSESSMENT_DEFINITION)) as AttachmentAssessmentDefinition;
const mutateFirst = (change: (item: AttachmentAssessmentDefinition['items'][number]) => void) => {
  const definition = clone();
  change(definition.items[0]);
  return !checkAttachmentItemIntegrity(definition, snapshot).ok;
};
assert(mutateFirst((item) => { item.text += ' Changed.'; }), 'changing item wording fails integrity');
assert(mutateFirst((item) => { item.construct += ' altered'; }), 'changing construct metadata fails integrity');
assert(mutateFirst((item) => { item.family += '-altered'; }), 'changing family metadata fails integrity');
assert(mutateFirst((item) => { item.scored = !item.scored; }), 'changing scored status fails integrity');
assert(mutateFirst((item) => { item.id = `${item.id}-altered`; }), 'changing an item id fails integrity');
assert(mutateFirst((item) => { item.quick = !item.quick; }), 'changing Quick membership fails integrity');
assert(mutateFirst((item) => { item.deep = !item.deep; }), 'changing Deep membership fails integrity');
assert(mutateFirst((item) => { item.reverseScored = !item.reverseScored; }), 'changing reverse-scoring metadata fails integrity');
assert(mutateFirst((item) => { item.scope = item.scope === 'general' ? 'current-relationship' : 'general'; }), 'changing item scope fails integrity');
assert(mutateFirst((item) => { item.sourceBasis += ' changed'; }), 'changing construct-source metadata fails integrity');
const changedVersion = clone();
changedVersion.version = `${changedVersion.version}-changed`;
assert(checkAttachmentItemIntegrity(changedVersion, snapshot).issues.some((issue) => issue.includes('assessment version changed')), 'assessment version changes require deliberate approval');
assert(/ATTACHMENT_ITEM_INTEGRITY_UPDATE === 'reviewed-assessment-copy-approved'/.test(readFileSync(join(process.cwd(), 'tests/attachment-assessment-item-integrity.ts'), 'utf8')), 'integrity regeneration requires an explicit approval token');
assert(process.env.ATTACHMENT_ITEM_INTEGRITY_UPDATE !== 'reviewed-assessment-copy-approved' || process.env.CI !== 'true', 'normal validation never regenerates the snapshot');
console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
