/**
 * Biology-pathway contract.
 *
 * Complements `tests/biology-pathway-ui.ts` (selector/renderer wiring) with the
 * *authoring* rules from docs/content-authoring-rules.md §9:
 *  - structure: array, 2-8 nodes, ordered, non-empty title + body, unique titles
 *  - content: no corruption artifacts, no fabricated authority, no deterministic
 *    emotion/trauma -> disease chains, no symbolic-as-physiology
 *  - coverage: the set of records WITHOUT a pathway must exactly match the
 *    reviewed `PATHWAY_COVERAGE_MANIFEST` (no silent drift, no silent allowlist)
 *  - schema: zero retired top-level `biologyPath`
 *  - identity: 133/133, no orphans, no no-detail cores
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  findCorruptionArtifacts,
  findFabricatedAuthority,
  findDeterministicEmotionCausation,
  findDeterministicTraumaCausation,
  findSymbolicAsPhysiology,
  findRetiredSchemaKeys,
} from '../src/lib/ailments/contentSafety';
import { PATHWAY_COVERAGE_MANIFEST, PATHWAY_COVERAGE_QUEUE } from './pathway-coverage-manifest';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) {
    console.log('  ok  -', message);
  } else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const CORE_PATH = join(process.cwd(), 'src/data/ailments-core.json');
const DETAIL_DIR = join(process.cwd(), 'src/data/ailments');
const EXPECTED_CORE_COUNT = 133;
const EXPECTED_DETAIL_COUNT = 133;
// Matches docs/content-authoring-rules.md §9: 3-6 nodes normally, 2 minimum,
// 8 maximum for genuine differentials (e.g. urinary-incontinence).
const MIN_NODES = 2;
const MAX_NODES = 8;
const TYPICAL_MAX_NODES = 6;
const SAMPLE_LIMIT = 6;

const cores = JSON.parse(readFileSync(CORE_PATH, 'utf8')) as Array<any>;
const coreIds = cores.map((c) => c.id);
const detailFiles = readdirSync(DETAIL_DIR).filter((f) => f.endsWith('-detail.json'));
const details: any[] = [];
for (const f of detailFiles) details.push(...JSON.parse(readFileSync(join(DETAIL_DIR, f), 'utf8')));

/** A node body may live in any of the supported fields; all must be empty to fail. */
const nodeBody = (node: any): string =>
  [node?.short, node?.description, node?.detail, node?.details, node?.expandedDetails]
    .filter((v) => typeof v === 'string')
    .join(' ')
    .trim();

const nodeBlob = (node: any): string => JSON.stringify(node ?? '');

console.log('--- Biology Pathway Contract ---\n');

// --- Identity -------------------------------------------------------------
assert(coreIds.length === EXPECTED_CORE_COUNT, `core count is ${EXPECTED_CORE_COUNT} (found ${coreIds.length})`);
assert(details.length === EXPECTED_DETAIL_COUNT, `detail count is ${EXPECTED_DETAIL_COUNT} (found ${details.length})`);
assert(new Set(coreIds).size === coreIds.length, 'core IDs are unique');
assert(new Set(details.map((d) => d.id)).size === details.length, 'detail IDs are unique');
assert(details.every((d) => coreIds.includes(d.id)), 'zero orphan details');
assert(coreIds.every((id) => details.some((d) => d.id === id)), 'zero no-detail cores');

// --- Retired schema -------------------------------------------------------
const retired = details.flatMap((d) => findRetiredSchemaKeys(d));
assert(retired.length === 0, `zero retired top-level biologyPath keys (found ${retired.length})`);

// --- Structural validity --------------------------------------------------
const structural: string[] = [];
const duplicateTitles: string[] = [];
const invalidNodes: string[] = [];
let pathwayRecords = 0;
let totalNodes = 0;
const nodeCounts: number[] = [];

for (const record of details) {
  const pathway = record?.structuredContent?.biologyPathway;
  if (pathway === undefined || pathway === null) continue;
  if (!Array.isArray(pathway)) {
    structural.push(`${record.id}: pathway is not an array`);
    continue;
  }
  if (pathway.length === 0) {
    structural.push(`${record.id}: pathway present but empty`);
    continue;
  }
  pathwayRecords++;
  totalNodes += pathway.length;
  nodeCounts.push(pathway.length);

  if (pathway.length < MIN_NODES || pathway.length > MAX_NODES) {
    structural.push(`${record.id}: ${pathway.length} nodes (expected ${MIN_NODES}-${MAX_NODES})`);
  }

  const titles: string[] = [];
  pathway.forEach((node: any, i: number) => {
    const title = typeof node?.title === 'string' ? node.title.trim() : '';
    const body = nodeBody(node);
    if (!title) invalidNodes.push(`${record.id}[${i}]: empty title`);
    if (!body) invalidNodes.push(`${record.id}[${i}]: empty body`);
    if (title) titles.push(title.toLowerCase());
  });
  const seen = new Set<string>();
  for (const t of titles) {
    if (seen.has(t)) duplicateTitles.push(`${record.id}: duplicate node title "${t}"`);
    seen.add(t);
  }
}

assert(structural.length === 0, `every pathway has ${MIN_NODES}-${MAX_NODES} nodes (${structural.length} violations)`);
const aboveTypical = nodeCounts.filter((n) => n > TYPICAL_MAX_NODES).length;
console.log(`  info - ${aboveTypical} pathway(s) exceed the typical ${TYPICAL_MAX_NODES}-node band but stay within the documented maximum`);
assert(invalidNodes.length === 0, `every pathway node has a non-empty title and body (${invalidNodes.length} violations)`);
assert(duplicateTitles.length === 0, `no duplicate node titles within a record (${duplicateTitles.length} violations)`);
if (structural.length) structural.slice(0, SAMPLE_LIMIT).forEach((v) => console.error('     •', v));
if (invalidNodes.length) invalidNodes.slice(0, SAMPLE_LIMIT).forEach((v) => console.error('     •', v));
if (duplicateTitles.length) duplicateTitles.slice(0, SAMPLE_LIMIT).forEach((v) => console.error('     •', v));

// --- Content validity (pathway nodes are a MEDICAL surface) ---------------
const corruption: string[] = [];
const authority: string[] = [];
const emotionCausal: string[] = [];
const traumaCausal: string[] = [];
const symbolicPhysiology: string[] = [];
const nodeRetiredKeys: string[] = [];

for (const record of details) {
  const pathway = record?.structuredContent?.biologyPathway;
  if (!Array.isArray(pathway)) continue;
  pathway.forEach((node: any, i: number) => {
    const where = `${record.id}[${i}]`;
    const blob = nodeBlob(node);
    if (findCorruptionArtifacts(blob).length > 0) corruption.push(where);
    if (findFabricatedAuthority(blob).length > 0) authority.push(where);
    if (findDeterministicEmotionCausation(blob, 'medical').length > 0) emotionCausal.push(where);
    if (findDeterministicTraumaCausation(blob, 'medical').length > 0) traumaCausal.push(where);
    if (findSymbolicAsPhysiology(blob, 'medical').length > 0) symbolicPhysiology.push(where);
    nodeRetiredKeys.push(...findRetiredSchemaKeys(node).map((k) => `${where}.${k}`));
  });
}

assert(corruption.length === 0, `no corruption artifact in any pathway node (${corruption.length})`);
assert(authority.length === 0, `no fabricated authority/statistic in any pathway node (${authority.length})`);
assert(emotionCausal.length === 0, `no deterministic emotion->disease node masquerading as biology (${emotionCausal.length})`);
assert(traumaCausal.length === 0, `no deterministic trauma->disease node masquerading as biology (${traumaCausal.length})`);
assert(symbolicPhysiology.length === 0, `no symbolic-only node masquerading as biology (${symbolicPhysiology.length})`);
assert(nodeRetiredKeys.length === 0, `no retired schema key inside any pathway node (${nodeRetiredKeys.length})`);
for (const [label, list] of [
  ['corruption', corruption],
  ['authority', authority],
  ['emotion-causal', emotionCausal],
  ['trauma-causal', traumaCausal],
  ['symbolic-as-physiology', symbolicPhysiology],
] as const) {
  if (list.length) list.slice(0, SAMPLE_LIMIT).forEach((v) => console.error(`     • ${label}:`, v));
}

// --- Coverage manifest ----------------------------------------------------
const actualMissing = details
  .filter((d) => {
    const p = d?.structuredContent?.biologyPathway;
    return !Array.isArray(p) || p.length === 0;
  })
  .map((d) => d.id)
  .sort();
const manifestIds = PATHWAY_COVERAGE_MANIFEST.map((e) => e.id).sort();

const unlisted = actualMissing.filter((id) => !manifestIds.includes(id));
const stale = manifestIds.filter((id) => !actualMissing.includes(id));

assert(
  unlisted.length === 0,
  `every record without a pathway is reviewed in the manifest (${unlisted.length} unlisted: ${unlisted.join(', ') || 'none'})`
);
assert(
  stale.length === 0,
  `no manifest entry claims a missing pathway that now exists (${stale.length} stale: ${stale.join(', ') || 'none'})`
);
assert(
  manifestIds.length === new Set(manifestIds).size,
  `manifest entries are unique (${manifestIds.length} entries)`
);

const VALID_STATUSES = new Set(['SHOULD_AUTHOR', 'OPTIONAL', 'NOT_APPLICABLE', 'HUMAN_REVIEW']);
const badStatus = PATHWAY_COVERAGE_MANIFEST.filter((e) => !VALID_STATUSES.has(e.status));
assert(badStatus.length === 0, `every manifest entry carries a valid status (${badStatus.length} invalid)`);
const missingNote = PATHWAY_COVERAGE_MANIFEST.filter((e) => !e.note || e.note.trim().length < 10);
assert(missingNote.length === 0, `every manifest entry states a reason (${missingNote.length} missing)`);
assert(
  PATHWAY_COVERAGE_MANIFEST.every((e) => coreIds.includes(e.id)),
  'every manifest entry names a real ailment'
);

// The authoring queue must cover exactly the authorable entries.
const authorable = PATHWAY_COVERAGE_MANIFEST.filter((e) => e.status === 'SHOULD_AUTHOR' || e.status === 'OPTIONAL')
  .map((e) => e.id)
  .sort();
const queued = [...PATHWAY_COVERAGE_QUEUE.P0, ...PATHWAY_COVERAGE_QUEUE.P1, ...PATHWAY_COVERAGE_QUEUE.P2].sort();
assert(
  queued.length === authorable.length && queued.every((id, i) => id === authorable[i]),
  `authoring queue (P0+P1+P2) covers exactly the authorable records (${queued.length} queued vs ${authorable.length} authorable)`
);
assert(
  new Set(queued).size === queued.length,
  'P0/P1/P2 queue has no duplicate entries'
);
const queuedNotMissing = queued.filter((id) => !actualMissing.includes(id));
assert(queuedNotMissing.length === 0, `queued records are genuinely pathway-less (${queuedNotMissing.join(', ') || 'none'})`);

// --- Accounting -----------------------------------------------------------
assert(
  pathwayRecords + actualMissing.length === EXPECTED_DETAIL_COUNT,
  `pathway accounting covers all ${EXPECTED_DETAIL_COUNT} records (${pathwayRecords} with + ${actualMissing.length} without)`
);
assert(pathwayRecords > 0, `at least one record carries a pathway (${pathwayRecords} records, ${totalNodes} nodes)`);

console.log(
  `\n  info - coverage: ${pathwayRecords}/${EXPECTED_DETAIL_COUNT} records have a pathway; ${actualMissing.length} reviewed as missing`
);
const byStatus = ['SHOULD_AUTHOR', 'OPTIONAL', 'NOT_APPLICABLE', 'HUMAN_REVIEW'].map(
  (s) => `${s}=${PATHWAY_COVERAGE_MANIFEST.filter((e) => e.status === s).length}`
);
console.log(`  info - manifest: ${byStatus.join(', ')}`);

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
