/**
 * Handbook guide registry — which manuscript a guide id resolves to.
 *
 * The rule under test is that resolution is DECLARED (editorial ledger +
 * handbookEditions), never inferred from filename order, and that anything
 * undeclared is reported instead of chosen:
 *
 *   1. alternate editions: two sources for one guide id resolve to the declared
 *      primary, the other is withheld and named;
 *   2. duplicate sources: two files with no declaration are an ambiguous
 *      identity — the guide is withheld and the fault is reported;
 *   3. missing primary declarations: a ledger/edition naming a file that is not
 *      on disk, or two declarations that disagree, resolve to nothing;
 *   4. source filename reordering: the same files in a different order (and with
 *      the superseded edition sorting first) produce the identical registry;
 *   5. the real corpus: the Martyr resolves to its 18-chapter second edition, the
 *      corpus totals 1,242 numbered chapters, and NO other handbook's identity
 *      changes when compared with the old first-in-filename-order rule.
 *
 * Run: npx tsx tests/handbook-guide-registry.ts
 */
import {
  loadHandbookGuideRegistry,
  resolveGuideIdentities,
  type HandbookSourceFile,
} from '../content-import/pattern-library/handbookGuideRegistry';
import { handbookEditionsFor } from '../src/lib/patterns/handbookEditions';

let failures = 0;
function assert(name: string, cond: boolean, extra = '') {
  if (!cond) {
    failures += 1;
    console.error(`FAIL ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

function source(fileName: string, guideId: string, chapters: number[], patternId = 'martyr'): HandbookSourceFile {
  return {
    fileName,
    guideId,
    contentType: 'brutal-guide',
    patternIds: [patternId],
    chapters,
    slug: fileName.replace(/\.md$/, ''),
  };
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);

/** The real Martyr pair, as the repository holds them. */
const FIRST_EDITION = source('look-what-i-did-for-you.md', 'brutal-martyr-ledger', range(1, 16));
const SECOND_EDITION = source(
  'the-complete-morons-handbook-to-behavioral-martyrdom.md',
  'brutal-martyr-ledger',
  range(1, 18),
);
const MARTYR_EDITIONS = handbookEditionsFor('brutal-martyr-ledger');
const MARTYR_LEDGER = [
  { guideId: 'brutal-martyr-ledger', sourceFile: 'the-complete-morons-handbook-to-behavioral-martyrdom.md' },
];

// ---- 1. alternate editions --------------------------------------------------

{
  const resolution = resolveGuideIdentities({
    sources: [FIRST_EDITION, SECOND_EDITION],
    ledger: MARTYR_LEDGER,
    editions: [{ guideId: 'brutal-martyr-ledger', editions: MARTYR_EDITIONS }],
  });
  assert('the edition pair resolves without a problem', resolution.problems.length === 0, JSON.stringify(resolution.problems));
  assert('exactly one guide is served', resolution.guides.length === 1, String(resolution.guides.length));
  assert('the served edition is the declared primary', resolution.primaryByGuideId.get('brutal-martyr-ledger') === SECOND_EDITION.fileName);
  assert('the served edition brings its 18 chapters', resolution.byGuideId.get('brutal-martyr-ledger')?.chapters.length === 18);
  assert('the earlier edition is withheld', resolution.superseded.length === 1 && resolution.superseded[0]?.fileName === FIRST_EDITION.fileName);
  assert('and it is named, not silently dropped', resolution.superseded[0]?.label === 'First edition', String(resolution.superseded[0]?.label));
  assert('the withheld file is not served under the guide id', !resolution.guides.some((guide) => guide.sourcePath.includes(FIRST_EDITION.fileName)));
}

// ---- 2. duplicate sources ---------------------------------------------------

{
  const resolution = resolveGuideIdentities({
    sources: [FIRST_EDITION, SECOND_EDITION],
    ledger: [],
    editions: [],
  });
  assert('two sources with no declaration are ambiguous', resolution.problems.some((problem) => problem.code === 'missing-primary'));
  assert('and neither is served', resolution.guides.length === 0);
  assert('the fault names both files', resolution.problems[0]?.detail.includes(FIRST_EDITION.fileName) && resolution.problems[0]?.detail.includes(SECOND_EDITION.fileName), resolution.problems[0]?.detail);

  // A second file that is not declared as an edition of the guide is a
  // duplicate, even when the primary IS declared.
  const undeclaredTwin = source('look-what-i-did-for-you-copy.md', 'brutal-martyr-ledger', range(1, 16));
  const withTwin = resolveGuideIdentities({
    sources: [FIRST_EDITION, SECOND_EDITION, undeclaredTwin],
    ledger: MARTYR_LEDGER,
    editions: [{ guideId: 'brutal-martyr-ledger', editions: MARTYR_EDITIONS }],
  });
  assert('an undeclared second source is a duplicate', withTwin.problems.some((problem) => problem.code === 'duplicate-guide-id'));
  assert('and the guide is withheld rather than half-resolved', withTwin.guides.length === 0);
}

// ---- 3. missing primary declarations ---------------------------------------

{
  const ledgerPointsElsewhere = resolveGuideIdentities({
    sources: [FIRST_EDITION],
    ledger: MARTYR_LEDGER,
    editions: [{ guideId: 'brutal-martyr-ledger', editions: MARTYR_EDITIONS }],
  });
  assert(
    'a ledger naming an absent file is reported',
    ledgerPointsElsewhere.problems.some((problem) => problem.code === 'primary-missing-source'),
    JSON.stringify(ledgerPointsElsewhere.problems),
  );
  assert('and the surviving (superseded) file is not served in its place', ledgerPointsElsewhere.guides.length === 0);

  const disagreement = resolveGuideIdentities({
    sources: [FIRST_EDITION, SECOND_EDITION],
    ledger: [{ guideId: 'brutal-martyr-ledger', sourceFile: FIRST_EDITION.fileName }],
    editions: [{ guideId: 'brutal-martyr-ledger', editions: MARTYR_EDITIONS }],
  });
  assert(
    'the ledger and the edition list disagreeing resolves to nothing',
    disagreement.problems.some((problem) => problem.code === 'ledger-edition-disagreement'),
    JSON.stringify(disagreement.problems),
  );
  assert('nothing is served from a contradictory declaration', disagreement.guides.length === 0);

  const singleSuperseded = resolveGuideIdentities({
    sources: [FIRST_EDITION],
    ledger: [],
    editions: [{ guideId: 'brutal-martyr-ledger', editions: MARTYR_EDITIONS }],
  });
  assert(
    'a lone file declared as a superseded edition is not promoted to primary',
    singleSuperseded.problems.some((problem) => problem.code === 'superseded-listed-as-primary' || problem.code === 'primary-missing-source'),
    JSON.stringify(singleSuperseded.problems),
  );
  assert('and it is still not served', singleSuperseded.guides.length === 0);
}

// ---- 4. source filename reordering ------------------------------------------

{
  const inputs = [
    [FIRST_EDITION, SECOND_EDITION],
    [SECOND_EDITION, FIRST_EDITION],
    // The order the old code read: alphabetical, superseded first.
    [...[FIRST_EDITION, SECOND_EDITION]].sort((a, b) => a.fileName.localeCompare(b.fileName)),
  ];
  const signatures = inputs.map((sources) => {
    const resolution = resolveGuideIdentities({
      sources,
      ledger: MARTYR_LEDGER,
      editions: [{ guideId: 'brutal-martyr-ledger', editions: MARTYR_EDITIONS }],
    });
    return JSON.stringify({
      guides: resolution.guides.map((guide) => [guide.guideId, guide.chapters.length]),
      primary: [...resolution.primaryByGuideId.entries()],
      superseded: resolution.superseded.map((edition) => edition.fileName),
      problems: resolution.problems,
    });
  });
  assert('resolution does not depend on the order sources are read in', new Set(signatures).size === 1, JSON.stringify(signatures));
  assert(
    'the alphabetically first file is the withheld one, and it still loses',
    [...[FIRST_EDITION, SECOND_EDITION]].sort((a, b) => a.fileName.localeCompare(b.fileName))[0]?.fileName === FIRST_EDITION.fileName &&
      signatures[0] === signatures[2],
  );
}

// ---- 5. the real corpus -----------------------------------------------------

{
  const registry = loadHandbookGuideRegistry();
  assert('the repository resolves without identity problems', registry.problems.length === 0, JSON.stringify(registry.problems));
  assert('every manuscript is accounted for, served or withheld', registry.guides.length + registry.superseded.length === registry.sources.length, `${registry.guides.length} + ${registry.superseded.length} vs ${registry.sources.length}`);
  assert('the Martyr is served from the approved second edition', registry.primaryByGuideId.get('brutal-martyr-ledger') === 'the-complete-morons-handbook-to-behavioral-martyrdom.md');
  assert('the Martyr has 18 chapters', registry.byGuideId.get('brutal-martyr-ledger')?.chapters.length === 18);
  assert('exactly one edition is withheld', registry.superseded.length === 1, JSON.stringify(registry.superseded));
  assert(
    'the corpus totals 1,242 numbered chapters',
    registry.guides.reduce((sum, guide) => sum + guide.chapters.length, 0) === 1242,
    String(registry.guides.reduce((sum, guide) => sum + guide.chapters.length, 0)),
  );

  // The old rule, reproduced exactly, so a difference can only be the Martyr.
  const legacy = new Map<string, HandbookSourceFile>();
  for (const file of [...registry.sources].sort((a, b) => a.fileName.localeCompare(b.fileName))) {
    if (file.guideId.length === 0 || legacy.has(file.guideId)) continue;
    legacy.set(file.guideId, file);
  }
  const changed = [...registry.primaryByGuideId.entries()].filter(
    ([guideId, fileName]) => legacy.get(guideId)?.fileName !== fileName,
  );
  assert('only the Martyr changed identity', changed.length === 1 && changed[0]?.[0] === 'brutal-martyr-ledger', JSON.stringify(changed));
  assert(
    'no other handbook changed identity',
    [...legacy.keys()]
      .filter((guideId) => guideId !== 'brutal-martyr-ledger')
      .every((guideId) => {
        const before = legacy.get(guideId);
        const after = registry.byGuideId.get(guideId);
        return before && after && registry.primaryByGuideId.get(guideId) === before.fileName &&
          JSON.stringify(before.chapters) === JSON.stringify(after.chapters);
      }),
  );
  assert(
    'the Martyr chapter count changed only by the two chapters the second edition adds',
    (registry.byGuideId.get('brutal-martyr-ledger')?.chapters.length ?? 0) - (legacy.get('brutal-martyr-ledger')?.chapters.length ?? 0) === 2,
  );
}

if (failures === 0) {
  console.log(
    'Guide registry verified: declared editions win over filename order, undeclared duplicates are reported, missing primaries resolve to nothing, reordering changes nothing, and only the Martyr changed identity in the real corpus.',
  );
} else {
  console.error(`${failures} failures`);
  process.exit(1);
}
