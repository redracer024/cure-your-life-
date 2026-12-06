// SYNC the R2 `video/handbooks/` clips into the app's chapter mapping.
//
//   npx tsx scripts/sync-handbook-videos.ts --audit
//   npx tsx scripts/sync-handbook-videos.ts --listing content-import/media/r2-handbook-videos-listing.json
//   R2_ACCOUNT_ID=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... npx tsx scripts/sync-handbook-videos.ts
//
// What it does, in order:
//   1. lists every object under `video/handbooks/` (S3 ListObjectsV2, SigV4 —
//      credentials come from the environment and are never written anywhere);
//   2. writes the listing artifact the verifier and tests read;
//   3. parses each filename for folder / mode (b|r) / chapter / version;
//   4. matches the folder to an EXISTING pattern (frontmatter `patternIds`) and
//      the mode to its brutal or recovery handbook;
//   5. checks the chapter against the manuscript's own `## Chapter N` headings;
//   6. resolves one clip per (handbook, chapter), honouring curated overrides
//      and reporting every conflict instead of silently replacing a clip;
//   7. writes src/data/handbookChapterVideoMap.json and a report.
//
// Idempotent by construction: the mapping is keyed by (guide id, chapter), so
// running it twice cannot create a second association, and the same listing
// always produces byte-identical output.
//
// The bucket is read-only here. Nothing is uploaded, renamed, deleted, or
// re-encoded, and no R2 credential is referenced by client code.

import { createHash, createHmac } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { R2_MEDIA_BASE } from '../src/data/patternMedia';
import {
  buildHandbookVideoMap,
  guideRegistryProblems,
  type HandbookGuideRecord,
  type HandbookVideoOverrides,
  type ListingObject,
} from '../src/lib/media/handbookVideoSync';
import {
  describeResolution,
  loadHandbookGuideRegistry,
  type HandbookGuideResolution,
} from '../content-import/pattern-library/handbookGuideRegistry';

const BUCKET = process.env.R2_BUCKET ?? 'bodysignal-media';
const PREFIX = process.env.R2_PREFIX ?? 'video/handbooks/';
const LISTING_PATH = 'content-import/media/r2-handbook-videos-listing.json';
const MAP_PATH = 'src/data/handbookChapterVideoMap.json';
const OVERRIDES_PATH = 'content-import/media/handbook-video-overrides.json';
const REPORT_JSON = 'docs/handbook-videos/sync-report.json';
const REPORT_MD = 'docs/handbook-videos/sync-report.md';
// Served as a static file so the admin panel can fetch it only when opened,
// instead of shipping the whole report in the app bundle.
const REPORT_PUBLIC = 'public/handbook-videos/sync-report.json';

const args = process.argv.slice(2);
const auditOnly = args.includes('--audit');
const dryRun = args.includes('--dry-run');
const listingArg = args.indexOf('--listing');
const listingPath = listingArg >= 0 ? args[listingArg + 1] : undefined;

// ---------------------------------------------------------------- guide registry

/**
 * The manuscripts, resolved through the authoritative registry: one record per
 * guide id, naming the edition the app actually serves.
 *
 * This is NOT "the first file in filename order". The Martyr has two sources
 * (`look-what-i-did-for-you.md`, 16 chapters, superseded; and
 * `the-complete-morons-…md`, 18 chapters, the edition the editorial ledger and
 * handbookEditions declare). Alphabetical selection picked the superseded one,
 * which made a clip for chapter 17 or 18 look like a clip for a chapter the
 * manuscript does not have. Resolution is declared once, in
 * content-import/pattern-library/handbookGuideRegistry.ts.
 */
function readGuides(): HandbookGuideResolution {
  const resolution = loadHandbookGuideRegistry();
  if (resolution.problems.length > 0) {
    console.error('Handbook identity problems — refusing to match clips against them:');
    for (const problem of resolution.problems) console.error(` - ${problem.code} ${problem.guideId ?? ''}: ${problem.detail}`);
    process.exit(1);
  }
  return resolution;
}

// ---------------------------------------------------------------- SigV4 listing

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

function sha256Hex(data: string): string {
  return createHash('sha256').update(data, 'utf8').digest('hex');
}

function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data, 'utf8').digest();
}

/**
 * Signed ListObjectsV2. Temporary or long-lived R2 keys both work; the session
 * token is used when present and never logged.
 */
async function listR2Objects(): Promise<ListingObject[]> {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const sessionToken = process.env.R2_SESSION_TOKEN;
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Missing R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY. Pass --listing <path> to sync from a saved listing instead.',
    );
  }
  const host = `${accountId}.r2.cloudflarestorage.com`;
  const endpoint = `https://${host}`;
  const objects: ListingObject[] = [];
  let token: string | undefined;

  do {
    const params: Record<string, string> = { 'list-type': '2', 'max-keys': '1000', prefix: PREFIX };
    if (token) params['continuation-token'] = token;
    const canonicalQuery = Object.keys(params)
      .sort()
      .map((key) => `${encodeRfc3986(key)}=${encodeRfc3986(params[key]!)}`)
      .join('&');
    const canonicalUri = `/${encodeRfc3986(BUCKET)}`;
    const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = sha256Hex('');
    const headers: Record<string, string> = {
      host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
    };
    if (sessionToken) headers['x-amz-security-token'] = sessionToken;
    const signedHeaders = Object.keys(headers).sort();
    const canonicalHeaders = signedHeaders.map((header) => `${header}:${headers[header]}\n`).join('');
    const canonicalRequest = [
      'GET',
      canonicalUri,
      canonicalQuery,
      canonicalHeaders,
      signedHeaders.join(';'),
      payloadHash,
    ].join('\n');
    const scope = `${dateStamp}/auto/s3/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');
    const signingKey = hmac(hmac(hmac(hmac(`AWS4${secretAccessKey}`, dateStamp), 'auto'), 's3'), 'aws4_request');
    const signature = createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');

    const response = await fetch(`${endpoint}${canonicalUri}?${canonicalQuery}`, {
      headers: {
        ...headers,
        Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders.join(';')}, Signature=${signature}`,
      },
    });
    const body = await response.text();
    if (!response.ok) throw new Error(`R2 list failed (${response.status}): ${body.slice(0, 300)}`);

    for (const match of body.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
      const block = match[1] ?? '';
      const key = /<Key>([\s\S]*?)<\/Key>/.exec(block)?.[1];
      if (!key) continue;
      const size = Number(/<Size>(\d+)<\/Size>/.exec(block)?.[1] ?? 0);
      const modified = /<LastModified>([^<]+)<\/LastModified>/.exec(block)?.[1] ?? '';
      objects.push({ key: key.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), size, modified });
    }
    token = /<IsTruncated>true<\/IsTruncated>/.test(body)
      ? /<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(body)?.[1]
      : undefined;
  } while (token);

  return objects.sort((a, b) => a.key.localeCompare(b.key));
}

// ---------------------------------------------------------------- outputs

function readJson<T>(path: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

interface MapChapter {
  key: string;
  version: number;
  resolvedBy: string;
  /** How many objects exist for this chapter (1 = no choice to make). */
  candidates: number;
  poster?: string;
}

/**
 * The client map holds only what a player needs: the chosen key per chapter.
 * Candidate keys and the reasons live in the report, not in every page load.
 */
function mappingDocument(
  result: ReturnType<typeof buildHandbookVideoMap>,
  listedAt: string,
  overrides: HandbookVideoOverrides,
  sourceFiles: Map<string, string>,
) {
  const guides: Record<string, Record<string, MapChapter>> = {};
  for (const guideId of Object.keys(result.guides).sort()) {
    const chapters: Record<string, MapChapter> = {};
    for (const chapter of Object.keys(result.guides[guideId]!).sort((a, b) => Number(a) - Number(b))) {
      const entry = result.guides[guideId]![chapter]!;
      // A curated still travels with the chapter it was chosen for; a chapter
      // without one simply has no poster (the bucket holds no thumbnails).
      const curated = overrides[guideId]?.[chapter];
      const poster = curated && typeof curated === 'object' ? curated.poster ?? undefined : undefined;
      chapters[chapter] = {
        key: entry.key,
        version: entry.version,
        resolvedBy: entry.resolvedBy,
        candidates: entry.alternatives.length + 1,
        ...(poster ? { poster } : {}),
      };
    }
    guides[guideId] = chapters;
  }
  return {
    $comment:
      'GENERATED by scripts/sync-handbook-videos.ts — do not edit by hand. Curate with scripts/handbook-video-curate.ts, then re-run the sync.',
    playbackBase: R2_MEDIA_BASE,
    bucket: BUCKET,
    prefix: PREFIX,
    listedAt,
    // Which manuscript each guide id resolved to, so the artifact a reader is
    // served records its own edition rather than leaving it to filename order.
    sources: Object.fromEntries([...sourceFiles.entries()].sort(([a], [b]) => a.localeCompare(b))),
    guides,
  };
}

/** The admin panel's read-only view: coverage, conflicts, unmatched objects. */
function adminReport(result: ReturnType<typeof buildHandbookVideoMap>, listedAt: string) {
  return {
    listedAt,
    bucket: BUCKET,
    prefix: PREFIX,
    totals: result.totals,
    coverage: result.coverage.map((entry) => ({
      guideId: entry.guideId,
      contentType: entry.contentType,
      patternId: entry.patternId,
      chapters: entry.chapters.length,
      withVideo: entry.chapters.length - entry.chaptersWithoutVideo.length,
      withoutVideo: entry.chaptersWithoutVideo,
    })),
    conflicts: result.conflicts.map((conflict) => ({
      guideId: conflict.guideId,
      chapter: conflict.chapter,
      kept: conflict.chosen,
      candidates: conflict.candidates,
    })),
    unmatched: result.unmatched,
  };
}

async function main(): Promise<void> {
  const resolution = readGuides();
  const guides: HandbookGuideRecord[] = resolution.guides;
  console.log(`Guide registry: ${describeResolution(resolution)}.`);
  for (const edition of resolution.superseded) {
    console.log(`  withheld ${edition.fileName} — ${edition.label} of ${edition.guideId}, not served`);
  }
  for (const note of resolution.notes) console.log(`  note: ${note}`);
  const registryProblems = guideRegistryProblems(guides);
  if (registryProblems.length > 0) {
    console.error('Guide registry problems — refusing to match against it:');
    for (const problem of registryProblems) console.error(` - ${problem}`);
    process.exit(1);
  }

  let objects: ListingObject[];
  let listedAt: string;
  if (listingPath) {
    const listing = readJson<{ objects?: ListingObject[]; listedAt?: string }>(listingPath, {});
    if (!listing.objects?.length) throw new Error(`${listingPath} holds no objects`);
    objects = listing.objects;
    listedAt = listing.listedAt ?? 'unknown';
    console.log(`Using saved listing ${listingPath} (${objects.length} objects, listed ${listedAt}).`);
  } else {
    objects = await listR2Objects();
    listedAt = new Date().toISOString();
    console.log(`Listed ${objects.length} objects under ${BUCKET}/${PREFIX}.`);
  }

  const overrides = readJson<HandbookVideoOverrides>(OVERRIDES_PATH, {});
  const result = buildHandbookVideoMap({ objects, guides, overrides });
  const totals = result.totals;

  const sample = Object.entries(result.guides)
    .slice(0, 4)
    .flatMap(([guideId, chapters]) =>
      Object.values(chapters)
        .slice(0, 3)
        .map((entry) => `  ${guideId} · chapter ${entry.chapter} → ${entry.key} (v${entry.version}, ${entry.resolvedBy})`),
    );

  console.log('');
  console.log(`objects ............... ${totals.objects}`);
  console.log(`pattern folders ....... ${totals.folders}`);
  console.log(`brutal chapters ....... ${totals.brutalMatched}`);
  console.log(`recovery chapters ..... ${totals.recoveryMatched}`);
  console.log(`unmatched ............ ${totals.unmatched}`);
  console.log(`conflicts ............ ${totals.ambiguous}`);
  console.log(`chapters without video ${totals.chaptersWithoutVideo}`);
  console.log('\nMapping sample:');
  for (const line of sample) console.log(line);

  if (auditOnly || dryRun) {
    console.log('\nRead-only run: nothing written.');
    if (result.unmatched.length > 0) {
      console.log('\nUnmatched:');
      for (const item of result.unmatched) console.log(`  ${item.reason.padEnd(36)} ${item.key} — ${item.detail}`);
    }
    return;
  }

  if (!listingPath) {
    mkdirSync(dirname(LISTING_PATH), { recursive: true });
    writeFileSync(
      LISTING_PATH,
      `${JSON.stringify(
        {
          bucket: BUCKET,
          prefix: PREFIX,
          playbackBase: R2_MEDIA_BASE,
          listedAt,
          source: 'Cloudflare R2 S3 ListObjectsV2 via scripts/sync-handbook-videos.ts (credentials from the environment, never stored)',
          objectCount: objects.length,
          objects,
        },
        null,
        2,
      )}\n`,
    );
    console.log(`\nListing written to ${LISTING_PATH}.`);
  }

  writeFileSync(MAP_PATH, `${JSON.stringify(mappingDocument(result, listedAt, overrides, resolution.primaryByGuideId), null, 2)}\n`);
  console.log(`Mapping written to ${MAP_PATH}.`);
  mkdirSync(dirname(REPORT_PUBLIC), { recursive: true });
  writeFileSync(REPORT_PUBLIC, `${JSON.stringify(adminReport(result, listedAt), null, 2)}\n`);
  console.log(`Admin summary written to ${REPORT_PUBLIC}.`);

  const report = {
    generatedAt: listedAt,
    bucket: BUCKET,
    prefix: PREFIX,
    playbackBase: R2_MEDIA_BASE,
    totals,
    // Identity, so a chapter count can never again depend on filename order.
    sources: Object.fromEntries([...resolution.primaryByGuideId.entries()].sort(([a], [b]) => a.localeCompare(b))),
    supersededEditions: resolution.superseded,
    folderPatterns: result.folderPatterns,
    coverage: result.coverage,
    conflicts: result.conflicts,
    unmatched: result.unmatched,
  };
  mkdirSync(dirname(REPORT_JSON), { recursive: true });
  writeFileSync(REPORT_JSON, `${JSON.stringify(report, null, 2)}\n`);

  const lines = [
    '# Handbook chapter video sync',
    '',
    `Bucket \`${BUCKET}/${PREFIX}\`, listed ${listedAt}. Playback base \`${R2_MEDIA_BASE}\` (managed public domain, no credentials).`,
    '',
    '| Measure | Count |',
    '| --- | --- |',
    `| MP4 objects discovered | ${totals.objects} |`,
    `| Pattern folders | ${totals.folders} |`,
    `| Chapters matched — Brutal | ${totals.brutalMatched} |`,
    `| Chapters matched — Recovery | ${totals.recoveryMatched} |`,
    `| Unmatched objects | ${totals.unmatched} |`,
    `| Conflicts (multiple candidates) | ${totals.ambiguous} |`,
    `| Manuscript chapters with no clip | ${totals.chaptersWithoutVideo} |`,
    '',
    '## Editions withheld',
    '',
    ...(resolution.superseded.length === 0
      ? ['None.']
      : resolution.superseded.map(
          (edition) => `- \`${edition.fileName}\` — ${edition.label} of \`${edition.guideId}\`, not served${edition.note ? `: ${edition.note}` : '.'}`,
        )),
    '',
    '## Folder → pattern',
    '',
    ...Object.entries(result.folderPatterns)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([folder, pattern]) => `- \`${folder}/\` → \`${pattern}\``),
    '',
    '## Coverage',
    '',
    '| Handbook | Chapters with a clip | No clip |',
    '| --- | --- | --- |',
    ...result.coverage.map(
      (entry) =>
        `| \`${entry.guideId}\` (${entry.contentType === 'brutal-guide' ? 'Brutal' : 'Recovery'}) | ${entry.chapters.length - entry.chaptersWithoutVideo.length}/${entry.chapters.length} | ${entry.chaptersWithoutVideo.join(', ') || '—'} |`,
    ),
    '',
    '## Conflicts (newest kept, nothing replaced silently)',
    '',
    ...(result.conflicts.length === 0
      ? ['None.']
      : result.conflicts.map(
          (conflict) =>
            `- \`${conflict.guideId}\` chapter ${conflict.chapter}: kept \`${conflict.chosen}\`; also present ${conflict.candidates
              .filter((candidate) => candidate.key !== conflict.chosen)
              .map((candidate) => `\`${candidate.key}\``)
              .join(', ')}. Pin another with \`npx tsx scripts/handbook-video-curate.ts --pin ${conflict.guideId}:${conflict.chapter}=<key>\`.`,
        )),
    '',
    '## Unmatched',
    '',
    ...(result.unmatched.length === 0
      ? ['None.']
      : result.unmatched.map((item) => `- \`${item.key}\` — ${item.reason}: ${item.detail}`)),
    '',
  ];
  writeFileSync(REPORT_MD, lines.join('\n'));
  console.log(`Report written to ${REPORT_MD} and ${REPORT_JSON}.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
