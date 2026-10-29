// VERIFY-PATTERN-CARTOONS — reachability check for the explainer cartoon
// registry. Network-dependent, so it lives beside the offline node suite
// (tests/pattern-cartoons.ts) rather than inside it.
//
// For every registered clip it reports HTTP status, content type, byte size and
// whether the bucket honours range requests (the players need seeking). Exits
// non-zero when any clip is unreachable or served as something other than video.
//
//   npx tsx scripts/verify-pattern-cartoons.ts            # all clips
//   npx tsx scripts/verify-pattern-cartoons.ts --json     # machine-readable

import { PATTERN_CARTOONS } from '../src/data/patternCartoons';

interface ProbeResult {
  patternId: string;
  url: string;
  status: number | null;
  contentType: string | null;
  bytes: number | null;
  acceptsRanges: boolean;
  ok: boolean;
  note: string;
}

async function probe(entry: { patternId: string; url: string; durationSeconds: number }): Promise<ProbeResult> {
  const base: ProbeResult = {
    patternId: entry.patternId,
    url: entry.url,
    status: null,
    contentType: null,
    bytes: null,
    acceptsRanges: false,
    ok: false,
    note: '',
  };
  try {
    const head = await fetch(entry.url, { method: 'HEAD', signal: AbortSignal.timeout(15_000) });
    const range = await fetch(entry.url, {
      headers: { Range: 'bytes=0-1023' },
      signal: AbortSignal.timeout(15_000),
    });
    const result: ProbeResult = {
      ...base,
      status: head.status,
      contentType: head.headers.get('content-type'),
      bytes: Number(head.headers.get('content-length')) || null,
      acceptsRanges: range.status === 206,
      ok: head.ok && (head.headers.get('content-type') ?? '').startsWith('video/') && range.status === 206,
      note: '',
    };
    if (!head.ok) result.note = `HEAD ${head.status}`;
    else if (!(head.headers.get('content-type') ?? '').startsWith('video/')) result.note = `content-type ${head.headers.get('content-type')}`;
    else if (range.status !== 206) result.note = `range request answered ${range.status} (seeking would not work)`;
    return result;
  } catch (error) {
    return { ...base, note: error instanceof Error ? error.message : String(error) };
  }
}

async function main(): Promise<void> {
  const json = process.argv.includes('--json');
  const results: ProbeResult[] = [];
  for (const entry of PATTERN_CARTOONS) results.push(await probe(entry));

  if (json) {
    console.log(JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2));
  } else {
    console.log(`Pattern cartoons — ${results.length} registered clip(s)\n`);
    for (const result of results) {
      console.log(`— ${result.patternId} [${result.ok ? 'OK' : 'PROBLEM'}]`);
      console.log(`  ${result.url}`);
      console.log(`  status ${result.status ?? '—'} · ${result.contentType ?? 'unknown type'} · ${result.bytes ? `${(result.bytes / 1_048_576).toFixed(1)} MB` : 'unknown size'} · ranges ${result.acceptsRanges ? 'yes' : 'no'}`);
      if (result.note) console.log(`  NOTE: ${result.note}`);
    }
  }

  const broken = results.filter((result) => !result.ok);
  if (broken.length > 0) {
    console.error(`\n${broken.length} of ${results.length} clip(s) are not servable as video.`);
    process.exit(1);
  }
  console.log(`\nAll ${results.length} clip(s) reachable.`);
}

void main();
