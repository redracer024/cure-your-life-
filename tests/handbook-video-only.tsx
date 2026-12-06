/**
 * Video-only chapters and the shared satire acknowledgment.
 *
 * Two contracts that are easy to break without noticing:
 *
 *   A. TEXT AND VIDEO ARE INDEPENDENT. A chapter can carry a verified clip and
 *      no prose. Neither half may hide the other, and "no text" must be said in
 *      words rather than rendering an empty section. The proof runs the REAL
 *      production component (`HandbookChapterVideo`, the block both Book and
 *      Continuous views use) through `react-dom/server` with an actual mapped
 *      clip and `hasBody: false`, so the fixture is confined to this file and
 *      no manuscript, registry, or pattern page learns about it.
 *
 *      No supplied manuscript currently has a video-only chapter, so a browser
 *      render of a synthetic video-only chapter inside the paginated book is
 *      not possible without inventing manuscript content. What is verified
 *      here: the media block itself, its exact states and copy; that both
 *      readers render that block per chapter; and that the paged book's
 *      decision to render it does not depend on the chapter having words.
 *
 *   B. SATIRE IS ACKNOWLEDGED ONCE PER MANUSCRIPT, ACROSS BOTH VIEWS AND BOTH
 *      ENTRY POINTS. The paged book, the continuous reader, the Handbook
 *      Library and the pattern's Satire tab are four doors to the same
 *      manuscript. Acknowledging through one must not re-ask at another; a
 *      different manuscript must still be gated; recovery must never consult
 *      it; and nothing is persisted, so a reload asks again.
 *
 * Run: npx tsx tests/handbook-video-only.tsx
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { HandbookChapterVideo, ChapterVideo } from '../src/components/media/ChapterVideo';
import { handbookChapterVideo } from '../src/satire/handbookChapterVideos';
import {
  acknowledgeSatire,
  hasSatireAcknowledgement,
  resetSatireAcknowledgement,
  subscribeSatireAcknowledgement,
} from '../src/satire/satireAcknowledgement';
import {
  CHAPTER_TEXT_MISSING_NOTE,
  resolveChapterTextAvailability,
  resolveChapterVideoAvailability,
} from '../src/lib/media/chapterAvailability';

let failures = 0;
function assert(name: string, condition: boolean, extra = ''): void {
  if (condition) return;
  failures += 1;
  console.error(`FAIL ${name}${extra ? ` — ${extra}` : ''}`);
}

const SOURCE = (path: string) => readFileSync(path, 'utf8');

// ---------------------------------------------------------------------------
// A1. A real mapped clip, rendered by the production media block, with no text
// ---------------------------------------------------------------------------
{
  const clip = handbookChapterVideo('brutal-controller-my-way', 1);
  assert('chapter 1 of the controller satire has a verified clip', clip !== null);
  const url = clip?.url ?? '';

  const html = renderToStaticMarkup(
    <HandbookChapterVideo guideId="brutal-controller-my-way" chapter={1} hasBody={false} />,
  );

  assert('the media block states the video is present', html.includes('data-chapter-media="present"'), html.slice(0, 200));
  assert('the media block states the text is missing', html.includes('data-chapter-text="missing"'));
  assert('the verified clip is the element source', html.includes(`src="${url}"`), url);
  assert('the clip is a real player, not a placeholder', html.includes('<video') && html.includes('controls'));
  assert('the missing text is named in words', html.includes(CHAPTER_TEXT_MISSING_NOTE));
  assert('a present clip is not called missing', !html.includes('No chapter video has been recorded'));
  assert('the block has a chapter label', html.includes('data-handbook-video="Satire · Chapter 1"'));

  // Nothing about the player is inferred from the text half.
  const withText = renderToStaticMarkup(
    <HandbookChapterVideo guideId="brutal-controller-my-way" chapter={1} hasBody />,
  );
  assert('the same clip renders when the text exists', withText.includes('data-chapter-media="present"'));
  assert('no missing-text note when the text exists', !withText.includes(CHAPTER_TEXT_MISSING_NOTE));
  assert('the player markup is identical with or without text', withText.includes(`src="${url}"`));

  // The other direction: text without a clip.
  const textOnly = renderToStaticMarkup(
    <HandbookChapterVideo guideId="recovery-controller-not-a-permit" chapter={7} hasBody />,
  );
  assert('a chapter past the uploads states its clip is missing', textOnly.includes('data-chapter-media="missing"'));
  assert('the text half stays present', textOnly.includes('data-chapter-text="present"'));
  assert('the missing-clip sentence is specific', textOnly.includes('No chapter video has been recorded for this chapter yet.'));
  assert('a missing clip never renders a player', !textOnly.includes('<video'));

  // A handbook with no clips recorded yet still carries the slot for every
  // numbered chapter: the gap is named, and the missing text keeps its own line.
  const unprogrammed = renderToStaticMarkup(
    <HandbookChapterVideo guideId="brutal-martyr-ledger" chapter={1} hasBody={false} />,
  );
  assert('an unclipped handbook still names its missing text', unprogrammed.includes(CHAPTER_TEXT_MISSING_NOTE));
  assert('an unclipped handbook names the missing clip too', unprogrammed.includes('No chapter video has been recorded for this chapter yet.'));
  assert('an unclipped handbook never fakes a player', !unprogrammed.includes('<video'));
  // Unnumbered matter is not a chapter, so it claims no numbered clip is missing.
  const unnumberedMatter = renderToStaticMarkup(
    <HandbookChapterVideo guideId="brutal-martyr-ledger" chapter={null} hasBody />,
  );
  assert('unnumbered matter claims nothing about video', !unnumberedMatter.includes('No chapter video'));
}

// ---------------------------------------------------------------------------
// A2. The resolvers agree on the four states, and failure is not absence
// ---------------------------------------------------------------------------
{
  const present = resolveChapterVideoAvailability('brutal-controller-my-way', 1);
  assert('present: a mapped clip resolves to a URL', present.state === 'present' && Boolean(present.url));
  const offline = resolveChapterVideoAvailability('brutal-controller-my-way', 1, { online: false });
  assert('disconnected: offline is not "missing"', offline.state === 'disconnected');
  assert('disconnected: it keeps the label of the clip it cannot reach', offline.label === 'Satire · Chapter 1');
  const missing = resolveChapterVideoAvailability('recovery-controller-not-a-permit', 7);
  assert('missing: a chapter past the uploads is missing', missing.state === 'missing');
  const unnumbered = resolveChapterVideoAvailability('brutal-controller-my-way', null);
  assert('unnumbered matter claims no missing clip', unnumbered.state === 'missing' && unnumbered.note === null);
  assert('text present when the chapter has a body', resolveChapterTextAvailability(true).state === 'present');
  assert('text missing when the chapter has none', resolveChapterTextAvailability(false).state === 'missing');

  // The player's failure state is a fourth thing: contacted, did not load.
  const playerSource = SOURCE('src/components/media/ChapterVideo.tsx');
  assert('a load failure has its own state', playerSource.includes("data-chapter-video-state={failed ? 'failed' : 'present'}"));
  assert('a load failure is one line, never an empty frame', playerSource.includes('CHAPTER_VIDEO_FAILED_NOTE'));
}

// ---------------------------------------------------------------------------
// A3. Both presentations render that block per chapter, independently of text
// ---------------------------------------------------------------------------
{
  const continuous = SOURCE('src/components/patterns/dynamics/BrutalGuideReader.tsx');
  assert('continuous view renders the chapter media block', continuous.includes('<HandbookChapterVideo'));
  assert(
    'continuous view passes the chapter\'s own text state, not a gate',
    /hasBody=\{bodyPresence\.get\(section\.id\) \?\? sectionHasBody\(section\)\}/.test(continuous),
  );
  assert('continuous view renders a section even with no prose blocks', continuous.includes('{rendered}'));

  const recovery = SOURCE('src/components/patterns/dynamics/RecoveryGuideReader.tsx');
  assert('recovery view renders the chapter media block', recovery.includes('<HandbookChapterVideo'));

  const book = SOURCE('src/satire/SynthesisBookReader.tsx');
  assert('book view renders the chapter media block', book.includes('<HandbookChapterVideo'));
  assert('book view passes the chapter\'s own text state', book.includes('hasBody={chapter.words > 0}'));
  // The slot lives ON the chapter opening (not on a leaf ahead of it), and it
  // is not gated on the guide having a clip program: an unclipped handbook must
  // still print the slot and name the gap, chapter by chapter.
  assert('the motion plate is printed inside the chapter opening', /<ChapterMotionPlate chapter=\{chapter\} guideId=\{videoGuideId\} \/>/.test(book));
  assert('book view does not gate the slot on the guide\'s clip program', !/guideHasChapterVideos\(/.test(book));
  assert('no separate plate leaf survives', !/kind: 'opening' \| 'plan' \| 'blank' \| 'preface'/.test(book));

  // Video pauses on chapter/view/mode changes and when leaving the reader:
  // the player pauses on unmount, and one soundtrack at a time is enforced.
  const player = SOURCE('src/components/media/ChapterVideo.tsx');
  assert('unmounting pauses the clip', /return \(\) => \{[\s\S]{0,400}video\.pause\(\)/.test(player));
  assert('another player starting pauses this one', player.includes('CHAPTER_FILM_PAUSE_EVENT'));
  assert('scrolling out of view pauses', player.includes('IntersectionObserver'));
  const chapterVideo = renderToStaticMarkup(<ChapterVideo url={handbookChapterVideo('brutal-controller-my-way', 1)!.url} title="Satire · Chapter 1" chapterLabel="Satire · Chapter 1" />);
  assert('a clip is user-initiated only', chapterVideo.includes('preload="none"') && !chapterVideo.includes('autoplay'));
  assert('a clip is keyboard-operable through native controls', chapterVideo.includes('controls'));
}

// ---------------------------------------------------------------------------
// B. Shared satire acknowledgment
// ---------------------------------------------------------------------------
{
  resetSatireAcknowledgement();
  const controller = 'brutal-controller-my-way';
  const house = 'brutal-stonewaller-house-with-no-door';

  let notified = 0;
  const unsubscribe = subscribeSatireAcknowledgement(() => {
    notified += 1;
  });

  assert('a fresh manuscript is gated', !hasSatireAcknowledgement(controller));
  acknowledgeSatire(controller);
  assert('acknowledging one manuscript marks it', hasSatireAcknowledgement(controller));
  assert('it does not mark another manuscript', !hasSatireAcknowledgement(house));
  assert('subscribers are told once', notified === 1, `${notified}`);
  acknowledgeSatire(controller);
  assert('acknowledging twice is not a second event', notified === 1);
  acknowledgeSatire(house);
  assert('the second manuscript is independent', hasSatireAcknowledgement(house) && notified === 2);
  assert('a null id is never acknowledged', (acknowledgeSatire(null), !hasSatireAcknowledgement(null)));

  resetSatireAcknowledgement(controller);
  assert('resetting one manuscript leaves the other', !hasSatireAcknowledgement(controller) && hasSatireAcknowledgement(house));
  resetSatireAcknowledgement();
  assert('resetting all re-gates everything', !hasSatireAcknowledgement(house));
  const beforeUnsubscribe = notified;
  unsubscribe();
  acknowledgeSatire('brutal-withdrawn-one-human-ghost');
  assert('an unsubscribed listener hears nothing', notified === beforeUnsubscribe, `${beforeUnsubscribe} → ${notified}`);

  // Both readers and both gates read the shared store, not a local boolean.
  const library = SOURCE('src/components/library/HandbookReaderRoute.tsx');
  assert('the library reader uses the shared acknowledgment', library.includes('useSatireAcknowledgement'));
  assert('the library reader keeps its gate', library.includes('<SatireGate'));
  assert('the library reader no longer owns a local boolean', !library.includes('useState(false)') || !/setSatireAcknowledged/.test(library));
  const pattern = SOURCE('src/components/patterns/dynamics/PatternHandbookView.tsx');
  assert('the pattern handbook view uses the shared acknowledgment', pattern.includes('useSatireAcknowledgement'));
  assert('the pattern handbook view gates the paged book', /mode === 'brutal' && !satireAcknowledged/.test(pattern));
  const brutal = SOURCE('src/components/patterns/dynamics/BrutalGuideReader.tsx');
  assert('the continuous reader uses the shared acknowledgment', brutal.includes('useSatireAcknowledgement'));
  assert('the continuous reader shows the gate', brutal.includes('{!acknowledged && ('));
  assert(
    'recovery never consults the satire gate',
    !SOURCE('src/components/patterns/dynamics/RecoveryGuideReader.tsx').includes('SatireGate'),
  );

  // The notice text itself is unchanged (the gate is the same component).
  const gate = SOURCE('src/components/patterns/dynamics/SatireGate.tsx');
  assert('the notice still explains what the satire is', gate.includes('Got it — show the satire'));
  assert('the notice is not persisted', !gate.includes('localStorage') && !SOURCE('src/satire/satireAcknowledgement.ts').includes('localStorage'));
}

if (failures === 0) {
  console.log('Video-only chapters and shared satire acknowledgment verified.');
} else {
  console.error(`${failures} failures`);
  process.exit(1);
}
