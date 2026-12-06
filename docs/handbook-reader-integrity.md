# Handbook reader integrity — corpus audit

Every shelved handbook, opened and read through: chapters present, ordered, uniquely
identified; prose intact; navigation resolvable; the clip map still pointing at the same
chapters the reader uses.

- **Audit (deterministic, whole corpus):** `npm run audit:reader-integrity`
  ([scripts/audit-handbook-reader-integrity.ts](../scripts/audit-handbook-reader-integrity.ts))
- **Suite (whole corpus):** `npm run verify:handbook-reader-integrity`
  ([tests/handbook-reader-integrity.ts](../tests/handbook-reader-integrity.ts))
- **Browser smoke (sampled families):** `npx playwright test --config playwright.reader-integrity.config.ts`
- **Machine-readable result:** [handbook-reader-integrity.json](handbook-reader-integrity.json)
  (includes the full per-handbook chapter inventory)

Regenerate the artifact with
`npx tsx scripts/audit-handbook-reader-integrity.ts --json docs/handbook-reader-integrity.json`.

## 1. Current corpus

Discovered mechanically from the catalog the application actually consumes — the
registered sources in `src/lib/patterns/draftSources.ts`, parsed by the registry's own
parser, shelved by `listHandbookEntries`, paged by `toBook`. No second catalog exists.

| | |
|---|---|
| Shelved handbooks | **152** |
| — imported manuscripts | 148 |
| — published seed fixtures | 4 (`brutal-avoider`, `brutal-self-abandoner`, `recovery-avoider`, `recovery-self-abandoner`) |
| Numbered chapters (`## Chapter N`) | **1242** |
| Unnumbered cards (front/back matter, spelled or dotted numbering) | 389 |
| Total cards in the reader | 1631 |
| Words in the reader's model | 230,303 |
| Manuscript sources on disk | 149 (148 registered + 1 declared earlier edition, not served) |

There is **no separately stored catalog chapter count**: the paged `Book` is the only
count, and the coverage dashboard derives its denominator from the same book.

The prior milestone's media metrics (152 / 1240) agreed on handbooks and differed by two
chapters. That discrepancy was a resolver defect and is repaired — see §7.

## 2. Format families actually present

Read from the manuscripts, not assumed. Families overlap.

| Family | Handbooks |
|---|---|
| `chapter-arabic` — `## Chapter N: …` | 133 |
| `subsections` — `###` inside a chapter | 100 |
| `closing-matter` — epilogue / conclusion / final word | 52 |
| `unnumbered-level-2` — sections with no chapter number | 14 |
| `introduction` — an opening section before Chapter 1 | 14 |
| `chapter-word-numeral` — `## Chapter One: …` | 12 |
| `appendix` — `## Appendix A` | 8 |
| `seed-fixture` — short published architecture demos | 4 |
| `no-level-2-sections` — seed sections without heading levels | 4 |
| `notes-or-exercises` — Field Notes / experiment sections | 3 |
| `numbered-heading` — `## 1. Notice…` | 1 |

The parser handles every family without loss (see §5). Two of them are *not recognised as
chapter numbers* by the identity model: spelled numerals and `## N.` headings. That is a
labelling limitation, reported as a warning in §8 — not a content loss.

## 3. Methodology

The audit runs the application's own chain end to end:

```
manuscript source → parseHandbookFile() → listHandbookEntries() → toBook() → chapterUnits()
```

The single deliberate reimplementation is the **source-side** text extractor: it reads the
manuscript's format independently (blank-line paragraphs, `#`/`##`/`###` headings, list
items, pipe tables) so that a parser which drops a paragraph cannot be the thing that
certifies it kept one. Checks performed for every handbook:

- **Identity** — unique chapter keys, unique section ids, unique chapter numbers, unique
  titles, no empty titles.
- **Structure** — every card prints at least one block and at least one word; no chapter
  with no text; very short chapters flagged.
- **Source ↔ parsed ↔ rendered** — source numbered chapters vs the reader's numbered
  chapters (count *and* sequence); source `##`+`###` heading count vs parsed sections;
  source chapter number vs the card's address vs the heading's own number.
- **Prose preservation** — every source chunk must appear in the text the reader prints
  (headings, paragraphs, list items, whole tables); no long chunk may appear twice; and
  each `## Chapter N` must hold **exactly** the manuscript's word count up to the next
  `##` heading.
- **Block model** — the reader's per-unit model (`chapterUnits`) must carry every block's
  words.
- **Prose hygiene** — literal markdown, leaked `[epistemic:…]` markers, U+FFFD, HTML
  fragments.
- **Navigation** — every card key and every section id resolves to its card
  (`chapterKeyForSection`), the first and last cards are openable, front matter never
  follows a chapter, chapter numbers ascend in order with no gap.
- **Clip map** — all 424 mapped chapters resolve to exactly one reader chapter, and the
  object the *reader* looks up (`chapterVideoForCardKey`, from `s:cN`/`r:cN`) is the
  object the *coverage panel* reports (`chapterNumberFromKey`, from the section id).

## 4. PASS / WARNING / FAIL

| Category | Count |
|---|---|
| Handbooks audited | 152 |
| **FAIL** | **0** |
| **WARNING** | **108** (three codes; none blocks reading) |
| Checks that ran | 1242 chapter word comparisons, 15,055 source chunks, 424 clip lookups |

The audit was verified against deliberate faults before it was trusted: a renderer that
hides one block per third chapter and a chapter-number collision produce 1,622 FAILs and a
non-zero exit, so a clean run is a measured result rather than a check that never fires.

## 5. Source → parsed → rendered

- Handbooks where the source chapter count differs from the reader's: **0**
- Chapters dropped: **0**
- Chapters duplicated: **0**
- Chapters truncated: **0** (all 1,242 numbered chapters match their manuscript's word
  count exactly)
- Empty rendered chapters: **0**
- Paragraph-preservation failures: **0** of 15,055 source chunks
- Chapters whose heading number disagrees with their address: **0**

## 6. Identity and navigation

- Duplicate chapter ids within a handbook: **0**
- Duplicate chapter numbers: **0**
- Unstable ids: none. Identity is derived from the heading text (slugified to the section
  id) with `-2`, `-3` disambiguation for repeated headings; no ids depend on array
  position except the `section-N` fallback, which no current manuscript triggers.
- Cross-handbook key collisions are harmless (keys are scoped per guide).
- **Video/chapter identity drift: 0.** The dashboard's route (chapter number from the card
  key) and the reader's route (`s:cN`/`r:cN` from the heading) agree for all 1,242.
- Invalid previous/next: **0**. The turner disables at the start and end of the book and
  turns chapters in order in between (also exercised in the browser smoke).
- Broken shelf routes: **0**. One entry per guide id; every registered manuscript and
  published guide is shelved.
- Direct routing: `?book=<guideId>` resolves for every shelved handbook. **Direct chapter
  routing is not an architectural requirement**: the chapter is restored from the stored
  reading place, so a URL cannot address a chapter, and the audit does not invent one.

## 7. Clip-map cross-check and the two-chapter difference

All **424** currently covered chapters resolve to exactly one reader chapter, with the
reader and the coverage panel naming the same object. 49 handbooks hold clips. No
assignment changes: the object→chapter map, the overrides, the sync report and the coverage
artifact are byte-identical to the pre-task baseline.

**Defect: two denominators for one corpus (repaired in the manifest milestone).**
The media harness counted **1240** numbered chapters while the application's own model
counted **1242**. Root cause: `scripts/sync-handbook-videos.ts`,
`tests/handbook-video-coverage.ts`, `tests/handbook-chapter-videos.ts`,
`scripts/verify-handbook-video-inventory.ts` and `scripts/video-manifest-import.ts` each
resolved a guide id to the *first* manuscript in filename order. Two files claim
`brutal-martyr-ledger`, so those tools read `look-what-i-did-for-you.md` (16 chapters) while
the app serves the declared primary edition
`the-complete-morons-handbook-to-behavioral-martyrdom.md` (18 chapters).

The Studio's own rebuild endpoint (`src/lib/server/videoRoutes.ts`) carried a sixth copy — it
regenerates the served map, so a rebuild would have re-written the Martyr as 16 chapters.
All six now resolve through **one** registry
(`content-import/pattern-library/handbookGuideRegistry.ts`), which takes the primary from
the editorial ledger (`editorial-status.json` → `sourceFile`) and the edition declaration
(`handbookEditions.ts`), requires the two to agree, and refuses to guess:

- two sources with no declared primary ⇒ `missing-primary`, the guide is withheld;
- a declaration naming a file that is not on disk ⇒ `primary-missing-source`;
- ledger and edition list disagreeing ⇒ `ledger-edition-disagreement`;
- an undeclared second file ⇒ `duplicate-guide-id`;
- a lone file declared as a superseded edition ⇒ `superseded-listed-as-primary`.

Result: `brutal-martyr-ledger` resolves to 18 chapters, the first edition is named and
withheld, and the denominator reconciles from 1240 → **1242** with no manual count override.
The rebuild endpoint answers **503** rather than guessing when the corpus does not resolve,
because a rebuild from an unresolved corpus would rewrite the map readers are served.

- Covered chapters: unchanged at **424**; 178 competing and 116 unmatched objects unchanged
- Affected handbook ids: `brutal-martyr-ledger` only — proven by re-running the old
  first-in-filename-order rule over the same 149 sources and diffing: one difference
- The served map (`src/data/handbookChapterVideoMap.json`) is byte-identical apart from an
  added `sources` map recording which manuscript each guide id resolved to

## 8. Remaining warnings (108), classified

All are non-blocking and mechanically catalogued in the JSON artifact. The classification
below separates **expected structural differences** from **genuinely actionable** items;
only the third row is actionable, and it is not mechanical.

| Code | Count | Cause | Class | Severity | Action |
|---|---|---|---|---|---|
| `literal-markdown-strong` | 74 | House convention: a closing instruction line is set in `**…**`; the reader prints block text verbatim | Expected structural | Low (cosmetic) | A reader-typography decision (bold run-setting affects measured pagination), not a content repair |
| `shared-card-key` | 21 | Unnumbered front/back matter shares `s:opening` / `r:opening` | Expected structural | None | Nothing resolves a clip, film or edition from those keys, so nothing misroutes |
| `unrecognized-chapter-numbering` | 13 | 12 manuscripts say `## Chapter One`, 1 says `## 1.`; the model addresses them as unnumbered matter | Genuinely actionable, not mechanical | Medium (latent) | None of those 13 handbooks has a clip today, so coverage is unaffected; recognising the numbering would renumber ~140 chapters and change the clip denominator — an editorial decision |

What the first row is **not**: lost prose. Every chunk of those handbooks is present in the
rendered text (the paragraph and word-count checks are FAIL-level and pass).

The 13 handbooks counted by the third row: *recovery-deflector-answer-decline*,
*recovery-commitment-phobe-choose-negotiate-or-end*, *recovery-undersharer-choose-what-they-need-to-know*,
*recovery-invisible-one-claude*, *brutal-deflector-every-question*,
*recovery-chronic-escapist-finish-the-decision*, *brutal-pendulum-forever-until-the-flicker*,
*brutal-chronic-escapist-leave-every-room*, *recovery-chronic-withholder-make-your-participation-real*,
*recovery-pendulum-stop-promising-from-the-top*, *brutal-chronic-withholder-door-that-never-opens*,
*brutal-commitment-phobe-next-clearing*, *brutal-undersharer-vault-with-no-visitor-policy*.
Every section is still a card in manuscript order with its own heading and prose; the model
addresses them as unnumbered matter, so they are outside the clip denominator and their
contents marks read as front matter.

## 9. Browser smoke

One targeted spec, **nine** samples chosen mechanically from the families above — not 152
handbooks. The original seven cover every parser shape; two were added for shapes that only
had model coverage — the corpus's longest book by words (`brutal-martyr-ledger`, 4,367) which
is also its **only revised edition**, and the second 19-chapter book so "longest" is not
proven by one manuscript. For each: shelf search → the book's own card → Book view; contents list compared
against the audit's chapter inventory (count, order, keys); first, middle and last chapter
opened and required to print text proportional to the audited word count; page turning
bounded at the end of the book and back-turning restricted to the same or previous chapter;
no "Text integrity:" or "Pagination overflow:" diagnostic anywhere.

| Sample | Family it represents |
|---|---|
| `brutal-stonewaller-house-with-no-door` | arabic chapters, introduction, appendices, closing matter, subsections, clips |
| `brutal-people-pleaser-waffles` | 19 chapters, Field Notes |
| `recovery-stonewaller-door-a-pause-a-way-back` | arabic chapters, closing matter, recovery voice |
| `recovery-martyr-giving-without-a-receipt` | chapter-card grouping (Martyr recovery) |
| `recovery-deflector-answer-decline` | spelled numerals, unnumbered level-2 |
| `recovery-invisible-one-claude` | `## N.` headings |
| `brutal-avoider` | published seed fixture, no heading levels |
| `brutal-martyr-ledger` | **revised edition** — 18 chapters served, the 16-chapter first edition withheld; longest by words |
| `brutal-chronic-liar-echo` | the second 19-chapter book (closing matter + field notes) |

Result: **1/1 passed** (1.7m) against the production build (`NODE_ENV=production`, `dist/`).
The Martyr sample is the one that would catch the resolver defect: it opens the guide id the
shelf serves and requires the contents rail to carry all 18 chapters of the approved second
edition.

## 10. Validation

| Check | Result |
|---|---|
| `npx tsc --noEmit` | PASS (exit 0) |
| `npm run verify:handbook-reader-integrity` | PASS — 152 handbooks, 1242 chapters, 15,055 chunks, 424/424 clips |
| `npm run verify:handbook-videos` | PASS — 152/**1242**/424/178/116, manifest engine 133 handbooks, registry suite 5 groups |
| `npm run build` | PASS (exit 0; pre-existing esbuild `import.meta` warning in `server.ts`) |
| `npx playwright test --config playwright.reader-integrity.config.ts` | PASS 1/1 (9 samples, 1.7m) |
| `npx playwright test --config playwright.handbook-reader.config.ts` | PASS 10/10 (4.1m) — library and pattern entry, view switch, clips, missing clip, full-text parity for two manuscripts |

## 11. Manifest import and branding

The receiving side was hardened in the manifest milestone (see
`docs/handbook-videos/manifest-import.md`); the reader contract above is unchanged.

- Dry run remains the default; `--apply` is required to write.
- `--overwrite-manual` still gates replacing a human pin.
- Manifest entries still carry `source:"manifest"`; checksum and object-key validation hold.
- A record naming a superseded edition (or a chapter only that edition has) is reported as
  `superseded-edition` and refused — never re-mapped onto the served edition.
- `docs/manifest.md` and `docs/samples/manifest-example.json` are **absent** from this
  checkout; a raw studio export is still refused, and no cross-application compatibility is
  claimed.
- No wordmark, colour, logo, layout, dashboard or reader-design change.

## 12. Repairs

**None were required.** No parser, catalog, renderer or manuscript defect could be
mechanically proven: every chapter, paragraph and navigation target already survives the
whole chain. The work products are the audit, the corpus suite, the smoke spec and this
record.

## 13. Pipeline map (what the audit exercised)

The application's real chain, with no parallel copy:

| Role | Where |
|---|---|
| Manuscript sources | `content-import/pattern-handbooks/*.md`, registered in [src/lib/patterns/draftSources.ts](../src/lib/patterns/draftSources.ts) |
| Parser | [src/lib/patterns/handbookImport.ts](../src/lib/patterns/handbookImport.ts) — `parseHandbookFile`, `parseMarkdownSections` |
| Registry | [src/lib/patterns/draftRegistry.ts](../src/lib/patterns/draftRegistry.ts) — `loadDraftHandbookRecords` (edition resolution via `handbookEditions.ts`) |
| Catalog | [src/lib/library/handbookCatalog.ts](../src/lib/library/handbookCatalog.ts) — `listHandbookEntries`, `loadHandbookCatalog` |
| Chapter normalisation | [src/lib/patterns/guideChapters.ts](../src/lib/patterns/guideChapters.ts) — `buildGuideChapters`, `sectionBlocks`, `chapterBodyPresence`, `manuscriptChapterNumber`; [src/compare/twoBooks.ts](../src/compare/twoBooks.ts) — `toBook`, `cardKeyOf` |
| Renderer entry points | [src/components/library/HandbookReaderRoute.tsx](../src/components/library/HandbookReaderRoute.tsx) (Library) and `PatternHandbookView.tsx` (pattern page) |
| Book view | [src/satire/SynthesisBookReader.tsx](../src/satire/SynthesisBookReader.tsx) with [bookPagination.ts](../src/satire/bookPagination.ts), [satireReader.ts](../src/satire/satireReader.ts) (`chapterUnits`), [ChapterNav.tsx](../src/satire/ChapterNav.tsx) |
| Continuous view | [BrutalGuideReader.tsx](../src/components/patterns/dynamics/BrutalGuideReader.tsx) / [RecoveryGuideReader.tsx](../src/components/patterns/dynamics/RecoveryGuideReader.tsx) |
| Routing / navigation | `?book=<guideId>` in [src/lib/navigation/libraryUrlState.ts](../src/lib/navigation/libraryUrlState.ts) → [LibraryExperience.tsx](../src/components/library/LibraryExperience.tsx); chapter place in [src/satire/bookPrefs.ts](../src/satire/bookPrefs.ts) restored through `chapterKeyForSection` |
| Clip lookup | [src/satire/handbookChapterVideos.ts](../src/satire/handbookChapterVideos.ts) — `chapterVideoForCardKey` |

## 14. Reader integrity contract

Derived from the parser and renderer, not invented:

| Requirement | Required? | Enforced / observed |
|---|---|---|
| Stable handbook id | Yes | frontmatter `id`; duplicates refuse the whole registry load; one shelf entry per id |
| Title | Yes | import validation (2–120 chars) |
| Ordered chapters | Yes | `book.chapters` is manuscript order; chapter numbers ascend with no gap |
| Stable chapter identity | Yes | section id (heading-derived, `-2`/`-3` disambiguated), unique within the handbook |
| Chapter number | **Only where the manuscript states one** | 13 handbooks number in words or `1.` and are legitimately unnumbered in the model (§8) |
| Chapter title and prose | Yes | every card prints blocks and words; word parity with the source |
| Unique identity within handbook | Yes | checked for keys, section ids, numbers, titles |
| Valid prev/next | Yes | structural bounds; disabled at book start and end |
| Direct handbook opening | Yes | `?book=<guideId>` resolves for all 152 |
| Direct chapter opening | **No** | the chapter is restored from the stored reading place; no URL addresses a chapter |
| Shelf → reader | Yes | one entry per guide id; each card opens its own book |
| Stored catalog chapter count | **No** | there is no separate catalog table; the paged book is the only count |
| Body rendering | Yes | `chapterUnits` carries every block's words; pagination reproduces every unit exactly once (asserted in the smoke run) |

## 15. Not verified

- **Pagination under real geometry** for all 152 books. The packer's own integrity check
  (`textByUnit` must reproduce every unit exactly once) is asserted in the browser for the
  seven samples only; the other 145 handbooks were verified at the model level, not by
  rendering every page.
- **Continuous view** prose for the seven samples is covered by the existing
  `tests/handbook-library-reader.spec.ts` (Stonewaller) but was not re-run here: no reader
  code changed.
- **Remote clip playback** is unchanged from the prior milestone (verified by decoded
  media, `unobservable` for reachability).
- Editorial approval remains `unrecorded`; branding, events/media performance and Stage B
  remain unstarted.
- Nothing was deployed, published, staged, committed or pushed.
