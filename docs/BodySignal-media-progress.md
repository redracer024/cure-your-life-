# Media progress, the player integration, and the media manifest

**Status:** implemented and verified in a browser. The real long-form players
(`VideoPlayer`, `AudioPlayer`) persist progress through one headless controller;
resume, pause, seek, completion, reload, conflict and isolation are all asserted
by a deterministic domain suite **and** a focused Chromium flow that never
depends on the deployed R2 asset.

## The shape of it

```
MediaResourceViewer → MediaResourceCard → VideoPlayer | AudioPlayer
                                             │
                                   useMediaProgress (React wrapper)
                                             │
                        createMediaProgressController (headless)
                                             │
                          lib/media/mediaProgress (storage + rules)
```

`src/lib/media/playerProgress.ts` owns the rules. Keeping them out of React is
what makes them verifiable: the controller is driven by a fake media element in
`tests/media-player-integration.ts`, so a ten-second CI asset, a codec, or a
clock is never needed to prove the behaviour.

## What gets progress

Only meaningful media: debates, long-form audio, narrated teaching, longer video,
guided content — `audio | video | debate | guided-practice | lesson`.

**Trivial decorative clips never persist.** `mediaType: 'clip'` is refused
outright by `saveMediaProgress`; resource-level decoration is refused by the
players (`persistable: !resource.decorative`), which is how the pattern
micro-videos stay out of account progress even when someone plays them. Both
mechanisms are asserted — `tests/media-progress.ts` §4.11 (storage refuses the
type) and `tests/pattern-media-ui.spec.ts` (playing a decorative clip writes no
row).

## Write policy (throttled, never per-frame)

`shouldFlush()` decides, and only a minority of `timeupdate` ticks pass:

| Trigger | Behaviour |
| --- | --- |
| pause / background / unload | **always** persists (the explicit-position flush) |
| completion | **always** persists, and is flagged complete |
| seek ≥ 30 s | persists immediately (a scrub is never lost) |
| steady playback | at most once per **15 s**, and only after moving ≥ **10 s** |
| decorative media | never |
| opening a page and leaving | never (see below) |

A 20-minute listen writes roughly once every 15 seconds — **≈80 writes**, not
1200. The suite computes the real flush count over a simulated 20-minute playback
and asserts it stays at or below one-per-interval.

### Two bugs the browser flow caught (both fixed, both locked by tests)

1. **Opening a media page wrote a 0-second row.** The document-lifecycle flush
   (unmount / tab hidden) persisted `position 0` for media nobody had played,
   which would then show up as unfinished media in every Continue surface. The
   controller's bare `flush()` now no-ops until the player has reported a real
   playback fact, and merely reopening an item never bumps its stored row
   (`tests/media-player-integration.ts` §7).
2. **Every single scrub was dropped.** Browsers emit a `timeupdate` for the seek
   *target* before `seeked`, so a controller that measured the jump against its
   own last known position always computed a delta of zero. `reportSeek` now
   takes the **pre-seek position** explicitly, and the players ignore the
   timeupdate a seek produces (`tests/media-player-integration.ts` §2.9b, and the
   browser seek test).

## Completion rule

Not exactly 100.000%. A position counts as completed when it is:

* within **15 seconds** of the end (`COMPLETION_TAIL_SECONDS`), **or**
* at **≥ 97 %** of the duration (`COMPLETION_RATIO`).

Unknown or zero duration is never complete. A completed record is retained and
flagged (progress is never destroyed) but `resolveResumePosition` restarts it at
0, and Home's Continue surface filters it out. Playing on from the beginning
starts a new pass: the row stops being complete, so the item can be offered
again. Note the tail rule means *any* position in media shorter than 15 s counts
as complete — which is exactly why the browser fixture below is minutes long.

## Resume

`resolveResumePosition` returns 0 for a completed record, 0 for a nearly-fresh
position (below `MIN_RESUME_SECONDS = 5`), and the saved position otherwise. The
players apply it on `loadedmetadata`, expose it as `data-resume-from` on the
media element, and show a short caption with the remaining time and a
`Start over` action:

```
Resumed at 9:14 · 8:46 remaining          [↺ Start over]
```

Applying a resume position is itself a seek; that seek is deliberately not
reported back as a user scrub, so opening a page never rewrites the row.

## Conflict policy

Latest meaningful `updated_at` wins; ties keep local. Re-init never overwrites
newer remote progress with stale local state. Cutting a scrub in when the fresher
device is ahead is the failure this guards, and it is tested directly (§5 of the
integration suite).

## Owner isolation

Progress is stored under the hashed owner namespace, exactly like the rest of the
owner-scoped stores. Another signed-in user on a shared device sees nothing, and
the Supabase row is additionally protected by owner-only RLS.

## Verification

| Suite | What it proves |
| --- | --- |
| `tests/media-progress.ts` (49) | storage, completion, throttling, conflict, isolation |
| `tests/media-player-integration.ts` (59) | the player contract: saved progress loaded, resume applied, pause flushes, seek writes, completion clears unfinished state, reload restores, stale remote never clobbers, owner isolation, decorative excluded, open-and-leave writes nothing |
| `tests/media-progress-ui.spec.ts` (6, Chromium) | the same behaviours against the real player: resume affordance and applied position, nothing written on open, play + pause persists, a scrub persists, reaching the end completes and re-opens clean, a new pass un-completes it, decorative clip isolated |
| `tests/media-progress.ts` + `tests/pattern-media-ui.spec.ts` | micro-clips never persist, never autoplay, honour reduced motion |

**How the browser suite stays deterministic without R2.** Fixture progress is
seeded into the owner-scoped store, and `?mediaFixture=local` (DEV-only, in
`data/mediaCatalog.ts`) swaps the resource for a repo-local **long-form narrated
file** under `public/audio/patterns/`. The production player still uses the real
R2 URL; CI never talks to it. The file is deliberately minutes long because the
completion rule is duration-sensitive. A short (10-second) clip was tried first
and could not model unfinished media at all — every position in it is inside the
15-second completion tail — which is itself a useful finding about the rule.

## Media manifest

`src/data/mediaManifest.ts` is the typed manifest:

```
contentId · mediaId · title · mediaType · source · aspectRatio
durationSeconds · placement · status · poster · decorative
```

Identity is `contentId`/`mediaId` — **never a filename**. The delivered files are
literally named `Cynic 21:9.mp4`; that is a delivery detail and is not allowed to
become identity. `auditMediaManifest()` fails on an unsafe source, a duplicate
media id, or a filename used as identity.

## Aspect-ratio strategy for the pattern micro-videos

The two subjects under evaluation are **Cynic** and **The Resentful One**, each
delivered at 21:9 and 16:9, rendered through the real pattern-page component
(`SubjectMedia`), which selects the asset from the measured viewport width.
`?mediaRatio=21:9|16:9` (DEV only) forces one asset at any width, which is the
only way to compare crop at the *same* width.

### Measured (real rendered geometry, `tests/pattern-media-ui.spec.ts`)

| Viewport | Delivered | Frame | Share of viewport height |
| --- | --- | --- | --- |
| 320 | 16:9 | 288 × 162 | 28.5 % |
| 390 | 16:9 | 358 × 201 | 23.9 % |
| 768 | 16:9 | 688 × 387 | 37.8 % |
| 1280 | 21:9 | 688 × 295 | 36.9 % |
| 1920 | 21:9 | 688 × 295 | 27.3 % |

Forced same-width comparison (Cynic):

| Width | 16:9 | 21:9 |
| --- | --- | --- |
| 320 | 288 × 162 (28.5 %) | 288 × 123 (21.7 %) |
| 1280 | 688 × 387 (48.4 %) | 688 × 295 (36.9 %) |

Both subjects render identical geometry. `object-fit: contain` in every case, and
no autoplay at any width.

### Decision — A: a per-ratio asset chosen by viewport

* **≥ 1024 px → 21:9.** At 320 px the same asset would be a 123 px-tall letterbox
  for a subject that includes a person, while 16:9 gives 162 px; at 1280 px the
  16:9 asset costs 48 % of the viewport height against 37 % for 21:9.
* **< 1024 px → 16:9.**

Option B (one master asset with responsive CSS cropping) was **rejected**: CSS
cropping cannot restore vertical information the 21:9 master never encoded, so a
narrow viewport would lose the top/bottom of the subject with no way back.

**Bulk conversion is still not done.** The two test subjects now have measured
evidence, and the component selects the ratio by viewport, but converting the
wider library should follow the same measurement on the real delivered assets
rather than a decision made from two subjects.

## Reduced motion

`SubjectMedia` never autoplays. Under `prefers-reduced-motion: reduce` it renders
a paused, user-initiated player and says so in the UI. Asserted in the browser.

## Remaining limitation

A genuine two-device round trip through a live Supabase project has not been run
(no project or credentials in this environment). The reconcile policy is fully
tested against an injected transport, and the browser flow covers everything the
client is responsible for.
