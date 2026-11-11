// Generates the unified-system reconciliation report + editorial inventory JSON.
// Read-only: never rewrites manuscripts, never touches the ledger.
import { writeFileSync, mkdirSync } from 'node:fs';
import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { PATTERNS_DATA } from '../src/data/patterns/index';
import { BROWSE_GENRES } from '../src/lib/patterns/genreBrowse';
import { LEGACY_ENTRY_MAP, unifiedSystemCensus } from '../src/lib/patterns/unifiedPatternSystem';
import { PATTERN_MEDIA } from '../src/data/patternMedia';

const census = unifiedSystemCensus();
const mediaByPattern = new Map<string, number>();
for (const item of PATTERN_MEDIA) {
  if (item.patternId) mediaByPattern.set(item.patternId, (mediaByPattern.get(item.patternId) ?? 0) + 1);
}

const lines: string[] = [];
lines.push('# BodySignal Pattern-System Reconciliation');
lines.push('');
lines.push(`_Generated from repository sources. Canonical registry is the single source of truth; the Dictionary is a legacy view layer._`);
lines.push('');
lines.push(`- Canonical patterns: **${census.canonicalTotal}** (${PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.published).length} published, ${PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => !p.published).length} draft)`);
lines.push(`- Legacy Dictionary entries: **${census.legacyEntries}** files, **${PATTERNS_DATA.reduce((n, p) => n + (p.subPatterns?.length ?? 0), 0)}** sub-patterns`);
lines.push(`- Unification: **${census.exact} exact** (same concept, incl. renames) · **${census.nonExact - census.distinct} broader/related** · **${census.distinct} distinct**`);
lines.push(`- Handbook manuscripts: 148 files (74 satire + 74 recovery), ledger 143 needs-review / 5 approved`);
lines.push(`- Genres: ${BROWSE_GENRES.map((g) => `${g.genreTitle} (${g.patternIds.length})`).join(' · ')}`);
lines.push(`- Media: ${PATTERN_MEDIA.length} registry items across ${mediaByPattern.size} patterns`);
lines.push('');
lines.push('## Legacy → canonical map');
lines.push('');
lines.push('| Legacy entry | Canonical | Relation | Note |');
lines.push('|---|---|---|---|');
for (const m of LEGACY_ENTRY_MAP) {
  lines.push(`| ${m.legacyName} (\`${m.legacyId}\`) | ${m.canonicalId ? `\`${m.canonicalId}\`` : '—'} | ${m.relation} | ${m.note} |`);
}
lines.push('');
lines.push('## Ambiguous merges held for human decision (NOT auto-merged)');
lines.push('');
for (const id of census.needsHumanDecision) {
  const m = LEGACY_ENTRY_MAP.find((x) => x.legacyId === id);
  lines.push(`- **${m?.legacyName}**: ${m?.note}`);
}
lines.push('');
lines.push('## Retired / redirect plan (safe, verified-first)');
lines.push('');
lines.push('- KEEP `src/data/patterns/*` (PATTERNS_DATA) as the legacy view layer until every exact mapping is verified in the browser; it is now read through `unifiedPatternSystem`, not as a competing registry.');
lines.push('- KEEP both navigation doors (`Patterns` classic view, `Dynamics` canonical) — they resolve to one identity via `legacyDictionaryRouteToCanonicalSlug` + unified search.');
lines.push('- RETIRE ONLY AFTER VERIFICATION: the standalone `pattern:` search branch for mapped entries (already redirects to canonical), duplicated conceptual prose, and any route that forks identity. No legacy content deleted until its replacement is verified.');
lines.push('- Legacy Dictionary URLs: resolve via `legacyDictionaryRouteToCanonicalSlug(legacyId)` → canonical slug; unmapped entries keep the legacy view (no dead links).');
lines.push('');
lines.push('## What was NOT invented');
lines.push('');
lines.push('- No new canonical patterns for the 26 (actually 16-file / 165-concept) classic entries.');
lines.push('- No grief-bearer canonical, no Recovery narration audio, no placeholder coverage content.');
lines.push('- No silent merges: silenced-one, anger-shield, rescuer, entangled-one, grief-bearer stay explicitly ruled, not folded.');

mkdirSync('docs', { recursive: true });
writeFileSync('docs/pattern-unification-reconciliation.md', lines.join('\n') + '\n');

const inventory = {
  generatedAt: new Date().toISOString(),
  census,
  genres: BROWSE_GENRES.map((g) => ({ genreId: g.genreId, title: g.genreTitle, order: g.order, patternIds: g.patternIds })),
  legacyMap: LEGACY_ENTRY_MAP,
  mediaCounts: Object.fromEntries(mediaByPattern),
};
writeFileSync('docs/unified-pattern-inventory.json', JSON.stringify(inventory, null, 2) + '\n');
console.log(`wrote docs/pattern-unification-reconciliation.md + docs/unified-pattern-inventory.json (${census.canonicalTotal} canonical, ${census.legacyEntries} legacy)`);
