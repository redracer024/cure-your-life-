// AUDIT-GUIDE-SECTION-LINKS — non-mutating coverage report for semantic
// Brutal ⇄ Recovery section links (Guide Experience Foundation §17–§18).
//
// Inspects every definitive imported Satirical + Recovery pair in
// content-import/pattern-handbooks/ and every editorial link file in
// content-import/guide-section-links/, then reports per pattern:
//   brutal section count · recovery section count · reviewed mappings ·
//   suggested mappings · unmapped brutal sections · unmapped recovery
//   sections · invalid ids · duplicate mappings · orphan links
//
// Exit policy (§76): coverage never fails the run — editorial mappings are
// allowed to be incomplete. The run fails ONLY on structural damage:
// invalid section references, duplicate mappings, or malformed link files.
//
// Outputs (both written every run):
//   docs/guide-section-link-status.md
//   content-import/guide-section-links/status.json

import * as fs from 'node:fs';
import * as path from 'node:path';

import { PATTERN_DYNAMICS_CATALOG, KNOWN_PRACTICE_IDS } from '../src/lib/patterns/catalog';
import { parseHandbookFile, type HandbookImportContext } from '../src/lib/patterns/handbookImport';
import { parseGuideSectionLinkFile } from '../src/lib/guideLinks/format';
import {
  HANDBOOK_IMPORT_DIR,
  discoverHandbookSources,
} from '../content-import/pattern-library/handbookSourceDiscovery';

const LINK_DIR = path.resolve('content-import/guide-section-links');
const MD_OUT = path.resolve('docs/guide-section-link-status.md');
const JSON_OUT = path.join(LINK_DIR, 'status.json');
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface SectionRef {
  id: string;
  heading: string;
}

interface GuideInfo {
  guideId: string;
  contentType: 'brutal-guide' | 'recovery-guide';
  sections: SectionRef[];
}

export interface PatternLinkReport {
  patternId: string;
  patternTitle: string;
  brutalGuideIds: string[];
  recoveryGuideIds: string[];
  brutalSectionCount: number;
  recoverySectionCount: number;
  reviewedMappings: number;
  suggestedMappings: number;
  unmappedLinks: number;
  unmappedBrutalSectionIds: string[];
  unmappedRecoverySectionIds: string[];
  /** Structural damage — each entry fails the run. */
  invalidRefs: string[];
  duplicateMappings: string[];
  /** Link files pointing at patterns with no complete imported pair. */
  orphanLinks: string[];
}

export interface GuideLinkAudit {
  generatedAt: string;
  pairedPatternCount: number;
  unpairedBrutalGuideIds: string[];
  unpairedRecoveryGuideIds: string[];
  malformedLinkFiles: string[];
  parseWarnings: string[];
  patterns: PatternLinkReport[];
  totals: {
    brutalSections: number;
    recoverySections: number;
    reviewedMappings: number;
    suggestedMappings: number;
    unmappedLinks: number;
    unmappedBrutalSections: number;
    unmappedRecoverySections: number;
    invalidRefs: number;
    duplicateMappings: number;
    orphanLinks: number;
  };
}

function importContext(): HandbookImportContext {
  return {
    knownPatternIds: new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((pattern) => pattern.id)),
    knownAnimalIds: new Set(PATTERN_DYNAMICS_CATALOG.animals.map((animal) => animal.id)),
    knownPracticeIds: KNOWN_PRACTICE_IDS,
    existingGuideIds: new Set(
      [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.id),
    ),
    existingGuideSlugs: new Set(
      [...PATTERN_DYNAMICS_CATALOG.brutalGuides, ...PATTERN_DYNAMICS_CATALOG.recoveryGuides].map((guide) => guide.slug),
    ),
  };
}

/** Loads every imported manuscript and groups the guides by pattern id. */
function loadGuidesByPattern(context: HandbookImportContext, parseWarnings: string[]): Map<string, GuideInfo[]> {
  const byPattern = new Map<string, GuideInfo[]>();
  for (const source of discoverHandbookSources(HANDBOOK_IMPORT_DIR)) {
    const parsed = parseHandbookFile(source.fileName, source.raw, context);
    if (parsed.status !== 'valid' || !parsed.record) {
      parseWarnings.push(`${source.fileName}: skipped (${parsed.errors.map((issue) => issue.code).join(', ') || 'invalid'})`);
      continue;
    }
    const guide = parsed.record.guide;
    const info: GuideInfo = {
      guideId: guide.id,
      contentType: parsed.record.contentType,
      sections: guide.sections.map((section) => ({ id: section.id, heading: section.heading })),
    };
    for (const patternId of guide.patternIds) {
      const list = byPattern.get(patternId) ?? [];
      list.push(info);
      byPattern.set(patternId, list);
    }
  }
  return byPattern;
}

function loadLinkFiles(): { files: unknown[]; names: string[] } {
  if (!fs.existsSync(LINK_DIR)) return { files: [], names: [] };
  const names = fs
    .readdirSync(LINK_DIR)
    .filter((name) => name.endsWith('.json') && name !== 'status.json')
    .sort();
  return { files: names.map((name) => JSON.parse(fs.readFileSync(path.join(LINK_DIR, name), 'utf8')) as unknown), names };
}

export function runGuideLinkAudit(): GuideLinkAudit {
  const parseWarnings: string[] = [];
  const guidesByPattern = loadGuidesByPattern(importContext(), parseWarnings);
  const { files: linkFiles, names: linkNames } = loadLinkFiles();

  const patterns: PatternLinkReport[] = [];
  const malformedLinkFiles: string[] = [];
  const reportedPatterns = new Set<string>();
  const unpairedBrutal: string[] = [];
  const unpairedRecovery: string[] = [];

  // Guides whose pattern has no complete pair (report-only context).
  for (const [patternId, guides] of guidesByPattern) {
    const hasBrutal = guides.some((guide) => guide.contentType === 'brutal-guide');
    const hasRecovery = guides.some((guide) => guide.contentType === 'recovery-guide');
    if (hasBrutal && !hasRecovery) unpairedBrutal.push(patternId);
    if (!hasBrutal && hasRecovery) unpairedRecovery.push(patternId);
  }

  linkFiles.forEach((raw, index) => {
    const fileName = linkNames[index] ?? `file-${index}`;
    const parsed = parseGuideSectionLinkFile(raw);
    if (parsed.issues.length > 0) {
      malformedLinkFiles.push(`${fileName}: ${parsed.issues.join('; ')}`);
    }
    const file = parsed.file;
    if (!file) return;

    const guides = guidesByPattern.get(file.patternId) ?? [];
    const brutalGuides = guides.filter((guide) => guide.contentType === 'brutal-guide');
    const recoveryGuides = guides.filter((guide) => guide.contentType === 'recovery-guide');
    const invalidRefs: string[] = [];
    const duplicateMappings: string[] = [];
    const orphanLinks: string[] = [];

    if (brutalGuides.length === 0 || recoveryGuides.length === 0) {
      orphanLinks.push(
        `${file.patternId}: link file exists without a complete imported pair (brutal: ${brutalGuides.length}, recovery: ${recoveryGuides.length})`,
      );
    }
    if (file.brutalGuideId && !brutalGuides.some((guide) => guide.guideId === file.brutalGuideId)) {
      invalidRefs.push(`brutalGuideId "${file.brutalGuideId}" does not match any imported brutal guide for ${file.patternId}`);
    }
    if (file.recoveryGuideId && !recoveryGuides.some((guide) => guide.guideId === file.recoveryGuideId)) {
      invalidRefs.push(`recoveryGuideId "${file.recoveryGuideId}" does not match any imported recovery guide for ${file.patternId}`);
    }

    const brutalSectionIds = new Set(brutalGuides.flatMap((guide) => guide.sections.map((section) => section.id)));
    const recoverySectionIds = new Set(recoveryGuides.flatMap((guide) => guide.sections.map((section) => section.id)));
    const originsSeen = new Set<string>();

    for (const link of file.links) {
      if (originsSeen.has(link.brutalSectionId)) duplicateMappings.push(link.brutalSectionId);
      originsSeen.add(link.brutalSectionId);
      if (!SLUG_RE.test(link.brutalSectionId)) invalidRefs.push(`malformed brutal id "${link.brutalSectionId}"`);
      else if (brutalSectionIds.size > 0 && !brutalSectionIds.has(link.brutalSectionId)) {
        invalidRefs.push(`brutal section "${link.brutalSectionId}" not found in the imported brutal guide(s)`);
      }
      for (const recoveryId of link.recoverySectionIds) {
        if (!SLUG_RE.test(recoveryId)) invalidRefs.push(`malformed recovery id "${recoveryId}"`);
        else if (recoverySectionIds.size > 0 && !recoverySectionIds.has(recoveryId)) {
          invalidRefs.push(`recovery section "${recoveryId}" not found in the imported recovery guide(s)`);
        }
      }
    }

    const linkedOrigins = new Set(file.links.filter((link) => link.status !== 'unmapped').map((link) => link.brutalSectionId));
    const linkedTargets = new Set(
      file.links.filter((link) => link.status !== 'unmapped').flatMap((link) => link.recoverySectionIds),
    );

    const patternTitle =
      PATTERN_DYNAMICS_CATALOG.patterns.find((pattern) => pattern.id === file.patternId)?.title ?? file.patternId;

    patterns.push({
      patternId: file.patternId,
      patternTitle,
      brutalGuideIds: brutalGuides.map((guide) => guide.guideId),
      recoveryGuideIds: recoveryGuides.map((guide) => guide.guideId),
      brutalSectionCount: brutalSectionIds.size,
      recoverySectionCount: recoverySectionIds.size,
      reviewedMappings: file.links.filter((link) => link.status === 'reviewed').length,
      suggestedMappings: file.links.filter((link) => link.status === 'suggested').length,
      unmappedLinks: file.links.filter((link) => link.status === 'unmapped').length,
      unmappedBrutalSectionIds: [...brutalSectionIds].filter((id) => !linkedOrigins.has(id)),
      unmappedRecoverySectionIds: [...recoverySectionIds].filter((id) => !linkedTargets.has(id)),
      invalidRefs,
      duplicateMappings,
      orphanLinks,
    });
    reportedPatterns.add(file.patternId);
  });

  const totals = patterns.reduce(
    (accumulator, report) => ({
      brutalSections: accumulator.brutalSections + report.brutalSectionCount,
      recoverySections: accumulator.recoverySections + report.recoverySectionCount,
      reviewedMappings: accumulator.reviewedMappings + report.reviewedMappings,
      suggestedMappings: accumulator.suggestedMappings + report.suggestedMappings,
      unmappedLinks: accumulator.unmappedLinks + report.unmappedLinks,
      unmappedBrutalSections: accumulator.unmappedBrutalSections + report.unmappedBrutalSectionIds.length,
      unmappedRecoverySections: accumulator.unmappedRecoverySections + report.unmappedRecoverySectionIds.length,
      invalidRefs: accumulator.invalidRefs + report.invalidRefs.length,
      duplicateMappings: accumulator.duplicateMappings + report.duplicateMappings.length,
      orphanLinks: accumulator.orphanLinks + report.orphanLinks.length,
    }),
    {
      brutalSections: 0,
      recoverySections: 0,
      reviewedMappings: 0,
      suggestedMappings: 0,
      unmappedLinks: 0,
      unmappedBrutalSections: 0,
      unmappedRecoverySections: 0,
      invalidRefs: 0,
      duplicateMappings: 0,
      orphanLinks: 0,
    },
  );

  return {
    generatedAt: new Date().toISOString(),
    pairedPatternCount: patterns.filter((report) => report.brutalGuideIds.length > 0 && report.recoveryGuideIds.length > 0).length,
    unpairedBrutalGuideIds: unpairedBrutal.sort(),
    unpairedRecoveryGuideIds: unpairedRecovery.sort(),
    malformedLinkFiles,
    parseWarnings,
    patterns: patterns.sort((a, b) => a.patternId.localeCompare(b.patternId)),
    totals,
  };
}

function toMarkdown(audit: GuideLinkAudit): string {
  const lines: string[] = [];
  lines.push('# Guide Section Link Status');
  lines.push('');
  lines.push(`Generated by \`npm run audit:guide-links\` — ${audit.generatedAt}. Do not hand-edit; this file is rewritten on every run.`);
  lines.push('');
  lines.push('## What a section link is');
  lines.push('');
  lines.push('Brutal and Recovery are two views of the same pattern. A **section link** records that a Brutal chapter and one or more Recovery chapters are about the same problem, so the [Brutal | Recovery] switch can keep the reader on that problem instead of dropping them at the top of the other book. Links live in `content-import/guide-section-links/*.json` and never touch manuscript prose.');
  lines.push('');
  lines.push('## Status meanings');
  lines.push('');
  lines.push('| Status | Meaning | Used at runtime |');
  lines.push('| --- | --- | --- |');
  lines.push('| `reviewed` | A human confirmed the pairing against both books. | Yes — the switch lands on it. |');
  lines.push('| `suggested` | A candidate pairing that nobody has confirmed. | Development preview only; production ignores it. |');
  lines.push('| `unmapped` | Recorded but with no target yet. | No — falls back (structural equivalent when both books share a section count, otherwise the other guide’s top). |');
  lines.push('');
  lines.push('## Coverage');
  lines.push('');
  lines.push('| Pattern | Brutal sections | Recovery sections | Reviewed | Suggested | Unmapped brutal | Unmapped recovery |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const report of audit.patterns) {
    lines.push(
      `| ${report.patternTitle} (${report.patternId}) | ${report.brutalSectionCount} | ${report.recoverySectionCount} | ${report.reviewedMappings} | ${report.suggestedMappings} | ${report.unmappedBrutalSectionIds.length} | ${report.unmappedRecoverySectionIds.length} |`,
    );
  }
  if (audit.patterns.length === 0) lines.push('| _no link files yet_ | | | | | | |');
  lines.push('');
  lines.push(
    `Totals — brutal sections: **${audit.totals.brutalSections}**, recovery sections: **${audit.totals.recoverySections}**, reviewed mappings: **${audit.totals.reviewedMappings}**, suggested: **${audit.totals.suggestedMappings}**, unmapped brutal sections: **${audit.totals.unmappedBrutalSections}**, unmapped recovery sections: **${audit.totals.unmappedRecoverySections}**.`,
  );
  lines.push('');
  lines.push('The toggle works with zero mappings: an unmapped pattern simply switches to the other mode’s structural equivalent or beginning. Coverage grows with editorial batches; it is never a release gate.');
  lines.push('');
  lines.push('## Per-pattern detail');
  lines.push('');
  for (const report of audit.patterns) {
    lines.push(`### ${report.patternTitle} (\`${report.patternId}\`)`);
    lines.push('');
    lines.push(`- Brutal guides: ${report.brutalGuideIds.map((id) => `\`${id}\``).join(', ') || '—'}`);
    lines.push(`- Recovery guides: ${report.recoveryGuideIds.map((id) => `\`${id}\``).join(', ') || '—'}`);
    lines.push(`- Reviewed: ${report.reviewedMappings} · Suggested: ${report.suggestedMappings} · Unmapped link entries: ${report.unmappedLinks}`);
    if (report.unmappedBrutalSectionIds.length > 0) {
      lines.push(`- Unmapped Brutal sections: ${report.unmappedBrutalSectionIds.map((id) => `\`${id}\``).join(', ')}`);
    }
    if (report.unmappedRecoverySectionIds.length > 0) {
      lines.push(`- Unmapped Recovery sections: ${report.unmappedRecoverySectionIds.map((id) => `\`${id}\``).join(', ')}`);
    }
    for (const issue of [...report.invalidRefs, ...report.duplicateMappings, ...report.orphanLinks]) {
      lines.push(`- ⚠ ${issue}`);
    }
    lines.push('');
  }
  lines.push('## Adding a mapping (editorial)');
  lines.push('');
  lines.push('Create or extend `content-import/guide-section-links/<pattern-id>.json` — no TypeScript changes needed:');
  lines.push('');
  lines.push('```json');
  lines.push('{');
  lines.push('  "patternId": "the-chronic-interrupter",');
  lines.push('  "links": [');
  lines.push('    {');
  lines.push('      "brutal": "chapter-1-predict-the-ending",');
  lines.push('      "recovery": ["chapter-5-hear-enough-to-check-your-prediction", "chapter-1-notice-which-interruption-you-use"],');
  lines.push('      "primary": "chapter-5-hear-enough-to-check-your-prediction",');
  lines.push('      "status": "reviewed"');
  lines.push('    }');
  lines.push('  ]');
  lines.push('}');
  lines.push('```');
  lines.push('');
  lines.push('- `recovery` accepts one id or many — one-to-many is normal (one satire chapter can cover several recovery chapters).');
  lines.push('- `primary` must be one of the ids in `recovery`; it is where the switch lands first.');
  lines.push('- Start entries as `suggested`; a human who reads both books flips them to `reviewed`. Never mark reviewed from chapter indexes alone.');
  lines.push('- Section ids are derived from the manuscript headings, lowercase, punctuation collapsed to `-` (`Chapter 1: Predict the Ending` → `chapter-1-predict-the-ending`).');
  lines.push('- `npm run audit:guide-links` re-generates this file and `content-import/guide-section-links/status.json`, and fails only on invalid references, duplicate mappings, or malformed files.');
  lines.push('');
  if (audit.malformedLinkFiles.length > 0 || audit.parseWarnings.length > 0) {
    lines.push('## Warnings');
    lines.push('');
    for (const issue of audit.malformedLinkFiles) lines.push(`- ⚠ malformed link file: ${issue}`);
    for (const warning of audit.parseWarnings) lines.push(`- ⚠ ${warning}`);
    lines.push('');
  }
  return lines.join('\n');
}

function main(): void {
  const audit = runGuideLinkAudit();
  fs.writeFileSync(MD_OUT, `${toMarkdown(audit)}\n`, 'utf8');
  fs.writeFileSync(JSON_OUT, `${JSON.stringify(audit, null, 2)}\n`, 'utf8');

  const structuralFailures = [
    ...audit.malformedLinkFiles.map((issue) => `malformed link file — ${issue}`),
    ...audit.patterns.flatMap((report) => [
      ...report.invalidRefs.map((issue) => `${report.patternId}: ${issue}`),
      ...report.duplicateMappings.map((issue) => `${report.patternId}: duplicate mapping for ${issue}`),
      ...report.orphanLinks.map((issue) => `${report.patternId}: orphan link — ${issue}`),
    ]),
  ];

  console.log(`guide-section-link audit — ${audit.patterns.length} link file(s) across ${audit.pairedPatternCount} paired pattern(s)`);
  console.log(`  reviewed mappings: ${audit.totals.reviewedMappings} · suggested: ${audit.totals.suggestedMappings}`);
  console.log(`  unmapped brutal sections: ${audit.totals.unmappedBrutalSections} · unmapped recovery sections: ${audit.totals.unmappedRecoverySections}`);
  console.log(`  unpaired imported guides — brutal: ${audit.unpairedBrutalGuideIds.length}, recovery: ${audit.unpairedRecoveryGuideIds.length}`);
  console.log(`  wrote ${path.relative(process.cwd(), MD_OUT)} and ${path.relative(process.cwd(), JSON_OUT)}`);

  if (structuralFailures.length > 0) {
    console.error('\nSTRUCTURAL FAILURES (coverage is not a gate, these are):');
    for (const failure of structuralFailures) console.error(`  ✗ ${failure}`);
    process.exitCode = 1;
    return;
  }
  console.log('  no invalid references, duplicate mappings, or malformed link files.');
}

const isCli = process.argv[1] && path.basename(process.argv[1]) === 'audit-guide-section-links.ts';
if (isCli) main();
