# Long-form reading layout — polish pass

**Date:** 12 November 2026
**Surface:** Pattern Dynamics → Understand (the sixteen integrated long-form manuscripts)
**Kind of change:** layout, navigation and copy-placement only. No manuscript text, source mapping, section order, publication status or reader behaviour changed. Nothing was deployed.

The brief was to fix what the screenshots showed: a left-pinned reading column inside oversized panels, small type, too much permanent chrome on phones, thirteen tiny topic pills, form-like roadmap and lookalike rows, and integration/provenance copy in the reading flow.

---

## 1. The reading column is centered

`SharedPatternPage` now sets the sticky tab bar, the topic panel and the prose on **one column**: `mx-auto w-full max-w-[46rem]` (736 px). Before, the tab bar and the panel were full-width inside a 1280 px main region, so prose measured 66ch sits at the left edge with ~500 px of dead space to its right.

Measured on the production build at 1440 × 900 (`tests/pattern-longform-ui.spec.ts`, "the desktop reading column is centered…"):

| Metric | Before | Now |
| --- | --- | --- |
| Gap left of the topic panel | 0 px (panel spanned the 1280 px region) | 267 px |
| Gap right of the topic panel | ~540 px of empty panel | 277 px |
| Prose measure | 66ch ribbon at the panel's left edge | 678 px, inside a centered column |
| Prose to panel edge, left vs right | lopsided | within 80 px |

The assertion holds the two panel margins to within 8 px, so a future full-width panel fails the suite rather than regressing silently. Text stays left-aligned inside the measure — only the column is centered.

Wider space is still used deliberately: roadmap steps read as two columns of label and value from `sm` up, tone-profile and relationship switchers sit inside the same reading area as the prose they change, and the journal prompt grid keeps its wide layout.

## 2. The interface is readable at 100% zoom

The readability work is in `LongformUnderstand.tsx` plus the shell typography in `atlas/atlas-theme.css`:

- **Body prose:** 16 px / 1.75 on phones, **17.5 px / 1.75** from `sm` up (measured: `font-size: 17.5px`, `line-height: 30.625px`).
- **Controls are sentence case at reading size**, not 10–11 px uppercase mono: tone switcher and relationship contexts are 14 px; the topic list is 14 px; the four reading tabs are 13 px (was 11 px uppercase tracking-wider).
- **The shell's own labels went from 10 px to 12 px** — five doors (`shell-nav-tabs` 12 px, tracking 0.18em → 0.1em), the account row, the primary nav and the footer note (10 → 11 px). Contrast on those bands moved from `--bs-graphite` to `--bs-bone-dim`.
- **The footer legal row** keeps 11 px but tightens tracking under 640 px so it fits three links per line instead of wrapping to four (it was pinning ~185 px of an 844 px screen).
- Wordmark, brass palette, plate rules and the split-title hero are untouched, so the identity is the same page at a larger size.

## 3. Phone chrome gets out of the way

Inspection first: the phone shell pinned **branding + five doors + account row above** the scroll region and the **legal footer below** it — 241 px of a 844 px viewport before any prose, permanently, because the manuscript scrolls inside `main` and the bands live outside it.

What actually changed:

- `LongformUnderstand` sets `data-reading-scrolled` on `<body>` once the reader is more than 12 px into the manuscript (`useReadingChrome`), and clears it at the top and on unmount.
- Under 1024 px, `body[data-reading-scrolled='true']` hides `.shell-nav`, `.shell-subnav`, `.shell-auth` and `.shell-footer`. Measured while reading at 390 × 844: `main` runs **0 → 844** (full viewport) instead of 241 → 697.
- What stays while reading: the sticky four tabs (40 px tall, labels intact, icons hidden below `sm`), the current-topic line, the labelled topic selector, and the pattern previous/next strip (53 px, trimmed from 44 px buttons to 40 px with 13 px labels).
- The tabs fit one row at 390 px: zero horizontal overflow (`scrollWidth - clientWidth = 0`), all four labels visible, `min-height` 40 px and 13 px type.
- Short phones: 375 × 667 is covered by its own test — the reading region still fills the viewport height and nothing scrolls sideways.
- Section jumps clear the real sticky stack: each section carries `scroll-mt-20 sm:scroll-mt-24` (80/96 px) and a jump moves focus to the section (`tabIndex=-1`, `focus({preventScroll:true})`).

## 4. Topic navigation

- **Desktop:** a two-column contents list inside the reading column — 14 px sentence-case titles, a mono 12 px index, `aria-current` on the topic in view and a quiet filled state. Thirteen topics, all discoverable, none reduced to a pill.
- **Phone:** one labelled selector (`Go to`) with every topic as an option, measured under 170 px tall — no thirteen-pill wall above the prose.
- **Current topic is obvious everywhere:** the sticky bar carries `data-current-topic` and prints `04 / 13 · Tone profiles` on desktop, and a live region announcing the topic on narrower screens.
- **Keyboard, focus and deep links preserved:** the list is real buttons, the selector is a real `<select>`, both jump through the same handler, and every section keeps its stable `#longform-<topic>` id.

## 5. Structured content reads as structure

- **Roadmap steps** are now a labelled *row*, not a bordered form cell: `grid gap-1 sm:grid-cols-[9rem_1fr]`, label above the value on phones (asserted by measuring label bottom vs value top), a quiet label column on wider screens. Spacing and hierarchy carry the grouping; per-fragment borders are gone.
- **Lookalike comparisons** use sentence-case subheads at reading size (16–17 px) instead of long labels forced into narrow uppercase gutters. Every distinction and every "how it differs" sentence is unchanged text; only catalog-verified names become links, and the "a name without a link stays as text" note sits under the links.
- Tone profiles, relationship contexts and journal prompts follow the same rule: the switcher is in the reading area, the prose keeps the measure, and nothing is clamped.

## 6. Product copy

- `complete as supplied`, parser section counts, word totals and the source filename are **out of the reading flow** and live only inside the closed **"About this manuscript"** disclosure at the end of the manuscript. The suite asserts they are hidden, then visible once the disclosure is opened.
- The draft banner now reads **"Draft pattern · editorial review required. This describes the page's editorial status, not the person."** — the completeness percentage was an import statistic sitting above the title; honest review status and the page-vs-person scoping both stay.
- Reader-facing framing ("An editorial lens, never a diagnosis.") and the absent-topic note ("Not in this manuscript") remain.

## 7. Regressions found and fixed during verification

1. **Topic jumps did nothing.** `TopicNav` passed topic ids (`roadmap`) to a router that queried `#longform-roadmap`, so every click in the contents list and every selector change returned silently. Both now go through `jumpToTopic`, which owns the prefix; jumps land, focus moves, and the case is covered by the "a topic jump lands on the section" test.
2. **A 96 %-opaque footer let the last line of prose ghost through the legal band** on desktop. It is opaque now.
3. **A 16 px band above the sticky tab bar** stayed uncovered, because the bar is clamped by the shell's own 16 px top padding — a line of prose peeked above the tabs while scrolling. Once `data-reading-scrolled` is on, the bar paints that band in its own ground.
4. **The roadmap field grid** only stacked below `sm`; label/value rows on wider screens were flush, so the label column is explicit (`9rem`).

## Verification

Run against the production build (`npm run build` first, then the Playwright config that serves `dist/`).

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | clean |
| `npm run build` (prebuild gates: attachment copy, pattern copy, sync) | exit 0 |
| `npm run verify:pattern-longform` (content preservation, mapping, editorial boundary, renderer wiring) | **741 passed, 0 failed** |
| `npx playwright test -c playwright.longform.config.ts` | **25 passed** (was 23: centering/type/copy and short-phone cases added) |

The browser suite covers, in the running app: all sixteen manuscripts opening through Pattern Dynamics → Browse all → card; all three tone profiles; all four relationship contexts; a topic jump (landing, sticky-bar clearance, focus); the longest topic scrolled to its last paragraph; a real journal save under the pattern's own id; the 390 × 844 phone layout (one-row tabs, selector, 16 px prose, no sideways scroll, shell bands hidden while reading and restored at the top, roadmap labels stacked); the 375 × 667 short phone; the 1440 × 900 desktop column (centering, measure, type, provenance behind the disclosure, current-topic label); and the untouched split-title hero.

No unrelated audit was re-run.

## Visual record (native viewport sizes)

`docs/content-qa/longform-shots/` — every file is exactly the viewport it was captured at, not a retina or downscaled render. [Gallery with the same shots, captioned](./longform-shots/index.html)

| File | Subject | Size |
| --- | --- | --- |
| `01-hero-desktop.png` | Hero + centered reading column, The Chronic Binger | 1440 × 900 |
| `02-definition-desktop.png` | Definition & recognition, 17.5 px prose | 1440 × 900 |
| `03-tones-desktop.png` | Tone profiles (serious) | 1440 × 900 |
| `04-relationships-family-desktop.png` | Relationships — Family | 1440 × 900 |
| `05-roadmap-desktop.png` | Practical roadmap steps | 1440 × 900 |
| `06-longest-topic-desktop.png` | Longest topic, last row (88 blocks) | 1440 × 900 |
| `07-journal-prompts-desktop.png` | Journal prompts | 1440 × 900 |
| `11-lookalikes-desktop.png` | Lookalikes & adjacent patterns | 1440 × 900 |
| `13-desktop-reading-column.png` | Column centered after a topic jump | 1440 × 900 |
| `08-phone-top.png` | Phone, top of page (bands visible) | 390 × 844 |
| `09-phone-roadmap.png` | Phone, reading the roadmap (bands gone) | 390 × 844 |
| `10-phone-relationships.png` | Phone, relationships (Work) | 390 × 844 |
| `12-short-phone-tones.png` | Short phone, tone profiles | 375 × 667 |

**Live URLs**

- App (dev server, real Chrome): `http://localhost:3088/?v=10&pattern=approval-seeker&ptab=understand#/patternDynamics` — open a manuscript with the contents list, then narrow the window to 390 × 844 and scroll to watch the shell bands step out of the way.
- Shot gallery (served so the PNGs resolve; click an image for native size): `http://127.0.0.1:3099/index.html`

## Not done, on purpose

- No new reader mode, no manuscript rewriting, no publication-status change, no deployment.
- Desktop shell chrome (196 px of branding + doors + account row) is unchanged: that band is shared with every other surface and shrinking it here would make the reading page inconsistent with the rest of the app. The phone is where it was costing reading room.
- The `01-hero` shot still shows the pre-existing "Freebuff" dev badge at the top-left of local captures; it is the local harness, not app markup.
