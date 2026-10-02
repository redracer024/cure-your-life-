import { isMediaUrlSafe, sanitizeMediaUrl } from '../src/lib/media/urlSafety';

const cases: Array<[string, boolean]> = [
  ['/audio/patterns/example.mp3', true],
  ['audio/patterns/example.mp3', false],
  ['https://cdn.example.test/audio.mp3', true],
  ['http://cdn.example.test/audio.mp3', false],
  ['//cdn.example.test/audio.mp3', false],
  ['javascript:alert(1)', false],
  ['', false],
];

let failed = 0;
for (const [url, expected] of cases) {
  const actual = isMediaUrlSafe(url);
  if (actual !== expected) {
    failed += 1;
    console.error(`FAIL ${JSON.stringify(url)}: expected ${expected}, got ${actual}`);
  }
}
if (sanitizeMediaUrl('/audio/patterns/example.mp3') !== '/audio/patterns/example.mp3') {
  failed += 1;
  console.error('FAIL bundled root-relative URL was not preserved');
}
if (sanitizeMediaUrl('//cdn.example.test/audio.mp3') !== '') {
  failed += 1;
  console.error('FAIL protocol-relative URL was not rejected');
}
console.log(failed === 0 ? 'Media URL safety: all passed' : `Media URL safety: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
