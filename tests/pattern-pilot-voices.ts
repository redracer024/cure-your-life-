/**
 * Pilot voice drafts: Witty + Brutal for the Chronic Interrupter and the
 * Chronic Procrastinator.
 *
 * - the four review files in content-review/pattern-voices/ are the
 *   reviewable source of truth (all Needs editorial review).
 * - src/data/patterns/voiceDrafts.ts mirrors them for every build behind
 *   honest Draft badges (complete-structure visibility). Showing them never
 *   marks them approved.
 * - the shipped classic source files keep honest empty tones (pinned by
 *   tests/pattern-chronic-interrupter-procrastinator-classic.ts 5.13).
 */

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DEV_VOICE_DRAFTS } from '../src/data/patterns/voiceDrafts';
import { chronicInterrupterPattern } from '../src/data/patterns/strategies/chronic-interrupter';
import { chronicProcrastinatorPattern } from '../src/data/patterns/strategies/chronic-procrastinator';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

interface ReviewFile {
  file: string;
  patternId: string;
  voice: 'witty' | 'brutal';
  status: string;
  body: string;
}

function readReviewFile(file: string): ReviewFile {
  const text = readFileSync(join(process.cwd(), 'content-review/pattern-voices', file), 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  assert(`${file} has frontmatter + body`, match !== null);
  const frontmatter = match?.[1] ?? '';
  const body = (match?.[2] ?? '').trim();
  const field = (key: string): string => frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1]?.trim() ?? '';
  return { file, patternId: field('patternId'), voice: field('voice') as 'witty' | 'brutal', status: field('status'), body };
}

const FILES = [
  'the-chronic-interrupter-witty.md',
  'the-chronic-interrupter-brutal.md',
  'chronic-procrastinator-witty.md',
  'chronic-procrastinator-brutal.md',
];

// ---------------------------------------------------------------------------
console.log('1. review files exist with Needs-review frontmatter');
{
  for (const file of FILES) {
    assert(`${file} exists`, existsSync(join(process.cwd(), 'content-review/pattern-voices', file)));
  }
  const reviews = FILES.map(readReviewFile);
  assert('all four drafts are Needs editorial review', reviews.every((r) => r.status === 'needs-review'));
  const voices = new Set(reviews.map((r) => `${r.patternId}/${r.voice}`));
  assert('one witty + one brutal per pilot', voices.has('the-chronic-interrupter/witty') && voices.has('the-chronic-interrupter/brutal') && voices.has('chronic-procrastinator/witty') && voices.has('chronic-procrastinator/brutal'));
}

// ---------------------------------------------------------------------------
console.log('2. DEV mirror matches the review files word-for-word');
{
  const reviews = FILES.map(readReviewFile);
  for (const review of reviews) {
    const draft = DEV_VOICE_DRAFTS[review.patternId];
    assert(`mirror has ${review.patternId}`, Boolean(draft));
    if (!draft) continue;
    const mirrored = review.voice === 'witty' ? draft.witty.paragraphs.join('\n\n') : draft.brutal.join('\n\n');
    assert(`${review.file} mirrored exactly`, mirrored === review.body);
  }
  assert('mirror covers exactly the two pilots', Object.keys(DEV_VOICE_DRAFTS).sort().join(',') === 'chronic-procrastinator,the-chronic-interrupter');
}

// ---------------------------------------------------------------------------
console.log('3. length, shape, and voice discipline');
{
  const wordCount = (text: string): number => text.split(/\s+/).length;
  for (const file of FILES) {
    const review = readReviewFile(file);
    const words = wordCount(review.body);
    if (review.voice === 'witty') assert(`${file} witty is 120-180 words (got ${words})`, words >= 120 && words <= 180);
    else assert(`${file} brutal is 180-260 words (got ${words})`, words >= 180 && words <= 260);
  }
  const ciWitty = readReviewFile(FILES[0]).body;
  const cpWitty = readReviewFile(FILES[2]).body;
  assert('interrupter witty opens on the Tuesday scene', ciWitty.includes('what happened Tuesday'));
  assert('procrastinator witty opens on the car noise + spreadsheet', cpWitty.includes('still makes that noise') && cpWitty.includes('conditional formatting'));
  // The absurd handbook worlds stay in Satire: no animal narrators in the voices.
  const allBodies = FILES.map((f) => readReviewFile(f).body).join('\n');
  assert('no satire animal characters in the voice drafts', !/Chatter|Sid the|sloth/i.test(allBodies));
  const ciBrutal = readReviewFile(FILES[1]).body;
  const cpBrutal = readReviewFile(FILES[3]).body;
  assert('interrupter brutal names the repair (floor back, finish)', /give the floor back/i.test(ciBrutal) && /let them finish/i.test(ciBrutal));
  assert('procrastinator brutal distinguishes feasible action from real constraint', /not a constraint/i.test(cpBrutal) && /constraint — name it/i.test(cpBrutal));
  assert('brutal drafts end on the owned action, not a pep talk', /Not the project\. The part\./.test(cpBrutal) && /sentence you almost spent for them\./.test(ciBrutal));
}

// ---------------------------------------------------------------------------
console.log('4. shipped classic sources keep honest empty tones');
{
  assert('CI source tones still empty', chronicInterrupterPattern.brutalProfile.length === 0 && (chronicInterrupterPattern.wittyProfile?.paragraphs ?? []).length === 0);
  assert('CP source tones still empty', chronicProcrastinatorPattern.brutalProfile.length === 0 && (chronicProcrastinatorPattern.wittyProfile?.paragraphs ?? []).length === 0);
}

// ---------------------------------------------------------------------------
console.log('5. universal wiring (always badged, never approved)');
{
  const mirrorSource = readFileSync(join(process.cwd(), 'src/data/patterns/voiceDrafts.ts'), 'utf8');
  assert('mirror lookup carries no DEV guard', !/import\.meta\.env\.DEV/.test(mirrorSource));
  const detail = readFileSync(join(process.cwd(), 'src/components/patterns/dynamics/PatternDynamicsDetail.tsx'), 'utf8');
  assert('detail consults voice drafts in every build', /const devVoice = getDevVoiceDraft\(pattern\.id\);/.test(detail));
  assert('draft voices carry the review badge', detail.includes('Draft voice — needs editorial review'));
}

// ---------------------------------------------------------------------------
console.log('6. revised copy stays out; pilot voices ship only with badges (mechanical dist check when dist/ exists)');
{
  if (existsSync('dist/assets')) {
    // Supplied editorial-preview drafts (pageRevisions.ts) stay DEV + preview
    // only: one distinctive line per tone must never ship.
    const absentNeedles = [
      'get as far as the first screen',
      'Dennis can bring a sweater.',
      'Yeah, because they fucking did it.',
    ];
    // Pilot voice drafts ship (complete-structure visibility) but only
    // alongside their honest badge vocabulary.
    const badgedNeedles = [
      'Their Tuesday never got to the verb',
      'The floor is not a timeshare',
      'too much damn work',
      'The car still makes that noise',
      'Lovely plan. Conditional formatting.',
      'counting you out',
      'Not the project. The part.',
    ];
    const badgeNeedles = ['Draft voice', 'editorial review', 'Draft'];
    const assets = readdirSync('dist/assets').map((name) => `dist/assets/${name}`);
    for (const asset of assets) {
      if (!asset.endsWith('.js')) continue;
      const text = readFileSync(asset, 'utf8');
      for (const needle of absentNeedles) {
        assert(`dist needle absent: ${needle.slice(0, 28)}…`, !text.includes(needle));
      }
      for (const needle of badgedNeedles) {
        if (text.includes(needle)) {
          assert(`badged voice needle keeps its badge: ${needle.slice(0, 28)}…`, badgeNeedles.some((badge) => text.includes(badge)));
        }
      }
    }
  } else {
    console.log('  (dist/ not built yet — run npm run build; the post-build check is mandatory)');
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) { errors.forEach((e) => console.error('  -', e)); process.exit(1); }
process.exit(0);
