# Pattern Dynamics UI spec — drift reconciliation (2026-11-11)

Scope: `tests/pattern-dynamics-ui.spec.ts` (25 tests) + `tests/journal-prompt-ui.spec.ts`
(3 tests), run in DEV against the overhauled shared-page architecture.

Baseline before this pass: **30 tests, 9 passed, 21 failed**. Every failure was read
from its `test-results/*/error-context.md` page snapshot before being touched.

## Product bugs found and fixed

All three were real defects that the stale specs had been pointing at indirectly.
Each is now covered by an assertion that fails without the fix.

1. **A recovery handbook announced its opening chapter as "Satire notice".**
   `chapterLabel()` labelled every `kind: 'opening'` chapter "Satire notice",
   including recovery books — satire terminology over a non-satire surface, in the
   running head, the page turner, and every page's accessible name.
   Fix: `chapterLabel(chapter, tone)` returns "Opening note" for recovery; the tone
   is threaded from the reader config through `PageView`, `ChapterColophon`,
   `buildBlocks` and `MobileColumn` (`src/satire/satireReader.ts`,
   `src/satire/SynthesisBookReader.tsx`).

2. **Book view revealed satire without the notice or the acknowledgment gate.**
   The continuous Brutal reader gates its sections behind "Got it — show the
   satire"; the paged reader rendered the same manuscript's prose immediately, so
   switching views bypassed a safety rail.
   Fix: `PatternHandbookView` renders the satire notice and the same gate before
   mounting the paged book for `mode === 'brutal'`; acknowledgment resets when the
   guide or mode changes.

3. **A chapter jump in the continuous reader was immediately undone.**
   Selecting a chapter scrolled to it, the reader then reported that section back,
   and the host fed the report back in as a landing request — so the reader
   re-scrolled to the *reported* section (the one it had just left). The reader was
   also re-keyed on every reported section, tearing it down mid-scroll and
   resetting the address bar.
   Fix: `PatternHandbookView` keeps the view's landing request (`landingSection`)
   separate from the reader's own reported section (`chapterKey`), and re-keys the
   continuous reader only when the *view* asks it to (view switch / deep link),
   via `readerNonce`.

## Spec reconciliation

| Group | What the old spec assumed | What it asserts now |
| --- | --- | --- |
| `detail: observed sections…` | Flat article headings "How it can show up / What it may be trying to accomplish / Where it tends to appear" | The sectioned Understand tab: `On this page` index plus regions Overview, The loop, Origins & triggers, Common Forms, Relationships, Journal prompts, Pairings, and the framing copy that travels with the observations |
| `clinical layer never implies…` | Scanned all of `main` for condition names | Scans the clinical section (which the shared page hides, so presence is asserted with `toHaveCount(1)`) and requires an explicit diagnosis disavowal on the page |
| `patterns with and without wired guides…` | A pattern without manuscripts hides its Satire/Recovery tabs | All four sections are always offered; a pattern with nothing written says so in the panel and offers no guide button that would open another pattern's book |
| Guide-reader tests (11) | Guide title and sections are headings straight after opening a card | Tests call `switchToContinuous()` — Book view is the desktop default and shows one chapter per spread, its running head naming the chapter. Manuscript-level assertions (title, chapters, Field Notes, note identity, navigator) run in Continuous view |
| Pair / editorial-preview tests (5) | Unpublished manuscripts never appear in unified search | Draft results are **readable with honest labels**: every manuscript result names its kind and ledger stage and says "Unpublished manuscript"; internal ids, slugs and body lines stay out of result text. Search by guide id returns the same labelled result |
| `published recovery guides keep their flat section cards` | Card named "Recovery guide Staying Within Reach" | The real shared-fixture card: "Demo recovery guide Staying Within Reach", including its "shared demo … not this pattern's full book" disclosure |
| `recovery chapter cards` / `field note…` / `field notes read back` / `chapter navigator` | Opening a draft lands in the chapter-card reader | Same, after the explicit Continuous-view switch; every structural assertion (12 chapters, 35 subsections, 48 section ids, one journal store, jump/focus/reduced-motion/mobile) is unchanged |
| `satire: notice announces…` | `getByRole('button', { name: 'The Self-Abandoner' })` | Scoped to the guide's "The pattern behind the satire" list with `exact: true` — the Back button's label also names the pattern, so the old locator was ambiguous |
| `editorial preview…` (chapter jump) | Chapter menu jump is visible in the window viewport | The reader scrolls its own container, so the jump is asserted by the menu value and the `?section=` the reader writes (`chapter-13-…`) plus the heading being attached |

## The 30 → 28 accounting

Nothing was deleted. The baseline run counted **three files**:

| File | Tests | In the 28? | Where the behaviour is covered now |
| --- | --- | --- | --- |
| `tests/pattern-dynamics-ui.spec.ts` | 25 | yes (25) | same 25 test titles as `HEAD` — verified by diffing the `test('…')` names: 25 before, 25 after, no name removed, no name added |
| `tests/journal-prompt-ui.spec.ts` | 3 | yes (3) | same file; a fourth test (failed save) was **added** in the follow-up pass |
| `tests/guide-reading-position-ui.spec.ts` | 2 | no — it is its own file | re-run separately (2 passed, 59.7 s): switching modes returns to each mode's paragraph, and the epistemic voice is captioned per section |

30 = 25 + 3 + 2. The "28" counted only the first two files; the two reading-position tests were never
removed, they simply live in the third file and were reported separately. Within the 25, several tests
were rewritten (their assertions moved from stale flat-article assumptions to the intended sectioned / two-view
behaviour) but the test identities are unchanged. The added journal test increases the total to 29 across the
first two files, so no original behaviour lost its only assertion.

## Verification

| Run | Result |
| --- | --- |
| `tests/pattern-dynamics-ui.spec.ts` (25) + `tests/journal-prompt-ui.spec.ts` (3) | **28 passed, 0 failed** (13.1 min, `EXIT=0`) |
| `tests/guide-reading-position-ui.spec.ts` (2, the other spec driving these readers) | 2 passed (59.7 s) |
| `tests/journal-prompt-ui.spec.ts` (4, incl. the new failed-save test) + `tests/handbook-library-reader.spec.ts` (8) | 12 passed, 5.6 min |
| `tests/handbook-content-states.spec.ts` (4: sparse, failed clip, offline, satire gate in both views) | 4 passed |
| `npm run lint` (`tsc --noEmit`) | clean, exit 0 |
| `tests/pattern-copy-integrity.ts`, `tests/pattern-content-integration.ts` (49), `tests/pattern-editorial-status.ts` (121), `tests/handbook-import-readiness.ts` | all passed, exit 0 |

Scaled from 9/30 at baseline to 28/28. Each of the three product fixes was also
confirmed live: the recovery running head reads "Opening note", the paged book for a
satire guide shows the notice and gate before any prose, and a chapter-13 jump lands
at the heading with `?section=chapter-13-ledger-the-sphynx`.

## Deliberate product behaviour the specs now encode

- **Available drafts are readable in DEV with honest status labels** — in the library,
  in the editorial drafts list, and in unified search. Production exclusion of the
  whole draft chunk stays covered by the node-side gates (`verify:pattern-drafts`,
  the search-index suites), not by DEV browser assertions.
- **Book and Continuous are two views of one manuscript.** Any assertion about
  manuscript content should pick its view explicitly instead of relying on the
  viewport default.
