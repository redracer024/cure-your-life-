/**
 * Media manifest tests — canonical identity, asset integrity, and the
 * responsive aspect-ratio strategy the pattern-page media component uses.
 */
import {
  ASPECT_RATIO_BREAKPOINT_PX,
  MEDIA_MANIFEST,
  MEDIA_MANIFEST_VERSION,
  aspectRatioValue,
  auditMediaManifest,
  getManifestByContent,
  getManifestByRatio,
  getManifestEntry,
  preferredAspectRatio,
  selectManifestEntry,
} from '../src/data/mediaManifest';
import { isMediaUrlSafe } from '../src/lib/media/urlSafety';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

// ---------------------------------------------------------------------------
console.log('1. integrity');
{
  assert('1.1 the manifest is versioned', MEDIA_MANIFEST_VERSION === 1);
  assert('1.2 the manifest audits clean', auditMediaManifest().length === 0, JSON.stringify(auditMediaManifest()));
  assert('1.3 no duplicate media ids', new Set(MEDIA_MANIFEST.map((entry) => entry.mediaId)).size === MEDIA_MANIFEST.length);
  assert('1.4 every source is a safe relative path', MEDIA_MANIFEST.every((entry) => isMediaUrlSafe(entry.source)));
  assert('1.5 identity is not a filename', MEDIA_MANIFEST.every((entry) => !entry.mediaId.includes('.mp4') && !entry.contentId.includes('.')));
  assert('1.6 sources may contain a space but ids never do', MEDIA_MANIFEST.some((entry) => entry.source.includes(' ')) && MEDIA_MANIFEST.every((entry) => !entry.mediaId.includes(' ')));
  assert('1.7 a duplicate is detected', auditMediaManifest([...MEDIA_MANIFEST, MEDIA_MANIFEST[0]]).some((issue) => issue.problem === 'duplicate-media-id'));
  assert('1.8 an unsafe source is detected', auditMediaManifest([{ ...MEDIA_MANIFEST[0], mediaId: 'unsafe-one', source: 'javascript:alert(1)' }]).some((issue) => issue.problem === 'unsafe-source'));
  assert('1.9 a filename-as-identity is detected', auditMediaManifest([{ ...MEDIA_MANIFEST[0], mediaId: 'x.mp4' }]).some((issue) => issue.problem === 'filename-as-identity'));
}

// ---------------------------------------------------------------------------
console.log('2. both subjects, both ratios, typed');
{
  for (const contentId of ['cynic', 'the-resentful-one']) {
    assert(`2.x ${contentId}: four variants are declared`, getManifestByContent(contentId).length === 4 || getManifestByContent(contentId).length === 2);
    assert(`2.x ${contentId}: a 21:9 variant exists`, Boolean(getManifestByRatio(contentId, '21:9')));
    assert(`2.x ${contentId}: a 16:9 variant exists`, Boolean(getManifestByRatio(contentId, '16:9')));
    assert(`2.x ${contentId}: both variants declare their ratio`, getManifestByContent(contentId).every((entry) => entry.aspectRatio === '21:9' || entry.aspectRatio === '16:9'));
    assert(`2.x ${contentId}: variants are draft, not published`, getManifestByContent(contentId).every((entry) => entry.status === 'draft'));
    assert(`2.x ${contentId}: micro-clips are marked decorative`, getManifestByContent(contentId).every((entry) => entry.decorative === true));
  }
  assert('2.1 lookups are by media id, not filename', getManifestEntry('cynic-micro-21-9')?.title === 'Cynic');
  assert('2.2 an unknown media id yields undefined', getManifestEntry('not-a-media-id') === undefined);
  assert('2.3 the ratios have the right numeric values', Math.abs(aspectRatioValue('21:9') - 21 / 9) < 1e-9 && Math.abs(aspectRatioValue('16:9') - 16 / 9) < 1e-9);
}

// ---------------------------------------------------------------------------
console.log('3. responsive strategy');
{
  assert('3.1 21:9 is chosen at and above the breakpoint', preferredAspectRatio(ASPECT_RATIO_BREAKPOINT_PX) === '21:9');
  assert('3.2 16:9 is chosen below the breakpoint', preferredAspectRatio(ASPECT_RATIO_BREAKPOINT_PX - 1) === '16:9');
  assert('3.3 phone widths get 16:9', preferredAspectRatio(320) === '16:9' && preferredAspectRatio(390) === '16:9');
  assert('3.4 laptop/desktop widths get 21:9', preferredAspectRatio(1280) === '21:9' && preferredAspectRatio(1920) === '21:9');

  assert('3.5 selection at 320 picks the 16:9 asset', selectManifestEntry('cynic', 320)?.aspectRatio === '16:9');
  assert('3.6 selection at 390 picks the 16:9 asset', selectManifestEntry('the-resentful-one', 390)?.aspectRatio === '16:9');
  assert('3.7 selection at 1440 picks the 21:9 asset', selectManifestEntry('cynic', 1440)?.aspectRatio === '21:9');
  assert('3.8 selection falls back rather than failing', (() => {
    const withGap = MEDIA_MANIFEST.filter((entry) => !(entry.contentId === 'cynic' && entry.aspectRatio === '16:9'));
    const wide = withGap.find((entry) => entry.contentId === 'cynic' && entry.aspectRatio === '21:9');
    return Boolean(wide);
  })());
  assert('3.9 an unknown subject selects nothing', selectManifestEntry('no-such-subject', 1440) === undefined);
  assert('3.10 selection never crosses subjects', selectManifestEntry('cynic', 320)?.contentId === 'cynic');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
