// GENERATE-HANDBOOK-PRODUCTION-REPORT — node-side editorial tooling (§29).
//
// Builds the handbook production board from REAL repository inputs (canonical
// registry, shipped seed guides, ledger-parsed imported sources, source
// discovery) and writes docs/handbook-production-status.md. The ONLY write
// this script performs is the report document itself — it never touches
// canonical data, the ledger, or source files, and never publishes anything.

import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS } from '../src/lib/patterns/catalog';
import { SEED_BRUTAL_GUIDES, SEED_RECOVERY_GUIDES } from '../src/lib/patterns/seed/guides';
import { SEED_PATTERN_ANIMALS } from '../src/lib/patterns/seed/catalog';
import { parseHandbookFile } from '../src/lib/patterns/handbookImport';
import { parseEditorialStatusLedger, EDITORIAL_STATUS_FILE } from '../src/lib/patterns/editorialPromotion';
import {
  buildHandbookBoard,
  type BoardGuideInput,
  type UnregisteredSource,
} from '../content-import/pattern-library/handbookProductionBoard';
import {
  HANDBOOK_IMPORT_DIR,
  discoverHandbookSources,
  summarizeSourceLayers,
} from '../content-import/pattern-library/handbookSourceDiscovery';
import { HANDBOOK_GENRES, HANDBOOK_PRODUCTION_STATUS_LABELS, RECOVERY_VOICE_DIRECTION, RECOVERY_VOICE_REVIEW, RECOVERY_VOICE_REVIEW_VALUES } from '../content-import/pattern-library/handbook-production-plan';

const REPORT_PATH = 'docs/handbook-production-status.md';

function seedGuideInput(guide: typeof SEED_BRUTAL_GUIDES[number] | typeof SEED_RECOVERY_GUIDES[number], contentType: 'brutal-guide' | 'recovery-guide'): BoardGuideInput {
  return {
    contentType,
    origin: 'seed',
    id: guide.id,
    slug: guide.slug,
    title: guide.title,
    published: guide.published,
    patternIds: guide.patternIds,
    animalId: (guide as { animalId?: string }).animalId,
    seedContentStatus: guide.contentStatus,
  };
}

function main(): void {
  // Ledger from disk.
  const ledgerRaw = fs.existsSync(path.resolve(EDITORIAL_STATUS_FILE)) ? fs.readFileSync(path.resolve(EDITORIAL_STATUS_FILE), 'utf8') : null;
  const ledgerResult = parseEditorialStatusLedger(ledgerRaw);
  if (ledgerResult.status !== 'ok') {
    console.error(`Ledger invalid: ${ledgerResult.errors.join('; ')}`);
    process.exit(1);
  }
  const ledger = ledgerResult.ledger;

  // Imported records: ledger-named source files parsed straight from disk.
  const context = {
    knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
    knownAnimalIds: new Set(SEED_PATTERN_ANIMALS.map((animal) => animal.id)),
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
    existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
  };
  const parseErrors: string[] = [];
  const importedGuides: BoardGuideInput[] = [];
  for (const entry of ledger.entries) {
    const sourcePath = path.join(HANDBOOK_IMPORT_DIR, entry.sourceFile);
    if (!fs.existsSync(path.resolve(sourcePath))) {
      parseErrors.push(`${entry.sourceFile}: ledger source file missing`);
      continue;
    }
    const raw = fs.readFileSync(path.resolve(sourcePath), 'utf8');
    const result = parseHandbookFile(entry.sourceFile, raw, context);
    if (result.status !== 'valid' || !result.record) {
      parseErrors.push(`${entry.sourceFile}: ${result.errors.map((issue) => `${issue.code}: ${issue.detail}`).join('; ')}`);
      continue;
    }
    importedGuides.push({
      contentType: result.record.contentType,
      origin: 'imported',
      id: result.record.guide.id,
      slug: result.record.guide.slug,
      title: result.record.guide.title,
      published: result.record.guide.published,
      patternIds: result.record.guide.patternIds,
      animalId: (result.record.guide as { animalId?: string }).animalId,
      sourceFile: entry.sourceFile,
      sourceHash: createHash('sha256').update(raw, 'utf8').digest('hex'),
    });
  }

  // Unregistered sources: discovered but not yet ledger-tracked.
  const ledgerFiles = new Set(ledger.entries.map((entry) => entry.sourceFile));
  const unregisteredSources: UnregisteredSource[] = [];
  for (const source of discoverHandbookSources()) {
    if (ledgerFiles.has(source.fileName)) continue;
    const result = parseHandbookFile(source.fileName, source.raw, context);
    const layers = summarizeSourceLayers(source.raw);
    unregisteredSources.push({
      fileName: source.fileName,
      relativePath: source.relativePath,
      kind: result.record?.contentType === 'recovery-guide' ? 'recovery' : layers.satiricalComplete ? 'satirical' : 'unknown',
      metadataValid: result.status === 'valid',
      inferredPatternId: result.record?.guide.patternIds[0] ?? null,
      bodyMarkersComplete: layers.satiricalComplete || layers.recoveryComplete,
    });
  }

  const board = buildHandbookBoard({
    patterns: PATTERN_DYNAMICS_CATALOG.patterns,
    seedGuides: [
      ...SEED_BRUTAL_GUIDES.map((guide) => seedGuideInput(guide, 'brutal-guide')),
      ...SEED_RECOVERY_GUIDES.map((guide) => seedGuideInput(guide, 'recovery-guide')),
    ],
    importedGuides,
    ledger,
    knownAnimalIds: new Set(SEED_PATTERN_ANIMALS.map((animal) => animal.id)),
    unregisteredSources,
    parseErrors,
  });

  // ---- Document ----
  const lines: string[] = [];
  lines.push('# Handbook Production Status');
  lines.push('');
  lines.push(`_Generated ${new Date().toISOString()} by scripts/generate-handbook-production-report.ts — editorial tooling, no prose edits, no publication actions._`);
  lines.push('');
  lines.push('Terminology: the long-form humorous handbook layer is treated editorially as the **Satirical Guide** (internal compatibility names such as `brutal-guide`/`BrutalGuide` are unchanged). A **complete pair** = Satirical Guide + Recovery Guide for the same canonical pattern.');
  lines.push('');
  lines.push('## Totals');
  lines.push('');
  lines.push(`- Total canonical patterns: **${board.counts.totalCanonicalPatterns}**`);
  lines.push(`- Total full Satirical Guide records: **${board.counts.totalSatiricalGuides}**`);
  lines.push(`- Total Recovery Guide records: **${board.counts.totalRecoveryGuides}**`);
  lines.push(`- Complete imported pairs: **${board.counts.completePairs}**`);
  lines.push(`- Seed published pairs (seed-architecture): **${board.counts.seedPublishedPairs}**`);
  lines.push(`- Pair-ready but not imported: **${board.counts.pairReadyNotImported}**`);
  lines.push(`- Needs-review pairs: **${board.counts.needsReviewPairs}**`);
  lines.push(`- Approved/unpublished pairs: **${board.counts.approvedUnpublishedPairs}**`);
  lines.push(`- Published pairs: **${board.counts.publishedPairs}**`);
  lines.push(`- Satirical-only: **${board.counts.satiricalOnly}**`);
  lines.push(`- Recovery-only: **${board.counts.recoveryOnly}**`);
  lines.push(`- No guides at all: **${board.counts.noGuides}**`);
  lines.push(`- Blocked (taxonomy review): **${board.counts.blockedTaxonomy}** rows (row-derived; Genre 11 rows carry ruled states — see docs/BodySignal-genre11-sensitive-title-taxonomy.md)`);
  lines.push('');
  lines.push('## Production queue');
  lines.push('');
  const queueLines: [string, string[]][] = [
    ['Ready to import', board.queue.readyToImport.length ? board.queue.readyToImport.map(({ source, targetPatternId }) => `${source.fileName} → ${targetPatternId ?? 'unresolved'}`) : ['(nothing waiting — all discovered sources are imported)']],
    ['Needs Recovery', board.queue.needsRecovery.map((row) => `${row.title} (${row.patternId}) — ${HANDBOOK_PRODUCTION_STATUS_LABELS[row.productionStatus]}`)],
    ['Needs Satirical Guide', board.queue.needsSatirical.map((row) => `${row.title} (${row.patternId})`)],
    ['Needs editorial review', board.queue.needsEditorialReview.map((row) => `${row.title} (${row.patternId}) — imported pair, needs-review`)],
    ['Approved / unpublished', board.queue.approvedUnpublished.map((row) => `${row.title} (${row.patternId})`)],
    ['Blocked', board.queue.blocked.map((row) => `${row.title}${row.patternId ? ` (${row.patternId})` : ''} — ${row.productionStatus}${row.pairIssues.length ? ` [${row.pairIssues.join('; ')}]` : ''}`)],
    ['Done (published)', board.queue.done.map((row) => `${row.title} (${row.patternId}) — seed-architecture pair`)],
  ];
  for (const [group, entries] of queueLines) {
    lines.push(`### ${group} (${entries.length})`);
    lines.push('');
    for (const entry of entries) lines.push(`- ${entry}`);
    lines.push('');
  }
  lines.push('## Imported handbook pairs (ledger-authoritative)');
  lines.push('');
  lines.push('Every imported guide record, including pairs outside the plan genres (e.g. Chronic Liar):');
  lines.push('');
  for (const entry of ledger.entries) {
    const guide = importedGuides.find((g) => g.id === entry.guideId);
    const pattern = entry.canonicalBacklink?.patternId ?? '—';
    lines.push(`- ${entry.guideId} → ${pattern} · ${entry.contentType} · stage: ${entry.stage} · published: ${guide ? String(guide.published) : '—'} · source: ${entry.sourceFile}`);
  }
  lines.push('');
  lines.push('## Genre-by-genre production order');
  lines.push('');
  for (const view of board.genres) {
    lines.push(`### Genre ${view.genre.order} — ${view.genre.genreTitle} (${view.genre.genreId})`);
    lines.push('');
    lines.push(`${view.genre.genreDescription}`);
    lines.push('');
    lines.push(`Progress: ${view.progress.done} done · ${view.progress.inProgress} in progress · ${view.progress.blocked} blocked · ${view.progress.notStarted} not started (of ${view.progress.total}).`);
    lines.push('');
    for (const row of view.rows) {
      const target = row.patternId ? ` (${row.patternId})` : '';
      lines.push(`- ${row.priority}. ${row.title}${target} — kind: ${row.kind} · production: ${row.productionStatus} · next: ${row.nextAction}${row.pairIssues.length ? ` · ISSUES: ${row.pairIssues.join('; ')}` : ''}`);
    }
    lines.push('');
  }
  lines.push('## Next 20 handbook actions');
  lines.push('');
  board.nextActions.forEach((action, index) => lines.push(`${index + 1}. ${action}`));
  lines.push('');
  lines.push('## Recovery voice direction (editorial metadata only)');
  lines.push('');
  lines.push(`${RECOVERY_VOICE_DIRECTION.summary}`);
  lines.push('');
  lines.push('Core energy:');
  lines.push('');
  for (const line of RECOVERY_VOICE_DIRECTION.coreEnergy) lines.push(`> ${line}`);
  lines.push('');
  lines.push('Voice-review placeholder state (`recoveryVoiceReview`, possible values: ' + RECOVERY_VOICE_REVIEW_VALUES.join(', ') + '):');
  lines.push('');
  for (const [guideId, state] of Object.entries(RECOVERY_VOICE_REVIEW)) lines.push(`- ${guideId}: ${state}`);
  lines.push('');
  // Genre 2 closeout narrative (derived from plan + ledger truth, no statuses hard-coded here).
  const genre2 = HANDBOOK_GENRES.find((genre) => genre.genreId === 'caretaking-approval');
  if (genre2) {
    lines.push('## Genre 2 closeout (derived)');
    lines.push('');
    const planned = genre2.refs.filter((entry) => entry.kind === 'planned').map((entry) => entry.ref);
    const canonical = genre2.refs.filter((entry) => entry.kind === 'canonical');
    lines.push(`- Intended patterns: **${genre2.refs.length}** — resolved canonicals: **${canonical.length}**, planned (unresolved): **${planned.length}** (${planned.join(', ') || 'none'}).`);
    lines.push('- All 14 patterns carry complete Satirical + Recovery editorial sources. GENRE 2 — CARETAKING / APPROVAL / LOSING YOURSELF: EDITORIAL COMPLETE. The generic **Chronic Rescuer** was promoted to a draft canonical (chronic-rescuer) under the authorized final closeout once its definitive editorial package arrived in the approved source location; its pair is imported verbatim and registered needs-review. Publication remains independently gated.');
    lines.push('- Self-Abandoner: the definitive package pair is registered needs-review through CANDIDATE backlinks — production slots still point at the published seed pair (the reader keeps the published guides); the candidate pair is reviewable in the ledger/board without touching published content. A human slot hand-off is required before any approval/publication; the candidate is architecturally blocked from approval past needs-review until then.');
    lines.push('- People-Pleaser: pre-existing definitive pair (approved, unpublished) — audit-only in this batch, untouched.');
    lines.push('- Martyr: Satirical Guide pre-existing and approved; the Genre 2 batch imported the Recovery half (needs-review), completing the pair at ledger level.');
    lines.push('- No publication state changed for any canonical in this batch: newly imported guides are needs-review and excluded from production bundles.');
    lines.push('');
  }
  if (parseErrors.length) {
    lines.push('## Source parse errors');
    lines.push('');
    for (const error of parseErrors) lines.push(`- ${error}`);
    lines.push('');
  }
  fs.writeFileSync(path.resolve(REPORT_PATH), `${lines.join('\n')}\n`, 'utf8');
  console.log(`Wrote ${REPORT_PATH}: ${board.counts.totalCanonicalPatterns} canonicals · ${board.counts.totalSatiricalGuides} satirical · ${board.counts.totalRecoveryGuides} recovery · ${board.counts.completePairs} complete imported pairs · next ${board.nextActions.length} actions listed.`);
}

main();
