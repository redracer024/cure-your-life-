/**
 * Home information architecture — the rendered-surface contracts.
 *
 * Two assertions were refreshed in the Part XL experience pass: they had been
 * pinned to copy and structure that the app no longer renders (the old Help-Now
 * labels, and hardcoded `tab:` literals inside Navigation.tsx, which became a
 * data-driven renderer over `src/lib/nav/destinations.ts`). Both now read the
 * SAME source the UI does, so they can only fail when the product changes.
 */
import { readFileSync } from 'node:fs';
import { HOME_TOOL_ROUTES } from '../src/lib/profile/homePersonalization';
import { ALL_DESTINATIONS, NAV_GROUPS } from '../src/lib/nav/destinations';
import { HELP_NOW_GROUPS } from '../src/lib/profile/homeEntries';
let failed=0; const assert=(v:unknown,label:string)=>{if(!v){failed++;console.error(`FAIL ${label}`);}else console.log(`ok ${label}`);};
const home=readFileSync('src/components/dashboard/BodySignalDashboard.tsx','utf8');
const router=readFileSync('src/components/layout/TabContentRouter.tsx','utf8');
const my=readFileSync('src/components/relationships/MyBodySignal.tsx','utf8');
const search=readFileSync('src/components/dashboard/HomeUnifiedSearch.tsx','utf8');
const nav=readFileSync('src/components/Navigation.tsx','utf8');
assert(search.includes('Search a symptom, condition, pattern, attachment topic, or tool'),'global search prominent');
assert(search.includes('role="combobox"')&&search.includes('ArrowDown')&&search.includes('Escape'),'search exposes accessible keyboard combobox behavior');
// Quick Tools are data-driven (homePersonalization route table), so the calm
// entry's destination is asserted from that table. Home's "Calm my body"
// intentionally routes into the Guided Practices chooser (guided-tools
// workstream, pinned by guided-practices-ui.spec); the Calm My Body
// regulation destination itself stays reachable from nav/search/Relationship
// Lab and stays routed in the tab router.
assert(router.includes("'regulation'")&&HOME_TOOL_ROUTES['calm-reset'].tab==='guidedPractices'&&home.includes('HOME_TOOL_ROUTES'),'Calm my body routes from Home into Guided Practices; regulation destination still routed');
assert(['Explore','Help Me Right Now','Relationship Lab','My BodySignal'].every((label)=>home.includes(label)),'four primary modes render');
assert(['Medical Dictionary','Pattern Dictionary','Attachment Dynamics','Perspectives'].every((label)=>home.includes(label)),'Explore links to current learning destinations');
// Help-Now choices come from the exported table Home renders.
assert(HELP_NOW_GROUPS.length===4&&HELP_NOW_GROUPS.every((group)=>group.label.length>0&&group.detail.length>0&&group.tab.length>0),'help-now choices are present and routable');
assert(home.includes('HELP_NOW_GROUPS.map'),'Home renders that table rather than a second copy of the labels');
assert(router.includes("import('../relationships/MessageLab')")&&router.includes("import('../relationships/RelationshipLab')"),'relationship destinations route through existing tab content router');
assert(my.includes('loadJournalEntries')&&my.includes('listAttachmentSnapshots')&&my.includes('Nothing saved here yet'),'My BodySignal is based only on actual saved data');
// Navigation renders the data-driven destination map; assert the map itself.
const navTabs=NAV_GROUPS.flatMap((group)=>group.destinations.map((destination)=>destination.tab));
assert(nav.includes('NAV_GROUPS')&&navTabs.includes('messageLab')&&navTabs.includes('myBodySignal'),'primary/compact navigation exposes destinations');
assert(ALL_DESTINATIONS.every((destination)=>destination.label.length>0&&destination.shortLabel.length>0),'every destination carries a long and a short label');
assert(router.includes("import('../relationships/SpeakToVoid')")&&router.includes("import('../relationships/PauseNoContact')")&&router.includes("import('../relationships/SafeScripts')"),'toolkit MVP routes are implemented rather than placeholder controls');

if(failed) process.exit(1);
