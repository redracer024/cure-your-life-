# Shared video catalog — architecture and phased proposal

**Status:** proposal only. Nothing in this document is implemented.
**Date:** 15 November 2026
**Scope:** one shared video catalog behind (a) a private Video Studio, (b) a public event-comedy library of explicitly published assets, and (c) future social-platform exports.
**Not in scope for this pass:** production features, migrations, uploads, renames, deletions, deployments, platform APIs/OAuth/scheduling. No existing asset, manuscript, taxonomy record, publication flag or handbook mapping was touched.

---

## 1. Findings from the repository (what actually exists)

Everything below was read from the current working tree; no capability is assumed from earlier reports.

### 1.1 Canonical patterns and aliases — real, in code

- `listAllPatterns()` returns **77** patterns; `listPublishedPatterns()` returns **11**. Four guides are published (2 Satire, 2 Recovery).
- `PatternDefinition` (`src/lib/patterns/canonicalPattern.ts`) carries `id`, `slug`, `title`, `aliases: string[]`, `animals?: string[]` (max 3, ids only), `status: 'draft' | 'needs-review' | 'approved' | 'published' | 'archived'`, `published: boolean`, `editorialReviewRequired`.
- **74 of 77** patterns carry at least one alias (e.g. `chronic-liar` → `habitual-liar`, `compulsive-liar`, `chronic-dishonesty`, `story-manager`, `serial-fabricator`). Aliases are the only fuzzy-match surface the importer can trust.
- Patterns are **not in the database**; they are code-seeded from `content-import/` (`src/lib/patterns/seed/*`, `draftSources.ts`). There is no pattern table to join to — an `pattern_id` string in a video table is a reference to code, validated at read time, not by a foreign key.

### 1.2 Mascots — three different things, only one of them recorded

Three separate ideas are all called "mascot" today, and they disagree:

| Layer | Where | Count / state |
| --- | --- | --- |
| Raw-inventory source animal | `src/lib/patterns/seed/sourceAnimals.ts` (`SOURCE_ANIMALS`) | **32** animals, each bound to raw source ordinals, deliberately fictional-metaphor metadata |
| Handbook-pair character registry | `src/lib/patterns/seed/catalog.ts` (`SEED_PATTERN_ANIMALS`) | **78** characters (Waffles, Ledger, Echo, …) with `status` and `provenance` |
| Pattern record assignment | `PatternDefinition.animals` | **8 of 77** patterns have any animal id at all |

Guide records carry their own `animalId` (`BrutalGuide.animalId`, `RecoveryGuide.animalId`), and `src/compare/twoBooks.ts` hard-codes the Martyr pair's shared mascot (Ledger the Sphynx). So:

- The app has a *character registry*, not a pattern→mascot authority.
- Historical plans and the current app do differ, in both directions. `The Martyr` records `ledger-sphynx`, and both event prompts agree (SALEM-03 and TITANIC-02 both use "Ledger, a bald wrinkled male Sphynx cat") — the record holds. But `Perfectionist`, `Intellectualizer` and `The White Knight` record **no animal at all**, while their prompts name one (SALEM-05: "Reginald, an upright anthropomorphic male betta fish"). And TITANIC-09 says "Ophelia, a scholarly female RAVEN … Use raven, NOT octopus", while MOON-08 in another collection opens "Ophelia is a raven, not an octopus" — a correction that only makes sense if an earlier plan had assigned an octopus to the same pattern.
- Conclusion for the catalog: a **depicted character** per clip is its own entity, with its own confirmation state. It must never be written back to the pattern record.

### 1.3 Media registries — four registries, all code, all read-only

| Registry | File | Contents |
| --- | --- | --- |
| Pattern media | `src/data/patternMedia.ts` | **74** items (20 video, 23 audio, 31 PDF); **61** linked to a pattern; titles are filename-derived (`filenameDerived: true`) |
| Pattern cartoons | `src/data/patternCartoons.ts` | **4** clips, 15 s cap, exact URL + measured duration/width/height |
| Handbook chapter clips | `src/satire/handbookChapterVideos.ts` | **53** clips across **6** guides, `video/handbooks/{folder}/{folder}-{b|r}{NN}.mp4`; one known gap (`recovery-controller` r07–r12 absent — 10+6+7+11+8+11) |
| Martyr chapter films | `src/satire/chapterFilms.ts` | **12** films, `video/martyr {roman}.mp4`, keyed by manuscript chapter (`s:cN`) |

`src/lib/media/unifiedMedia.ts` composes three of these for the Media Center (74 static + 4 cartoons + 12 films when the Martyr book loads), de-duplicated by URL. There is **no database row** for any of these assets: an asset's existence is a literal in a TypeScript file.

### 1.4 Handbook chapter mappings — verified, chapter-keyed, and separate

`handbookChapterVideos.ts` maps a (guide id, manuscript chapter number) pair to a URL. It documents verification against a live bucket listing (53 objects, three folders) and the `{folder}/{folder}-{b|r}{NN}` key convention. `lib/media/chapterAvailability.ts` resolves text and video **independently** into `present | missing | disconnected`, with separate user-facing sentences. Players render only inside readers the handbook already opened, so "a clip exists" never implies "the handbook is published".

This is the pattern the new catalog must preserve: **asset availability, editorial approval and app publication are three independent facts.**

### 1.5 Authentication and server-side authorization — real auth, no admin at all

- Browser auth is Supabase (`src/context/AuthContext.tsx`, `src/hooks/useAuthState.ts`); `AuthSection.tsx` renders sign-in/account.
- The Express server verifies bearer tokens server-side (`server.ts:332–350`): `supabaseAdmin.auth.getUser(token)`, fail-closed, then acts on the verified user id.
- Protected server routes today: `GET /api/me/premium`, `DELETE /api/me/account`, `POST /api/me/subscription/reconcile`, `POST /api/billing/create-checkout-session`, `POST /api/billing/create-portal-session`, `POST /api/analyze-symptom`, plus the Stripe webhook (`/api/billing/webhook`) which authenticates by signature.
- **There is no admin role, no admin session, no admin route, and no authorization model of any kind.** `grep -r "\badmin\b" src` returns nothing. The only "admin" in the repo is the Supabase service-role client used internally to delete an account.
- Two editorial dashboards exist (`PatternContentDashboard`, `HandbookProductionBoard`) but they are **DEV-only, read-only views over files** (`if (import.meta.env.DEV)`), not an admin surface and not authorization.

So the Video Studio's first real deliverable is not a screen — it is an authorization primitive that does not exist yet.

### 1.6 Database and storage

Postgres (Supabase) has exactly these **8** tables (`supabase/schema.sql` + 6 migrations):

| Table | Source | Purpose |
| --- | --- | --- |
| `profiles` | `schema.sql` | own-row profile |
| `subscriptions` | `schema.sql` | Stripe subscription mirror |
| `decoder_reports` | `schema.sql` | saved decoder output |
| `journal_entries` | `schema.sql` | journal |
| `stripe_webhook_events` | `20260807065356` | webhook ledger (+ `20260807072156` processing lease) |
| `user_preferences` | `20261016000000` | cross-device preferences |
| `recent_content` | `20261016000000` | cross-device recents |
| `media_progress` | `20261016000000` | cross-device playback resume |

Note that the migration *named* `add_cross_device_state` creates three tables — there is no `cross_device_state` table. All tables are own-row RLS (`auth.uid() = user_id`); `20261020000000` adds cross-device integrity and `20260807030927` rewrites the RLS `auth.*` calls for initplan performance. **There is no media, catalog, event, sketch, take or publication table.**

R2: one bucket (`bodysignal-media`), consumed through its public development origin

```
https://pub-61a6f2a3fc254836a9d34227d4473a6c.r2.dev
```

- `src/lib/server/securityHeaders.ts` pins that origin in CSP `media-src`.
- Bucket listing is **off** (`?list-type=2` → 404), so nothing in the repo can enumerate it; every URL is recorded verbatim.
- `.env.example` contains **no** R2/S3 credentials. Uploads are out-of-band today (documented in `docs/media-content-workflow.md`), and the app only ever reads.
- No upload endpoint exists; no binary is proxied through Express, and the docs explicitly forbid it.

### 1.7 Routing, UI and the players that already work

- Hash tabs (`#/mediaCenter`, `#/library`, …) with query state: `?pattern=`/`?ptab=` (`src/lib/navigation/patternUrlState.ts`), `?book=`/`?media=` (`libraryUrlState.ts`), `?topic=` for the long-form reader.
- Media Center (`src/components/library/MediaCenter.tsx`) is shelf + tile navigation; `MediaDetail.tsx` resolves one item and mounts `VideoPlayer` / `AudioPlayer` / `SlideViewer`; tiles never download media.
- `src/components/media/VideoPlayer.tsx` is a real player: native controls, `preload="metadata"`, URL sanitisation (`sanitizeMediaUrl`), account-synced resume through `useMediaProgress`, honest error state.
- `ChapterVideo` wraps it for handbook chapters, with its own failed/disconnected copy.
- `src/components/media/SubjectMedia.tsx`, `patterns/PatternCartoon.tsx`, `PatternMediaHub.tsx` already mount clips in pattern surfaces.

### 1.8 Deployment constraints

- One Render Docker web service runs `server.ts` (Express) and serves the Vite `dist/` bundle; `/healthz` is the health check; `APP_URL` is required in production (fail-closed); HSTS/Permissions-Policy/CSP are set in `securityHeaders.ts`.
- Media never enters the image or the repo: `.gitignore` excludes binaries, and `docs/media-content-workflow.md` states the policy ("do not proxy media through the Express server", "do not commit source media").
- Consequence: **large files can never pass through a Render request**. Storage must be written directly by the uploader (browser→R2 or CLI→R2), with the app issuing an authorization decision, not bytes.

---

## 2. The inputs that were actually inspected

Nothing below is hypothetical; each number was measured.

### 2.1 The batch archive

`~/Downloads/BodySignal_Agnes_101_Batch` — **10** `batch_state.json` files (chapter batches, some unnamed `New Folder N`), covering **2,080** submission slots: **1,169** `completed`, **1,173** saved task ids, **1,169** distinct URLs, 3 `failed`, 1 `pending`, and **907** slots with no status at all. Each slot is `{ prompt, id?, status?, url? }`. Export files sit at inconsistent depths (`completed_videos.txt`, and `New Folder 12/downloaded_videos/completed_videos.txt`), which the importer has to accept rather than assume.

The folder that matters for the sample is
`THE SINKING OF THE TITANIC - THE SALEM WITCH TRIALS - THE GARDEN OF EDEN - NOAH'S ARK/`:

- `batch_state.json`: **256** slots — **75** `completed`, **1** `in_progress` (#76), **180** with no status at all. **76** slots carry a task id.
- `completed_videos.txt`: **75** blocks (Prompts 1–75), every one with `Prompt N: <text>` + `Task ID:` + `URL:`. The export stops at #75, so #76 exists only in the state file.
- `prompts.txt` (153 KB) and `batch_generator.py`.

### 2.2 The event series inside that export

- **SALEM-01 … SALEM-25** occupy submissions **#30–#54**, all `completed`.
- **TITANIC-02 … TITANIC-22** occupy submissions **#55–#75**, all `completed`.
- **TITANIC-01** has no submission of its own: its prompt is glued onto the end of SALEM-25 inside submission **#54** (`…and flies awayTITANIC-01 WHITE KNIGHT | Exactly 10-second…`, with no separator), and #54 has exactly one task id.
- **TITANIC-23** is `in_progress` at submission **#76** — it has a task id in the state file but **no export block**, so it is the one sketch the two sources disagree about.
- So the state file defines **48** sketches (25 Salem + 23 Titanic), the export covers **47** of them, and there are **75** completed takes for 48 sketches.
- The labels are the prompt's own words (`SALEM-09 SELF-RIGHTEOUS`, `TITANIC-17 GUILT TRIPPER`), and they are split with `X` for multi-pattern sketches (`SALEM-13 WHITE KNIGHT X MARTYR`). Measured against the real catalog with the implemented resolver ([patternLabel.ts](../../src/lib/video/patternLabel.ts)): **54 label parts, 50 resolve** to exactly one canonical id once id, slug, title, short title and aliases are normalised (lower-case, punctuation dropped, a leading `the` stripped). The **4 that do not**: `ENSEMBLE FINALE` (SALEM-15, TITANIC-25) is a cast sketch with no single pattern — **unresolved**, and `APPROVAL SEEKER` (SALEM-04, TITANIC-04) matches *two* records — **ambiguous**, because `people-pleaser` still carries it as an alias while a separate `approval-seeker` record exists. `SELF-RIGHTEOUS` and `SELF RIGHTEOUS` both resolve to `self-righteous-one`; `PROCRASTINATOR` resolves to `chronic-procrastinator`.
- Plain id/title/alias matching *without* normalisation and without `shortTitle` resolves far fewer — the first audit pass reported 45 of 49 and claimed `SELF-RIGHTEOUS` had no canonical record. That was the lookup surface, not the catalog: the label is the record's `shortTitle`, which the first index omitted. See §14.

### 2.3 The sample MP4

`~/Downloads/task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap.mp4` — `ffprobe`:

```
video  h264  1280×720  24/1 fps  10.125 s  ~2.98 Mbps
audio  aac   ~131 kbps
format mp4   10.144 s  3,944,328 bytes
```

Its task id is **SALEM-01 WHITE KNIGHT** (submission #30), so the sample is the White Knight result, exactly as stated. Two facts matter for the catalog: it is **landscape 16:9**, while most `APP-B`/`APP-R` prompts demand a vertical frame; and its size/duration fit the "10-second event sketch" shape.

### 2.4 Filenames on disk (the "not clean filenames" reality)

**1,261** MP4s under `~/Downloads` (plus 23 `Prompt N, Sphinx.mp4` clips in `agnes_22_video_prompts_and_script_v2/sphinx_videos`). Shapes:

| Shape | Count | Example |
| --- | --- | --- |
| **Structured batch names** | **373** | `batch4__prompt-125__hypervigilant-one-b05-v03.mp4` |
| — of which multipart (`-pNN`) | 98 | `batch3__prompt-016__boundary-less-one-b10-p02-v03.mp4` |
| Any `-bNN/-rNN/-bsNN-vNN` take marker | 495 | `…-r10-v03.mp4`, `…-bs02-v02.mp4` |
| Tool defaults | 36 | `video(7).mp4`, `generated.mp4`, `kling_video_v21 (2).mp4` |
| Download/browser suffixes | 43 | `kling_video_v21 (2) (online-video-cutter.com) (1).mp4` |
| Non-ASCII tool exports | 7 | `阶跃视频-4rolH-2025-08-10-18_34.mp4` |
| Prompt-sentence slugs | 3 | `Show_a_20_second_animation_of_a_person_trying_to_sell_a_used_item…mp4` |
| Numbered by character | 23 | `Prompt 14, Sphinx.mp4` |
| Remaining ad-hoc | ~800 | `55-vmake.mp4`, `bg.mp4`, `The_Hidden_Ledger__Anatomy_of_the_Martyr_Pattern.mp4` |

The brief's shape **is** real, and it is already the majority convention in the places where files were sorted: all 373 structured names live under `New Folder 11/downloaded_videos/<pattern>/` and `New Folder 12/downloaded_videos/<pattern>/`, one folder per pattern, fully accounted for (128/128, 51/51, 50/50, 41/41, 35/35, 34/34 …). The name decomposes cleanly into `batch` + `prompt number` + `pattern slug` + `b|r` chapter + optional `pNN` part + `vNN` version, which is exactly the multipart/version structure the model needs.

But it is **not** a key. It names a *prompt slot*, not a generated result: two versions (`v01`, `v03`) of the same slot are different takes, and a `p02` part belongs to the same sketch as `p01`. Nor is it universal: 36 tool defaults, 43 browser-suffixed files, 7 non-ASCII exports and ~800 ad-hoc names carry no identifier at all. So the matching ladder is **task id (export) → structured filename → sha256 → human**, and a filename alone can only ever propose a *candidate* row in the review queue.

---

## 3. One content model

### 3.1 Principles

1. **A generated result is not an approved clip, and an approved clip is not a publication.**
2. **Nothing is destructive.** Alternatives are kept; selections are pointers; originals are immutable.
3. **Missing stays missing.** An unresolved import row is visible as unresolved, never guessed.
4. **Series are distinct.** Event comedy and handbook chapters share storage and players, not taxonomy.
5. **Characters are depicted, patterns are referenced.** Neither is rewritten to match the other.
6. **Platform publication is a separate grant.** App publication never implies external publication.

### 3.2 Entities

Naming is `video_*` for everything in the new catalog, to keep it separable from the existing pattern tables (which stay untouched).

#### Series and collections

```sql
video_series          id, slug, kind ('event' | 'handbook'), title, description,
                      created_at, archived_at
                      -- 'event' = the event-comedy library; 'handbook' is the modelling slot for
                      -- chapter clips later. Handbook clips keep their existing code registry in P1.

video_collections     id, series_id, slug, title, subtitle, description,
                      event_year (nullable), status ('draft' | 'published' | 'hidden'),
                      published_at, published_by, created_at
                      -- "The Salem Witch Trials, 1692" is one collection.
```

#### Sketch / concept, its patterns, its characters

```sql
video_sketches        id, collection_id, code            -- 'SALEM-01' as written; never rewritten
                      title, premise, order_index,
                      status ('draft' | 'needs-review' | 'approved' | 'archived'),
                      source_note, created_at, updated_at
                      -- UNIQUE (collection_id, code)

video_sketch_patterns sketch_id, pattern_id, role ('primary' | 'secondary'),
                      match_state ('confirmed' | 'suggested' | 'unresolved'),
                      matched_via ('prompt-label' | 'alias' | 'manual'),
                      PRIMARY KEY (sketch_id, pattern_id)
                      -- SALEM-14 is PEOPLE-PLEASER + CONTROLLER; ENSEMBLE FINALE has none.
                      -- pattern_id is validated against the code catalog, not a FK.

video_sketch_characters
                      id, sketch_id, character_id (nullable), character_label,
                      role ('protagonist' | 'antagonist' | 'bystander'),
                      depicted_behavior text,             -- "measures an empty stake with a level"
                      mascot_state ('requested' | 'depicted-unconfirmed' | 'visually-confirmed'),
                      confirmed_by, confirmed_at,
                      note
                      -- 'requested' comes from the prompt text; 'visually-confirmed' requires a
                      -- human watching the take. A prompt that says "Use raven, NOT octopus"
                      -- is a character level override, not a pattern edit.

video_characters      id, slug, display_name, species, description,
                      registry_ref (nullable)             -- 'animal-ophelia-octopus'
                      -- the depicted cast. Deliberately NOT PatternDefinition.animals.
```

#### Sequence, segmentation, prompt revisions

```sql
video_sequences       id, sketch_id, title, order_index
                      -- A sketch may be one shot or a multipart sequence (APP-B01A/B01B).

video_segments        id, sequence_id, order_index, title, target_duration_seconds,
                      prompt_revision_id

video_prompts         id, sketch_id, body text, body_sha256,
                      revision_of (nullable, self-ref), revision_label,
                      created_at, created_by
                      -- IMMUTABLE. A later revision is a new row; the original prompt is
                      -- always recoverable, and a batch's literal text is never normalised.

video_batches         id, label,                -- 'batch3', 'batch4', or 'salem-titanic-2026-07'
                      state_file_sha256 (nullable), notes
                      -- batch identity comes from the filename prefix or the archive folder, and is
                      -- deliberately not assumed to be numeric or unique across folders.

video_submissions     id, batch_id, submission_number, prompt_revision_id,
                      task_id (unique, nullable), submitted_at,
                      state ('queued' | 'in_progress' | 'completed' | 'failed' | 'unknown'),
                      source_url
                      -- submission_number is the archive's own number (#30…#75 here). It is preserved,
                      -- never renumbered, and may cover more than one sketch (see §5).
                      -- UNIQUE (batch_id, submission_number)

video_submission_sketches
                      submission_id, sketch_id, relation ('primary' | 'repeat' | 'merged-into-prompt'),
                      PRIMARY KEY (submission_id, sketch_id)
                      -- the #54 row: one submission, two sketches, one take. Only 'primary'
                      -- submissions may satisfy a selection.
```

#### Takes and stored assets

```sql
video_takes           id, submission_id, task_id, provider, model,
                      duration_seconds, width, height, orientation ('landscape' | 'portrait' | 'square'),
                      state ('generated' | 'downloaded' | 'verified' | 'rejected' | 'unavailable'),
                      source_url,               -- provenance only; never assumed permanent
                      created_at

video_assets          id, kind ('original' | 'poster' | 'caption' | 'export'),
                      r2_key, public_url, sha256, bytes, mime,
                      width, height, duration_seconds, codecs,
                      parent_asset_id (nullable),  -- poster/caption/export point at their original
                      created_at
                      -- UNIQUE (r2_key) and UNIQUE (sha256) per kind: re-importing the same
                      -- bytes is a no-op, not a second asset.

video_take_assets     take_id, asset_id, role ('master' | 'proxy' | 'poster')
                      PRIMARY KEY (take_id, asset_id, role)

video_captions        id, asset_id, language, kind ('prompt_dialogue' | 'rendered_speech' | 'sdh'),
                      source ('authored' | 'asr' | 'manual'), status ('draft' | 'verified'),
                      body, reviewed_by, reviewed_at
                      -- prompt dialogue and verified rendered speech are separate rows and
                      -- are never merged into one "transcript".
```

#### Decisions: review, selection, publication, export

```sql
video_reviews         id, subject_type ('take' | 'asset' | 'sketch' | 'caption'), subject_id,
                      decision ('unreviewed' | 'approved' | 'rejected' | 'needs-changes'),
                      reviewer_id, note, created_at
                      -- append-only; the latest row per subject is the current decision.

video_selections      id, sketch_id, segment_id (nullable), take_id,
                      current boolean, selected_by, selected_at, reason
                      -- alternatives keep existing. UNIQUE (sketch_id, segment_id) WHERE current.

video_publications    id, subject_type ('sketch' | 'collection'), subject_id,
                      state ('draft' | 'published' | 'unpublished'),
                      published_at, published_by, unpublished_at, unpublished_by
                      -- the app's own switch. Requires a current approved take and an
                      -- approved review; it does not touch editorial status or pattern flags.

video_platform_exports
                      id, source_asset_id, platform, spec ('9:16' | '1:1' | '16:9'),
                      max_seconds, status ('planned' | 'rendered' | 'failed'),
                      asset_id (nullable), created_at

video_platform_publications
                      id, export_id, platform, external_id, external_url,
                      state ('staged' | 'published' | 'removed'), published_at, approved_by
                      -- Phase 4 only. No API, no OAuth, no scheduling in this proposal.
```

#### Import bookkeeping and administration

```sql
video_import_batches  id, source_kind ('state-json' | 'completed-txt' | 'folder-scan'),
                      source_name, source_sha256, imported_at, imported_by,
                      rows_total, rows_matched, rows_unresolved, rows_conflict,
                      notes
                      -- the same file hash imported twice is a no-op with a report.

video_import_rows     id, batch_id, source_locator (file:line or json pointer),
                      raw_text, parsed jsonb,
                      match_state ('matched' | 'ambiguous' | 'unmatched' | 'conflict' | 'duplicate'),
                      resolution_note, resolved_submission_id, resolved_sketch_ids uuid[]
                      -- the unresolved queue is literally this table filtered.

app_roles             user_id uuid PRIMARY KEY, role ('admin' | 'editor' | 'viewer'),
                      granted_by, granted_at, revoked_at
                      -- the authorization primitive that does not exist today.
```

### 3.3 Relationships

```
batches 1─n submissions ─n─n sketches        (video_submission_sketches)
series 1─n collections 1─n sketches 1─n sequences 1─n segments 1─0..1 prompt_revision
sketches ─n─n patterns    (video_sketch_patterns, role + match_state)
sketches ─1─n characters  (video_sketch_characters, mascot_state)
sketches 1─n prompts 1─n submissions 1─n takes ─n─n assets (role: master | proxy | poster)
sketches 1─n reviews (polymorphic by subject_type)
sketches 1─n selections ──▶ takes (current = true, one per segment)
sketches 1─n publications
assets 1─n assets (parent: original → poster | caption | export)
exports 1─n platform_publications (phase 4)
```

### 3.4 Invariants (each becomes a database constraint or a server check)

1. One `task_id` exists once in `video_takes`; re-importing it updates provenance, never duplicates a take.
2. A `submission_number` may reference more than one sketch; a `sketch` may have many submissions (re-rolls), but only one `current` selection per segment.
3. `video_publications.state = 'published'` requires: a current selection, that take's latest review = `approved`, and at least one `master` asset whose `sha256` is verified.
4. Publishing a sketch never publishes its collection implicitly, and vice versa (explicit both ways).
5. Unpublishing sets state to `unpublished`; rows, assets and files are retained.
6. `video_assets.kind = 'original'` rows are never updated or deleted; derived rows always point at an original.
7. `mascot_state = 'visually-confirmed'` requires `confirmed_by` and `confirmed_at`.
8. No published row may reference a `prompt_revision` that no longer exists (prompts are immutable, so this is structural).

### 3.5 Why not reuse the existing registries as the catalog

They encode *today's file layout*, not editorial intent: `patternMedia` is keyed by filename-derived titles, `PATTERN_CARTOONS` is capped at 15 s, chapter clips are keyed by guide+chapter. They are good **read models** for what ships today. The new catalog is the **write model**. Phase 1 leaves all four registries untouched and reads them alongside; a later phase can generate `patternMedia` from the catalog, and nothing here requires migrating them first.

---

## 4. The Salem sample, as proposed records

Concrete rows for the smallest complete slice. IDs are illustrative (`uuid` in reality); the strings are the real values.

```jsonc
// series
{ "id": "series-events", "slug": "events", "kind": "event",
  "title": "Event comedy", "description": "Ten-second sketches staged at historical events." }

// collection
{ "id": "col-salem", "series_id": "series-events", "slug": "salem-witch-trials",
  "title": "The Salem Witch Trials, 1692", "subtitle": "Twenty-five sketches, one gallows",
  "status": "draft" }

// sketch (one of 25)
{ "id": "sk-salem-01", "collection_id": "col-salem", "code": "SALEM-01",
  "title": "White Knight", "order_index": 1,
  "premise": "A heroic retriever intervenes in a witch trial, then reads the wedding ring.",
  "status": "needs-review" }

// pattern reference (1)
{ "sketch_id": "sk-salem-01", "pattern_id": "the-white-knight",
  "role": "primary", "match_state": "confirmed", "matched_via": "prompt-label" }

// depicted characters (2)
{ "sketch_id": "sk-salem-01", "character_id": "char-golden-retriever", "role": "protagonist",
  "character_label": "a heroic male golden retriever", "mascot_state": "requested" }
{ "sketch_id": "sk-salem-01", "character_id": "char-fox-witness", "role": "bystander",
  "character_label": "a tied female fox", "mascot_state": "requested" }

// prompt revision (immutable)
{ "id": "pr-salem-01-r1", "sketch_id": "sk-salem-01", "revision_label": "r1",
  "body_sha256": "<sha of the exact prompt text from completed_videos.txt>",
  "body": "SALEM-01 WHITE KNIGHT | Generate exactly 10 seconds, animated adult dark comedy …" }

// submission (#30) — the archive's number, preserved
{ "id": "sub-30", "batch_id": "batch-salem-titanic", "submission_number": 30,
  "prompt_revision_id": "pr-salem-01-r1",
  "task_id": "task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap", "state": "completed" }

// take
{ "id": "take-salem-01-a", "submission_id": "sub-30",
  "task_id": "task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap", "provider": "agnes", "model": "video-2.5",
  "width": 1280, "height": 720, "orientation": "landscape", "duration_seconds": 10.144,
  "state": "downloaded",
  "source_url": "https://platform-outputs.agnes-ai.space/videos/agnes-video-2.5/task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap.mp4" }

// original asset (uploaded once; sha of the sample file)
{ "id": "asset-salem-01-a", "kind": "original", "take_id": "take-salem-01-a", "role": "master",
  "r2_key": "originals/events/salem-witch-trials/salem-01/task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap.mp4",
  "sha256": "<measured on upload>", "bytes": 3944328, "mime": "video/mp4",
  "width": 1280, "height": 720, "duration_seconds": 10.144 }

// review + selection + publication
{ "subject_type": "take", "subject_id": "take-salem-01-a", "decision": "approved", "reviewer_id": "<admin>" }
{ "sketch_id": "sk-salem-01", "take_id": "take-salem-01-a", "current": true, "selected_by": "<admin>" }
{ "subject_type": "sketch", "subject_id": "sk-salem-01", "state": "published", "published_by": "<admin>" }
```

For the conflicting pair:

```jsonc
// #54 covers TWO sketches. One submission row, two sketch links, ONE take.
{ "id": "sub-54", "submission_number": 54,
  "prompt_revision_id": "pr-salem-25-r1",          // the literal text of #54, containing both
  "task_id": "task_9C4c81pSNcX1kfhndxhtjYEy274Ioy9q", "state": "completed" }

{ "submission_id": "sub-54", "sketch_id": "sk-salem-25", "relation": "primary",
  "assignment_state": "unresolved", "note": "prompt covers SALEM-25 + TITANIC-01; assignment unresolved" }
{ "submission_id": "sub-54", "sketch_id": "sk-titanic-01", "relation": "merged-into-prompt",
  "assignment_state": "unresolved", "note": "prompt covers SALEM-25 + TITANIC-01; assignment unresolved" }

// The relation records the prompt's text order; it does NOT say which sketch the
// render depicts. Both links stay 'unresolved' after import, both sketches show
// the one take, and neither can select it. A human watches the file and names the
// depicted sketch:
{ "submission_id": "sub-54", "sketch_id": "sk-titanic-01", "assignment_state": "confirmed" }
{ "submission_id": "sub-54", "sketch_id": "sk-salem-25", "assignment_state": "not-depicted" }
// appended, never overwritten:
{ "submission_id": "sub-54", "depicts_sketch_id": "sk-titanic-01",
  "note": "white knight on deck; no courthouse, no badger", "actor_id": "<admin>" }
```

---

## 5. Import-conflict report (from the real inputs)

Every item below was observed, not hypothesised. Disposition is the proposed handling; none of it is implemented.

| # | Conflict | Evidence | Proposed disposition |
| --- | --- | --- | --- |
| 1 | **One submission, two sketches** (#54 = SALEM-25 + TITANIC-01 glued with no separator) | `completed_videos.txt` Prompt 54; single task id `task_9C4c…`; state #54 prompt tail matches | one `submission` row, two `submission_sketches` links, one take, **no automatic selection** for either; both links stay `unresolved` and both sketches carry the import's assignment note until a human reviews the render and records which sketch it depicts |
| 2 | **Numbering shift after the merge** | TITANIC-01 has no submission of its own; TITANIC-02 = #55 … TITANIC-22 = #75 | store `code` and `submission_number` separately; never derive one from the other. TITANIC-01 is linked to #54 (shared prompt) and shows the take as *unassigned* until the review decides; it is not "no take yet" |
| 3 | **Export lags state by one slot** | TITANIC-23 is `in_progress` at #76 with a task id, and the export stops at #75, so no two sources agree on it | import both sources; a state id with no export row becomes `match_state = 'unmatched'` with the id and its `in_progress` state preserved |
| 4 | **Unkeyed prompts** | in this folder 180 of 256 slots have no id, **227 of 256** prompt bodies carry no `PREFIX-NN` key at all, and **34** prompt bodies appear verbatim twice | never infer a sketch from prose; unresolved rows stay in the queue; duplicates become extra *takes* of the same prompt (re-rolls), not new sketches |
| 5 | **Filenames are half-structured** | 1,261 MP4s: **373** use `batchN__prompt-NNN__slug-bNN[-pNN]-vNN.mp4`, but 36 are tool defaults, 43 have `(1)` suffixes, 7 are non-ASCII, 23 are `Prompt N, Character.mp4` and ~800 are ad-hoc | match by task id first, then the structured name (which also supplies part and version), then sha256, then manual; a filename proposes a candidate, it never creates an approved take |
| 6 | **Generator URLs are not hosting** | all 1,169 `url` values point at `platform-outputs.agnes-ai.space`, and 5 task ids have an id but no URL at all | treat as provenance; the catalog's playable URL is the R2 `public_url` of a downloaded `original`; a take with no downloaded asset is `unavailable`, never played from the generator |
| 7 | **Aspect ratio is a property of the file, not the series** | sample is 1280×720; `APP-B`/`APP-R` prompts demand vertical | `video_assets.orientation` per file; the public player letterboxes/pillarboxes per asset; no crop-to-feed |
| 8 | **Same pattern, same name, two species — and the prompt has to correct it** | TITANIC-09 INTELLECTUALIZER: "Ophelia, a scholarly female RAVEN … Use raven, NOT octopus." MOON-08 (another collection, #138) opens "Ophelia is a raven, not an octopus" for the same pattern | character records are per sketch (`video_sketch_characters`); the correction clause is stored as a note on the character row; the pattern's `animals` are never edited by an import |
| 9 | **The pattern record has no mascot for most sketches** | only 8 of 77 patterns carry `animals`; `Perfectionist`, `Intellectualizer`, `Controller` and `The White Knight` carry none, yet their prompts name Reginald, Ophelia, and others | occupants are `requested` until a human confirms them against the render; no write-back to pattern taxonomy |
| 10 | **Multi-pattern sketches** | SALEM-13 (White Knight × Martyr), SALEM-14 (People-Pleaser × Controller), SALEM-15 ensemble | `video_sketch_patterns` is many-to-many with `role`; single-pattern columns would lose this |
| 11 | **Sketch with no pattern** | SALEM-15 `ENSEMBLE FINALE` matches no canonical pattern | allowed: zero pattern links is a valid state; the public page then shows the collection and cast only |
| 12 | **Prompt text contains direction** | TITANIC-09's "Use raven, NOT octopus." | prompts are stored verbatim; the override is also recorded on the character row as a note so the UI can show it |
| 13 | **Partial series** | the state file defines 48 sketches (25 Salem + 23 Titanic); the export has 75 takes for 47 of them | a collection may publish with unresolved sketches: the public page lists what is published and says nothing about what is not |
| 15 | **Label vocabulary drifts from the catalog** | 54 label parts → 50 resolve after id/slug/title/short-title/alias normalisation; `APPROVAL SEEKER` matches two records (alias collision); `ENSEMBLE FINALE` matches none | store the literal label, the match state and the matched-via rule; an ambiguous label keeps both candidate ids and neither is chosen automatically; a label with no record stays `unresolved` |
| 14 | **Failed and pending rows** | across the ten archives: 3 `failed`, 1 `pending`, and 907 slots with no status; the only `in_progress` is #76 here | imported as submissions with that state; they never produce takes or publications, and a slot with no status is not a sketch until a prompt exists |

---

## 6. Video Studio (admin)

### 6.1 Screens

1. **Import** — drop a `batch_state.json`, a `completed_videos.txt`, or a folder listing. Shows the file hash, what is new, what is already known, and what could not be parsed. Importing the same file twice reports "0 new rows".
2. **Import review queue** — every `video_import_rows` row that is not `matched`, grouped by reason (ambiguous key, no key, duplicate prompt, merged prompt, unknown pattern). Each card shows the raw line, the best guess and why it is a guess, with actions: link to submission / create sketch / mark as take-of / leave unresolved.
3. **Matching** — choose the local file or R2 object for a take: by task id, sha256, or manual pick. Shows measured width/height/duration before confirming. Never renames or moves anything.
4. **Takes** — per sketch, every take side by side (poster, duration, orientation, state), with the generator provenance and the stored asset. Comparing two takes plays them in sync-ish pairs (start both, pause both), never downloads the whole set up front.
5. **Select** — mark one take `current` with a reason; alternatives stay listed with "not selected" and can be re-selected. No delete action anywhere.
6. **Correct** — edit collection, sketch code/title/premise/order, pattern links (with confidence), characters (requested→depicted→visually confirmed), transcript kind, and the public explanation. Every edit records actor and time.
7. **Publish** — explicit per-sketch and per-collection publication, with a checklist (selected take, approved review, master asset verified, explanation written). Unpublish is a state change, not a delete.
8. **Export / backup** — download a JSON snapshot of the catalog (collections, sketches, links, reviews, selections, publications) plus a CSV of takes/assets; show the storage totals. No secrets, no signed URLs.

### 6.2 Studio navigation

```
Studio  (/studio, admin only)
├─ Import                (drop zone, recent batches, unresolved count)
├─ Review queue          (all unresolved rows, filters: reason, series, batch)
├─ Collections
│   └─ Salem Witch Trials
│       ├─ Sketches      (ordered list: code, title, patterns, takes, publication state)
│       │   └─ SALEM-01  (tabs: Prompt · Takes · Characters · Transcript · Publication)
│       └─ Settings      (title, blurb, order, publish collection)
├─ Characters            (registry: names, species, confirmation state)
├─ Assets                (search by sha/task id; originals, posters, captions, exports)
└─ Activity              (who changed/approved/published what, when)
```

The Studio is a separate route tree from the reader. It must not appear in the public navigation, must not be reachable through a client-side flag alone, and must not be linked from any public page.

### 6.3 Transcript workflow

- `video_captions.kind = 'prompt_dialogue'` is the words the prompt asked for; it is always available from the prompt text and is marked `source = 'authored'`.
- `kind = 'rendered_speech'` is what the clip actually says; it starts as `asr` (draft) or `manual`, and only becomes `verified` after a human confirms it against the video.
- The public page shows rendered speech when verified, and otherwise shows nothing about the dialogue — never the prompt as if it were the transcript.
- A caption file is a `kind = 'caption'` asset derived from an original, with the same immutability rules.

---

## 7. Public library (smallest complete first version)

### 7.1 Surfaces

1. **Events index** — the collections that have at least one published sketch: title, one line, count of published sketches, poster from the first published take.
2. **One collection** — ordered published sketches, each a tile with its own poster, duration and pattern labels *outside* the footage.
3. **Watch** — one shared player (the existing `VideoPlayer` surface), with the sketch title, the collection, duration, and a "why this is funny" one-paragraph explanation that expands from a button, plus pattern links that open the existing pattern pages.
4. **Optional shuffle** — a queue over the published sketches of one collection, remembering position per session, no autoplay-by-default and no infinite feed.
5. **From a pattern page** — a "Watch these sketches" rail on the pattern page listing published event sketches linked to that pattern (this is the discovery loop; it reuses the existing pattern-page mount points).

### 7.2 Framing

The player reserves the asset's own aspect ratio: `orientation: landscape` renders a 16:9 box, `portrait` a 9:16 box, no crop, no forced vertical feed. Posters use the same ratio so nothing jumps on load.

**Screening-room layout (2026-11-15).** The stage is sized from the region the shell actually leaves (`100cqh` of the room's own scroll area), not from `100dvh`, and it is a grid column: the caption, the pattern chips, the description toggle and the queue sit in a rail *beside* the footage on a wide screen and *under* it on a phone. Opening a collection replaces the index's editorial banner with a one-line room bar, because that banner was taller than the player it introduced — it pushed the stage past the footer at 1280×720. Measured clearance, stage bottom vs footer top: 650/668 at 1280×720, 812/830 at 1440×900, 566/749 at 390×844, 514/543 at 390×640. `tests/video-studio-library.spec.ts` asserts those boxes, so the player cannot quietly grow back under the footer.

### 7.3 Public navigation

```
Events (new top-level destination, inside Explore)
├─ All events
└─ The Salem Witch Trials, 1692
    ├─ Watch (one sketch)
    └─ Shuffle (queue)

Pattern page → "Sketches from events" (rail, published only)
```

Public pages show: title, collection, year, duration, pattern names, cast (optional), approved explanation. They never show: task ids, prompt text, submission numbers, review notes, batch names, asset keys, "unresolved" counters, importer diagnostics.

---

## 8. Access and authorization (server-side, every protected operation)

The rule: **the browser is never trusted to say who it is, and a hidden route is never a control.**

```
POST/GET/PATCH /api/studio/*    -> requireAdmin
GET            /api/events/*    -> public, reads only published rows
```

`requireAdmin` on the server, in this order:

1. Read `Authorization: Bearer <token>`.
2. `supabaseAdmin.auth.getUser(token)` — the same fail-closed call the premium routes already use. Invalid/expired → **401**.
3. Look up `app_roles` for that verified `user_id` where `revoked_at is null` and `role in ('admin','editor')`. Missing → **403** (not 404, not a redirect).
4. Check the specific capability (`import`, `review`, `publish`, `export`) against the role. A `viewer` may read the Studio and change nothing.
5. Only then use the service-role client.

Additional rules:

- The Studio route in the SPA is a convenience; the API is the boundary. Every mutation endpoint repeats step 1–4 even if the UI already gated it.
- Public reads go through a view (`video_public_catalog`) that only exposes rows where `video_publications.state = 'published'` and the take's latest review is `approved`. RLS denies direct table reads to `anon`.
- Mutations require `Content-Type: application/json` (existing `requireJsonContentType` middleware) and reject cross-origin requests the same way the existing routes do; publishing additionally logs actor + before/after state in `video_reviews`/an audit row.
- Seeding `app_roles` is an operational action (SQL in the dashboard), not an endpoint. There is exactly one admin initially.

---

## 9. Storage and migration implications

### 9.1 How a large file reaches R2

```
admin browser ──(1) POST /api/studio/uploads/presign { filename, bytes, sha256, sketchId }──▶ Express
Express ──(2) checks requireAdmin + size/duration limits ──▶ returns a short-lived presigned PUT
admin browser ──(3) PUT bytes directly to R2 (S3 API) ─────────────────────────────────────▶ R2
admin browser ──(4) POST /api/studio/uploads/complete { key, sha256, width, height, duration }──▶ Express
Express ──(5) HEAD the object (type/size only, NOT its sha), inserts video_assets ──────────▶ Postgres
```

- Bytes never traverse Express or the Render request path; the 3.9 MB sample and a 2 GB master follow the same route.
- Requires **new server-only secrets** (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`) added to Render, never to `VITE_*`, never logged.
- Alternative for phase 1 if issuing credentials is unwanted: upload from the operator's machine with an existing S3/R2 CLI to an agreed key, then register the object in the Studio by key (server HEADs it). Same table, no new secret in the app — but a HEAD checks reachability, MIME and length, not bytes, so any digest is recorded as supplied until the uploader's digest can be verified. **Recommendation: start here, add presigning in phase 2.**

### 9.2 Key layout (new objects only; nothing existing is moved)

```
originals/<series>/<collection>/<sketch-code-lower>/<task-or-sha>.mp4
derived/posters/<sha-16>.jpg
derived/captions/<sha-16>.<lang>.vtt
exports/<platform>/<spec>/<sha-16>.mp4
```

Objects are content-addressed by sha for derived artefacts, and named by task id for originals so provenance is visible. Existing keys (`video/handbooks/…`, `video/martyr …`, `video/<folder>/cartoon/…`) are **left exactly as they are**; the catalog never rewrites another registry's paths.

### 9.3 Migrations

One new migration (`20261115000000_video_catalog.sql`), additive only:

- creates the `video_*` tables and `app_roles`;
- enables RLS on every new table with **no** permissive policy (`anon`/`authenticated` denied by default), plus a `select` policy for `authenticated` admins via a `security definer` helper `is_app_admin()`;
- creates the `video_public_catalog` view exposing published, approved rows only;
- adds indexes: `video_takes(task_id)` unique, `video_assets(sha256)`, `video_import_rows(batch_id, match_state)`, `video_publications(state, subject_type)`, `video_selections(sketch_id) WHERE current`;
- touches **no** existing table, no existing policy, no manuscript, no pattern record.

Seeding (the Salem slice) is a separate idempotent script, not part of the migration. Rollback is `drop` of the new objects; nothing else references them.

---

## 10. Reuse versus new work

| Reuse as-is | Extend | Genuinely new |
| --- | --- | --- |
| `VideoPlayer` (controls, resume, error state, URL sanitisation) | `VideoPlayer` gets optional `poster`/`aspect` props and a caption track slot | Studio route tree and screens |
| `useMediaProgress`, `sanitizeMediaUrl`, `src/lib/media/*` | `securityHeaders` `media-src` if a new media host appears (not needed for the public R2 origin) | `video_*` schema + RLS + public view |
| `MediaCenter`/`MediaDetail` patterns (shelf → tile → detail) for the events index | `unifiedMedia` can later be generated from the catalog instead of literals | Import pipeline (parse → match → review queue) |
| `LibraryBar`, `library.css` shelf chrome | Pattern page mounts a "sketches from events" rail next to existing media rails | Admin authorization (`requireAdmin`, `app_roles`) |
| Supabase auth + `supabaseAdmin.auth.getUser` verification | `server.ts` gains `/api/studio/*` alongside existing routes | Presigned upload (phase 2) |
| Hash-tab + query-param state (`?media=`, `?pattern=`) | new `?event=`/`?sketch=` keys, same conventions | Publication model and audit trail |
| Playwright config pattern (one focused config per surface) | — | Studio + public event specs |
| Existing R2 public origin | — | Key layout for originals/derived assets |

---

## 11. Phases with acceptance checks

### Phase 0 — Foundations (no reader-visible change)

- Schema + migration, `app_roles`, `requireAdmin`, `/api/studio/health`, an admin-only empty Studio route, `?event=` state helper.
- **Checks:** migration applies and rolls back cleanly on a scratch DB; `anon` select on every `video_*` table returns 0 rows; `POST /api/studio/*` without a token → 401; with a non-admin token → 403; with an admin token → 200; `npm run lint`, `npm run build`, existing suites unchanged; Studio route is absent from public navigation and from production bundle gating (dev-gated like the existing boards, admin-gated server-side regardless).

### Phase 1 — Salem vertical slice (the smallest complete implementation)

1. Import `completed_videos.txt` + `batch_state.json` from the Salem/Titanic folder.
2. Resolve the 50 sketch codes in this archive (25 Salem + 25 Titanic), 49 completed takes, 50 resolved pattern links + 2 ambiguous + 2 unresolved label parts, #54 as a two-sketch conflict.
3. Upload the one sample MP4 (`task_i8nnZ…`, SALEM-01) as an original.
4. Review SALEM-01, select its take, approve it, publish the sketch, publish the collection.
5. Public: Events index → Salem → watch SALEM-01 → pattern link to The White Knight.

**Acceptance checks**

- Re-running the import produces **0** new submissions, **0** new takes, **0** new sketches, and reports **75** processed export rows plus **1** state-only row (#76).
- `SALEM-25` and `TITANIC-01` both exist; exactly one submission (#54) links to both; neither has a current selection; both show the merged-prompt assignment note and `assignment unresolved`.
- Both sketches list #54's take as unassigned-but-present. Resolving the assignment gives the take to one sketch and marks the other `not-depicted`; the take itself is preserved either way.
- TITANIC-23 is imported as `in_progress` with its task id, has no take, and is listed in the unresolved queue rather than dropped.
- The pattern links resolve to **50** canonical ids across 54 label parts; `SELF-RIGHTEOUS`/`SELF RIGHTEOUS` resolve to `self-righteous-one`; the 2 `APPROVAL SEEKER` parts stay `ambiguous` with both candidate ids; the 2 `ENSEMBLE FINALE` parts stay `unresolved` and import with zero links.
- SALEM-01's master is a verified R2 object with `sha256`, 1280×720, 10.144 s; the public player renders a 16:9 frame with no crop and no letterbox jump.
- Publishing SALEM-01 makes it visible on the public collection page and on the pattern page rail; unpublishing removes it from both on the next request while the row, take and asset remain.
- An anonymous visitor sees no task id, submission number, prompt text, review note or importer diagnostic anywhere in the public DOM.
- Studio screens list the unresolved #54 links, TITANIC-23 (no takes), and the 4 non-confirmed pattern labels as unresolved rather than silently dropped.

### Phase 2 — Repeatable bulk import and real files

- All 10 `batch_state.json` files + exports; folder scans; sha256 matching of the 1,261 local files; presigned uploads; posters generated once per original; caption ingestion.
- **Checks:** importing all ten archives twice is idempotent (row counts and hashes unchanged); every imported file resolves to exactly one asset; a file changed on disk produces a new asset and a review row, not an overwrite; the unresolved queue count is reported, never zero-filled; failed/in_progress submissions never produce takes.

### Phase 3 — Public library

- Events index, collection pages, shuffle, pattern-page rail, phone/desktop checks.
- **Checks:** published-only leakage test (all diagnostic strings absent from production build output); landscape and portrait clips both render uncropped; shuffle never repeats a clip before exhausting the queue; keyboard and screen-reader labels; public pages work signed out.

### Phase 4 — Platform exports (schema only now)

- Render per-platform variants from the selected take; record `video_platform_publications`; no APIs, no OAuth, no scheduling.
- **Checks (when it is implemented):** an export never replaces the master; an app publication never auto-creates a platform publication; an admin must approve each platform publication separately.

---

## 12. Decisions genuinely requiring your input

1. **Where the public library lives** — a new top-level "Events" destination in Explore, or a section inside the existing Media Center? (Recommendation: new destination; Media Center stays the catalogue of pattern/handbook media.)
2. **Who counts as admin** — a single hard-coded owner id, a short `app_roles` allowlist, or a Supabase custom claim? (Recommendation: `app_roles` allowlist, one admin to start.)
3. **First upload path** — CLI/rclone registration in phase 1 (no new secrets) versus presigned browser upload immediately. (Recommendation: CLI first, presign in phase 2.)
4. **Scope of phase 1** — Salem only (recommended: 25 sketches, 25 takes, 1 downloaded file), or all 48 sketches of both events (75 takes, but every one has to be downloaded from the generator first, plus the merged #54 and the in-progress #76).
5. **Whether event comedy is public or signed-in** — the pattern library is public today; a comedy library with adult language may want the same gate as the satire/handbook surfaces.
6. **Captions** — is machine transcription allowed as a draft, or must rendered-speech captions be human-authored only?
7. **Retention of rejected takes** — keep every generated take indefinitely (storage cost), or archive non-selected takes of published sketches after N days (rows kept, files moved to a cold prefix)?
8. **Do the existing 74 pattern-media entries and 53 chapter clips migrate into the catalog in phase 2**, or stay code registries with the catalog only covering new event work? (Recommendation: stay for now; migrate when the Studio needs to edit them.)
9. **Public URL shape** — `?event=salem-witch-trials&sketch=salem-01` in the existing query-state style (recommended, no router), or hash routes?

---

## 13. Risks and non-goals

- **Rights and safety.** Event comedy is adult satire about historical violence; the library needs the same epistemic/language framing the satire surfaces already use, and a per-clip content note. Not designed here.
- **Provenance decay.** Generator URLs expire or change; the catalog treats them as strings and forbids playback from them. Nothing in the schema assumes any provider API still exists.
- **Import rot.** Ten ad-hoc `New Folder N` archives with 180 unkeyed slots in one folder alone mean the unresolved queue is the normal state, not an exception. The design makes that visible; it does not pretend to solve it.

---

## 14. Corrections after the first implementation (2026-11-15)

The audit above was written before the importer existed. Two of its measured claims were wrong; the code and the fixture now settle both, and the paragraphs above carry the corrected numbers.

**1. `SELF-RIGHTEOUS` does have a canonical record.** `self-righteous-one` exists in `src/lib/patterns/seed/expansion.ts` (`title: The Self-Righteous One`, `shortTitle: Self-Righteous`, `aliases: [propriety-certifier, certainty-holder]`, `published: false`, `status: draft`). The long-form manifest maps it (`content-import/pattern-longforms/The_Self_Righteous_One_Editorial_Final.md`, `editorial-status.json`), and the handbook registry lists both its brutal and recovery manuscripts. The audit's resolver indexed id/slug/title/aliases only, so a label that is exactly the `shortTitle` fell through to "no canonical record". The fix is in the lookup, not the catalog: [patternLabel.ts](../../src/lib/video/patternLabel.ts) indexes `shortTitle` and keeps every key that points at two records as two candidates. No pattern was created, renamed, or merged. `PROCRASTINATOR` resolves the same way.

**2. Submission #54 keeps its take on both sketches, unresolved.** Text order (`primary` / `merged-into-prompt`) is stored as evidence of the *prompt*, never as an assignment of the *render*. On import, both links are `assignment_state = 'unresolved'`, both sketches list the take, and `select` returns **409** for either. Resolving requires a human to name the depicted sketch in the Studio with a note describing what they watched; that writes an appended `video_assignment_decisions` row, sets the named link to `confirmed` and the sibling to `not-depicted` (never deletes it), and the sibling stops listing the take. Re-deciding appends again and keeps the earlier note. Nothing is published by any of it.

Consequences for the numbers in this document: 50 sketch codes in this archive; 54 label parts split **50 confirmed / 2 ambiguous (`APPROVAL SEEKER`) / 2 unresolved (`ENSEMBLE FINALE`)**; TITANIC-01 is *linked to #54 with an unassigned take*, not "no take yet".
- **Storage growth.** 1,173 generated task ids across the ten archives today, ~10 s each (~50 MB of masters per 13 clips at the sample's bitrate); originals are kept. Poster/caption/export growth is bounded by one derived file per kind per original.
- **Not in this pass:** platform APIs, OAuth, scheduling, automatic posting, any change to manuscripts, taxonomy, current publication flags or handbook mappings, any deployment, any upload, rename or deletion of an existing asset.

---

## 15. Working access and folder import (2026-11-15)

This section is the operating manual for the slice that is in the working tree now. The production requirements are listed separately at the end: the Studio runs against a single-process JSON catalog, and no migration has been applied anywhere.

### 15.1 The exact Studio URL

```
http://localhost:3000/?studio=1
```

`PORT` is read from the environment (default `3000`). `?studio=1` is the only client trigger; without it the Studio is not mounted. The URL itself grants nothing.

Development session, exactly as the server enforces it:

```bash
# from the repository root
VIDEO_CATALOG_FILE=.local/video-catalog/catalog.json \
VIDEO_STUDIO_MEDIA_DIR="$HOME/Downloads" \
VIDEO_SCAN_ROOTS="$HOME/Downloads" \
DEV_VIDEO_STUDIO=true \
NODE_ENV=development \
npm run dev
```

Then open the URL above and press **Enter as the development owner**. That button is compiled out of production bundles (`import.meta.env.DEV`), and the server refuses the `dev-owner` token unless *both* `NODE_ENV=development` and `DEV_VIDEO_STUDIO=true` hold; it also refuses to arm in production serving mode. There is no production bypass to disable — the branch does not exist outside a development build.

`VIDEO_SCAN_ROOTS` is a comma-separated allowlist. A scan path must be absolute and inside one of those roots; with it unset the default is `$HOME/Downloads`. The walk never starts at `$HOME`.

### 15.2 What is actually on this computer

Two different facts were being conflated:

- the **sample fixture** is one file, `~/Downloads/task_i8nnZ03kwywtFXoDzUuHsQns25Gdx3Ap.mp4` (SALEM-01, 1280×720, 10.144 s). It is the only clip the repository itself references.
- the **working collection** is every MP4 the operator has downloaded from the generator. The earlier inventory found 1,261 such files across ten batch folders; none of them are sample fixtures, and the Studio has no list of them until a folder is scanned.

A scan reports both: files whose task id matches a submission (`task-id`), corroborated filename proposals (still proposals), unmatched files and byte-identical duplicates. The archive fixture this slice imports has 50 sketches from 49 prompts, and a scan of it with one downloaded task-named file plus one copy reports `task-id matches 1`, `duplicate files 1`.

**Measured on this computer, not estimated** — `scripts/video-scan-report.ts` walks a folder and prints the plan without writing anything:

```bash
npx tsx scripts/video-scan-report.ts --path "$HOME/Downloads/BodySignal_Agnes_101_Batch" --depth 6
```

```
Walked 68 folders to depth 6 — 1045 MP4(s), 1045 hashed.
Prompts planned   2649 (event 732 · handbook 1917)
Blocks without a usable reference  703 (kept as rows with their reason)
Files by outcome
  confirmed by task id   0
  proposed, exact tag     945
  ambiguous               0
  unresolved              100
  duplicate bytes         0
  handbook-tagged         757
```

So: 1,045 MP4s (2.7 GB) in that one archive, 20 `batch_state.json`, 19 `completed_videos.txt` and 12 `prompts.txt`. 945 of the 1,045 files are proposed against the exact prompt that produced them, and exactly **100** remain unresolved — the entire `New Folder/batch2_videos` tree (`emu`, `env`, `hyp`, `int`, `usr`), whose folder has no state file, no export and no prompt list anywhere in the archive. Those stay in the inventory as `unmatched`, with their reason, and are attached to nothing.

The earlier report in this document said "1,045 files, zero matches". That number was a measurement bug, not a property of the archive, and §16 records why it happened and what replaced it.

### 15.3 Importing and reviewing, in order

1. **Folder scan** (the Studio's first tab). Paste the absolute path of one batch folder, leave depth at 3, press **Scan folder**. The summary reports folders visited, input sets found, files hashed, new sketches/submissions, conflicts, and every file with its match reason. Nothing is written.
2. **Read the conflicts.** #54 is one submission whose prompt names both SALEM-25 and TITANIC-01; it stays in the unresolved queue and neither sketch may select it until a human records which sketch the render depicts.
3. **Import what was found.** Sketches, submissions, takes and the local-file inventory are added; the batch tool's `batch_state.json` and export are read only (byte-identical afterwards). Re-running the same scan imports `0 new records`, `0 new file(s)`, `N already inventoried`.
4. **Collections → Salem → SALEM-01.** The take plays from disk through `/api/studio/local-files/:id/media` — reviewing never uploads. Press **Register this scanned file** to record the measured dimensions/duration and a SHA-256 this server computes itself.
5. **Select this take**, **Approve**, write the public explanation, then publish the sketch and the collection separately. Publication is blocked until the checklist is empty.
6. **Review filters**: has a playable file, no file yet, unresolved mapping, unreviewed take, selected take, approved take; the collection list is the event filter. Local-only and hosted assets carry different badges and different sentences, so a file that public viewers cannot reach is never presented as published media.
7. **Rescan** whenever generation continues. New files appear as new takes; unchanged files are recognised by content hash and are not duplicated. A file that moved since the scan is refused with "rescan the folder" rather than guessed at.

Nothing in this path modifies active generation state, renames a download, uploads a file, or infers an event from a folder name.

**Series coverage.** There is no series table to extend. An import reads the reference each prompt carries — an event code (`SALEM-01`, `TIME-01-CHRONIC_PROCRASTINATOR`, `[HOA_01_…]`, `APP-B01A`), a handbook tag (`[hypervigilant-one-b01-v01]`), or a chapter header (`Controller / Satire chapter 01`) — and creates the collection it names. A prefix nobody has seen before becomes an unconfirmed private collection with a title taken from the archive's own folder words; the Studio asks a human to confirm or rename it, and it can never be published while it is a draft. See §16.

### 15.4 What asset registration checks — and what it does not

- **Hosted (R2) registration**: the server sends one `HEAD`, then records the MIME type and `content-length`. It does **not** read the object. A pasted `--sha256` is stored with `hash_source = 'supplied'` and is never shown as verified; it also cannot dedupe two takes onto one object.
- **Local fixture registration**: the server hashes the file itself, so `hash_source = 'measured'` and the Studio may say the digest was measured. This is a development-only storage option, gated by the same development flag.
- A HEAD response proves the URL answers, not that its bytes are the expected bytes. Production asset verification still needs an object read (R2 `HeadObject` ETag is not a SHA-256) or a computed digest written by the uploader with credentials the app trusts.

### 15.5 Remaining production work (none of it applied)

1. **Real owner authorization**: create the owner's Supabase user, insert one `app_roles` row (role `admin`) through the dashboard, and verify `getUser` on a real bearer token. The development token is not a production credential.
2. **A durable catalog adapter**: `supabase/migrations/20261115000000_video_catalog.sql` has never been executed remotely. The running Studio uses `VIDEO_CATALOG_FILE` (JSON, atomic rename). The Postgres adapter must implement the same narrow `read`/`update` interface, and its migration needs a scratch-database run before it touches the real project. Do not apply it until the adapter exists and has been tested against it.
3. **Hosted assets**: inspect the existing `bodysignal-media` bucket for a separate `originals/event-comedy/…` prefix rather than creating a new bucket. The key layout is in §9.2; nothing existing is moved.
4. **Configuration**: server-only R2 credentials (never `VITE_*`), `VIDEO_CATALOG_FILE` replaced by the adapter, and `DEV_VIDEO_STUDIO` absent from the production environment.
5. **Public event surfaces** currently read the JSON catalog through the same Express server; a serverless deployment needs those routes ported. No deployment is part of this slice.

---

## 16. The evidence importer, corrected (2026-11-16)

### 16.1 Why the first report read "1,045 files, zero matches"

Three separate faults produced one wrong sentence:

1. **The walk was too shallow.** The default depth was 3. The archive's real shape is `batch/downloaded_videos/pattern/file.mp4`, and from `~/Downloads` the batch folder itself is level 1 — so most files sat below the limit. The walk now defaults to 6 (cap 8) and names the folders a limit kept out (`scan.skippedDirs`) instead of ending silently.
2. **Evidence was read one folder at a time.** `batch_state.json` sits in the batch folder and `completed_videos.txt` in `downloaded_videos/`. Each folder was planned alone, so neither half had both a slot and a result, and no prompt number could match. Inputs are now paired across the parent/child boundary before planning (`mergeEvidence`), the borrowed half is labelled (`stateFrom` / `exportFrom`), and the pair is de-duplicated so one batch never plans twice.
3. **The series table dropped the evidence it had parsed.** The file parser *did* read `batch4__prompt-125__hypervigilant-one-b05-v03.mp4`, but a filename proposal was only counted when it agreed with a submission — and submissions existed only for `SALEM` and `TITANIC`. Every other prompt was skipped, so its file had nothing to corroborate and the summary counted it as "no structured name". The two-entry `SERIES_COLLECTIONS` table is gone; the counter now reports the parsed tag and the reason it did not resolve.

### 16.2 What a reference is now

One parser (`src/lib/video/series.ts`) reads the reference each prompt already carries:

| Shape | Example | Becomes |
| --- | --- | --- |
| event code + label | `SALEM-01 WHITE KNIGHT \|` | `SALEM-01`, event collection |
| event code with subject slug | `TIME-01-CHRONIC_PROCRASTINATOR \|` | `TIME-01`, event collection |
| chapter event code | `APP-B01A \|`, `MAR-B01` | `APP-B01A`, chapter collection |
| bracket event label | `[HOA_01_CONTROLLER_…]` | `HOA-01`, event collection |
| handbook tag | `[hypervigilant-one-b01-p01-v03]` | `HYPERVIGILANT-ONE-B01`, handbook chapter |
| chapter header | `Controller / Satire chapter 01 —` | `CONTROLLER-S01`, handbook chapter |

The kind is inferred, never asserted: a numeric instance code is event comedy, a `B`/`R` chapter code is handbook material, and either can be flipped by the operator when confirming the collection. Event comedy and handbook chapters live under separate series rows (`series-events`, `series-handbook`) and can never share a collection.

A label is linked to a canonical pattern only when `patternLabel.ts` resolves it to exactly one record. An unknown label keeps its literal words with `match_state = 'unresolved'`; a prompt with no pattern line at all gets no pattern row. Nothing is renamed to fit the catalog.

### 16.3 Matching order and what counts as evidence

For each MP4, in order:

1. a generator task id in the filename → `task-id` (confirmed provenance);
2. the filename's own tag equal to a prompt tag, or its code equal to a prompt code → `filename-proposed`;
3. a bare `pattern-b01` chapter file, mapped by **guide letter and chapter number** against the completed export's chapter headers → `filename-proposed`;
4. a `prompt-N` prefix whose prompt text corroborates the slug → `filename-proposed`;
5. nothing → `unmatched` (or `ambiguous` when several batches claim the code and none encloses the file).

A prompt is evidence of a prompt, not of an original. Two prompts in one batch can name the same code; the first is `primary`, the rest are `repeat`, and all of them stay linked to the one sketch. The sketch's take list is what separates the renders, not the relation.

A filename is evidence, not an assignment: every proposal still asks a human to watch the clip. A hash proves two files are the same bytes, never which sketch they depict. The Studio shows unresolved clips beside their candidate prompts, plays them from disk, and records an attach as `matchState = 'manual'`; a rescan never overwrites that decision.

### 16.4 What the real archive now imports

Measured, whole archive, depth 6:

- **2,649 prompts** planned — 732 event, 1,917 handbook.
- **1,660 planned sketch rows**, which resolve to **1,506 distinct sketches** across **64 collections** — 14 event, 50 handbook. Two of them (Salem, Titanic) are seeded and confirmed; the other 62 are proposals awaiting confirmation. The gap is the same chapter code appearing in more than one batch folder.
- **769 sketches carry more than one prompt.** The first prompt for a code inside a batch is its `primary` link and every later one is a `repeat` — the archive regenerated chapters, and calling both primary made half the catalogue look like it had two originals.
- **945 files proposed**, **100 unresolved**, 0 ambiguous, 0 duplicates, 0 zero-byte files.
- **703 blocks without a usable reference**, each retained as an import row with its own reason. They are real: continuation halves, ensemble notes, and prompts whose first line lost its code when the batch was assembled.

The 100 unresolved files are the whole `New Folder/batch2_videos` tree. No state file, export or prompt list anywhere in the archive names `emu`, `env`, `hyp`, `int` or `usr`, so they stay unresolved with that reason rather than being guessed into a collection.

### 16.5 Still not done

- No migration has been applied: `supabase/migrations/20261116000000_video_import_inventory.sql` records the scan/inventory tables and the confirmation columns for a later scratch-database run.
- The 62 proposed collections need a human pass (title and kind). Nothing is published, and the public Events page stays empty until an operator publishes a collection explicitly.
- Registration is per file, by hand. There is no bulk "register every scanned file", by design: each selection is a review decision.
