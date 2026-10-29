// CHECK-HANDBOOK-IMPORT-READINESS — non-mutating editorial validator (§27–§28).
//
// Reports, for every candidate source in the SINGLE approved import location
// (content-import/pattern-handbooks/, fixtures/ excluded):
//   source filename · declared/inferred pattern · guide kind · body markers ·
//   title · subtitle · source hash (sha256 of raw file + normalized body
//   hash) · canonical target resolution · duplicate source conflicts ·
//   paired-guide presence · already-imported state · metadata conflicts ·
//   readiness verdict.
//
// NO WRITES by default. `--json` prints the same report as JSON for
// dashboard/report generation. There is NO auto-import: this tool only says
// READY / NOT READY / ALREADY IMPORTED / BLOCKED. Import remains an explicit
// editorial action; nothing here mutates canonical data, the ledger, or any
// source file.

import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS } from '../src/lib/patterns/catalog';
import { parseHandbookFile, type HandbookImportContext } from '../src/lib/patterns/handbookImport';
import { parseEditorialStatusLedger } from '../src/lib/patterns/editorialPromotion';
import { normalizedBodyHash } from '../src/lib/patterns/handbookHash';
import { HANDBOOK_IMPORT_DIR, discoverHandbookSources, summarizeSourceLayers } from '../content-import/pattern-library/handbookSourceDiscovery';
import { EDITORIAL_STATUS_FILE } from '../src/lib/patterns/editorialPromotion';

export type ReadinessVerdict = 'READY' | 'NOT READY' | 'ALREADY IMPORTED' | 'BLOCKED';

export interface ReadinessReport {
  fileName: string;
  relativePath: string;
  guideKind: 'satirical (brutal-guide)' | 'recovery-guide' | 'unknown';
  declaredPatternIds: string[];
  unresolvedPatternIds: string[];
  title: string | null;
  subtitle: string | null;
  rawFileSha256: string;
  normalizedBodySha256: string | null;
  bodyMarkers: { satirical: boolean; recovery: boolean; note: string };
  canonicalTargetResolved: boolean;
  duplicateSourceConflicts: string[];
  pairedGuidePresent: boolean;
  pairedGuideNote: string;
  alreadyImported: boolean;
  metadataConflicts: string[];
  parseErrors: string[];
  parseWarnings: string[];
  readiness: ReadinessVerdict;
}

function importContext(): HandbookImportContext {
  return {
    knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
    knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    existingGuideIds: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id)),
    existingGuideSlugs: new Set([...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug)),
  };
}

function loadLedger(): ReturnType<typeof parseEditorialStatusLedger> {
  const resolved = path.resolve(EDITORIAL_STATUS_FILE);
  if (!fs.existsSync(resolved)) return parseEditorialStatusLedger(null);
  return parseEditorialStatusLedger(fs.readFileSync(resolved, 'utf8'));
}

export function buildReadinessReports(dir: string = HANDBOOK_IMPORT_DIR): ReadinessReport[] {
  const context = importContext();
  const ledgerResult = loadLedger();
  const ledgerEntries = ledgerResult.status === 'ok' ? ledgerResult.ledger.entries : [];
  const catalogGuides = [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides];

  // authoritative imported records: files named by the ledger (sourceFile)
  const importedByFile = new Set(ledgerEntries.map((entry) => entry.sourceFile));
  const importedGuideIds = new Set(ledgerEntries.map((entry) => entry.guideId));

  const sources = discoverHandbookSources(dir);
  const parsedById = new Map<string, number>(); // declared guide id -> source index
  const reports: ReadinessReport[] = [];

  sources.forEach((source, index) => {
    const rawSha = createHash('sha256').update(source.raw, 'utf8').digest('hex');
    const layers = summarizeSourceLayers(source.raw);
    const result = parseHandbookFile(source.fileName, source.raw, context);
    const guide = result.record?.guide;
    const contentType = result.record?.contentType ?? null;
    const kind: ReadinessReport['guideKind'] =
      contentType === 'brutal-guide' ? 'satirical (brutal-guide)' : contentType === 'recovery-guide' ? 'recovery-guide' : 'unknown';

    const declaredPatternIds = guide ? [...guide.patternIds] : [];
    const unresolvedPatternIds = declaredPatternIds.filter((id) => !context.knownPatternIds.has(id));

    const markerNote =
      layers.satiricalComplete && layers.recoveryComplete
        ? 'both layer markers present'
        : layers.satiricalComplete || layers.recoveryComplete
          ? 'partial layer markers present (not required when frontmatter is complete)'
          : 'no body markers (frontmatter-driven readiness — not required)';

    // duplicate conflicts: same declared guide id seen in another discovered
    // file, or already an existing catalog guide id.
    const duplicateConflicts: string[] = [];
    if (guide) {
      const priorIndex = parsedById.get(guide.id);
      if (priorIndex !== undefined) duplicateConflicts.push(`guide id ${guide.id} also declared by ${sources[priorIndex].fileName}`);
      else parsedById.set(guide.id, index);
      if (catalogGuides.some((entry) => entry.id === guide.id)) duplicateConflicts.push(`guide id ${guide.id} already exists in the shipped catalog`);
      if (catalogGuides.some((entry) => entry.slug === guide.slug)) duplicateConflicts.push(`guide slug ${guide.slug} already exists in the shipped catalog`);
    }

    // already imported? ledger names this source file (or its guide id).
    const alreadyImported = importedByFile.has(source.fileName) || (guide ? importedGuideIds.has(guide.id) : false);

    // paired-guide presence: an authoritative (imported or shipped) guide of
    // the opposite kind targeting the same canonical pattern.
    let pairedGuidePresent = false;
    let pairedGuideNote = 'no canonical target to pair against';
    if (guide && contentType) {
      const opposite: 'brutal-guide' | 'recovery-guide' = contentType === 'brutal-guide' ? 'recovery-guide' : 'brutal-guide';
      const shippedOpposite = catalogGuides.filter(
        (entry) =>
          (opposite === 'brutal-guide' ? 'disclaimer' in entry : 'coreTheme' in entry) &&
          entry.patternIds.some((id) => declaredPatternIds.includes(id)),
      );
      const ledgerOppositeSourceFiles = ledgerEntries.filter((entry) => entry.contentType === opposite).map((entry) => entry.sourceFile);
      pairedGuidePresent = shippedOpposite.length > 0 || ledgerOppositeSourceFiles.length > 0;
      pairedGuideNote = shippedOpposite.length > 0
        ? `shipped ${opposite} covers this pattern (${shippedOpposite.map((entry) => entry.id).join(', ')})`
        : ledgerOppositeSourceFiles.length > 0
          ? `imported ${opposite} present (${ledgerOppositeSourceFiles.join(', ')})`
          : `no ${opposite} found for ${declaredPatternIds.join(', ') || 'unresolved pattern'}`;
    }

    const metadataConflicts: string[] = [];
    if (guide) {
      if (guide.published) metadataConflicts.push('frontmatter claims published:true — import contract requires draft/not-published');
      if (guide.contentStatus !== 'draft') metadataConflicts.push(`frontmatter contentStatus is '${guide.contentStatus}' — import contract requires 'draft'`);
      if (!guide.editorialReviewRequired) metadataConflicts.push('editorialReviewRequired missing — import contract requires it');
    }

    const parseErrors = result.errors.map((issue) => `${issue.code}: ${issue.detail}`);
    const parseWarnings = result.warnings.map((issue) => `${issue.code}: ${issue.detail}`);

    let readiness: ReadinessVerdict;
    if (alreadyImported) readiness = 'ALREADY IMPORTED';
    else if (parseErrors.length > 0 || duplicateConflicts.length > 0 || metadataConflicts.length > 0 || unresolvedPatternIds.length > 0) readiness = 'BLOCKED';
    else if (result.status === 'valid') readiness = 'READY';
    else readiness = 'NOT READY';

    reports.push({
      fileName: source.fileName,
      relativePath: source.relativePath,
      guideKind: kind,
      declaredPatternIds,
      unresolvedPatternIds,
      title: guide?.title ?? null,
      subtitle: guide?.subtitle ?? null,
      rawFileSha256: rawSha,
      normalizedBodySha256: result.status === 'valid' ? normalizedBodyHash(source.raw) : null,
      bodyMarkers: { satirical: layers.satiricalComplete, recovery: layers.recoveryComplete, note: markerNote },
      canonicalTargetResolved: declaredPatternIds.length > 0 && unresolvedPatternIds.length === 0,
      duplicateSourceConflicts: duplicateConflicts,
      pairedGuidePresent,
      pairedGuideNote,
      alreadyImported,
      metadataConflicts,
      parseErrors,
      parseWarnings,
      readiness,
    });
  });

  return reports;
}

function main(): void {
  const json = process.argv.includes('--json');
  const reports = buildReadinessReports();
  if (json) {
    console.log(JSON.stringify({ generatedAt: new Date().toISOString(), importDir: HANDBOOK_IMPORT_DIR, reports }, null, 2));
    return;
  }
  console.log(`Handbook import readiness — ${reports.length} candidate source(s) in ${HANDBOOK_IMPORT_DIR} (fixtures excluded). NO WRITES performed.\n`);
  for (const report of reports) {
    console.log(`— ${report.fileName} [${report.readiness}]`);
    console.log(`  kind: ${report.guideKind} · patterns: ${report.declaredPatternIds.join(', ') || '—'}${report.unresolvedPatternIds.length ? ` (UNRESOLVED: ${report.unresolvedPatternIds.join(', ')})` : ''}`);
    console.log(`  title: ${report.title ?? '—'}${report.subtitle ? ` — ${report.subtitle}` : ''}`);
    console.log(`  sha256(raw): ${report.rawFileSha256.slice(0, 16)}… · sha256(normalized body): ${report.normalizedBodySha256?.slice(0, 16) ?? '—'}…`);
    console.log(`  markers: ${report.bodyMarkers.note}`);
    console.log(`  pair: ${report.pairedGuideNote}`);
    if (report.duplicateSourceConflicts.length) console.log(`  DUPLICATE CONFLICTS: ${report.duplicateSourceConflicts.join('; ')}`);
    if (report.metadataConflicts.length) console.log(`  METADATA CONFLICTS: ${report.metadataConflicts.join('; ')}`);
    if (report.parseErrors.length) console.log(`  PARSE ERRORS: ${report.parseErrors.join('; ')}`);
    if (report.parseWarnings.length) console.log(`  warnings: ${report.parseWarnings.join('; ')}`);
  }
  const counts = reports.reduce<Record<string, number>>((acc, report) => {
    acc[report.readiness] = (acc[report.readiness] ?? 0) + 1;
    return acc;
  }, {});
  console.log(`\nVerdicts: ${Object.entries(counts).map(([verdict, count]) => `${verdict}=${count}`).join(' · ') || 'none'}`);
}

const isCli = process.argv[1] && path.basename(process.argv[1]) === 'check-handbook-import-readiness.ts';
if (isCli) main();
