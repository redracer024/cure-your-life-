# Structure, navigation and content-state pass — 2026-11-11

Scope: make the app's real structure visible and navigable, keep both handbook
reading views honest in development *and* production, and prove the states with
browser tests. No manuscript prose was researched, rewritten or shortened, and
nothing was published or deployed.

Screenshots: [`structure-pass-shots/`](structure-pass-shots/).
Machine-readable structure audit:
[`pattern-structure-audit-2026-11-11.json`](pattern-structure-audit-2026-11-11.json)
(regenerate with `npm run verify:pattern-structure`).
Test reconciliation: [`pattern-dynamics-spec-drift-2026-11-11.md`](pattern-dynamics-spec-drift-2026-11-11.md).

---

## 1. What changed in the app

### Readers and navigation

- **One Back control per scroll view.** The Handbook Library room renders its own
  Back bar above the reader; the continuous readers were rendering a second,
  identical "← Handbook Library" directly beneath it. `BrutalGuideReader` and
  `RecoveryGuideReader` gained `showBack` (default `true`, so pattern pages are
  unchanged) and the library room passes `false`.
  — `src/components/library/HandbookReaderRoute.tsx`,
  `src/components/patterns/dynamics/{BrutalGuideReader,RecoveryGuideReader}.tsx`

- **The library room fills the viewport.** `.lib-room` is a flex child of the app
  shell row and was shrink-wrapping its widest child (the reader's `max-w-3xl`
  column), so at 1440px the manuscript sat in a 768px column flush left with
  ~670px of dead space, and every inner `mx-auto` had nothing to centre in.
  It now takes `flex: 1 1 auto; width: 100%; min-width: 0`, so the reading column
  is centred and the shelf/Media Center rooms use their intended widths.
  — `src/components/library/library.css`

- **Long pattern titles no longer clip on phones.** `.split-title--pattern`
  forced one line with `white-space: nowrap` inside an `overflow: hidden` band;
  at 390px "THE CHRONIC INTERRUPTER" lost its last letter. Below 640px the
  heading is back in flow and wraps to two lines, and the gold reveal strip
  becomes a caption beneath it (the two absolute gradient copies are hidden so
  the name is not printed twice).
  — `src/index.css`

- **The phone pattern strip no longer covers the legal footer.** The
  previous/next strip is `fixed bottom-0`; it sat on top of the shell footer's
  legal links (visible in the earlier screenshots as overlapping text). The
  strip now carries `data-pattern-prev-next="mobile"` and the shell footer
  reserves its height, only on pages that render it.
  — `src/components/patterns/dynamics/PatternPrevNext.tsx`, `src/index.css`

- **Chapter/media states stay independent of the text** (carried over from the
  previous pass and re-verified here): a chapter renders its text, its clip, or
  both; absent clip, failed clip, offline source and "no chapter text yet" are
  four distinct, labelled states; chapter availability never depends on a
  manuscript section simply being prose.
  — `src/lib/media/chapterAvailability.ts`, `src/components/media/ChapterVideo.tsx`,
  `src/lib/patterns/guideChapters.ts`

- **Long-form division** (verified, unchanged): a pattern's Understand tab is
  divided by the real manuscript/data headings — Overview, The loop, Origins &
  triggers, Common Forms, Relationships, Journal prompts, Pairings — behind an
  "On this page" index, with a 768px measure and no word-count truncation.
  Serious / Witty / Brutal stay separate tabs and tones.

### Editorial honesty (preserved from the previous pass, re-verified)

- Recovery opening chapters read "Opening note", not "Satire notice", in the
  running head, the page turner, accessible names and the closing colophon
  (`End of Opening note.`).
- Satire acknowledgment gates both Book and Continuous views; acknowledging in
  one does not silently unlock the other.
- Chapter tracking is a live position, never a landing request, so a jump is not
  undone and the address bar is not reset.
- Anonymous journal saves use `somatic_journal_logs:v2:anonymous`; a draft is
  cleared only after a confirmed save.

---

## 2. Bugs found and fixed in this pass

| # | Bug | Where it showed | Fix |
| --- | --- | --- | --- |
| 1 | Two identical "← Handbook Library" buttons stacked at the top of a library book in Continuous view | `10-continuous-top.png` (before) | `showBack={false}` from the library room |
| 2 | Library book read in a 768px column flush left at 1440px, with ~670px empty | `03`/`04` (before) | `.lib-room` basis/width |
| 3 | Pattern hero title clipped on a 390px phone ("THE CHRONIC INTERRUPTE") | `13` (before) | phone wrap + strip-as-caption rule |
| 4 | Fixed pattern prev/next strip drew over the footer's legal links on phones | `08`/`13` (before) | reserved footer height via `:has()` |
| 5 | `acknowledgeSatireIfGated()` could read "no gate" while the library catalog was still loading, leaving the book gated and three production assertions timing out | production suite | helper waits for gate **or** view switch, then waits for the gate to disappear |

Bug 5 was a test race, not a product defect — the gate itself behaved correctly
(a second acknowledgment is required in Continuous after Book, by design). It is
listed because the three failures it caused had to be diagnosed from the page
snapshot rather than re-run away.

No product bug was "fixed" by weakening an assertion, and no assertion was
loosened to accept wrong behaviour.

---

## 3. The 30 → 28 accounting (verified, not asserted)

The baseline run counted **three files**: 25 + 3 + 2 = 30.

| File | Baseline | Now | Behaviour coverage |
| --- | --- | --- | --- |
| `tests/pattern-dynamics-ui.spec.ts` | 25 | 25 | Same 25 `test('…')` names as `HEAD` — verified by diffing the extracted title lists (`diff` → identical). Several bodies were rewritten onto the sectioned / two-view behaviour, but no test identity disappeared. |
| `tests/journal-prompt-ui.spec.ts` | 3 | 4 | Same three (draft survives close/reopen; anonymous save clears the draft; repeated prompt clicks never duplicate) plus one **added** failed-save test. |
| `tests/guide-reading-position-ui.spec.ts` | 2 | 2 | Never part of the 28; runs as its own file (mode switch returns to each mode's paragraph; per-section voice captions). |

- 30 = 25 + 3 + 2; 28 = 25 + 3.
- Nothing was removed, merged, renamed or moved. The two reading-position tests
  were reported separately, not deleted.
- The added journal test raises the first two files to 29, so no original
  behaviour lost its only assertion.

Reading-position tests were re-run in this pass: **2 passed**.

---

## 4. Martyr edition resolution

Two files carry `id: brutal-martyr-ledger`:

| File | Edition | Registered | Served |
| --- | --- | --- | --- |
| `the-complete-morons-handbook-to-behavioral-martyrdom.md` | Second edition (approved in the editorial ledger, `sourceFile`) | yes | **yes** |
| `look-what-i-did-for-you.md` | First edition (superseded) | no | no |

- Resolution is declared once in `src/lib/patterns/handbookEditions.ts`
  (`primary` + `earlier` editions with reader-facing labels) and enforced by
  `draftRegistry`, which refuses a superseded source and fails loudly on a
  primary mismatch. `draftSources` registers only the approved file.
- Runtime proof (production build, Martyr → Satire → library book):
  - chapter menu begins `Chapter 1: The Foundation — Give Until It Hurts (Then
    Give More)`, `Chapter 2: Become Indispensable`, …;
  - body contains "The first rule of martyrdom is simple…" and none of the v1
    chapter names ("The Art of the Unsolicited Sacrifice");
  - the masthead prints `SECOND EDITION · THE SOURCE THE EDITORIAL LEDGER
    RECORDS FOR THIS GUIDE`.
- Publication/approval status was **not** changed: the ledger still records
  `approved` (not published) and the reader still labels it `Approved · Not
  published`.

---

## 5. Remaining missing-content categories (real, counted)

From `npm run verify:pattern-structure` (1,035 assertions, 0 failed):

| Category | Count |
| --- | --- |
| Canonical patterns | 77 (11 published, 66 unpublished) |
| Registered manuscripts | 148 (4 published guides) |
| Patterns missing at least one category | 75 / 77 |
| `Satire chapter video not uploaded` | 72 patterns |
| `Recovery chapter video not uploaded` | 72 patterns |
| `Satire manuscript not added yet` | 3 patterns — The Oversharer, The Pollyanna, The Observer |
| `Recovery manuscript not added yet` | 3 patterns — the same three |
| Manuscripts with chapter-level gaps (text present, clip absent) | 128 |

Reachability was checked against the rendered app, not just the data. The normal
Pattern Dynamics → Browse all flow renders exactly **77 unique cards** (header:
“77 patterns”), and the title set matches the canonical audit list with **no
missing and no extra** entries. Each of those 77 cards was then opened in turn
through that same flow: **77 / 77 pages opened**, and every page carried its own
status or missing-content line (**77 / 77**), with no substitutes, no blank
destinations and no redirects to another pattern.

Every one of these destinations states its own gap in place ("Satire handbook
hasn't been added yet … nothing is substituted in its place"; "No chapter video
has been recorded for this chapter yet.") rather than disappearing or borrowing
another pattern's book. No counts or titles were manufactured.

---

## 6. Checks run in this pass

All browser suites ran with real Chrome. Production rows ran against the built
`dist/` (`NODE_ENV=production`), not the Vite dev server.

| Check | Result |
| --- | --- |
| `npm run lint` (`tsc --noEmit`) | clean, exit 0 |
| `npm run build` (incl. copy-integrity + sync prebuild gates) | exit 0 |
| `playwright.production-visibility.config.ts` — unpublished pattern + its own drafts, sparse page, text-only chapter, real clip in both views, failed clip, offline source, Book↔Continuous retention, library ↔ pattern entry, phone default | **13 passed** |
| `playwright.handbook-reader.config.ts` — one reader, both views, chapter retention, Back to origin, phone default | **8 passed** |
| `playwright.pattern-dynamics-regression.config.ts` — production draft readability, no private review data, pairings | **8 passed** |
| `playwright.ui-audit.config.ts handbook-content-states` — sparse categories, failed clip, offline, satire gate in both views | **4 passed** |
| `playwright.ui-audit.config.ts journal-prompt-ui` — draft survives, anonymous save, **failed save keeps editor + answer and succeeds on retry**, no duplicates | **4 passed** |
| `playwright.guide-position.config.ts` | **2 passed** |
| `playwright.ui-audit.config.ts pattern-dynamics-ui` — library, detail, guides, chapter cards, navigator, editorial previews, responsive QA | **25 passed** |
| `tests/pattern-structure-audit.ts` | 1,035 passed, 0 failed |
| `tests/pattern-editorial-status.ts` | 121 passed, 0 failed |
| `tests/pattern-content-integration.ts` | 49 passed, 0 failed |
| `tests/pattern-martyr-import.ts` | 98 passed, 0 failed |
| `tests/handbook-chapter-videos.ts` | 53 clips verified (inventory, ranges, folder mapping, gates, origin) |
| `tests/handbook-import-readiness.ts`, `tests/library-unified.ts`, `tests/pattern-depth-contract.ts` | all passed |

Browsers exercised: Chrome (desktop 1440×900 and 390×844). Firefox, WebKit and
Mobile Safari were **not** exercised (binaries are not installed in this
environment); nothing above claims them.

---

## 7. Screenshots

Desktop (1440×900) and phone (390×844), production build, all reached through
normal navigation (no deep links):

| Shot | State |
| --- | --- |
| `01-library-desktop.png` | Shelf: 148 unpublished manuscripts, honest stage badges |
| `02-martyr-book-desktop-populated.png` | Book view, approved second edition, chapter film |
| `03-martyr-continuous-desktop.png` | Continuous view of the same manuscript |
| `04-recovery-text-only-chapter-desktop.png` | Text present, clip absent — the exact wording |
| `05-oversharer-understand-desktop.png` | Sparse pattern: metadata only, no invented sections |
| `06-oversharer-satire-missing-desktop.png` | "Satire handbook hasn't been added yet" |
| `07-library-phone.png`, `08-oversharer-phone.png`, `09-martyr-continuous-phone.png` | Phone shelf, sparse page, reading |
| `10-continuous-top.png` | One Back, one switch, centred column |
| `11-pattern-understand-desktop.png`, `13-pattern-understand-phone.png` | Populated long form, title wrapping intact |
| `12-pattern-satire-tab-desktop.png` | Satire tab entry |
| `14-recovery-book-desktop.png` | Recovery book: "End of Opening note." |
| `15`/`16-pattern-*phone.png` | Footer links fully clear of the fixed strip |
| `17-pattern-topics-desktop.png` | Topic-divided Understand content |
| `18-text-and-video-chapter-desktop.png` | Text and its real clip together |
| `19-video-load-failure-desktop.png` | Load error, not "not uploaded" |

---

## 8. Unresolved blockers

- **Two-account journal isolation** cannot be exercised here: it needs a
  configured signed-in test account. Anonymous ownership is covered end to end;
  the signed-in path is unchanged by this pass.
- **Recovery-satire double acknowledgment in the library**: acknowledging the
  shell gate in Book view does not pre-acknowledge the continuous reader's own
  gate, so a reader switching to Continuous meets the notice again. It is safe
  (never a bypass) but redundant; left as-is because the reader's gate is
  first-exposure safety copy and changing it is an editorial decision.
- **Chapter clips for 144 patterns/chapters** do not exist yet (see §5). Those
  slots say so; no placeholder video was invented.
