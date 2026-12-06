// The editorial publish queue, written from the catalog.
//
// "Ready" is not a second opinion: it is `sketchView(...).canPublish`, the same
// predicate the publish route refuses on. So this file lists exactly what the
// server would accept right now, and the blockers it would name otherwise.
//
// It publishes nothing.
//
// Usage:
//   npx tsx scripts/video-editorial-queue.ts [catalog.json] [out.md]

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { upgradeCatalog } from '../src/lib/video/catalog';
import { editorialQueue } from '../src/lib/video/collectionReview';
import type { VideoCatalogState } from '../src/lib/video/types';

const catalogPath = resolve(process.argv[2] ?? process.env.VIDEO_CATALOG_FILE ?? '.local/video-catalog/studio.json');
const outPath = resolve(process.argv[3] ?? 'docs/video-system/editorial-queue.md');

const state = upgradeCatalog(JSON.parse(readFileSync(catalogPath, 'utf8')) as VideoCatalogState);
const queue = editorialQueue(state);

const line = (cells: (string | number)[]) => `| ${cells.join(' | ')} |`;
const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim();

const ready = queue.collections.filter((entry) => entry.readyCount > 0);
const waiting = queue.collections.filter((entry) => entry.readyCount === 0 && entry.blockedCount > 0);

const md: string[] = [];
md.push('# Editorial publish queue');
md.push('');
md.push(`Generated from \`${catalogPath}\` on ${new Date().toISOString().slice(0, 10)} by \`scripts/video-editorial-queue.ts\`.`);
md.push('');
md.push(
  `**Nothing here is published.** ${queue.readySketchCount} sketch(es) in ${ready.length} collection(s) pass every publish check; ${queue.publishedSketchCount} are already published; ${queue.blockedSketchCount} are blocked.`,
);
md.push('');
md.push('A sketch is ready only when all four gates are open: its render assignment is resolved, a take is selected, that take has a registered file and an approving review, and the sketch has a public explanation. The list is computed by the same function the publish route enforces.');
md.push('');
md.push('## Blockers, most common first');
md.push('');
md.push(line(['Blocker', 'Sketches']));
md.push(line(['---', '---:']));
for (const entry of queue.byBlocker) md.push(line([entry.blocker, entry.count]));
md.push('');
md.push('## Ready to publish');
md.push('');
if (ready.length === 0) {
  md.push('Nothing is publishable yet. The blockers above are the whole distance.');
} else {
  for (const entry of ready) {
    md.push(`### ${oneLine(entry.title)} (${entry.kind}, ${entry.confidence})`);
    md.push('');
    md.push(line(['Code', 'Title', 'State']));
    md.push(line(['---', '---', '---']));
    for (const sketch of entry.sketches) {
      md.push(line([sketch.code, oneLine(sketch.title), sketch.readiness]));
    }
    md.push('');
  }
}
md.push('## Waiting');
md.push('');
if (waiting.length === 0) {
  md.push('Every collection has at least one ready sketch.');
} else {
  md.push(line(['Collection', 'Ready', 'Published', 'Blocked', 'What is missing']));
  md.push(line(['---', '---:', '---:', '---:', '---']));
  for (const entry of waiting) {
    const blockers = entry.blockers.map((blocker) => `${blocker.blocker} (${blocker.count})`).join('; ');
    md.push(line([oneLine(entry.title), entry.readyCount, entry.publishedCount, entry.blockedCount, blockers]));
  }
}
md.push('');
md.push('## Per-sketch detail');
md.push('');
for (const entry of queue.collections) {
  if (entry.blockedCount === 0 && entry.readyCount === 0) continue;
  md.push(`### ${oneLine(entry.title)}`);
  md.push('');
  md.push(line(['Code', 'State', 'Availability', 'Blockers']));
  md.push(line(['---', '---', '---', '---']));
  for (const sketch of entry.sketches) {
    if (sketch.readiness === 'published') continue;
    md.push(line([sketch.code, sketch.readiness, sketch.availability, sketch.blockers.join('; ') || '—']));
  }
  md.push('');
}

writeFileSync(outPath, `${md.join('\n')}\n`, 'utf8');
console.log(`wrote ${outPath}`);
console.log(`  ready ${queue.readySketchCount} · published ${queue.publishedSketchCount} · blocked ${queue.blockedSketchCount}`);
for (const entry of queue.byBlocker) console.log(`  ${entry.count.toString().padStart(4)}  ${entry.blocker}`);
