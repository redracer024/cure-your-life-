# Reader Position (Brutal ⇄ Recovery)

Where a person was inside a guide, and what happens when they press the
[Brutal | Recovery] switch.

## Why the section mapping was not enough

`content-import/guide-section-links/*.json` records editorial pairings between
Brutal chapters and Recovery chapters (see [guide-section-link-status.md](guide-section-link-status.md)).
That is a *meaning* mapping, not a position: for imported handbooks the two
manuscripts name their sections differently, so an unmapped section correctly
falls back to the other guide's top — which reads as "it forgot where I was".

## What is stored now

`src/lib/guideMode/readingPosition.ts` records, per **pattern + mode**:

| Field | Meaning |
| --- | --- |
| `sectionId` | The section the reading viewport was in (id without `guide-section-`). |
| `offsetRatio` | How far through that section, as a fraction of its own height. `0–1` normally; a small **negative** value means the viewport was still above the section (guide header, satire notice, acknowledgement gate) and must not be rounded up to the section's top. |
| `updatedAt` | ISO timestamp, used only to prune the store oldest-first past `GUIDE_READING_POSITION_LIMIT` (400 entries). |

Storage is owner-scoped exactly like journal, saved patterns, and practice
history (`bodysignal-guide-reading-position:v1:user:<hash>` or `…:anonymous`),
so a shared browser cannot hand one person's place to another.

## Behaviour

- **The switch restores your place.** Pressing Brutal or Recovery opens that
  mode at the position it was last left at, not at a mapped chapter and not at
  the top. The mapped section is still used the first time that mode is opened.
- **A fresh open starts at the top**, unless the URL names a section
  (`?guide=…&section=…`), which still wins.
- **Positions are resolved from the real scroll offset**, not from the
  IntersectionObserver that drives the URL state: the observer lags programmatic
  jumps, and a stale id made the saved ratio relative to the wrong section.
- **Nothing is gamified.** No percentage, no "continue reading" badge, no
  streak — one record, overwritten each time.

## Cross-device status

Not implemented yet, and it cannot reuse the existing tables:

`user_preferences` is one row per account (Home layout + setup), `recent_content`
is a capped activity feed, and `media_progress` is keyed by media id. A reading
position is one row per **(user, pattern, mode)** — a different key and a
different conflict target — so it needs its own table, RLS policies, grants, a
transport method, and a reconcile rule that is latest-wins like everything else
in `src/lib/sync/`. The reader already degrades honestly: the position is stored
locally, and a signed-in device would sync it once that concern exists.
