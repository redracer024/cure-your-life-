# Long-form Understand — accordion reading pass

**Date:** 15 November 2026
**Surface:** Pattern Dynamics → Understand (the twenty-seven integrated long-form manuscripts)
**Kind of change:** presentation and navigation only. No manuscript text was added, shortened, reordered or moved; no mapping, journal prompt, tone/context contract or publication status changed. Nothing was deployed and no second reader mode was introduced.

The brief was to turn the long single column into a clearly differentiated accordion reading experience, using the older pattern overview as the behavioural reference: independently expandable topics, Expand all / Collapse all, the first topic open on entry, topic jumps that expand before they scroll, restoration that survives reload and Back/Forward, real buttons with `aria-expanded`/`aria-controls`, and the specialised controls (voices, contexts, roadmap steps, prompt cards) still looking like themselves.

---

## 1. What a reader sees now

- **Thirteen sections, not one ribbon.** Each topic is an `<h2>` holding a full-width `<button>` with `aria-expanded` and `aria-controls`, plus a chevron that rotates. Collapsed rows are the topic's own full title at 22 px (26 px from `sm` up) — descriptive, never a teaser, and never truncated manuscript text.
- **Several open at once.** The open set is a list of topic ids in `LongformUnderstand`, not a single index. Opening a second section leaves the first one open.
- **Expand all / Collapse all** sit in the contents list beside the topic count (`13 topics · N open`).
- **Definition and recognition opens on first entry**, so the page never presents thirteen closed rows over the manuscript it exists to show.
- **Collapsed means unmounted.** A closed panel renders no content at all, so nothing hidden stays in the tab order or in the accessibility tree, and there is no `hidden`-vs-`flex` conflict to resurrect it.
- **Inside a topic, the shape is unchanged:** source subheadings in sentence case at reading size, `**Label:** …` runs as spaced label/value rows, an isolated editor's note (a scope note, a boundary) on a quiet plate in the reading serif, and ordinary prose with no border of its own. There is no nested accordion anywhere.
- **The specialised controls keep their own forms:** Serious / Witty / Brutal is a labelled, underlined voice rail inside Tone Profiles; Partnership / Friendships / Family / Work is the same rail inside Relationships; roadmap steps are numbered left-rule blocks with Purpose / Action / Example / Obstacle / Smaller version as spaced rows; journal prompts are cards with a “Write about this” button. None of them reads as another accordion header.

## 2. Navigation

| Requirement | How it works now |
| --- | --- |
| Jump expands the destination before scrolling | `jumpTo` records a pending placement, opens the topic, and the placement runs in a `useLayoutEffect` after the new open set is in the DOM — measured against the layout the reader will actually see, not the collapsed one |
| Focus follows the jump | the destination's own heading button receives focus with `preventScroll`, so the reader lands on the row they can act on |
| Jumps clear the sticky bar | measured from the bar's live bottom, not a hard-coded guess (see §4) |
| Deep links land after lazy loading | `?topic=` outranks a saved position; the destination is always added to the open set, and the sections the reader already had open come back with it instead of being closed by the link |
| Unknown topic id | the manuscript opens normally and the bad parameter is cleared |
| Back/Forward | the topic parameter is still written/cleared through `onTopicChange`, so history and the address bar stay honest |
| Ordinary scrolling | never opens, closes or focuses anything |
| Reduced motion | `prefers-reduced-motion` turns every jump into an instant placement, and no height animation is used at all |

## 3. Persistence

`src/lib/patterns/longformPosition.ts` gained one optional field, `openTopicIds?: string[]` (topic ids only, bounded, de-duplicated, normalised on read so a record written before the accordion still loads). Restoration now waits for the storage owner instead of reading it before auth resolves — the old code read storage in the first frame, found nothing, and silently lost the reader's place on every reload — and skips restoration if the reader has already scrolled more than 24 px, so a slow owner resolution cannot yank someone who has started reading.

Saving is not scroll-only any more: a toggle, a voice switch or a context switch settles on a 250 ms debounce and writes the same record, so a reload restores the shape of the page the reader left, not just an offset.

## 4. Two real bugs the checks found

- **The sticky bar's height was 16 px short of what it covers.** `stickyClearance` clamped to the bar's own height; the bar sits 16 px below the scroll region's top (the container's padding), so on a short phone a jump landed the destination's heading *under* the bar's last row (`sectionTop -79.65` against `barBottom 62`). The clearance is now the bar's live bottom once it is stuck.
- **The bar is not the shape it will be when the jump lands.** On a phone it grows a current-topic row and the shell bands step aside, both of which change what it covers. A jump now corrects once, after the travel stops (`scrollend`, with a 900 ms fallback for engines that never fire it), instead of trusting a pre-scroll guess.
- A smaller one: the saved topic could be the section *above* the one on screen, because sub-pixel scroll rounding left the destination a fraction of a pixel below the reading line. Measurement has a 2 px tolerance now.

## 5. Verification

| Check | Result |
| --- | --- |
| `npm run verify:pattern-longform` (content, order, mappings, editorial boundary, renderer wiring, prompt identity) | **1264 passed, 0 failed** |
| `npm run lint` (`tsc --noEmit`) | clean |
| `npm run build` (incl. `verify:pattern-copy`, `verify:attachment-copy`, `test:sync`) | succeeded |
| `npx playwright test --config=playwright.longform.config.ts` (production build, real Chrome, 1440 × 900 + 390 × 844 + 375 × 667) | **44 passed** |
| `npx playwright test --config=playwright.ui-audit.config.ts tests/journal-prompt-ui.spec.ts` (dev build) | **4 passed** |

Focused checks added to `tests/pattern-longform-ui.spec.ts`:

1. *topics expand independently, and Expand all / Collapse all cover every one* — first topic open on entry, one open, a second jump opens without closing the first, closing one leaves the other, every panel present after Expand all, and Collapse all never scrolls the reader further down, never leaves them past the shortened page, and never drops focus on `<body>`.
2. *keyboard opens a topic, and a collapse never leaves focus in hidden content* — Enter opens, Space closes with focus staying on the heading, and Collapse all with focus inside a panel moves focus to that panel's own heading.
3. *a reload restores the sections that were open* — the record itself is polled (open set contains definition, tones and forms; the recorded place is the topic landed on; nothing else is recorded), then the reload restores both sections, the destination is on screen and named by the sticky bar.
4. Independent expansion, deep links, focus, reload and the journal save are also exercised by the pre-existing jumps/links/position tests, which now run against the accordion. The link test now walks history both ways: pattern → topic → handbook → Back (same tab, manuscript intact, stale topic parameter cleared) → Forward (the handbook again) → Back.

## 6. Screenshots

`docs/content-qa/longform-shots/` — each numbered file is the **after** state, captured by the suite; `before/` holds the same files from the committed build (one continuous column). The annotated pairs are in [`index.html`](longform-shots/index.html).

| File | After |
| --- | --- |
| `01-hero-desktop.png` | Contents list with Expand all / Collapse all, first topic open |
| `02-definition-desktop.png` | Definition and recognition inside an open panel |
| `03-tones-desktop.png` | Voice rail inside the Tone Profiles topic |
| `04-relationships-family-desktop.png` | Family context inside the Relationships topic |
| `05-roadmap-desktop.png` | Numbered roadmap steps inside their topic |
| `06-longest-topic-desktop.png` | Last row of the longest topic, expanded |
| `07-journal-prompts-desktop.png` | Prompt cards inside Journal prompts |
| `11-lookalikes-desktop.png` | Lookalikes and adjacent patterns |
| `13-desktop-reading-column.png` | A jump landing clear of the sticky bar |
| `08-phone-top.png` | Phone, top of page, labelled topic selector |
| `09-phone-roadmap.png` | Phone, roadmap while reading |
| `10-phone-relationships.png` | Phone, relationships (Work) |
| `12-short-phone-tones.png` | 375 × 667, tones, full-height reading region |

## Not done, on purpose

- No manuscript was rewritten, summarised or shortened; no teaser copy was invented and no paragraph was used as a summary.
- No second reader mode and no deployment.
- Sections do not animate their height: an accordion that grows and shrinks under a reading position makes jumps mid-flight, and reduced-motion readers would get the abrupt version anyway. Content appears at once, the placement is measured, and the reader is never left mid-transition.
