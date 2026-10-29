/**
 * Pattern explainer cartoon tests — registry rules, catalog resolution, and the
 * duration cap that makes a clip a cartoon rather than a video.
 *
 * Reachability of the R2 objects is NOT asserted here (a node suite must pass
 * offline). `scripts/verify-pattern-cartoons.ts` checks every registered URL
 * against the bucket.
 */
import {
  MAX_PATTERN_CARTOON_SECONDS,
  PATTERN_CARTOONS,
  auditPatternCartoons,
  getCartoonForPattern,
} from '../src/data/patternCartoons';
import { PATTERN_DYNAMICS_CATALOG, getPatternBySlug } from '../src/lib/patterns/catalog';
import { sanitizeMediaUrl } from '../src/lib/media/urlSafety';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

console.log('1. registry integrity');
{
  assert('1.1 the registry audits clean', auditPatternCartoons().length === 0, JSON.stringify(auditPatternCartoons()));
  assert('1.2 at least one clip is registered', PATTERN_CARTOONS.length > 0);
  assert('1.3 pattern ids are unique', new Set(PATTERN_CARTOONS.map((c) => c.patternId)).size === PATTERN_CARTOONS.length);
  assert('1.4 urls are unique', new Set(PATTERN_CARTOONS.map((c) => c.url)).size === PATTERN_CARTOONS.length);
  assert(
    '1.5 every url survives sanitising unchanged',
    PATTERN_CARTOONS.every((c) => sanitizeMediaUrl(c.url) === c.url),
    PATTERN_CARTOONS.filter((c) => sanitizeMediaUrl(c.url) !== c.url).map((c) => c.patternId).join(', '),
  );
  assert('1.6 every url is https', PATTERN_CARTOONS.every((c) => c.url.startsWith('https://')));
  assert(
    '1.7 a duplicate pattern id is detected',
    auditPatternCartoons([...PATTERN_CARTOONS, PATTERN_CARTOONS[0]]).some((i) => i.problem === 'duplicate-pattern'),
  );
  assert(
    '1.8 a clip over the cap is detected',
    auditPatternCartoons([{ ...PATTERN_CARTOONS[0], patternId: 'too-long-clip', durationSeconds: MAX_PATTERN_CARTOON_SECONDS + 1 }]).some(
      (i) => i.problem === 'too-long',
    ),
  );
  assert(
    '1.9 an insecure url is detected',
    auditPatternCartoons([{ ...PATTERN_CARTOONS[0], patternId: 'insecure', url: 'http://example.com/clip.mp4' }]).some(
      (i) => i.problem === 'unsafe-url',
    ),
  );
}

console.log('2. the fifteen-second cap');
{
  assert(
    `2.1 no clip exceeds ${MAX_PATTERN_CARTOON_SECONDS}s`,
    PATTERN_CARTOONS.every((c) => c.durationSeconds <= MAX_PATTERN_CARTOON_SECONDS),
    PATTERN_CARTOONS.filter((c) => c.durationSeconds > MAX_PATTERN_CARTOON_SECONDS).map((c) => `${c.patternId}=${c.durationSeconds}`).join(', '),
  );
  assert('2.2 every clip declares a positive duration', PATTERN_CARTOONS.every((c) => c.durationSeconds > 0));
  // The cap is asserted as an exact value on purpose: it is the line between a
  // cartoon and a video, so moving it must be a deliberate edit here and not a
  // side effect of registering a clip.
  assert('2.3 the cap is fifteen seconds', MAX_PATTERN_CARTOON_SECONDS === 15);
  assert(
    '2.4 every clip is the same format as the first, not a long-form video',
    PATTERN_CARTOONS.every((c) => c.durationSeconds > 1 && c.durationSeconds <= 15),
    PATTERN_CARTOONS.filter((c) => !(c.durationSeconds > 1 && c.durationSeconds <= 15)).map((c) => `${c.patternId}=${c.durationSeconds}`).join(', '),
  );
}

console.log('3. catalog resolution');
{
  const known = new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id));
  const unresolved = PATTERN_CARTOONS.filter((c) => !known.has(c.patternId)).map((c) => c.patternId);
  assert('3.1 every pattern id exists in the pattern catalog', unresolved.length === 0, unresolved.join(', '));
  assert(
    '3.2 every pattern id resolves to a page slug',
    PATTERN_CARTOONS.every((c) => Boolean(getPatternBySlug(c.patternId))),
    PATTERN_CARTOONS.filter((c) => !getPatternBySlug(c.patternId)).map((c) => c.patternId).join(', '),
  );
  assert('3.3 lookup is by canonical pattern id', getCartoonForPattern('the-white-knight')?.title === 'White Knight Rescuer');
  assert('3.4 an unknown pattern has no cartoon', getCartoonForPattern('no-such-pattern') === undefined);
  assert('3.5 a clip is never shared across two patterns', PATTERN_CARTOONS.every((c) => getCartoonForPattern(c.patternId) === c));
  assert('3.6 every clip carries its measured frame size', PATTERN_CARTOONS.every((c) => c.width > 0 && c.height > 0));
  assert('3.7 every clip describes itself for assistive tech', PATTERN_CARTOONS.every((c) => c.description.trim().length > 20));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
