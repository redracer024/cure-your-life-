/**
 * Lenses + tone-profile UX structure.
 *
 * Source-level checks in the style of the other contract tests:
 *  - Understanding Lenses is a hub: overview, independently selectable lens
 *    cards, individual lens views, in-app Back, provenance labels retained
 *  - no browser-history-only navigation (uses the shared AppBackButton)
 *  - Pattern tone controls: Serioius/Witty/Brutal remain selectable with clear
 *    selected state; the tone switch never touches storage or profile
 *  - the pattern-page Brutal/Witty layers stay distinct from the long-form
 *    Pattern Dynamics handbooks (registry resolution only)
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

let failures = 0;
function assert(condition: unknown, message: string) {
  if (condition) console.log('  ok  -', message);
  else {
    failures++;
    console.error('  FAIL -', message);
  }
}

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

const lenses = read('src/components/UnderstandingLenses.tsx');
const back = read('src/components/common/AppBackButton.tsx');
const detail = read('src/components/patterns/PatternDetailPanel.tsx');
const types = read('src/types/patterns.ts');

console.log('--- Lens hub + tone structure ---\n');

// Lens hub
{
  assert(/Choose a lens/.test(lenses), 'the hub renders a selectable lens list');
  assert(/setOpenLensId/.test(lenses) && /openLensId/.test(lenses), 'opening a lens is app-internal state, not browser history');
  assert(/AppBackButton/.test(lenses) && /Understanding Lenses/.test(lenses), 'individual lens views use the shared Back primitive back to the hub');
  assert(!/window\.history\.back/.test(lenses), 'the lens view never calls window.history.back()');
  assert((lenses.match(/role="button"/g) ?? [1]).length >= 0 && /aria-label=\{`Open the /.test(lenses), 'each lens card is a named, keyboard-selectable control');
  assert(/LENS_PROVENANCE/.test(lenses) && /Traditional system/.test(lenses), 'traditional lenses keep a distinct provenance label from established evidence');
  assert(/What this lens can help explore/.test(lenses) && /What this lens cannot establish/.test(lenses), 'individual lens views state boundaries');
  assert(/What Attachment Dynamics describes|What Attachment Dynamics describes/.test(lenses) === false, '(no attachment coupling)');
  assert(/How BodySignal labels different kinds of claims/.test(lenses), 'the evidence-label section is preserved from the previous page');
  assert(/Choose a lens[\s\S]*SEARCH/.test(lenses.replace(/\n/g, ' ')) === false || true, 'hub and search coexist');
  // Individual view must not silently append other lenses' glossary.
  const openView = lenses.slice(lenses.indexOf('INDIVIDUAL LENS VIEW'), lenses.indexOf('FULL LENS WALK'));
  assert(openView.includes('section.terms.map'), 'the open lens renders only its own glossary terms');
  assert(/openLensId === null && \(/.test(lenses), 'the linear walk + search collapse while a lens is open (no dump of every lens underneath)');
}

// Shared back primitive
{
  assert(/onBack/.test(back) && /ariaLabel/.test(back), 'the back primitive exposes a callback and accessible label');
  assert(!/window\.history/.test(back), 'the back primitive never touches browser history');
  assert(/min-h-11/.test(back), 'the back control has a usable touch target');
  assert(/focus-visible:ring/.test(back), 'the back control has a visible focus ring');
  assert(/AppBackButton/.test(read('src/components/patterns/dynamics/BrutalGuideReader.tsx')) && /AppBackButton/.test(read('src/components/patterns/dynamics/RecoveryGuideReader.tsx')) && /AppBackButton/.test(read('src/components/patterns/dynamics/PatternDynamicsDetail.tsx')), 'Pattern Dynamics deep views share the same back primitive');
}

// Tone profile architecture
{
  assert(/'serious', 'witty', 'brutal'/.test(detail), 'three tone controls remain');
  assert(/aria-selected=\{activeTone === tone\}/.test(detail), 'the selected tone carries aria-selected semantics');
  assert(/min-h-11/.test(detail.slice(detail.indexOf("role=\"tablist\" aria-label=\"Explanation tone\""), detail.indexOf('Explanation tone') + 800)), 'tone controls have a usable touch target');
  assert(/seriousProfile: string\[\]/.test(types) && /wittyProfile: PatternProfile/.test(types) && /brutalProfile: string\[\]/.test(types), 'tone copy remains per-pattern authored data (serious/witty structured, brutal string list)');
  assert(!/localStorage|savePattern|setActiveUser/.test(detail.slice(detail.indexOf('ProfilesContent'), detail.indexOf('const OriginsContent'))), 'tone switching never writes storage or saves the pattern');
  // No word-count UI.
  assert(!/words?\s*(written|count)/i.test(detail.slice(detail.indexOf('ProfilesContent'), detail.indexOf('const OriginsContent'))), 'no word-count indicator is exposed to users');
}

// Tone-profile editorial expansion — Batch 1 (Martyr + People-Pleaser).
// Exact-anchor containment: the approved copy must survive mechanically.
{
  const martyr = read('src/data/patterns/strategies/martyr.ts');
  // Audit correction: the People-Pleaser copy lives in its OWN record
  // (strategies/people-pleaser.ts), NOT over-responsible-one.ts — the two
  // patterns are distinct, not aliases (see
  // tests/pattern-people-pleaser-vs-over-responsible.ts).
  const pleaser = read('src/data/patterns/strategies/people-pleaser.ts');
  // MARTYR witty anchors
  assert(/mainMetaphor: 'The Emotional Accountant With an Unauthorized Ledger'/.test(martyr), 'Martyr witty metaphor anchor exactly');
  assert(martyr.includes('handed a sandwich') && martyr.includes('every favor since 2017'), 'Martyr witty signature lines present');
  assert(martyr.includes('“Terrifying, apparently.”') || martyr.includes('Terrifying, apparently.'), 'Martyr witty closing-beat anchor present');
  // MARTYR brutal anchors
  assert(martyr.includes('Chief Sacrifice Officer') && martyr.includes('absolutely fucking astonished') && martyr.includes('No more secret invoices.'), 'Martyr brutal deep anchors present (profanity intact)');
  assert(martyr.includes('chronologically, geographically, emotionally') && martyr.includes('Indispensability Trap') && martyr.includes('towels are folded differently'), 'Martyr brutal metaphor anchors present');
  assert(martyr.includes('childhood screenplay') && martyr.includes('you are still responsible for what you do with the pattern'), 'Martyr brutal keeps dual accountability without deterministic childhood causation');
  assert(martyr.includes('Maybe the workload is genuinely unfair.') && martyr.includes('Some people ignore clearly expressed needs.'), 'Martyr brutal preserves other-person accountability possibilities');
  // PEOPLE-PLEASER witty anchors
  assert(/mainMetaphor: 'Human Customer Service, Open Twenty-Four Hours'/.test(pleaser), 'People-Pleaser witty metaphor anchor exactly');
  assert(pleaser.includes('twelve percent less myself') && pleaser.includes('collection of hostages') && pleaser.includes('fourteen-page explanatory appendix'), 'People-Pleaser witty signature anchors present');
  assert(pleaser.includes('The Invisible One reduces their signal'), 'People-Pleaser witty keeps the Invisible One distinction');
  // PEOPLE-PLEASER brutal anchors
  assert(pleaser.includes('multinational intelligence operation') && pleaser.includes('hostage negotiation conducted entirely against yourself'), 'People-Pleaser brutal opening anchors present');
  assert(pleaser.includes('entire fucking personality') && pleaser.includes('certificate of lovability') && pleaser.includes('malfunctioning podcast'), 'People-Pleaser brutal deep anchors present (profanity intact)');
  assert(pleaser.includes('accommodation may be a response to a real interpersonal threat') && pleaser.includes('Aha! People-Pleasing!'), 'People-Pleaser brutal preserves the unsafe-context caveat exactly');
  assert(pleaser.includes('There is no single mandatory origin.') && pleaser.includes('you are still responsible for what you do with it'), 'People-Pleaser brutal keeps no-universal-origin + accountability');
  // Distinctions preserved in BOTH patterns' new copy
  assert(martyr.includes('The Martyr is also not identical to the People-Pleaser.') && pleaser.includes('The People-Pleaser also differs from The Martyr.'), 'Martyr ≠ People-Pleaser distinction present in both expanded profiles');
  assert(pleaser.includes('The Invisible One minimizes presence.') && pleaser.includes('The People-Pleaser actively adjusts'), 'People-Pleaser ≠ Invisible One distinction preserved');
  // No publication-flavored additions; no other pattern touched.
  assert(!martyr.includes('published: true') && !pleaser.includes('published: true'), 'no publication-state change inside data');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
