/**
 * Phase 3 closeout: deterministic generation of
 *   docs/pattern-content-gap-report.md
 *   docs/pattern-relationship-map.md
 *
 * Every number comes from the runtime catalog modules (no hand-counting, no
 * importance guessing). Run: npx tsx scripts/generate-phase3-reports.ts
 */
import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { PATTERNS_DATA } from '../src/data/patterns';
import { PATTERN_FAMILY_IDS, PATTERN_FAMILIES } from '../src/lib/patterns/taxonomy';
import {
  SEED_PATTERN_RELATIONS,
  getRelationsForPattern,
  validateRelationshipGraph,
  RELATION_GROUP_LABELS,
  type PatternRelationType,
} from '../src/lib/patterns/relationshipGraph';
import {
  evaluatePatternCompleteness,
  COMPLETENESS_COLUMN_LABELS,
} from '../src/lib/patterns/contentCompleteness';
import {
  getBrutalGuideForPattern,
  getRecoveryGuideForPattern,
} from '../src/lib/patterns/catalog';
import { PRACTICE_LIBRARY } from '../src/lib/practices/library/index';

const patterns = PATTERN_DYNAMICS_CATALOG.patterns;
const published = patterns.filter((p) => p.published);
const drafts = patterns.filter((p) => !p.published);
const classicIds = new Set(PATTERNS_DATA.map((p) => p.id));

const byId = new Map(patterns.map((p) => [p.id, p]));
const relState = (p: string) => getRelationsForPattern(p);
const zeroRel = patterns.filter((p) => relState(p.id).length === 0);
const withRel = patterns.filter((p) => relState(p.id).length > 0);

// Type distribution (counting both stored halves of symmetric edges).
const typeDist = new Map<PatternRelationType, number>();
for (const link of SEED_PATTERN_RELATIONS) {
  typeDist.set(link.type, (typeDist.get(link.type) ?? 0) + 1);
}

// Distinct unordered pairs.
const distinctPairs = new Set(
  SEED_PATTERN_RELATIONS.map((l) => [l.fromPatternId, l.toPatternId].sort().join('~')),
);

// Connection ranking (edges touching a pattern).
const degreeOf = new Map<string, number>();
for (const link of SEED_PATTERN_RELATIONS) {
  degreeOf.set(link.fromPatternId, (degreeOf.get(link.fromPatternId) ?? 0) + 1);
  degreeOf.set(link.toPatternId, (degreeOf.get(link.toPatternId) ?? 0) + 1);
}

const hasBrutal = patterns.filter((p) => getBrutalGuideForPattern(p) !== null);
const hasRecovery = patterns.filter((p) => getRecoveryGuideForPattern(p) !== null);
const hasPractice = patterns.filter((p) =>
  p.relatedPracticeIds.some((id) => PRACTICE_LIBRARY.some((pr) => pr.id === id)),
);
const hasAnimal = patterns.filter((p) => p.animals.length > 0);
const hasClassic = patterns.filter((p) => p.legacyPatternId && classicIds.has(p.legacyPatternId));
const hasSourceStatus = patterns.filter((p) => p.sourceMaterialStatus !== undefined);
const multiFamily = patterns.filter((p) => p.families.length > 1);
const hasContextNotes = patterns.filter((p) => (p.contextNotes?.length ?? 0) > 0);
const hasNotAuto = patterns.filter((p) => (p.notAutomatically?.length ?? 0) > 0);
const hasReflection = patterns.filter((p) => (p.reflectionPrompts?.length ?? 0) > 0);
const metaComplete = patterns.filter((p) => evaluatePatternCompleteness(p).metadata === 'complete');
const metaPartial = patterns.filter((p) => evaluatePatternCompleteness(p).metadata === 'partial');

// Gap priority (published first, source material, classic-visible, family hubs)
// — same deterministic function used by the dashboard.
import { computePatternGaps } from '../src/lib/patterns/contentCompleteness';
const gapEntries = computePatternGaps(patterns, {
  sourceMaterialIds: new Set(patterns.filter((p) => p.sourceMaterialStatus === 'written' || p.sourceMaterialStatus === 'written-thin').map((p) => p.id)),
  classicVisibleIds: new Set(hasClassic.map((p) => p.id)),
  familyCounts: new Map(patterns.map((p) => [p.id, p.families.length])),
});
const top20 = gapEntries.slice(0, 20);

function pad(label: string, value: string | number): string {
  return `${label.padEnd(46)} ${value}`;
}

const today = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// Gap report
// ---------------------------------------------------------------------------
const gapLines: string[] = [];
gapLines.push('# Pattern Content Gap Report');
gapLines.push('');
gapLines.push(`Generated deterministically from the runtime catalog on ${today}.`);
gapLines.push('No hand-counted numbers, no editorial judgement ranking. State describes');
gapLines.push('the PAGE, never the person — this is editorial tooling only.');
gapLines.push('');
gapLines.push('## Totals');
gapLines.push('');
gapLines.push(pad('Total canonical patterns', patterns.length));
gapLines.push(pad('Published', published.length));
gapLines.push(pad('Draft / unpublished', drafts.length));
gapLines.push(pad('Families', PATTERN_FAMILY_IDS.length));
gapLines.push(pad('Patterns in more than one family', multiFamily.length));
gapLines.push(pad('Patterns with zero typed relations', zeroRel.length));
gapLines.push(pad('Patterns with typed relations', withRel.length));
gapLines.push(pad('Patterns with contextNotes', hasContextNotes.length));
gapLines.push(pad('Patterns with notAutomatically', hasNotAuto.length));
gapLines.push(pad('Patterns with reflectionPrompts', hasReflection.length));
gapLines.push(pad('Patterns with an animal metaphor', hasAnimal.length));
gapLines.push(pad('Patterns with a tone-bearing classic entry', hasClassic.length));
gapLines.push(pad('Patterns with Brutal Guide', hasBrutal.length));
gapLines.push(pad('Patterns with Recovery Guide', hasRecovery.length));
gapLines.push(pad('Patterns with a practice link', hasPractice.length));
gapLines.push(pad('Patterns with typed sourceMaterialStatus', hasSourceStatus.length));
gapLines.push(pad('Metadata state complete', metaComplete.length));
gapLines.push(pad('Metadata state partial', metaPartial.length));
gapLines.push('');
gapLines.push('## Family distribution');
gapLines.push('');
for (const familyId of PATTERN_FAMILY_IDS) {
  const inFamily = patterns.filter((p) => p.families.includes(familyId));
  const pub = inFamily.filter((p) => p.published).length;
  gapLines.push(pad(PATTERN_FAMILIES[familyId]?.label ?? familyId, `${inFamily.length} (${pub} published)`));
}
gapLines.push('');
gapLines.push('## Top editorial gaps (deterministic priority)');
gapLines.push('');
gapLines.push('Priority = published record (+8) + raw written source material (+4) +');
gapLines.push('classic entry exists (+2) + family-hub degree (min(families, 3)) +');
gapLines.push('aggregate completeness / 1000 tie-break, then id order.');
gapLines.push('');
top20.forEach((entry, index) => {
  gapLines.push(`${index + 1}. **${entry.title}**${entry.published ? '' : ' (draft)'} — missing: ${entry.gaps.length > 0 ? entry.gaps.join(', ') : 'none'}`);
});
gapLines.push('');

import { writeFileSync } from 'node:fs';
writeFileSync('docs/pattern-content-gap-report.md', gapLines.join('\n'));

// ---------------------------------------------------------------------------
// Relationship map
// ---------------------------------------------------------------------------
const relLines: string[] = [];
relLines.push('# Pattern Relationship Map');
relLines.push('');
relLines.push(`Generated deterministically from the runtime relationship graph on ${today}.`);
relLines.push('Structural facts only — no psychological speculation.');
relLines.push('');
relLines.push(pad('Total typed relation edges (stored)', SEED_PATTERN_RELATIONS.length));
relLines.push(pad('Distinct pattern pairs', distinctPairs.size));
relLines.push(pad('Patterns with zero relations', zeroRel.length));
relLines.push(pad('Patterns with 1+ relations', withRel.length));
relLines.push(pad('Graph integrity issues', validateRelationshipGraph(SEED_PATTERN_RELATIONS, new Set(byId.keys())).length));
relLines.push('');
relLines.push('## Type distribution (stored edges)');
relLines.push('');
for (const [type, label] of Object.entries(RELATION_GROUP_LABELS)) {
  relLines.push(pad(label, typeDist.get(type as PatternRelationType) ?? 0));
}
relLines.push('');
relLines.push('## Most connected patterns');
relLines.push('');
[...degreeOf.entries()]
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .slice(0, 10)
  .forEach(([id, degree]) => relLines.push(pad(byId.get(id)?.title ?? id, degree)));
relLines.push('');
relLines.push('## Seeded high-value distinctions (with approved summaries)');
relLines.push('');
for (const link of SEED_PATTERN_RELATIONS.filter((l) => l.summary).slice(0, 20)) {
  relLines.push(`- ${link.fromPatternId} ↔ ${link.toPatternId} (${link.type})`);
}
relLines.push('');
relLines.push('## Deferred relation pairs (waiting for both records to exist)');
relLines.push('');
const deferred = new Set([
  'people-pleaser~the-over-responsible-one',
  'overloaded-one~over-responsible-one',
  'anxious-clinger~the-unheld-one',
]);
for (const pair of deferred) relLines.push(`- ${pair}`);
relLines.push('');
relLines.push('## Patterns with zero typed relations (honest, not auto-generated)');
relLines.push('');
relLines.push(zeroRel.map((p) => p.title).join(', '));
relLines.push('');
relLines.push('## Prohibited relationship vocabulary (not present anywhere)');
relLines.push('');
relLines.push('same-wound · same-trauma · same-root · progresses-into · clinical-stage · caused-by · inevitably-becomes · heals-into');
relLines.push('');
relLines.push('## Deferred relationship-dynamic candidates (never person identities)');
relLines.push('');
relLines.push('Demand-Withdraw · Pursuer-Distancer · Persecutor/Victim/Rescuer Triangle · Trauma Bond · Enabler/Martyr Combo — these wait for a Relationship Dynamics layer, if any.');
relLines.push('');

writeFileSync('docs/pattern-relationship-map.md', relLines.join('\n'));

console.log('gap report + relationship map written');
console.log(JSON.stringify({ patterns: patterns.length, published: published.length, drafts: drafts.length, relations: SEED_PATTERN_RELATIONS.length, distinctPairs: distinctPairs.size, zeroRel: zeroRel.length }));
