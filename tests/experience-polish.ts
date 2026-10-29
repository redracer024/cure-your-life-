/**
 * Experience polish checks (Builder Prompt Part XL).
 *
 * Two kinds of assertion, kept apart on purpose:
 *  - BEHAVIOUR on the pure helpers that carry the new rules: the natural
 *    progress line (Part G), the "reopen the exact item" door mapping (Part F),
 *    and the door type list the origin trail relies on (Part B).
 *  - STATIC contract checks on the components that must keep rendering one
 *    return control, one identity header, and one reason sentence (Parts A, B,
 *    I, and the Part E deduplication). These are rendered-surface contracts the
 *    Playwright suite can only see with a browser; the file scan keeps them from
 *    silently regressing.
 */

import { readFileSync } from 'node:fs';
import { formatProgressSummary, formatRemaining, formatTimestamp } from '../src/lib/media/mediaProgress';
import { RECENT_KIND_LABELS, RECENT_CONTENT_KINDS } from '../src/lib/recent/recentContent';
import { recentRecordToDoor } from '../src/lib/navigation/doorNavigation';
import { EXPLORATION_DOOR_TYPES } from '../src/lib/navigation/explorationOrigin';
import { DEFAULT_HOME_SECTION_ORDER, HOME_SECTION_IDS } from '../src/lib/profile/homeLayout';

let passed = 0;
let failed = 0;
const errors: string[] = [];
const assert = (label: string, condition: boolean, detail?: string): void => {
  if (condition) {
    passed++;
    return;
  }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
};

const read = (path: string): string => readFileSync(path, 'utf8');
const NOON = new Date('2026-10-18T12:00:00.000Z');

// ---------------------------------------------------------------------------
console.log('1. natural progress lines (Part G)');
{
  assert('1.1 a fresh completion yesterday reads naturally', formatProgressSummary({ positionSeconds: 900, durationSeconds: 900, completed: true, updatedAt: '2026-10-17T20:00:00.000Z' }, { now: NOON }) === 'Completed yesterday');
  assert('1.2 today is today', formatProgressSummary({ positionSeconds: 900, durationSeconds: 900, completed: true, updatedAt: '2026-10-18T06:00:00.000Z' }, { now: NOON }) === 'Completed today');
  assert('1.3 older completions stay countable', formatProgressSummary({ positionSeconds: 900, durationSeconds: 900, completed: true, updatedAt: '2026-10-14T06:00:00.000Z' }, { now: NOON }) === 'Completed 4 days ago');
  assert('1.4 an unusable completion date still says completed', formatProgressSummary({ positionSeconds: 900, durationSeconds: 900, completed: true, updatedAt: 'not-a-date' }, { now: NOON }) === 'Completed');
  assert('1.5 a real mid-item position resumes at a clock time', formatProgressSummary({ positionSeconds: 861, durationSeconds: 3000, completed: false, updatedAt: '2026-10-18T09:00:00.000Z' }, { now: NOON }) === 'Resume from 14:21');
  assert('1.6 an under-a-minute tail counts minutes, never a percentage', formatProgressSummary({ positionSeconds: 4, durationSeconds: 124, completed: false, updatedAt: '2026-10-18T09:00:00.000Z' }, { now: NOON }) === '2 minutes remaining');
  assert('1.7 one minute is singular', formatProgressSummary({ positionSeconds: 4, durationSeconds: 64, completed: false, updatedAt: '2026-10-18T09:00:00.000Z' }, { now: NOON }) === '1 minute remaining');
  assert('1.8 seconds are seconds', formatProgressSummary({ positionSeconds: 4, durationSeconds: 24, completed: false, updatedAt: '2026-10-18T09:00:00.000Z' }, { now: NOON }) === '20 seconds remaining');
  assert('1.9 an untouched item says nothing rather than inventing a position', formatProgressSummary({ positionSeconds: 0, durationSeconds: 600, completed: false, updatedAt: '2026-10-18T09:00:00.000Z' }, { now: NOON }) === null);
  assert('1.10 no duration and no position means no claim', formatProgressSummary({ positionSeconds: 3, durationSeconds: undefined, completed: false, updatedAt: '2026-10-18T09:00:00.000Z' }, { now: NOON }) === null);
  assert('1.11 hour-long media keeps an hours clock', formatTimestamp(3725) === '1:02:05' && formatTimestamp(861) === '14:21');
  // The player's precise m:ss label is unchanged: the natural line is an extra
  // surface, not a replacement for the transport readout.
  assert('1.12 the transport label keeps its precision', formatRemaining({ positionSeconds: 28, durationSeconds: 554, completed: false }) === '8:46 remaining');
}

// ---------------------------------------------------------------------------
console.log('2. continue reopens the exact item (Part F)');
{
  const cases: Array<[Parameters<typeof recentRecordToDoor>[0], string | null]> = [
    [{ kind: 'symptom', refId: 'ibs', title: 'IBS' }, 'symptom'],
    [{ kind: 'pattern', refId: 'people-pleaser', title: 'People Pleaser' }, 'pattern'],
    [{ kind: 'attachment', refId: 'anxious-attachment', title: 'Anxious Attachment' }, 'attachment'],
    [{ kind: 'relationship-dynamic', refId: 'demand-withdraw', title: 'Demand–Withdraw' }, 'relationship-dynamic'],
    [{ kind: 'safety-construct', refId: 'trauma-bonding', title: 'Trauma Bonding' }, 'safety-construct'],
    [{ kind: 'practice', refId: 'grounding-5-4-3-2-1', title: 'Grounding' }, 'practice'],
  ];
  for (const [record, expected] of cases) {
    const door = recentRecordToDoor(record);
    assert(`2.x ${record.kind} reopens its own door`, door?.type === expected && door.id === record.refId && door.label === record.title, JSON.stringify(door));
  }
  assert('2.1 a media record falls back to its tab instead of guessing a door', recentRecordToDoor({ kind: 'media', refId: 'attachment-debate', title: 'Debate' }) === null);
  assert('2.2 a guide record has no door of its own', recentRecordToDoor({ kind: 'guide', refId: 'coming-back-to-yourself', title: 'Recovery guide' }) === null);
  assert('2.3 an assessment record has no slug to open', recentRecordToDoor({ kind: 'assessment', refId: 'attachment-deep', title: 'Attachment Deep' }) === null);
  assert('2.4 an empty ref id is refused rather than routed', recentRecordToDoor({ kind: 'pattern', refId: '', title: 'x' }) === null);
  // The label list must cover every stored kind, so Home can never render "undefined".
  assert('2.5 every recent kind has a plain-words label', RECENT_CONTENT_KINDS.every((kind) => typeof RECENT_KIND_LABELS[kind] === 'string' && RECENT_KIND_LABELS[kind].length > 0));
}

// ---------------------------------------------------------------------------
console.log('3. back is never a dead end (Part B)');
{
  assert('3.1 home is a real door type, so "Back to Home" can be routed', (EXPLORATION_DOOR_TYPES as readonly string[]).includes('home'));
  const button = read('src/components/common/OriginBackButton.tsx');
  assert('3.2 the button resolves a real origin door first', button.includes('returnToDoor()'));
  assert('3.3 it falls back to a caller-supplied parent', button.includes('fallback.onFallback'));
  assert('3.4 with no parent it returns Home through a navigation event', button.includes("openDoor({ type: 'home'") && button.includes("label=\"Home\""));
  assert('3.5 it never reads browser history', !/history\.(back|pushState|replaceState)/.test(button));

  const dynamics = read('src/components/patterns/dynamics/PatternDynamicsDetail.tsx');
  const backButtons = dynamics.match(/<AppBackButton/g) ?? [];
  assert('3.6 the pattern page renders exactly one explicit Back control', backButtons.length === 1, `found ${backButtons.length}`);
  assert('3.7 the single control still answers to "Back to previous view"', dynamics.includes("ariaLabel: 'Back to previous view'"));
  assert('3.8 the symptom card collapses back to the list rather than stranding the reader', read('src/components/ailments/AilmentAccordionItem.tsx').includes("label: 'All symptoms'"));
}

// ---------------------------------------------------------------------------
console.log('4. dynamics identifies itself and keeps one home for one thing (Parts A, C, I)');
{
  const dynamics = read('src/components/patterns/dynamics/PatternDynamicsDetail.tsx');
  assert('4.1 the page names the experience, not just the pattern', dynamics.includes('>Pattern Dynamics</p>'));
  assert('4.2 it says what this view is for', dynamics.includes('connects with other patterns, body pages, and relationship lenses'));
  assert('4.3 the encyclopedia is entered deliberately, never by accident', dynamics.includes("const classicLabel = pattern.legacyPatternId ? 'Open classic pattern entry' : null"));
  assert('4.4 the body-page row explains why it is there, in one sentence', dynamics.includes('reason="Why these:'));
  assert('4.5 the symptom page explains its chips the same way', read('src/components/ailments/AilmentAccordionItem.tsx').includes('reason="Why these:'));
  const chipRow = read('src/components/common/ConnectionChipRow.tsx');
  assert('4.6 a reason is rendered as a visible sentence, not a tooltip only', chipRow.includes('{reason && <p'));
  assert('4.7 an empty row still renders nothing', chipRow.includes('if (chips.length === 0) return null;'));
}

// ---------------------------------------------------------------------------
console.log('5. Home decides instead of listing (Part E) and continues with context (Parts F, G)');
{
  const home = read('src/components/dashboard/BodySignalDashboard.tsx');
  assert('5.1 the hero asks what matters, not what to explore', home.includes('What feels most important today?') && !home.includes('What do you want to explore?'));
  assert('5.2 the duplicated "Go deeper" footer section is gone', home.includes('explore: null,') && !home.includes('explore-heading') && !home.includes('BookOpen'));
  assert('5.3 the full destination list is still reachable once', home.includes('Show all destinations'));
  assert('5.4 continue says what it means', home.includes('You were exploring') && !home.includes('Pick up where you left off'));
  assert('5.5 every continue item carries its kind and its position', home.includes('RECENT_KIND_LABELS[item.kind]') && home.includes('formatProgressSummary(record)'));
  assert('5.6 continue reopens the item itself when it can', home.includes('recentRecordToDoor(item)') && home.includes('openDoor(door)'));
  assert('5.7 Home declares itself as a door, so its children can come back to it', home.includes("registerCurrentDoor({ type: 'home', id: 'home', label: 'Home' })"));
  // The ordering contract still knows every section, even the one no longer rendered.
  assert('5.8 the removed section stays inside the ordering contract', HOME_SECTION_IDS.every((id) => DEFAULT_HOME_SECTION_ORDER.includes(id) || id === 'continue') && DEFAULT_HOME_SECTION_ORDER.includes('explore'));
}

// ---------------------------------------------------------------------------
console.log('6. every door the router dispatches is actually navigable (regression)');
{
  // Found in the live preview, not by a unit test: "Back to Home" rendered,
  // dispatched `bodysignal:navigate` with detail 'home', and the app's
  // allowlist silently dropped it, so the button did nothing. Assessment doors
  // were swallowed the same way. This locks the two lists together.
  const doorSource = read('src/lib/navigation/doorNavigation.ts');
  const dispatched = [...doorSource.matchAll(/new CustomEvent\('bodysignal:navigate', \{ detail: '([a-zA-Z]+)' \}\)/g)].map((match) => match[1]);
  assert('6.1 the router dispatches at least one navigate door', dispatched.length >= 2, JSON.stringify(dispatched));
  const app = read('src/App.tsx');
  const listMatch = app.match(/NAVIGABLE_EVENT_TABS[^=]*=\s*\[([^\]]+)\]/);
  const allowed = listMatch ? [...listMatch[1].matchAll(/'([a-zA-Z]+)'/g)].map((match) => match[1]) : [];
  assert('6.2 the app declares an explicit navigable-tab allowlist', allowed.length > 0);
  for (const tab of dispatched) {
    assert(`6.x the "${tab}" door tab is not swallowed`, allowed.includes(tab), `allowed: ${allowed.join(',')}`);
  }
  assert('6.3 home is navigable — the Back fallback depends on it', allowed.includes('home'));
  assert('6.4 the listener still checks the list rather than trusting the event', app.includes('if (NAVIGABLE_EVENT_TABS.includes(tab))'));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
