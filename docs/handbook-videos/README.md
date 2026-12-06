# Handbook chapter videos

Each handbook chapter can play the clip that belongs to it. The mapping is
**generated from the bucket**, never typed by hand, and the reading experience,
navigation, chapter order and prose are untouched.

## Where it lives

| Piece | Path |
| --- | --- |
| Generated mapping (the app's only input) | `src/data/handbookChapterVideoMap.json` |
| Generated listing of `video/handbooks/` | `content-import/media/r2-handbook-videos-listing.json` |
| Human curation (pins / removals) | `content-import/media/handbook-video-overrides.json` |
| Sync | `scripts/sync-handbook-videos.ts` |
| Curation CLI | `scripts/handbook-video-curate.ts` |
| Admin read-out (static, fetched on open) | `public/handbook-videos/sync-report.json` |
| Coverage dashboard model | `src/lib/media/handbookCoverage.ts` + `src/data/handbookVideoCoverage.json` |
| Coverage dashboard room | `src/components/library/HandbookVideoCoverage.tsx` |
| Studio manifest importer (Stage A) | `src/lib/media/videoManifestImport.ts` — see [manifest-import.md](manifest-import.md) |
| Reports | `docs/handbook-videos/sync-report.md`, `sync-report.json` |
| Resolver used by the readers | `src/satire/handbookChapterVideos.ts` |
| Player + per-chapter block | `src/components/media/ChapterVideo.tsx` |

## Sync

```bash
npx tsx scripts/sync-handbook-videos.ts --audit        # read-only: counts + mapping sample
npx tsx scripts/sync-handbook-videos.ts --dry-run      # build the map, write nothing
npx tsx scripts/sync-handbook-videos.ts --listing content-import/media/r2-handbook-videos-listing.json
R2_ACCOUNT_ID=… R2_ACCESS_KEY_ID=… R2_SECRET_ACCESS_KEY=… npx tsx scripts/sync-handbook-videos.ts
npm run verify:handbook-videos
```

With no `--listing`, the script lists the bucket itself (S3 `ListObjectsV2`,
SigV4, credentials from the environment only — never written to the repo, never
shipped to the browser) and refreshes the listing artifact.

**Idempotent.** The mapping is keyed by `(guideId, chapter)`, so a second run
cannot create a second association. Two runs over the same listing produce
byte-identical output.

## What the filename means

```
video/handbooks/<folder>/batch4__prompt-090__angry-one-b04-v01.mp4
                                    └────┬───┘ └┬┘ └┬┘
                                    folder     mode chapter   (+ -v01 version)
```

* `batch4__prompt-090__` is generation metadata and is stripped first, so a
  prompt number is **never** a chapter number. The example above is Chapter 4.
* `b` → the Satirical (brutal) handbook, `r` → the Recovery handbook. They are
  different handbooks and are never substituted for one another.
* The folder is matched to an existing pattern through the manuscripts' own
  frontmatter `patternIds`, not through the folder's spelling — `negative nelly/`
  maps to `negative-nelly`, and `withdrawn-one/` to `the-withdrawn-one`.
* The chapter number must exist as a `## Chapter N` heading in that manuscript.
  A `-b07` for a six-chapter book is reported, not attached.

## Conflicts and curation

When more than one object covers a chapter, the newest version is kept and
**every candidate is reported** (admin panel, `sync-report.md`, and the report
JSON). An existing curated choice is never replaced by a newer upload.

```bash
npx tsx scripts/handbook-video-curate.ts --list
npx tsx scripts/handbook-video-curate.ts --pin brutal-angry-one-human-hand-grenade:4=video/handbooks/angry-one/batch4__prompt-090__angry-one-b04-v01.mp4
npx tsx scripts/handbook-video-curate.ts --clear recovery-angry-one-keep-the-anger:10   # no player; object untouched
npx tsx scripts/handbook-video-curate.ts --allow recovery-angry-one-keep-the-anger:10   # back to the sync
```

Curating writes the overrides file only; re-run the sync to apply. Nothing is
ever uploaded, renamed, moved, or deleted in R2.

## Playback

`R2_MEDIA_BASE` in [src/data/patternMedia.ts](../../src/data/patternMedia.ts) is
the bucket's managed public domain (`pub-…r2.dev`), verified live: `206`,
`video/mp4`, byte ranges, correct `Content-Range`. No credentials or signed URLs
are needed or used in client code; if a custom media domain replaces the
`r2.dev` origin, update that one constant and re-run the sync so
`playbackBase` matches.

The player:

* is printed on the **chapter's opening leaf** in Book view (the motion plate
  under the title, beside the chapter's first text leaf) and under the chapter
  heading in Continuous view — the same place in every handbook, so the clip is
  on the page the reader already lands on;
* is portrait-aware (`object-fit`-preserving, `w-auto max-w-full`, capped at
  `60vh`) so a 9:16 clip is neither stretched nor cropped, and a 16:9 clip fills
  the reading column;
* uses native controls (`controls`, `playsInline`, keyboard-seekable), never
  autoplays, and starts at `preload="none"` so opening a handbook does not fetch
  ten videos;
* pauses every other mounted clip when one plays, cancels read-aloud speech, and
  pauses when scrolled out of view or unmounted;
* collapses to one line of text if the object fails to load;
* **every numbered chapter carries the plate**, clipped or not: a player where a
  clip is recorded, `No chapter video has been recorded for this chapter yet.`
  where none is, and `…its media source is not connected right now.` when the
  device is offline. Unnumbered matter (the satire notice, an introduction, an
  appendix) prints no plate at all rather than an empty frame. Text and video
  are judged independently, so a chapter can have prose and no clip, or a clip
  and no prose, and each half says its own state.

## Uploading a new batch

1. Read the drop and hash every file first: the `copy 1` … `copy 5` folders hold
   distinct clips, and the same clip often appears in two folders.
2. Name each object `video/handbooks/<pattern>/<pattern>-<b|r><NN>-v<VV>.mp4`
   (`b` = the satire handbook, `r` = the recovery one). A folder name must be the
   manuscript's own `patternIds` value — a code like `mar/` or `emu/` names no
   pattern and will not attach.
3. Run every target key through `buildHandbookVideoMap` **before** uploading; the
   sync reports anything it refused to place.
4. `PUT` the objects (S3 SigV4 against the bucket endpoint; credentials from the
   environment only). Do not re-upload a clip the bucket already holds under its
   canonical name: an identical `-v00` twin wins the version policy and silently
   re-points the chapter at a duplicate.
5. `R2_ACCOUNT_ID=… R2_ACCESS_KEY_ID=… R2_SECRET_ACCESS_KEY=… npm run sync:handbook-videos`
   then `npm run verify:handbook-videos` and `npm run lint`.

See [agnes-upload-plan.md](agnes-upload-plan.md) for the last batch's record.

## Verification

* `npm run verify:handbook-guide-registry` — which manuscript a guide id resolves
  to: the declared primary edition wins over filename order, undeclared duplicates
  are reported, missing primaries resolve to nothing, and only the Martyr differs
  from the old first-in-filename-order rule.
* `npm run verify:handbook-videos` — listing ↔ mapping ↔ manuscripts, chapter
  identity (prompt 090 ≠ chapter 4), brutal/recovery separation, folder mapping,
  determinism, gates, origin; plus the registry suite above.
* `npm run verify:handbook-video-inventory` — independent read-out: served,
  unserved, per-handbook coverage.
* `npm run lint` — TypeScript.
* `npm run verify:handbook-video-coverage` — the dashboard's own numbers: the
  artifact is current, every chapter row resolves to the manuscript's own
  chapter number, and coverage counts chapters rather than files.
* `npm run verify:video-manifest` — the studio manifest importer's validation
  and merge rules (see [manifest-import.md](manifest-import.md)).
* Admin: Pattern Dynamics → **Open the content dashboard** → **Chapter videos**
  (development only), or Library → **Video coverage** for the full room.
* Coverage report for editors: [coverage-report.md](coverage-report.md)
  (`npm run report:handbook-video-coverage`).

## The editor's view

Library → **Video coverage** opens the coverage room (development/editorial only):

* [shots/coverage-overview.png](shots/coverage-overview.png) — the shelf-wide
  counts, each one labelled with the question it answers;
* [shots/coverage-handbook.png](shots/coverage-handbook.png) — one handbook's
  chapters, with the R2 key, file, version, match source, editorial approval,
  remote state and playback state printed as separate fields.
