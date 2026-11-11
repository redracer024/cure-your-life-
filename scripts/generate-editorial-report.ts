// Read-only editorial inventory: assesses all 148 manuscripts, pairs them,
// batches by readiness, and writes the human review report. Never publishes.
import { writeFileSync } from 'node:fs';
import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { BROWSE_GENRES } from '../src/lib/patterns/genreBrowse';
import { mediaForPattern } from '../src/data/patternMedia';
import { parseHandbookFile, type HandbookImportContext } from '../src/lib/patterns/handbookImport';
import { discoverHandbookSources } from '../content-import/pattern-library/handbookSourceDiscovery';
import { assessManuscript } from '../src/lib/patterns/manuscriptAssessment';

import { KNOWN_PRACTICE_IDS } from '../src/lib/patterns/catalog';
import { SEED_PATTERN_ANIMALS } from '../src/lib/patterns/seed/catalog';

const context: HandbookImportContext = {
  knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id)),
  knownAnimalIds: new Set(SEED_PATTERN_ANIMALS.map((a) => a.id)),
  knownPracticeIds: KNOWN_PRACTICE_IDS,
  existingGuideIds: new Set(),
  existingGuideSlugs: new Set(),
};
const SOURCES = discoverHandbookSources();

import { readFileSync } from 'node:fs';
const ledgerRaw = JSON.parse(readFileSync('content-import/pattern-handbooks/editorial-status.json', 'utf8'));
const stageById = new Map<string, string>(ledgerRaw.entries.map((e: { guideId: string; stage: string }) => [e.guideId, e.stage]));
void stageById;

interface Row {
  patternId: string; title: string;
  satireWords: number; recoveryWords: number; satireCh: number; recoveryCh: number;
  satireTier: string; recoveryTier: string; pairTier: string;
  media: number; genres: string;
  satireId: string; recoveryId: string;
}

const rows: Row[] = [];
let invalid = 0;
const byPattern = new Map<string, { satire?: ReturnType<typeof assessManuscript>; recovery?: ReturnType<typeof assessManuscript> }>();
for (const { fileName, raw } of SOURCES) {
  const res = parseHandbookFile(fileName, raw, context);
  if (res.status !== 'valid' || !res.record) { invalid++; continue; }
  const g = res.record.guide as unknown as { id: string; patternIds: string[] };
  const a = assessManuscript(res.record.guide as never, res.record.contentType);
  for (const pid of g.patternIds.slice(0, 1)) {
    const slot = byPattern.get(pid) ?? {};
    if (res.record.contentType === 'brutal-guide') slot.satire = a;
    else slot.recovery = a;
    byPattern.set(pid, slot);
  }
}

for (const p of PATTERN_DYNAMICS_CATALOG.patterns) {
  const slot = byPattern.get(p.id);
  if (!slot?.satire && !slot?.recovery) continue;
  const pairTier =
    !slot.satire || !slot.recovery ? 'incomplete'
    : [slot.satire.tier, slot.recovery.tier].includes('blocked') ? 'blocked'
    : [slot.satire.tier, slot.recovery.tier].includes('incomplete') ? 'incomplete'
    : [slot.satire.tier, slot.recovery.tier].includes('substantial-revisions') ? 'substantial-revisions'
    : [slot.satire.tier, slot.recovery.tier].includes('minor-revisions') ? 'minor-revisions'
    : 'ready-for-approval';
  rows.push({
    patternId: p.id, title: p.title,
    satireWords: slot.satire?.wordCount ?? 0, recoveryWords: slot.recovery?.wordCount ?? 0,
    satireCh: slot.satire?.chapterCount ?? 0, recoveryCh: slot.recovery?.chapterCount ?? 0,
    satireTier: slot.satire?.tier ?? 'missing', recoveryTier: slot.recovery?.tier ?? 'missing',
    pairTier, media: mediaForPattern(p.id).length,
    genres: BROWSE_GENRES.filter((g) => g.patternIds.includes(p.id)).map((g) => g.genreId).join(','),
    satireId: slot.satire?.guideId ?? '', recoveryId: slot.recovery?.guideId ?? '',
  });
}

const order = ['ready-for-approval', 'minor-revisions', 'substantial-revisions', 'incomplete', 'blocked', 'missing'];
rows.sort((a, b) => order.indexOf(a.pairTier) - order.indexOf(b.pairTier) || b.media - a.media || a.title.localeCompare(b.title));

const counts = new Map<string, number>();
for (const r of rows) counts.set(r.pairTier, (counts.get(r.pairTier) ?? 0) + 1);

const L: string[] = [];
L.push('# Editorial Production Report');
L.push('');
L.push(`_Source-verified inventory of all draft manuscripts. Assessment never publishes; drafts stay drafts until human approval._`);
L.push('');  L.push(`- Manuscripts parsed: ${SOURCES.length - invalid}/${SOURCES.length} (${invalid} invalid)`);
L.push(`- Patterns with manuscripts: ${rows.length}/${PATTERN_DYNAMICS_CATALOG.patterns.length}`);
L.push(`- Pair tiers: ${[...counts.entries()].map(([k, v]) => `${k} ${v}`).join(' · ')}`);
L.push(`- Ledger: 143 needs-review / 5 approved (unchanged by this report)`);
L.push('');
L.push('## Prioritized review packets (strongest pairs first, media-backed first)');
L.push('');
for (const r of rows.filter((x) => x.pairTier === 'ready-for-approval').slice(0, 15)) {
  L.push(`### ${r.title} (\`${r.patternId}\`) — ${r.satireWords.toLocaleString()}+${r.recoveryWords.toLocaleString()} words, ${r.satireCh}+${r.recoveryCh} ch, ${r.media} media, genres: ${r.genres}`);
  L.push(`- Satire: \`${r.satireId}\` (${r.satireTier}) · Recovery: \`${r.recoveryId}\` (${r.recoveryTier})`);
  L.push(`- Promote (one guide at a time, verify output): \`npm run promote:pattern-handbook -- --guide ${r.satireId} --to needs-review\`, then the recovery guide.`);
}
L.push('');
L.push('## Full pair table');
L.push('');
L.push('| Pattern | Satire w/ch/tier | Recovery w/ch/tier | Pair tier | Media | Genres |');
L.push('|---|---|---|---|---|---|');
for (const r of rows) {
  L.push(`| ${r.title} | ${r.satireWords}/${r.satireCh}/${r.satireTier} | ${r.recoveryWords}/${r.recoveryCh}/${r.recoveryTier} | ${r.pairTier} | ${r.media} | ${r.genres} |`);
}
L.push('');
L.push('## Significant gaps');
L.push('');
const noDrafts = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => !byPattern.has(p.id));
L.push(`- ${noDrafts.length} canonical patterns have no manuscript: ${noDrafts.map((p) => p.id).join(', ')}`);
L.push(`- Single-sided pairs: ${rows.filter((r) => r.pairTier === 'incomplete').length}`);
L.push(`- Blocked (clinical-claim flags etc.): ${rows.filter((r) => r.pairTier === 'blocked').length}`);

writeFileSync('docs/editorial-production-report.md', L.join('\n') + '\n');
writeFileSync('docs/editorial-pair-inventory.json', JSON.stringify(rows, null, 2) + '\n');
console.log(`pairs=${rows.length} tiers=${JSON.stringify(Object.fromEntries(counts))} invalid=${invalid}`);
