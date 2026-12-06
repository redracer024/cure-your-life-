# Agnes batch — chapter video upload record

Source drop: `/home/ni/Downloads/BodySignal_Agnes_101_Batch/New Folder/` (1,409 clips, 3.63 GiB).
Uploaded to `bodysignal-media/video/handbooks/` and merged into the generated map.

## Result

| Measure | Count |
| --- | --- |
| Clips in the drop | 1,409 |
| Clips attached to a manuscript chapter | 424 |
| Handbooks covered | 49 (24 satire + 25 recovery) |
| New objects this batch | 371 (966 MiB) |
| Byte-identical twins of objects already in the bucket (uploaded, then removed) | 53 |
| Distinct clips deliberately not attached | 546 (+439 exact duplicates of them across the `copy N` folders) |

Bucket after the batch: **908 clips + 1 zero-byte folder marker**, 2.31 GiB.
The generated map covers **49 handbooks / 424 chapters**; **28 manuscript chapters
still have no clip** (see `sync-report.md` — mostly the closing chapters of books
whose recovery manuscript runs longer than its uploaded set).

## How each clip was placed

1. Read the drop, hash every file (so the `copy 1` … `copy 5` folders collapse to
   distinct clips), and parse each filename for folder / mode (`b` = brutal,
   `r` = recovery) / two-digit chapter.
2. Join the folder to a manuscript through the manuscripts' own frontmatter
   `patternIds`, then require the chapter number to exist as a `## Chapter N`
   heading in that manuscript.
3. Run every target key through the app's own parser and map builder before
   uploading: 424/424 resolved to the intended handbook chapter, 0 conflicts,
   0 unmatched.
4. `PUT` the staged files to R2 (SigV4), then `npm run sync:handbook-videos`
   against the bucket and `npm run verify:handbook-videos`.

Identity rules that decided placement: a folder name is never trusted on its own
(`withdrawn-one/` owns `the-withdrawn-one`, `negative nelly/` owns
`negative-nelly`); `b` never fills the recovery book's chapter and vice versa;
chapter 4 is `## Chapter 4`, never a prompt number.

## What was deliberately left out (546 distinct clips)

| Reason | Clips | Example |
| --- | --- | --- |
| The folder names no pattern any manuscript claims | 255 | `batch2_videos/emu/`, `videos/mar/`, `perf/`, `proc/`, `int/`, `usr/`, `env/`, `hyp/`, `avo/`, `self/`, `deflector/`, `videos/asarcastic one/` |
| Downloaded-export names (`Prompt 043 - hypochondriac-b03-v01 - Mascot-Unknown.mp4`) that carry a prompt number and a voice suffix | 164 | `chronic-interrogator/` (60, no such pattern), `oversharer-/` (40, pattern exists but no manuscript), `trauma-bonder/` (36, no such pattern), `hypochondriac/` copy 1 (28, already covered by the canonical folder) |
| Chapter number past the manuscript's last `## Chapter N` | 127 | `white-knight-*` beyond chapter 7, `boundary-less-one` beyond 6 |

A clip attached to the wrong handbook is worse than a missing one, so nothing was
guessed. Those clips stay in the drop; if any of the code-named folders is later
identified, the same pipeline places them without re-uploading the rest. The 164
export-format names could be parsed by teaching the sync to strip
`Prompt NNN - … - <voice>`; they were left alone because their patterns either
have no manuscript (`chronic-interrogator`, `trauma-bonder`, `oversharer`) or are
already covered (`hypochondriac`).

## Why 53 uploads were deleted again

The bucket already held some of these chapters under their canonical names
(`controller-b01.mp4`), and the batch staged the same bytes as `controller-b01-v00.mp4`.
An identical `-v00` twin wins the sync's "newest version" rule and silently
re-points a chapter at a duplicate, so the twins were removed (ETag-verified as
byte-identical first) and the map re-synced: each chapter now has exactly one object.
