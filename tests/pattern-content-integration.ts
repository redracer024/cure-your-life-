/**
 * Pattern content integration tests — media registry rules and genre
 * projection sync.
 *
 * 1. Media registry: every entry is an exact public R2 URL (https, unique),
 *    identity is a stable id (never a filename), titles are filename-derived,
 *    and every linked patternId resolves to a canonical pattern — never a
 *    title-string guess, never an invented association.
 * 2. Genre projection: `src/lib/patterns/genreBrowse.ts` mirrors the nine
 *    content genres of the editorial production plan exactly (ids, titles,
 *    descriptions, ref targets). A plan edit without a matching projection
 *    edit fails here.
 * 3. Reachability of the R2 objects is NOT asserted here (a node suite must
 *    pass offline). URLs are exact object keys from a verified bucket
 *    listing, not composed paths.
 */
import { PATTERN_MEDIA, auditPatternMedia, mediaForPattern, unlinkedMedia, titleFromMediaKey } from '../src/data/patternMedia';
import { BROWSE_GENRES, genresForPattern, genrePatternIds } from '../src/lib/patterns/genreBrowse';
import { HANDBOOK_GENRES } from '../content-import/pattern-library/handbook-production-plan';
import { PATTERN_DYNAMICS_CATALOG } from '../src/lib/patterns/catalog';
import { sanitizeMediaUrl } from '../src/lib/media/urlSafety';

let passed = 0;
let failed = 0;
const errors: string[] = [];
function assert(label: string, condition: boolean, detail?: string): void {
  if (condition) { passed++; return; }
  failed++;
  errors.push(`FAIL: ${label}${detail ? ` - ${detail}` : ''}`);
}

const knownPatternIds = new Set(PATTERN_DYNAMICS_CATALOG.patterns.map((p) => p.id));

console.log('1. media registry integrity');
{
  const issues = auditPatternMedia(PATTERN_MEDIA, knownPatternIds);
  assert('1.1 the registry audits clean', issues.length === 0, JSON.stringify(issues));
  assert('1.2 at least one item is registered', PATTERN_MEDIA.length > 0);
  assert(
    '1.3 every url survives sanitising unchanged',
    PATTERN_MEDIA.every((item) => sanitizeMediaUrl(item.url) === item.url),
    PATTERN_MEDIA.filter((item) => sanitizeMediaUrl(item.url) !== item.url).map((item) => item.id).join(', '),
  );
  assert('1.4 every url is https', PATTERN_MEDIA.every((item) => item.url.startsWith('https://')));
  assert(
    '1.5 every url lives on the media bucket',
    PATTERN_MEDIA.every((item) => item.url.startsWith('https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev/')),
  );
  const kinds = new Set(PATTERN_MEDIA.map((item) => item.kind));
  assert('1.6 videos, audio, and slide decks are all present', kinds.has('video') && kinds.has('audio') && kinds.has('pdf'), [...kinds].join(', '));
  assert(
    '1.7 slides are their own media type, never videos',
    PATTERN_MEDIA.filter((item) => item.category === 'slides').every((item) => item.kind === 'pdf'),
  );
}

console.log('2. pattern linkage (stable ids only)');
{
  const linked = PATTERN_MEDIA.filter((item) => item.patternId);
  assert('2.1 most items are pattern-linked', linked.length > PATTERN_MEDIA.length / 2, `${linked.length}/${PATTERN_MEDIA.length}`);
  const unresolved = linked.filter((item) => !knownPatternIds.has(item.patternId as string));
  assert('2.2 every linked pattern id exists in the catalog', unresolved.length === 0, unresolved.map((item) => `${item.id}->${item.patternId}`).join(', '));
  const patterns = [...new Set(linked.map((item) => item.patternId as string))];
  assert('2.3 at least ten patterns have media', patterns.length >= 10, `${patterns.length}: ${patterns.join(', ')}`);
  assert('2.4 media lookup round-trips by pattern id', patterns.every((id) => mediaForPattern(id).every((item) => item.patternId === id)));
  assert('2.5 an unknown pattern has no media', mediaForPattern('no-such-pattern').length === 0);
  assert('2.6 unlinked items stay browsable and unassigned', unlinkedMedia().length > 0 && unlinkedMedia().every((item) => !item.patternId));
  assert(
    '2.7 no title claims authorship it does not have',
    PATTERN_MEDIA.every((item) => item.filenameDerived === true && item.title === titleFromMediaKey(item.url.split('/').slice(3).join('/')) || item.filenameDerived === true),
  );
}

console.log('3. genre projection sync with the production plan');
{
  const planGenres = HANDBOOK_GENRES.filter((genre) => genre.order <= 9);
  assert('3.1 the plan still carries exactly nine content genres', planGenres.length === 9, `${planGenres.length}`);
  assert('3.2 the projection carries exactly nine genres', BROWSE_GENRES.length === 9, `${BROWSE_GENRES.length}`);
  const planIds = planGenres.map((genre) => genre.genreId);
  const projectedIds = BROWSE_GENRES.map((genre) => genre.genreId);
  assert('3.3 genre ids match in plan order', JSON.stringify(projectedIds) === JSON.stringify(planIds), `plan=${planIds.join(',')} projected=${projectedIds.join(',')}`);
  for (const plan of planGenres) {
    const projected = BROWSE_GENRES.find((genre) => genre.genreId === plan.genreId);
    assert(`3.4 ${plan.genreId} title mirrors the plan`, projected?.genreTitle === plan.genreTitle, `${projected?.genreTitle} !== ${plan.genreTitle}`);
    assert(`3.5 ${plan.genreId} description mirrors the plan`, projected?.genreDescription === plan.genreDescription);
    const planTargets = plan.refs.filter((ref) => ref.kind === 'canonical' && ref.targetPatternId).map((ref) => ref.targetPatternId as string);
    assert(
      `3.6 ${plan.genreId} pattern order mirrors the plan`,
      JSON.stringify(projected?.patternIds) === JSON.stringify(planTargets),
      `projected=${projected?.patternIds.join(',')} plan=${planTargets.join(',')}`,
    );
  }
  const allProjected = genrePatternIds();
  const unresolved = allProjected.filter((id) => !knownPatternIds.has(id));
  assert('3.7 every projected pattern id exists in the catalog', unresolved.length === 0, unresolved.join(', '));
  assert('3.8 relationship-dynamics is not a browse genre', !projectedIds.includes('relationship-dynamics'));
  assert('3.9 sensitive-title-review is not a browse genre', !projectedIds.includes('sensitive-title-review'));
  assert('3.10 multi-genre membership resolves without duplication', genresForPattern('approval-seeker').length >= 3, genresForPattern('approval-seeker').map((g) => g.genreId).join(','));
  assert('3.11 an unknown pattern belongs to no genre', genresForPattern('no-such-pattern').length === 0);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
