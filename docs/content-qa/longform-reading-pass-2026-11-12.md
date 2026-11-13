# Pattern reading — focus, navigation, continuity

**Date:** 12 November 2026
**Surface:** Pattern Dynamics → Understand (all twenty-seven long-form manuscripts), plus the shared handbook reader's satire notice
**Baseline checkpoint:** `eef2fb4` (centered reading column, phone reading room)
**Kind of change:** reader behaviour, navigation state, one shared notice scope. No manuscript text, source mapping, section order, publication status or design identity changed. Nothing was deployed or pushed.

This pass finished the reading experience after the layout work: desktop reading focus, a trustworthy current-topic indicator, URL and history rules for topics, local reading continuity, a satire notice that follows the manuscript rather than the component, and a video-only chapter fixture through the real renderer.

---

## 1. Desktop reading focus

The desktop shell spends ~196 px on branding, doors and the account row above the scroll region. Phones already gave that space back while the manuscript scrolls; a desktop reader had no equivalent.

- The sticky pattern bar now carries a **reading-focus toggle** (`lg` and up, next to the tabs). It sets `data-reading-focus="true"` on `<body>`; `body[data-reading-focus='true']` hides `.shell-nav`, `.shell-subnav`, `.shell-auth` and `.shell-footer` at `min-width: 1024px`.
- What stays: the tab bar, the current-topic label, the toggle, the topic nav, the manuscript, and the pattern previous/next strip. The way out is on screen at every scroll position. Header and footer controls remain one action away — leaving focus, Escape, or a tab change restores them.
- **No jump:** before the reflow, the bar's viewport position is captured; after it, the scroll region is corrected by the delta. The paragraph the reader was on stays put (asserted within 4 px in the suite).
- **Escape** leaves focus and returns keyboard focus to the toggle. An open modal owns Escape first, so closing the journal editor cannot kick the reader out of focus.
- **Cleanup:** the attribute is removed on a tab change, on unmount, and when the page is left; it is never set by another surface, so nothing else collapses.
- **Oscillation:** the desktop toggle is explicit state, not a scroll threshold, so there is no band around a trigger point to flicker. The phone keeps its existing `data-reading-scrolled` mechanism (12 px dead zone) — one mechanism per width, not two competing ones.
- Reduced motion is respected by the jump helper (`prefersReducedMotion()` → instant scroll) and by the global reduced-motion rule.

## 2. Current topic was wrong — found and fixed

The contents list and the phone selector did **not** identify the current topic. `TopicNav` compared a bare topic id (`roadmap`) against the section id it was handed (`longform-roadmap`), so nothing ever matched: the desktop list never marked "here", the caption read "13 topics" with no "now reading …", and the phone `<select>` fell back to topic one wherever the reader actually was. The sticky bar, which used the prefixed comparison, was the only correct indicator — which is why screenshots looked plausible while the contents list disagreed.

Fixed by comparing section ids in one place, and covered two ways:

- deep link → the contents list marks *Practical roadmap* as `aria-current` and the caption reads "now reading Practical roadmap";
- phone selector → after a jump it holds the jumped topic's value.

Reverting the one-line comparison fails both assertions (`2 failed`), so the checks are not decorative.

## 3. Topic URL and history

Contract: `?pattern=<id>&ptab=understand&topic=<topic>`.

- A deliberate jump **replaces** the history entry; thirteen topics do not become thirteen Back steps.
- Ordinary scrolling never writes the URL — the indicator is display state.
- Leaving Understand clears `topic` rather than carrying a stale topic into Satire/Recovery/Media.
- An unknown id is dropped, the manuscript still opens from the top, and no error state appears.
- Deep links land after the lazy manuscript loads, with focus on the section and the section clearing the sticky stack.

## 4. Reading continuity

New: [`src/lib/patterns/longformPosition.ts`](../../src/lib/patterns/longformPosition.ts) — one small record per pattern.

- Stores **topic id, a 0–1 offset inside that topic, the selected tone, the selected context**, and a timestamp. Never manuscript text, journal answers, or anything personal.
- Owner-scoped key namespace (via `ownerScopedStorage`), so an anonymous reader's place stays in the anonymous namespace and a shared device cannot hand one person's place to another. Limit 120 patterns, oldest pruned first.
- Saved debounced (400 ms of quiet) and on unmount; hostile or out-of-range records are refused on read.
- Restored only when the reader did **not** arrive through an explicit topic link, and only when the remembered topic still exists in the manuscript being read.
- Journal ownership and account isolation were not touched.

## 5. A switch during a jump no longer strands the reader

Found while running the suite repeatedly: clicking a tone or context tab **while a topic jump was still animating** left the viewport where the previous copy ended. The jump was targeting an offset measured from the old panel height, and it resumed after the switch. The panel-anchoring effect now cancels that animation at the current offset before measuring, and places the panel under the sticky bar in one step when it is not already in view (above the bar, or starting below the fold). A reader already inside a long profile is left where they are.

Evidence: four repeated runs of the tone/context test failed 4/4 before the change and pass 4/4 after it; the full suite then passes.

## 6. Satire notice follows the manuscript

Book and Continuous are two settings of one manuscript, and the Handbook Library and the pattern's Satire tab are two doors to one reader — but acknowledgment used to be component state, so switching view or door repeated a notice that had already been accepted.

- [`src/satire/satireAcknowledgement.ts`](../../src/satire/satireAcknowledgement.ts) keeps a set of acknowledged manuscript ids; [`useSatireAcknowledgement`](../../src/hooks/useSatireAcknowledgement.ts) exposes it through `useSyncExternalStore`.
- Scope is unchanged apart from being shared: **per manuscript, for this page load**. Nothing is persisted, so a reload or a direct link still asks. Acknowledging one handbook does not acknowledge another.
- Recovery manuscripts never consult it: no satire label, no satire gate.
- The mode-switch pre-acknowledgement (`initialSectionId`) now goes through the same store instead of a local boolean.

## 7. Video-only chapters

[`tests/handbook-video-only.tsx`](../../tests/handbook-video-only.tsx) exercises the real renderer with an isolated fixture: a chapter with a verified clip and no prose renders the clip, reports missing text accurately, is reachable by chapter navigation in both Book and Continuous, and keeps playback failure distinct from absent media. Fixture content stays out of the pattern registries.

## 8. Verification

Run against the rebuilt production output (`npx vite build`, served by `NODE_ENV=production npm run dev`).

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | clean |
| `npm run build` (with prebuild copy/sync gates) | exit 0 |
| `npx tsx tests/pattern-longform-integration.ts` | **1264 passed, 0 failed** (27 manuscripts) |
| `npx playwright test -c playwright.longform.config.ts` | **41 passed** (all 27 manuscripts through Browse all → card; tones; contexts; topic jump; longest topic; journal save; phone 390 × 844; short phone 375 × 667; desktop column; reading focus; deep links; unknown link; switch reflow; continuity restore) |
| `npx tsx tests/longform-reading-state.ts` | owner scope, per-pattern records, hostile input, bounds, refusal |
| `npx tsx tests/handbook-chapter-videos.ts` | 53 clips verified |
| `npx tsx tests/handbook-video-only.tsx` | video-only chapters + shared satire acknowledgment |
| `npx tsx tests/handbook-import-readiness.ts` | all handbook import-readiness checks passed |
| `npx playwright test -c playwright.handbook-reader.config.ts` | **8 passed** (library + pattern entry, Book/Continuous switch and chapter retention, Back destinations, phone layout, a verified clip playing in both views, a missing clip named honestly) |
| Mutation check on the topic-indicator fix | reverting the comparison fails both new assertions |

## 9. Limitations

- Only Chromium/Chrome is installed in this environment; Firefox, WebKit and real Mobile Safari were **not** exercised. A 390 px Chrome viewport is not evidence about Mobile Safari's dynamic toolbar.
- No two-account journal isolation evidence was manufactured (no accounts were created and no other user's data touched). Owner scoping is covered by the storage-level tests.
- Reading continuity is per browser profile and per device by design; there is no sync.
- Desktop shell chrome on other surfaces is unchanged.

## 10. Visual record and preview

Second-batch screenshots: [`longform-shots-batch2/`](./longform-shots-batch2/) — see the batch report. Earlier surface shots: [`longform-shots/`](./longform-shots/) with [gallery](./longform-shots/index.html).

Local preview (builder's browser only, not a public URL): `http://127.0.0.1:3096/` — production build of this commit.
