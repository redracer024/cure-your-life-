# Draft visibility — production check and media inventory

Date: 2026-11-11
Branch: `feature/ux-overhaul-v3`

## The rule that changed

Old contract: *draft handbook prose is a development-only asset; production strips it.*
That rule is retired. The current contract (implemented and tested):

- **Every registered manuscript is readable in every build** — development, preview,
  and a production `dist/` build served by `node dist/server.cjs`. There is no
  `import.meta.env.DEV` gate anywhere on the path from the library/pattern page to
  the prose.
- **Editorial approval is a status, not a gate.** An imported manuscript keeps
  `published: false` and names its real ledger stage (`Draft` / `Needs review` /
  `Approved`) plus `not published`. Opening one never marks it approved.
- **Each pattern resolves its own handbook.** No cross-pattern substitution, no
  shared demo standing in for a real manuscript.
- **Text and video resolve independently**, with four distinct states: present,
  missing (never recorded), disconnected (recorded but unreachable), and failed
  (contacted, could not load).
- **Protected material stays protected**: reviewer identity, review notes, ledger
  history, credentials, and user journal data are neither rendered nor shipped —
  `virtual:editorial-ledger` ships guide stages only.

## Where this is proven

| Check | Command | Result |
| --- | --- | --- |
| Contract (148 readable manuscripts, resolution, states, protection) | `npx tsx tests/pattern-visibility.ts` | pass |
| Bundle protection + publication separation | `npx tsx tests/pattern-library-reconciliation.ts` | 84 checks, pass |
| Editorial ledger / status semantics | `npx tsx tests/pattern-editorial-status.ts` | 121 checks, pass |
| Production-build browser check | `npx playwright test --config=playwright.production-visibility.config.ts` | 7 tests, pass |
| Development parity (Vite middleware) | manual probe on `NODE_ENV=development` | pass, no page errors |

The production config runs the real Chrome channel against `dist/` served by
`node dist/server.cjs` with `NODE_ENV=production`. Playwright's bundled Chromium
has no H.264 decoder, so it cannot prove playback; Chrome can.

## Media inventory (live R2 listing)

Bucket `bodysignal-media`, prefix `video/handbooks/`, read through the connected
Cloudflare account (no credentials in the repo; the app only ever uses the public
playback origin).

| Folder | Objects | Bytes | Clips |
| --- | --- | --- | --- |
| `controller` | 16 | 36,316,111 | `b01`–`b10`, `r01`–`r06` |
| `stonewaller` | 18 | 55,155,189 | `b01`–`b07`, `r01`–`r11` |
| `withdrawn-one` | 19 | 62,932,512 | `b01`–`b08`, `r01`–`r11` |
| **Total** | **53** | **154,403,812** | — |

(The listing returns 54 entries: 53 objects plus the empty folder marker
`video/handbooks/`.)

**Playback base URL** (public, no credentials, no listing, no token):

```
https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev
```

Key convention: `video/handbooks/{folder}/{folder}-{b|r}{NN}.mp4`, where `NN` is the
**manuscript chapter number** (`## Chapter N`). `b` = Satire (brutal) handbook,
`r` = Recovery handbook. Introductions, epilogues, and appendices carry no number
and therefore no clip.

## Chapter mappings

| Guide id | Folder | Clip prefix | Chapters with a clip |
| --- | --- | --- | --- |
| `brutal-controller-my-way` | `controller` | `controller-b` | 1–10 (10) |
| `recovery-controller-not-a-permit` | `controller` | `controller-r` | 1–6 (6) |
| `brutal-stonewaller-house-with-no-door` | `stonewaller` | `stonewaller-b` | 1–7 (7) |
| `recovery-stonewaller-door-a-pause-a-way-back` | `stonewaller` | `stonewaller-r` | 1–11 (11) |
| `brutal-withdrawn-one-human-ghost` | `withdrawn-one` | `withdrawn-one-b` | 1–8 (8) |
| `recovery-withdrawn-one-way-back-that-fits` | `withdrawn-one` | `withdrawn-one-r` | 1–11 (11) |

53 registry entries ↔ 53 bucket objects, one-to-one (`tests/handbook-chapter-videos.ts`).
`recovery-controller-not-a-permit` has 12 manuscript chapters but only `r01`–`r06`
exist, so chapters 7–12 are the real partial-content case: text present, clip
genuinely absent, stated in the reader.

## Screenshots (production build, `docs/content-qa/visibility-shots/`)

| # | File | What it shows |
| --- | --- | --- |
| 01 | `01-library-shelf-drafts.png` | Handbook Library shelf: drafts shelved with `NEEDS REVIEW` badges + "148 unpublished manuscripts shelved and readable" |
| 02 | `02-library-reader-draft-masthead.png` | An unpublished manuscript opened from the shelf: draft mark reads `Needs review · editorial review required · not published` |
| 03 | `03-unpublished-pattern-page.png` | Unpublished pattern (The Martyr) opened from Browse All |
| 04 | `04-pattern-satire-manuscript-card.png` | That pattern's own Satire manuscript card, `Draft — editorial review pending` |
| 05 | `05-pattern-recovery-manuscript-card.png` | The same pattern's own Recovery manuscript (different guide, not a substitute) |
| 06 | `06-book-view-playing.png` | Book view, Chapter 1 of the Controller satire, clip playing (`currentTime` ≈ 2.5 s, `controller-b01.mp4`) |
| 07 | `07-continuous-view-same-chapter.png` | Continuous view after the switch: still Chapter 1, still `controller-b01.mp4` |
| 08 | `08-partial-chapter-text-without-video.png` | Partial chapter: prose readable, `No chapter video has been recorded for this chapter yet.` |
| 09 | `09-sparse-pattern-page.png` | Sparse pattern page states what it does not have |
| 10 | `10-development-build-parity.png` | Same draft opened in the Vite development build |

## Browser checks performed

1. Opened the Handbook Library in production, searched, and opened an unpublished
   manuscript; asserted the stage badge, the masthead draft mark, and read its
   actual Chapter 1 prose.
2. Opened an unpublished pattern (The Martyr) from Browse All and reached **its own**
   Satire (`Look What I Did For You`) and Recovery (`The Ledger's Guide to Giving
   Without a Receipt`) manuscripts, each labelled with its stage.
3. Played `controller-b01.mp4` in Book view, switched to Continuous view, confirmed
   the same chapter and the same clip still played, then switched back.
4. Partial-content chapter (Controller recovery, chapters 7–12): text readable, the
   missing clip named specifically, no `<video>` element.
5. Load failure: aborted `controller-b01.mp4` and confirmed the "could not be
   loaded" line — never the "not recorded" line.
6. Disconnected source: went offline and confirmed "media source is not connected
   right now" — a third state, not "missing".
7. Sparse page: no invented copy, status stated.

## Implementation notes

- `src/lib/patterns/draftRegistry.ts` loads the manuscript chunk lazily in every
  build; `src/lib/library/handbookCatalog.ts` merges published + draft entries with
  ledger stages.
- `src/lib/media/chapterAvailability.ts` is the single resolver for the three
  non-player states; `src/components/media/ChapterVideo.tsx` owns the fourth
  (load failure). The player now sets `src` on the `<video>` element rather than a
  `<source>` child, because a `<source>` failure never reaches the element's
  `error` event — which is what made a broken clip look like an empty frame.
- The library shelf no longer claims "every shelved handbook is published" while
  the manuscript registry is still loading; it says "Reading the manuscript
  registry…" until the load settles.

## Unfinished / limitations

- **`tests/pattern-genre11-retained-title-import.ts` cannot fully run here.** Nine
  of its checks resolve editorial packages from `~/Downloads`
  (`BodySignal_*_Editorial_Package.md`); those files are not present in this
  environment, so the package-resolution and body-fidelity assertions report
  `missing` (903 checks, 9 failures). Unrelated to draft visibility, and not
  caused by this work — but it is not a pass either.
- **Book view puts a chapter's clip on its opening leaf**, so a chapter's prose
  continues on the following leaves. The reader is honest about pagination
  ("1 section · 117 words · draft" and a page counter); it is a layout choice, not
  hidden text.
- **The Handbook Library reader is Book-only.** The Book/Continuous switch lives on
  the pattern-page handbook readers, which is where the cross-view check ran.
- Preview/production deployments were not touched: everything above ran against a
  local production build and a local development server.
