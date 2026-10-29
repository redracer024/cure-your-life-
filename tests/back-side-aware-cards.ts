import { readFileSync } from 'fs';
import { join } from 'path';
import { getEnrichedAilment } from '../src/lib/ailments/enrichment';
import { getStructuredWittyText, getStructuredBrutalText } from '../src/lib/ailments/contentSelectors';
import type { Ailment } from '../src/types';

function assert(condition: unknown, message: string) {
  if (condition) {
    console.log('  ok  -', message);
  } else {
    throw new Error(message);
  }
}

const DETAIL_DIR = join(process.cwd(), 'src/data/ailments');

function loadRecord(id: string): Ailment {
  const raw = JSON.parse(readFileSync(join(DETAIL_DIR, 'back-and-shoulders-detail.json'), 'utf8'));
  const detail = raw.find((e: any) => e.id === id);
  assert(detail, `${id} exists in back-and-shoulders-detail.json`);
  return { id, name: id, category: 'Back & Shoulders', ...detail } as Ailment;
}

const EXPECTED = {
  'back-lower': {
    wittyLeft: 'The Lopsided Wheelbarrow',
    wittyRight: 'The Stuck Right Pedal',
    brutalLeft: 'The Carried Burden Reality Check',
    brutalRight: 'The Blocked Action Reality Check',
    resetLeft: 'Left-Side Burden Release',
    resetRight: 'Right-Side Action Unblocking',
    influenceLeft: 'The Lopsided Wheelbarrow',
    influenceRight: 'The Stuck Right Pedal',
  },
  'back-middle': {
    wittyLeft: 'The Broken Bridge',
    wittyRight: 'The Overstuffed Suitcase',
    brutalLeft: 'The Unprocessed Grief Reality Check',
    brutalRight: 'The Unreleased Duty Reality Check',
    resetLeft: 'Left-Side Grief Release',
    resetRight: 'Right-Side Obligation Release',
    influenceLeft: 'The Broken Bridge',
    influenceRight: 'The Overstuffed Suitcase',
  },
  'back-upper': {
    wittyLeft: 'The Overloaded Backpack',
    wittyRight: 'The Rusty Gear',
    brutalLeft: 'The World on the Shoulders Reality Check',
    brutalRight: 'The Blocked Expression Reality Check',
    resetLeft: 'Left Upper Back Burden Release',
    resetRight: 'Right Upper Back Action Release',
    influenceLeft: 'The Overloaded Backpack',
    influenceRight: 'The Rusty Gear',
  },
} as const;

console.log('\nSide-aware card data for the back family:');
for (const anchor of ['back-lower', 'back-middle', 'back-upper'] as const) {
  const exp = EXPECTED[anchor];
  const enriched = getEnrichedAilment(loadRecord(anchor));
  const sc: any = enriched.structuredContent;

  // Shared tone content still resolves through the normal selectors.
  assert(getStructuredWittyText(enriched).length > 0, `${anchor}: shared Witty resolves`);
  assert(getStructuredBrutalText(enriched).length > 0, `${anchor}: shared Brutal resolves`);

  // Witty side content.
  const wittyLat = sc.interpretations?.witty?.laterality;
  assert(wittyLat?.left?.title === exp.wittyLeft, `${anchor}: Witty LEFT title resolves (${exp.wittyLeft})`);
  assert(Array.isArray(wittyLat?.left?.paragraphs) && wittyLat.left.paragraphs.length === 2, `${anchor}: Witty LEFT paragraphs resolve`);
  assert(wittyLat?.right?.title === exp.wittyRight, `${anchor}: Witty RIGHT title resolves (${exp.wittyRight})`);
  assert(Array.isArray(wittyLat?.right?.paragraphs) && wittyLat.right.paragraphs.length === 2, `${anchor}: Witty RIGHT paragraphs resolve`);

  // Brutal side content.
  const brutalLat = sc.interpretations?.brutal?.laterality;
  assert(brutalLat?.left?.title === exp.brutalLeft, `${anchor}: Brutal LEFT title resolves (${exp.brutalLeft})`);
  assert(brutalLat?.right?.title === exp.brutalRight, `${anchor}: Brutal RIGHT title resolves (${exp.brutalRight})`);

  // Influence: shared layers intact, side layers resolve separately.
  const sharedLayers = sc.influenceLayers || [];
  assert(sharedLayers.length === 7, `${anchor}: shared influence layers = 7 (1-5 current + Load Pattern + Guarding Loop)`);
  const infLat = sc.influenceLaterality;
  assert(infLat?.left?.[0]?.title === exp.influenceLeft, `${anchor}: Influence LEFT layer resolves (${exp.influenceLeft})`);
  assert(infLat?.right?.[0]?.title === exp.influenceRight, `${anchor}: Influence RIGHT layer resolves (${exp.influenceRight})`);
  assert(!sharedLayers.some((l: any) => l.title === exp.influenceLeft || l.title === exp.influenceRight), `${anchor}: side analogies no longer duplicated in shared layers`);

  // Reset: shared intact, side resets resolve.
  const reset = sc.reset;
  assert(typeof reset?.title === 'string' && Array.isArray(reset.steps) && reset.steps.length === 5, `${anchor}: shared Reset resolves`);
  assert(reset?.laterality?.left?.title === exp.resetLeft, `${anchor}: Reset LEFT title resolves (${exp.resetLeft})`);
  assert(Array.isArray(reset?.laterality?.left?.steps) && reset.laterality.left.steps.length === 5, `${anchor}: Reset LEFT steps resolve`);
  assert(reset?.laterality?.right?.title === exp.resetRight, `${anchor}: Reset RIGHT title resolves (${exp.resetRight})`);
  assert(Array.isArray(reset?.laterality?.right?.steps) && reset.laterality.right.steps.length === 5, `${anchor}: Reset RIGHT steps resolve`);

  // Clinical has NO side-specific data (substance already covered by laterality medical bullets).
  assert(!sc.interpretations?.clinical?.laterality, `${anchor}: Clinical has no duplicate side data (already in quick laterality panel)`);
}

console.log('\nSide-specific paragraphs are verbatim historical text (no invented prose):');
{
  // Deterministic in-repo fixture: the six retired left/right side-specific
  // source records (ids like lower-back-pain-left-side), extracted verbatim
  // from src/data/ailments/back-and-shoulders-detail.json at commit cb5e8b0
  // before identity-retirement.ts removed them from the live corpus. Checked
  // in so this provenance check is reproducible in a fresh checkout — the
  // previous version read an ephemeral /tmp/audit-hist/g2.json dump that
  // never existed outside the machine that ran the original audit.
  const fixturePath = join(process.cwd(), 'tests/fixtures/lateral-side-source-history.json');
  const fixture = JSON.parse(readFileSync(fixturePath, 'utf8')) as Record<string, { structuredContent: any }>;
  const S = (id: string) => fixture[id].structuredContent;
  const sources: Record<string, [string, string]> = {
    'back-lower': ['lower-back-pain-left-side', 'lower-back-pain-right-side'],
    'back-middle': ['middle-back-pain-left-side', 'middle-back-pain-right-side'],
    'back-upper': ['upper-back-pain-left-side', 'upper-back-pain-right-side'],
  };
  for (const [anchor, [leftId, rightId]] of Object.entries(sources)) {
    const sc: any = JSON.parse(readFileSync(join(DETAIL_DIR, 'back-and-shoulders-detail.json'), 'utf8')).find((e: any) => e.id === anchor).structuredContent;
    const L = S(leftId), R = S(rightId);
    assert(sc.reset.laterality.left.steps.join('|') === L.reset.steps.join('|'), `${anchor}: Reset LEFT steps verbatim from ${leftId}`);
    assert(sc.reset.laterality.right.steps.join('|') === R.reset.steps.join('|'), `${anchor}: Reset RIGHT steps verbatim from ${rightId}`);
    assert(sc.influenceLaterality.left[0].paragraphs.join('|') === L.influenceLayers[2].paragraphs.join('|'), `${anchor}: Influence LEFT verbatim from ${leftId}`);
    assert(sc.influenceLaterality.right[0].paragraphs.join('|') === R.influenceLayers[2].paragraphs.join('|'), `${anchor}: Influence RIGHT verbatim from ${rightId}`);
  }
}

console.log('\nBackward compatibility (non-lateral ailment untouched):');
{
  const raw = JSON.parse(readFileSync(join(DETAIL_DIR, 'metabolic-and-endocrine-detail.json'), 'utf8'));
  const rec = raw.find((e: any) => e.id === 'diabetes');
  const enriched = getEnrichedAilment({ id: 'diabetes', name: 'Diabetes', category: 'Metabolic & Endocrine', ...rec } as Ailment);
  const sc: any = enriched.structuredContent;
  assert(getStructuredWittyText(enriched).length > 0, 'diabetes: shared Witty still resolves');
  assert(!sc.interpretations?.witty?.laterality, 'diabetes: no witty laterality data');
  assert(!sc.interpretations?.brutal?.laterality, 'diabetes: no brutal laterality data');
  assert(!sc.influenceLaterality, 'diabetes: no influenceLaterality field');
  assert(!sc.reset?.laterality, 'diabetes: no reset laterality data');
  // Laterality quick panel data (where present) is untouched by this schema extension.
  const bsRaw = JSON.parse(readFileSync(join(DETAIL_DIR, 'back-and-shoulders-detail.json'), 'utf8'));
  const bl = bsRaw.find((e: any) => e.id === 'back-lower').structuredContent.laterality;
  assert(Array.isArray(bl.left.medical) && Array.isArray(bl.left.symbolicThemes) && Array.isArray(bl.left.prompts), 'back-lower: quick laterality panel data intact (medical/symbolic/prompts)');
  assert(bl.sharedOverview && bl.sharedSafetyNote, 'back-lower: quick laterality shared overview + safety note intact');
}

console.log('\nALL PASSED');
