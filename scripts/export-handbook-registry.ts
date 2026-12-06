// EXPORT THE HANDBOOK REGISTRY — a snapshot the Linux studio can resolve against.
//
//   npx tsx scripts/export-handbook-registry.ts --out /path/registry.json
//
// The studio needs the website's identity model (which pattern ids exist, which
// guide serves each pattern, which chapters a manuscript really has) without
// checking out this repository at runtime. This writes that model as JSON:
//
//   { source, loaded_at, handbooks: [...], superseded: [...] }
//
// It uses the authoritative resolution (`handbookGuideRegistry`), so a guide id
// with two editions exports the one this site serves, and the withheld edition
// is listed apart. Identity problems are reported and make the export fail: a
// snapshot with an ambiguous guide is worse than no snapshot.

import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  HANDBOOK_DIR,
  describeResolution,
  loadHandbookGuideRegistry,
  manifestHandbookRefs,
} from '../content-import/pattern-library/handbookGuideRegistry';

function main(): void {
  const argv = process.argv.slice(2);
  const outIndex = argv.indexOf('--out');
  if (outIndex < 0 || !argv[outIndex + 1]) {
    console.error('--out <path> is required');
    process.exitCode = 2;
    return;
  }
  const out = resolve(argv[outIndex + 1]!);

  const resolution = loadHandbookGuideRegistry();
  console.log(describeResolution(resolution));
  if (resolution.problems.length > 0) {
    console.error('Refusing to export: the manuscripts do not resolve.');
    for (const problem of resolution.problems) console.error(` - ${problem.code} ${problem.guideId ?? ''}: ${problem.detail}`);
    process.exitCode = 1;
    return;
  }

  const handbooks = manifestHandbookRefs(resolution).map((ref) => ({
    guide_id: ref.guideId,
    slug: ref.slug,
    content_type: ref.contentType,
    pattern_ids: ref.patternIds,
    chapters: ref.chapters,
    title: '',
    version: 1,
    content_status: '',
  }));

  const payload = {
    source: resolve(HANDBOOK_DIR),
    loaded_at: new Date().toISOString(),
    handbooks,
    superseded: resolution.superseded.map((edition) => ({
      guide_id: edition.guideId,
      slug: edition.fileName.replace(/\.md$/, ''),
      content_type: '',
      pattern_ids: [],
      chapters: [],
      title: edition.label,
      version: 0,
      content_status: 'superseded',
    })),
  };
  writeFileSync(out, `${JSON.stringify(payload, null, 2)}\n`);
  const patterns = new Set(handbooks.flatMap((ref) => ref.pattern_ids));
  console.log(
    `wrote ${out}: ${handbooks.length} handbooks, ${patterns.size} patterns, ${payload.superseded.length} superseded`,
  );
}

main();
