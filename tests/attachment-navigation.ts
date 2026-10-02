/**
 * Attachment Dynamics navigation + UI-shell wiring.
 *
 * Structural, source-level checks in the style of the other contract tests.
 * They confirm the feature is first-class in navigation and that the shell
 * keeps the project's accessibility and mobile conventions.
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

const navHook = read('src/hooks/useDictionaryNavigation.ts');
const nav = read('src/components/Navigation.tsx');
const router = read('src/components/layout/TabContentRouter.tsx');
const app = read('src/App.tsx');
const dashboard = read('src/components/dashboard/BodySignalDashboard.tsx');
const host = read('src/components/attachment/AttachmentDynamics.tsx');
const sectionNav = read('src/components/attachment/AttachmentSectionNav.tsx');
const assessment = read('src/components/attachment/AttachmentAssessmentShell.tsx');
const pairings = read('src/components/attachment/AttachmentPairingsShell.tsx');

console.log('--- Attachment Dynamics Navigation ---\n');

// Tab union + wiring
{
  assert(/'attachment'/.test(navHook) && /TabType/.test(navHook), "TabType includes 'attachment'");
  assert((nav.match(/tab: 'attachment'/g) ?? []).length >= 1 && /DESTINATIONS\.map/.test(nav), "Navigation includes 'attachment' in its shared desktop/mobile destination list");
  assert(/label: 'Attachment Dynamics'/.test(nav) && /shortLabel: 'Attachment'/.test(nav), 'the nav provides readable desktop and mobile labels');
  assert(/activeTab === 'attachment'/.test(router) && /<AttachmentDynamics/.test(router), 'TabContentRouter renders AttachmentDynamics for the attachment tab');
  assert(/'attachment'/.test(app) && /onOpenAttachmentPattern/.test(app), 'App wires the attachment tab and its Pattern cross-link callback');
  assert(/onNavigateToTab\('attachment'\)/.test(dashboard), 'the dashboard links to Attachment Dynamics');
}

// Section nav from the registry
{
  assert(/ATTACHMENT_SECTIONS/.test(sectionNav) && /ATTACHMENT_SECTION_GROUPS/.test(sectionNav), 'the section nav is driven by the section registry');
  assert(/role="tablist"/.test(sectionNav) && /aria-selected/.test(sectionNav), 'the section nav uses tablist semantics');
  assert(/overflow-x-auto/.test(sectionNav) && /scrollbar-hide/.test(sectionNav), 'the section nav scrolls horizontally on narrow screens instead of overflowing');
  assert(/focus-visible:ring/.test(sectionNav), 'section tabs keep a visible keyboard focus ring');
}

// Shell semantics + no unsafe HTML
{
  assert(/role="tabpanel"/.test(host) && /aria-labelledby/.test(host), 'the shell exposes a labelled tabpanel');
  assert(/onOpenPattern/.test(host), 'the shell renders Pattern cross-links');
  assert(!/dangerouslySetInnerHTML/.test(host + sectionNav + assessment + pairings), 'the shell injects no raw HTML');
}

// Assessment opt-out UI is first-class
{
  assert(/ATTACHMENT_NON_NUMERIC_REASONS/.test(assessment) && /ATTACHMENT_NON_NUMERIC_LABELS/.test(assessment), 'the assessment surfaces every honest opt-out reason');
  assert(/resolveListOwner/.test(assessment) && /saveAttachmentResult/.test(assessment), 'assessment persistence is owner-scoped and only after auth resolution');
  assert(/hasInsufficientData/.test(assessment), 'the results shell reports when a band has too little data');
  assert(/'descriptive overlay'|Descriptive overlay/i.test(assessment), 'the results shell labels the descriptive overlay as an overlay, not a type');
}

// Pairings never rank
{
  assert(/do not rank compatibility|does not rank compatibility|no compatibility/i.test(pairings), 'the pairings shell states it does not rank compatibility');
  assert(/This reflects your estimate of the other person's pattern|This reflects your estimate of the other person’s pattern/i.test(pairings), 'the partner estimate is clearly labelled');
  assert(/Interaction-pattern lens/i.test(pairings) && /own-assessment-result/.test(pairings), 'Pairings supports dimensional input provenance without a compatibility score');
  const journey = read('src/components/attachment/AttachmentJourneyShell.tsx');
  assert(/listAttachmentSnapshots/.test(journey) && /listAttachmentEvents/.test(journey), 'Journey displays saved snapshots and events');
  const eventShell = read('src/components/attachment/AttachmentEventShell.tsx');
  assert(/saveAttachmentEvent/.test(eventShell) && /deleteAttachmentEvent/.test(eventShell) && /resume\(event\)/.test(eventShell), 'event reflections can save, resume, and delete');
}

console.log(failures === 0 ? '\nALL PASSED' : `\n${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
