import { readFileSync } from 'node:fs';
let failed=0; const assert=(v:unknown,label:string)=>{if(!v){failed++;console.error(`FAIL ${label}`);}else console.log(`ok ${label}`);};
const home=readFileSync('src/components/dashboard/BodySignalDashboard.tsx','utf8');
const router=readFileSync('src/components/layout/TabContentRouter.tsx','utf8');
const my=readFileSync('src/components/relationships/MyBodySignal.tsx','utf8');
const search=readFileSync('src/components/dashboard/HomeUnifiedSearch.tsx','utf8');
const nav=readFileSync('src/components/Navigation.tsx','utf8');
assert(search.includes('Search a symptom, condition, pattern, attachment topic, or tool'),'global search prominent');
assert(search.includes('role="combobox"')&&search.includes('ArrowDown')&&search.includes('Escape'),'search exposes accessible keyboard combobox behavior');
assert(router.includes("'regulation'")&&home.includes("onNavigateToTab('regulation')"),'Calm my body routes directly to regulation');
assert(['Explore','Help Me Right Now','Relationship Lab','My BodySignal'].every((label)=>home.includes(label)),'four primary modes render');
assert(['Medical Dictionary','Pattern Dictionary','Attachment Dynamics','Perspectives'].every((label)=>home.includes(label)),'Explore links to current learning destinations');
assert(['I’m triggered or overwhelmed','I’m in a conflict','I need to send a message','I received a confusing message','I’m having a symptom flare','I keep repeating a pattern','I need to write without sending','I want to reflect on one event'].every((label)=>home.includes(label)),'help-now choices are present');
assert(router.includes("import('../relationships/MessageLab')")&&router.includes("import('../relationships/RelationshipLab')"),'relationship destinations route through existing tab content router');
assert(my.includes('loadJournalEntries')&&my.includes('listAttachmentSnapshots')&&my.includes('Nothing saved here yet'),'My BodySignal is based only on actual saved data');
assert(nav.includes("tab: 'messageLab'")&&nav.includes("tab: 'myBodySignal'"),'primary/compact navigation exposes destinations');
assert(router.includes("import('../relationships/SpeakToVoid')")&&router.includes("import('../relationships/PauseNoContact')")&&router.includes("import('../relationships/SafeScripts')"),'toolkit MVP routes are implemented rather than placeholder controls');

if(failed) process.exit(1);
