# Media Content Workflow

## R2 Bucket Purpose

BodySignal stores all externally hosted media (audio, video, slides, PDFs) in a Cloudflare R2 bucket. Media is delivered directly from R2 to the client and is never bundled into the Render deployment.

## Recommended Folder Structure

```
audio/
video/
slides/
pdf/
```

### Example Paths

```
video/invisible-one/pain-reflects-emotions.mp4
audio/grounding-exercises/body-scan-intro.mp3
slides/pattern-overview/freeze-response/slide-01.webp
pdf/pattern-overview/freeze-response/original.pdf
```

## Naming Conventions

- Use lowercase
- Use hyphen-separated words
- Avoid spaces (use hyphens instead)
- Use descriptive, stable names

## Current Development Origin

```
https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev
```

The `r2.dev` domain is the current public development origin. A custom media domain can replace it later without changing app code, because the app stores only metadata and URLs.

## App Architecture

- The app stores **only** media metadata and URLs in code/data files
- Videos, audio files, and PDFs remain **outside** the Render bundle
- The app does **not** proxy media through the Express server
- The app does **not** store binary media in localStorage

## Slide Deck Workflow

1. Convert slide decks to individual image files (WebP/JPEG recommended)
2. Preserve the original PDF for reference
3. Reference images via the `slides` resource type
4. Provide an "Open original PDF" link for users who need the full document

## Git Policy

- Do **not** commit source media files into Git
- Large local PDFs, MP4s, MP3s, and other binaries should be excluded via `.gitignore`
- Only add metadata/catalog entries to the repository

## Adding New Media

1. Upload the media file to the appropriate R2 folder
2. Add a new entry to `src/data/mediaCatalog.ts`
3. Use the appropriate viewer component (`VideoPlayer`, `AudioPlayer`, `SlideViewer`, or `MediaResourceCard`)
4. Ensure the media entry is linked to the correct screen or entity

## Pattern Explainer Cartoons

The short cartoon that opens a pattern page is not catalog media. It has its own
registry — `src/data/patternCartoons.ts` — because it is the opposite kind of
asset from a ratio-compared micro-video or a remembered long-form track: one
file, one ratio, a hard **15-second cap**, and nothing to remember.

- Rendered by `src/components/patterns/PatternCartoon.tsx`, mounted at the very
  top of the pattern page (above the title), never autoplayed, native controls.
- Keyed by **canonical pattern id**, never by filename or folder name.
- Uploads so far land at `video/<Clip Folder>/cartoon/<Clip Folder>
  .mp4` (note the space before the extension), except the Boundary-Less One
  clip, which was uploaded without the trailing space. That layout is observed,
  not enforced — the registry stores the exact URL, so a differently named
  object only needs its own URL.

### Adding a clip

1. Upload it to `video/<Clip Folder>/cartoon/`
2. Add one entry to `PATTERN_CARTOONS` with the **exact** object URL, the
   measured `durationSeconds`, `width` and `height`, and a one-sentence
   description (used as the clip's accessible name)
3. Measure with `ffprobe -v error -select_streams v:0 -show_entries
   stream=width,height,duration -of default=noprint_wrappers=1 <url>` rather
   than trusting the filename or the player
4. Verify: `npx tsx scripts/verify-pattern-cartoons.ts` (reachable, `video/mp4`,
   seekable) and `npx tsx tests/pattern-cartoons.ts` (registry rules, cap,
   catalog resolution)

### Why URLs are written out in full

The public `r2.dev` development origin has bucket listing disabled: `?list-type=2`
answers 404 and there is no directory index. Nothing in this repo can enumerate
the bucket, so each clip's URL is recorded exactly as uploaded rather than
assembled from a naming convention that has only ever been observed once. An
entry whose URL has not been seen cannot be verified, so it is not added.
