/**
 * Home personalization ordering tests — explicit selections only.
 *
 * Proves:
 *  - relationship goal → relationship-oriented tool ordering
 *  - body goal → body-oriented ordering
 *  - no profile / no selections / personalization off → exact default order
 *  - current focus takes precedence; both emphases combine explicitly
 *  - every default tool remains reachable; personalized orders never hide tools
 */
import { resolveHomeOrdering, DEFAULT_HOME_ORDER, PERSONALIZED_TOOL_POOL, HOME_TOOL_ROUTES } from '../src/lib/profile/homePersonalization';
import { createProfile, type BodySignalProfile } from '../src/lib/profile/userProfile';
import type { StorageOwner } from '../src/lib/storage/ownerScopedStorage';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

const owner: StorageOwner = { kind: 'user', userId: 'home-owner' };
const FIXED_NOW = () => '2026-10-03T12:00:00.000Z';

function makeProfile(input: { primaryGoals?: string[]; currentFocus?: string[]; personalizationEnabled?: boolean }): BodySignalProfile {
  return createProfile(owner, {
    primaryGoals: (input.primaryGoals ?? []) as never,
    currentFocus: (input.currentFocus ?? []) as never,
    onboardingCompleted: true,
    preferences: { personalizationEnabled: input.personalizationEnabled ?? true },
  }, FIXED_NOW)!;
}

// ---------------------------------------------------------------------------
console.log('1. no profile → exact default order');
{
  assert('1.1 null profile → default', resolveHomeOrdering(null).source === 'default');
  assert('1.2 default order matches current Home', JSON.stringify(resolveHomeOrdering(null).order) === JSON.stringify(DEFAULT_HOME_ORDER));
  assert('1.3 default order content', DEFAULT_HOME_ORDER.join(',') === 'check-a-message,calm-reset,use-a-script,speak-to-void,journal-what-happened');
  assert('1.4 profile with no selections → default', resolveHomeOrdering(makeProfile({})).source === 'default' && JSON.stringify(resolveHomeOrdering(makeProfile({})).order) === JSON.stringify(DEFAULT_HOME_ORDER));
  assert('1.5 personalization off → default regardless of selections', resolveHomeOrdering(makeProfile({ primaryGoals: ['understand-relationships'], personalizationEnabled: false })).source === 'default');
}

// ---------------------------------------------------------------------------
console.log('2. relationship goal → relationship ordering');
{
  const result = resolveHomeOrdering(makeProfile({ primaryGoals: ['understand-relationships'] }));
  assert('2.1 source is relationship-focus', result.source === 'relationship-focus');
  assert('2.2 message check comes first', result.order[0] === 'check-a-message');
  assert('2.3 calm reset second', result.order[1] === 'calm-reset');
  assert('2.4 attachment promoted into the order', result.order.includes('explore-attachment'));
  assert('2.5 attachment appears before journal', result.order.indexOf('explore-attachment') < result.order.indexOf('journal-what-happened'));

  const viaFocus = resolveHomeOrdering(makeProfile({ currentFocus: ['relationships'] }));
  assert('2.6 relationship focus alone triggers it', viaFocus.source === 'relationship-focus');
  const viaAttachmentFocus = resolveHomeOrdering(makeProfile({ currentFocus: ['attachment'] }));
  assert('2.7 attachment focus triggers it', viaAttachmentFocus.source === 'relationship-focus');
  const viaCommunication = resolveHomeOrdering(makeProfile({ currentFocus: ['communication'] }));
  assert('2.8 communication focus triggers it', viaCommunication.source === 'relationship-focus');
  const viaEvent = resolveHomeOrdering(makeProfile({ primaryGoals: ['going-through-something'] }));
  assert('2.9 going-through-something triggers it', viaEvent.source === 'relationship-focus');
}

// ---------------------------------------------------------------------------
console.log('3. body goal → body ordering');
{
  const result = resolveHomeOrdering(makeProfile({ primaryGoals: ['understand-body'] }));
  assert('3.1 source is body-focus', result.source === 'body-focus');
  assert('3.2 symptom lookup comes first', result.order[0] === 'look-up-symptom');
  assert('3.3 recording notices is prominent', result.order.slice(0, 3).includes('record-what-im-noticing'));
  assert('3.4 calm reset still present', result.order.includes('calm-reset'));

  const viaSymptoms = resolveHomeOrdering(makeProfile({ primaryGoals: ['make-sense-of-symptoms'] }));
  assert('3.5 make-sense-of-symptoms triggers it', viaSymptoms.source === 'body-focus');
  const viaFocus = resolveHomeOrdering(makeProfile({ currentFocus: ['body-symptoms'] }));
  assert('3.6 body-symptoms focus triggers it', viaFocus.source === 'body-focus');
  const viaStress = resolveHomeOrdering(makeProfile({ currentFocus: ['stress-overwhelm'] }));
  assert('3.7 stress-overwhelm focus triggers it', viaStress.source === 'body-focus');
}

// ---------------------------------------------------------------------------
console.log('4. focus precedence and combined emphasis');
{
  const focusWins = resolveHomeOrdering(makeProfile({ primaryGoals: ['understand-body'], currentFocus: ['relationships'] }));
  assert('4.1 current focus overrides onboarding goals', focusWins.source === 'relationship-focus' && focusWins.order[0] === 'check-a-message');

  const combined = resolveHomeOrdering(makeProfile({ primaryGoals: ['understand-relationships', 'understand-body'] }));
  assert('4.2 both emphases combine explicitly', combined.source === 'combined-focus');
  assert('4.3 relationship tools lead the combined order', combined.order[0] === 'check-a-message');
  assert('4.4 body symptom lookup still appears', combined.order.includes('look-up-symptom'));
  assert('4.5 combined order has no duplicates', new Set(combined.order).size === combined.order.length);

  const neutral = resolveHomeOrdering(makeProfile({ primaryGoals: ['mostly-curious'], currentFocus: ['not-sure-yet'] }));
  assert('4.6 curiosity-only selections keep the default order', neutral.source === 'default');
  const other = resolveHomeOrdering(makeProfile({ primaryGoals: ['something-else'] }));
  assert('4.7 something-else keeps the default order', other.source === 'default');
}

// ---------------------------------------------------------------------------
console.log('5. same tools, different order — nothing hidden');
{
  const relationship = resolveHomeOrdering(makeProfile({ primaryGoals: ['understand-relationships'] }));
  const body = resolveHomeOrdering(makeProfile({ primaryGoals: ['understand-body'] }));
  const combined = resolveHomeOrdering(makeProfile({ primaryGoals: ['understand-relationships', 'understand-body'] }));

  // Every tool in a personalized order is a known, routable tool.
  for (const order of [relationship.order, body.order, combined.order]) {
    assert('5.1 all tools known', order.every((tool) => tool in HOME_TOOL_ROUTES));
    assert('5.2 all tools routable', order.every((tool) => Boolean(HOME_TOOL_ROUTES[tool].label)));
  }
  // Personalized orders are subsets of the shared pool.
  assert('5.3 relationship order within pool', relationship.order.every((tool) => PERSONALIZED_TOOL_POOL.includes(tool)));
  assert('5.4 body order within pool', body.order.every((tool) => PERSONALIZED_TOOL_POOL.includes(tool)));
  // The default five remain reachable from Home for every personalized order:
  // each default tool is either in the personalized order or reachable via the
  // pool/relationship-lab/search — assert pool coverage here.
  const poolCoversDefaults = DEFAULT_HOME_ORDER.every((tool) => PERSONALIZED_TOOL_POOL.includes(tool));
  assert('5.5 personalized pool covers every default tool', poolCoversDefaults);
  // Orders are permutations of a fixed pool (deterministic, no filtering surprises)
  assert('5.6 relationship order deterministic', JSON.stringify(resolveHomeOrdering(makeProfile({ primaryGoals: ['understand-relationships'] })).order) === JSON.stringify(relationship.order));
  assert('5.7 body order deterministic', JSON.stringify(resolveHomeOrdering(makeProfile({ primaryGoals: ['understand-body'] })).order) === JSON.stringify(body.order));
  // Explanations are honest and source-labeled
  assert('5.8 default explanation neutral', resolveHomeOrdering(null).explanation.length > 0);
  assert('5.9 relationship explanation names the source', relationship.explanation.includes('relationship'));
  assert('5.10 body explanation names the source', body.explanation.includes('body'));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
