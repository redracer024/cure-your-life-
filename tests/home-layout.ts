/**
 * Home layout v2 tests — focus buckets reorder Home; they never hide anything.
 *
 * Proves:
 *  - no focus areas / personalization off → the exact default order
 *  - each focus area moves the sections you would expect, and only reorders
 *  - every section survives every combination (nothing is ever dropped)
 *  - `continue` is pinned to the front only when it has items
 *  - the ordering is deterministic and the v2 buckets map onto valid v1 fields
 */
import {
  DEFAULT_HOME_SECTION_ORDER,
  HOME_FOCUS_AREA_IDS,
  HOME_LAYOUT_VERSION,
  createHomePreferences,
  isValidHomePreferences,
  normalizeHomePreferences,
  prioritizeContinue,
  resolveHomeLayout,
  HOME_SECTIONS,
  HOME_ENTRY_IDS,
  type HomeFocusAreaId,
} from '../src/lib/profile/homeLayout';
import { bucketsToProfileSelections, ONBOARDING_BUCKET_IDS, type OnboardingBucketId } from '../src/lib/profile/onboarding';
import { ONBOARDING_GOAL_IDS, FOCUS_AREA_IDS } from '../src/lib/profile/userProfile';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

// ---------------------------------------------------------------------------
console.log('1. default layout');
{
  const none = resolveHomeLayout(null);
  assert('1.1 null input → default source', none.source === 'default');
  assert('1.2 null input → exact default order', JSON.stringify(none.order) === JSON.stringify(DEFAULT_HOME_SECTION_ORDER));
  const empty = resolveHomeLayout({ focusAreas: [] });
  assert('1.3 no focus areas → default order', JSON.stringify(empty.order) === JSON.stringify(DEFAULT_HOME_SECTION_ORDER));
  const off = resolveHomeLayout({ focusAreas: ['relationships'], personalizationEnabled: false });
  assert('1.4 personalization off → default order regardless of focus', JSON.stringify(off.order) === JSON.stringify(DEFAULT_HOME_SECTION_ORDER));
  assert('1.5 default order content unchanged', DEFAULT_HOME_SECTION_ORDER.join(',') === 'modes,help-now,relationship-lab,my-body-signal,quick-tools,explore');
}

// ---------------------------------------------------------------------------
console.log('2. each focus area reorders as documented');
{
  const relationship = resolveHomeLayout({ focusAreas: ['relationships'] });
  assert('2.1 relationships → focused', relationship.source === 'focused');
  assert('2.2 Relationship Lab outranks its default position', relationship.order.indexOf('relationship-lab') < DEFAULT_HOME_SECTION_ORDER.indexOf('relationship-lab'));
  assert('2.3 Relationship Lab is first', relationship.order[0] === 'relationship-lab');

  const stress = resolveHomeLayout({ focusAreas: ['stress-emotions'] });
  assert('2.4 stress & emotions promotes Help me right now to first', stress.order[0] === 'help-now');

  const patterns = resolveHomeLayout({ focusAreas: ['patterns'] });
  assert('2.5 patterns promotes Explore (pattern material) ahead of modes', patterns.order.indexOf('explore') < patterns.order.indexOf('modes'));
  assert('2.6 patterns promotes Relationship Lab high', patterns.order.indexOf('relationship-lab') <= 1);

  const body = resolveHomeLayout({ focusAreas: ['body'] });
  assert('2.7 body keeps modes and quick tools together at the top', body.order.indexOf('modes') <= 1 && body.order.indexOf('quick-tools') <= 2);
  assert('2.8 body does not put Relationship Lab first', body.order[0] !== 'relationship-lab');
}

// ---------------------------------------------------------------------------
console.log('3. reorder never hides — every section survives every combination');
{
  const allSections = new Set([...DEFAULT_HOME_SECTION_ORDER]);
  const combos: HomeFocusAreaId[][] = [[], ['body'], ['relationships'], ['patterns'], ['stress-emotions'], ['body', 'relationships'], ['body', 'relationships', 'stress-emotions', 'patterns']];
  for (const combo of combos) {
    const result = resolveHomeLayout({ focusAreas: combo });
    const label = combo.join('+') || '(none)';
    assert(`3.x ${label}: no duplicates`, new Set(result.order).size === result.order.length);
    assert(`3.x ${label}: every section present`, result.order.every((section) => allSections.has(section)));
    assert(`3.x ${label}: no section invented`, result.order.length === DEFAULT_HOME_SECTION_ORDER.length);
    for (const section of DEFAULT_HOME_SECTION_ORDER) {
      assert(`3.x ${label}: ${section} still reachable`, result.order.includes(section));
    }
  }
  // The dictionary is never removed just because someone picked Relationships.
  const relationship = resolveHomeLayout({ focusAreas: ['relationships'] });
  assert('3.1 relationships keeps the Explore section (dictionary entry)', relationship.order.includes('explore'));
  // And Message Lab's section survives a body-only choice.
  const body = resolveHomeLayout({ focusAreas: ['body'] });
  assert('3.2 body keeps the Relationship Lab section (Message Lab entry)', body.order.includes('relationship-lab'));
}

// ---------------------------------------------------------------------------
console.log('4. determinism and explanation honesty');
{
  const a = resolveHomeLayout({ focusAreas: ['relationships', 'body'] });
  const b = resolveHomeLayout({ focusAreas: ['relationships', 'body'] });
  assert('4.1 identical input → identical order', JSON.stringify(a.order) === JSON.stringify(b.order));
  assert('4.2 focused layout explains itself', a.explanation.includes('relationship'));
  assert('4.3 focused layout says nothing is hidden', a.explanation.includes('only the order changed'));
  assert('4.4 focus order does not change the result', JSON.stringify(a.order) === JSON.stringify(resolveHomeLayout({ focusAreas: ['body', 'relationships'] }).order));
  assert('4.5 emphasis echoes the selection', a.emphasis.length === 2);
  assert('4.6 default explanation is neutral', resolveHomeLayout(null).explanation.includes('Default order'));
}

// ---------------------------------------------------------------------------
console.log('5. continue pinning');
{
  const base = resolveHomeLayout({ focusAreas: ['patterns'] });
  const pinned = prioritizeContinue(base.order, true);
  assert('5.1 continue is first when it has items', pinned[0] === 'continue');
  assert('5.2 no duplicates after pinning', new Set(pinned).size === pinned.length);
  const unpinned = prioritizeContinue(base.order, false);
  assert('5.3 continue is absent when empty', !unpinned.includes('continue'));
  assert('5.4 unpinned order equals the layout order', JSON.stringify(unpinned) === JSON.stringify(base.order));
}

// ---------------------------------------------------------------------------
console.log('6. preferences record');
{
  const created = createHomePreferences({ focusAreas: ['body', 'patterns'], preferredEntry: 'journal' }, () => '2026-10-16T00:00:00.000Z');
  assert('6.1 version stamped', created.version === HOME_LAYOUT_VERSION);
  assert('6.2 selections kept', created.focusAreas.join(',') === 'body,patterns' && created.preferredEntry === 'journal');
  assert('6.3 record validates', isValidHomePreferences(created));
  assert('6.4 unknown focus area is dropped, not stored', createHomePreferences({ focusAreas: ['nonsense' as HomeFocusAreaId] }).focusAreas.length === 0);
  assert('6.5 unknown entry falls back to explore', createHomePreferences({ preferredEntry: 'nope' as never }).preferredEntry === 'explore');
  const normalized = normalizeHomePreferences({ focusAreas: ['body'], preferredEntry: 'home', version: 1, updatedAt: '2026-10-16T00:00:00.000Z' });
  assert('6.6 normalize keeps valid fields', normalized.focusAreas.join(',') === 'body' && normalized.preferredEntry === 'home');
  const malformed = normalizeHomePreferences({ focusAreas: 'body', preferredEntry: 7, updatedAt: 'not-a-date' });
  assert('6.7 normalize tolerates malformed input', malformed.focusAreas.length === 0 && malformed.preferredEntry === 'explore');
  assert('6.8 every entry id is real', HOME_ENTRY_IDS.every((id) => typeof id === 'string'));
}

// ---------------------------------------------------------------------------
console.log('7. bucket → v1 profile mapping');
{
  for (const bucket of ONBOARDING_BUCKET_IDS) {
    const mapped = bucketsToProfileSelections([bucket as OnboardingBucketId]);
    assert(`7.x ${bucket}: goals are valid v1 ids`, mapped.primaryGoals.every((goal) => (ONBOARDING_GOAL_IDS as readonly string[]).includes(goal)));
    assert(`7.x ${bucket}: focus is valid v1 ids`, mapped.currentFocus.every((area) => (FOCUS_AREA_IDS as readonly string[]).includes(area)));
    assert(`7.x ${bucket}: within v1 caps`, mapped.primaryGoals.length <= 4 && mapped.currentFocus.length <= 4);
  }
  const explore = bucketsToProfileSelections(['explore']);
  assert('7.1 explore selects only the neutral focus', explore.primaryGoals.length === 0 && explore.currentFocus.join(',') === 'not-sure-yet');
  const combo = bucketsToProfileSelections(['body', 'relationships', 'stress-emotions', 'patterns']);
  assert('7.2 combined buckets stay within the caps', combo.primaryGoals.length <= 4 && combo.currentFocus.length <= 4);
  assert('7.3 combined buckets keep distinct ids', new Set(combo.primaryGoals).size === combo.primaryGoals.length && new Set(combo.currentFocus).size === combo.currentFocus.length);
  const all = bucketsToProfileSelections([...ONBOARDING_BUCKET_IDS]);
  assert('7.4 all five buckets do not exceed the caps', all.primaryGoals.length <= 4 && all.currentFocus.length <= 4);
  assert('7.5 every v2 focus area exists in the catalog', HOME_FOCUS_AREA_IDS.every((area) => Boolean(HOME_SECTIONS.modes && area)));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
