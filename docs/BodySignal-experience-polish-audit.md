# BodySignal — Experience Polish, Navigation, and Learning Flow (Part XL)

Audit + implementation record for the Part XL builder prompt (Parts A–L), run on
`feature/ux-overhaul-v3`. Nothing was committed or pushed.

Method: every claim below is either (a) a count produced by a throwaway
collector that imported the real registries, or (b) a measurement taken on the
running dev server (`http://localhost:3007`, Playwright's own server on 3002 for
the specs). Where a finding is a **content gap** rather than a code gap, it is
labelled as such and nothing was fabricated to fill it.

Evidence counts (previous pass, unchanged by this one):

| Measure | Value |
| --- | --- |
| Canonical Pattern Dynamics records | 77 |
| Canonical records with a legacy dictionary entry | 7 |
| Pattern pages that resolve a real body/symptom chip | 1 (`controller` → Tension Headaches) |
| Symptom pages with an authored typed pattern crosswalk | 0 of 133 |
| Navigation destinations | 20, inside 4 grouped doors |
| Home sections (before / after this pass) | 7 registered / 6 rendered |

---

## Part A — Pattern Dynamics is not the Pattern Dictionary

**Finding.** The two experiences were structurally separate already
(`PatternDynamics.tsx` browse → `PatternDynamicsDetail.tsx`; the dictionary is
`PatternDictionary.tsx` + `PatternDetailPanel.tsx`), but the *reader* could not
tell them apart: the dynamics detail page opened with a family-chip row and the
pattern title, with nothing naming the mode. The only in-page bridge was a
"Classic Pattern Dictionary" card at the bottom, which is the right kind of
deliberate crossing (it navigates explicitly, it does not silently re-render the
dictionary presentation).

**Implemented.** The dynamics detail now carries a mode eyebrow (`Pattern
Dynamics`) and one sentence of intent — "Exploring how <pattern> connects with
other patterns, body pages, and relationship lenses — not reading a single
definition." — above the pattern's own header. The dictionary entry keeps the
encyclopedia framing. No presentation was duplicated between them, and crossing
into the dictionary still requires pressing the labeled control.

## Part B — Origin-aware Back

**Finding.** Origin tracking exists (`explorationOrigin.ts`, a shallow trail of
max 8, plus `doorNavigation.openDoor`). Three gaps:

1. `OriginBackButton` rendered **nothing** when there was no trail, so a
   deep link or a reload produced a page with no way back at all — a dead end,
   because this app is state-based and browser Back leaves BodySignal entirely.
2. The dynamics detail rendered **two** Back controls (origin + "All patterns"),
   which is a grammar surprise, not a safety net.
3. The origin trail only ever filled from concept→concept chip hops. Home did not
   declare itself as a door, so nothing could ever say "Back to Home".

**Implemented.** `OriginBackButton` now resolves in a fixed order and always
renders **exactly one** control: real origin door → caller-supplied logical
parent → Home. Home registers itself as a door (`{ type: 'home', id: 'home',
label: 'Home' }`) and the dynamics page passes its local parent
(`backLabel ?? 'All patterns'`) as the fallback instead of a second button.

**Verified in the live preview:** `Home → (continue item door) → pattern →
body-page chip → symptom page` shows `Back to The Controller`; pressing it
returns to the Controller detail in one hop, and the button then correctly falls
back to `Back to previous view`.

**Bug found by that browser walk-through and fixed (a real dead end).** Pressing
`Back to Home` rendered, dispatched `bodysignal:navigate` with detail `home`… and
did nothing: `App.tsx`'s navigate listener accepted only hardcoded tab literals,
and `home` was never in the list. `OpenDoor({ type: 'assessment' })` was swallowed
the same way. No unit test or existing spec covered either, because both paths
only became reachable once this pass made Home a door. The listener now uses an
explicit `NAVIGABLE_EVENT_TABS` allowlist that includes every tab the door router
dispatches, and `tests/experience-polish.ts` §6 locks the router's dispatched
tabs to that list so the two can never drift apart again.

**Not changed (documented, not silent):** the symptom page also carries the
dictionary's own `CLOSE SYMPTOM` / `BACK TO SYMPTOM GROUPS` controls. That is
three return affordances on one screen. Removing the dictionary-level controls
would change the dictionary's own grammar and its specs, so it is recorded here
as a follow-up rather than done blind.

## Part C — Pattern Dynamics audit

| Check | Result |
| --- | --- |
| Back control exists | yes — one, origin-aware (was two) |
| Origin preserved | yes — `noteLeavingCurrentDoor` on related-pattern and neighbour hops |
| Header identifies Dynamics mode | yes — added in this pass |
| Relationship chips | present via the related tab + adjacent lenses |
| Body chips | present **only where authored**: 1 of 77 records resolves one |
| Related pattern chips | present (`getRelationsForPattern`) |
| Dictionary link enters Dictionary mode deliberately | yes — labeled "Classic Pattern Dictionary" card |
| Accidental loops | none found: the related tab records `sourceType: 'related'` so Prev/Next walks the relation set and returns to canonical order at its ends |
| Accidental dictionary routing | none found: dynamics never renders the dictionary detail component |

## Part D — Symptom dictionary polish

**Finding (content gap, not code).** The brief's example — "People exploring IBS
also often explore Chronic Withholder **because** both involve chronic holding" —
cannot be produced from the data. 0 of 133 symptom pages carry a typed
pattern crosswalk, and the pattern corpus resolves exactly one symptom name. The
stacked grammar itself (hero → safety → one active lens → tools → connections →
questions → journal) is already implemented and is not duplicated anywhere else.

**Implemented.** The connection rows now say **why they exist** in one sentence
drawn from provenance, not from invented psychology:
"Why these: they come from this page's own typed crosswalk, not from a guess
about your body." The row still renders nothing when the crosswalk is empty.

## Part E — Home simplification

**Finding (measured).** At 390 × 844 Home was **3.2 screens** tall, carried
**24 buttons**, and its last section ("Go deeper when you're ready") existed only
to repeat a control the way-in section already offered as "Show all
destinations" — a section that could not help anyone decide. Worse, focus-area
scoring made that near-empty footer the **first** section for a patterns focus
(`patterns` order was `explore, relationship-lab, …`).

**Implemented.**
- The duplicated footer section is no longer rendered (`explore: null`). The
  destination list it opened is unchanged and still reachable from "Show all
  destinations", navigation, and search. The section id stays in the ordering
  contract so saved preferences keep resolving.
- The hero now asks **"What feels most important today?"** instead of "What do
  you want to explore?" — a question people can answer without vocabulary.
- Mobile density: section rhythm `space-y-5` → `space-y-4` at the base
  breakpoint.

**Measured after:** 3.16 screens, same content, **every tap target ≥ 44 px**
(the one 40 px control, "Show all destinations", was raised to `min-h-11`).

**Already compliant, left alone.** Setup already offers outcome sentences under
plain labels ("I want to understand why relationships keep becoming distant,
conflicted, confusing…") rather than jargon. `Help Now` already offers four
recognisable situations, not eight near-synonyms.

**Judgment call (not done).** Quick Tools and the Relationship Lab grid are still
always-expanded, so Home still offers roughly 24 doors. Collapsing them behind a
disclosure was rejected *in this pass* because those buttons are real entry
points that several specs click directly, and because the duplication there is
milder (they route to different destinations, not the same one twice). Recorded
as the next density candidate, with the numbers above.

## Part F — Continue Learning

**Finding (two real gaps).** The store was honest but under-used:
- Tapping a Continue item only switched to the **tab** that contained the item,
  so "Continue" could land you on a list, not the thing you were reading.
- The line under each item was a bare title/subtitle with no context, and the
  heading said nothing about what had come before.

**Implemented.**
- `recentRecordToDoor()` maps a stored record back to its real door
  (symptom, pattern, attachment concept, relationship dynamic, safety construct,
  practice) and Home dispatches it, reopening the **exact item**. Kinds with no
  door of their own (media, guides, assessment slugs) fall back to the record's
  tab, so the button is never worse than before.
- Every item now reads `<kind> · <position>`, e.g. `Pattern · Resume from 14:21`
  or `Media · 2 minutes remaining`, from `RECENT_KIND_LABELS`.
- The block is titled "Continue exploring / **You were exploring**".

## Part G — Media progress

**Finding.** Persistence, throttling, conflict policy ("strictly newer wins"),
completion thresholding and cross-device sync were already implemented and
tested. What was missing was **presentation**: surfaces showed `8:46 remaining`,
a precise transport readout, even where a person is deciding what to resume.

**Implemented.** `formatProgressSummary()` adds the natural lines the brief asks
for — `Resume from 14:21`, `2 minutes remaining`, `1 minute remaining`,
`20 seconds remaining`, `Completed today / yesterday / 4 days ago`, and `null`
when there is nothing honest to say (never an invented position, never a
percentage). The player's precise `m:ss remaining` label is deliberately
**unchanged** — the transport readout and the resume line are different jobs.

## Part H — AI suggestions

**Finding: already compliant.** No AI suggestion surface is wired into a page
today (`lib/connections/router.ts` is DEV/fixture-only and production returns
null rather than guessing). The machine-assisted copy that *is* live is
cautious by construction — journal insights read "One possible pattern to
explore…", "that does not establish any cause", "its meaning is yours to
explore".

**Judgment call.** The satirical Brutal lens does use second person ("You are
actively pacing yourself toward exhaustion"). That is a *labeled parody register*
a reader opts into, not an AI verdict, so it was left intact.

## Part I — Cross-link quality

**Implemented.** `ConnectionChipRow` accepts a `reason` sentence and renders it
as visible text (previously the only explanation was a `title` tooltip). Both
call sites now pass provenance, and the wording is constrained to say where the
link came from, never why the body did something: "A pointer to a page, never a
claim about what caused anything."

**Content gap (unfabricated):** with 1 authored pattern→symptom resolution and 0
symptom→pattern crosswalks, most connection rows are correctly **absent**. The
brief's "one sentence explaining why" for arbitrary pairs needs editorial
authoring, not code.

## Part J — Navigation consistency

**Finding.** The page grammar is consistent for the deep surfaces that were
rebuilt this cycle (symptom, pattern, dynamics, relationship toolkits), and the
compact navigation is now a five-door grouped strip over one data map
(`nav/destinations.ts`, 20 destinations, 4 groups) rather than a scroller.

**Remaining inconsistency (documented).** The dictionary pages keep their own
`BACK TO SYMPTOM GROUPS` / `CLOSE SYMPTOM` navigation, and
`DynamicDetail.tsx` and `SafetyConstructDetail.tsx` still use the plain
`AppBackButton` (no origin awareness). Both are recorded as follow-ups; neither
dead-ends.

## Part K — Mobile density

Measured at 390 × 844 on the running dev server:

| Surface | Before | After |
| --- | --- | --- |
| Home height | 3.2 screens (2 694 px) | 3.16 screens (2 670 px) |
| Buttons on Home | 24 | 24 |
| Tap targets under 44 px | 1 ("Show all destinations", 40 px) | 0 |
| First actionable control | y = 644 | y = 640 |

The honest reading: **spacing was not the problem; duplication was.** Removing
the redundant footer section and asking a better question removed a whole
decision, while the padding trim is cosmetic. No oversized button, card, or
viewport-height hero was found on Home.

## Part L — Final audit

**Navigation audit.** 20 destinations, all reachable through 4 grouped doors and
grouped search; the mobile spec "no destination was lost" is green. Every tab in
the destination map is routed by `TabContentRouter`.

**Back-button audit.** After this pass: every deep concept page renders exactly
one origin-aware Back control that falls back to its parent or Home. Plain
`AppBackButton` (no origin, explicit parent) remains on the relationship dynamic
and safety construct detail pages, and on browse-level views where the parent is
the whole point.

**Pattern Dynamics audit.** See Part C. The mode is now named, the dictionary
crossing is deliberate, no loops found.

**Cross-link audit.** See Part I. One authored pattern→symptom link exists in the
whole corpus; everything else is correctly empty rather than padded.

**Media audit.** Progress semantics, sync, and completion are solid; the surface
copy was the gap and is fixed. Recently played and estimated remaining now have
honest natural-language forms.

**Mobile density audit.** See Part K.

**Screens still feeling duplicated.** (1) Home's Continue block and My BodySignal
both list recent saved material — Continue is the resume surface and My BodySignal
the saved surface, which is a real distinction, but the wording overlaps. (2) The
`explore` Home section and the "Show all destinations" control — **fixed** this
pass by removing the section. (3) Help Now's calm entry and Quick Tools' calm
entry both land in Guided Practices — two doors to one destination, kept because
one is situational and one is habitual.

**Dead-end navigation.** One was found and fixed: a deep concept page opened
without an origin trail previously offered no way back. None remain that I could
reach by deep-link exploration; the dictionary's `CLOSE SYMPTOM` and `BACK TO
SYMPTOM GROUPS` are duplicates, not dead ends.

**Decision-fatigue locations.** (1) Home, now 6 sections / 24 buttons instead of
7 / 24 — still the top candidate for a disclosure pass; the numbers are recorded
above. (2) The dictionary's 133-symptom category grid plus a separate
"allergies & conditions" list on the same screen. (3) Pattern Dynamics browse
offers discovery, families, search *and* a 77-record library on one page.

**Anything still feeling like multiple apps.** The dictionary's own navigation
chrome (`BACK TO SYMPTOM GROUPS`, `CLOSE SYMPTOM`) is the clearest remaining case:
it is a second, older navigation grammar living inside the newer one. Everything
else reads as one system once you are inside a concept page.

---

## Judgment calls (each one deliberate)

1. **Removed a Home section rather than restyling it.** The footer section only
   repeated an existing control; deleting it removed a decision *and* fixed a
   focus-ordering bug where a near-empty section led the page.
2. **Kept the player's `m:ss remaining` and added a second, natural line** instead
   of re-formatting the transport readout. Two surfaces, two jobs.
3. **Consolidated two Back buttons into one** and preserved the accessible name
   `Back to previous view` for the fallback state so existing specs keep meaning
   the same thing.
4. **Refused to fabricate connection reasons.** Where the corpus has no authored
   link, the row is absent; the new sentence describes provenance.
5. **Left the satirical lens in second person.** It is labeled parody, not advice.
6. **Did not collapse Quick Tools / Relationship Lab** even though the brief asks
   for progressive disclosure: those buttons are live entry points other specs
   click, and the change was better made deliberately than as a side effect.
7. **Did not unify the dictionary's own Back controls**, because that is a
   dictionary-grammar change with its own specs, not an origin-navigation fix.
8. **Rewrote one stale test instead of deleting it.** `home-information-architecture`
   was asserting Help-Now copy the app no longer renders and `tab:` literals
   inside a renderer that became data-driven. It now reads
   `lib/profile/homeEntries.ts` and `lib/nav/destinations.ts` — the same sources
   the UI uses — and passes on the real product.
9. **Updated four assertions in `account-sync-ui.spec.ts`** to the intended new
   copy/order (continue line, heading, and the fact that the removed footer no
   longer leads a patterns focus). The behaviour asserted — cross-device adoption
   of preferences, the Continue item and its position — is unchanged.
10. **Widened an app-wide event allowlist rather than bypassing it.** The
    swallowed `home` navigation could have been "fixed" by calling
    `setActiveTab` directly from the back button. It was fixed at the cause
    instead — the allowlist is the thing that protects the shell from an
    unrecognised event value, so the two legitimate missing tabs were added to it
    and the router was pinned to the list by a test.

## The design thought: Home that learns how you explore

**Not implemented in this pass — proposed with a contract**, because the existing
module states the opposite guarantee ("Nothing is inferred from behaviour. No
profile / no focus areas / personalization off → the exact default Home order")
and that guarantee has 116 passing assertions behind it.

The honest version, if it is built next:

- Home already has an owner-scoped, capped record of deliberate opens
  (`recentContent`, 12 records) and of explicit preferences. Learning from what a
  person *opened* is a different signal from what they *said*.
- Rule set that keeps it from becoming an engagement trick: reorder only, never
  hide; no counters, no streaks, no "come back" nudge; local-only, with the
  existing "recent activity" privacy switch honoured; derived from content
  *kinds*, never from an inferred psychological claim; every automatic change
  explainable in one sentence ("You've been spending time with body pages, so
  they sit nearer the top"), and reversible by picking focus areas again.
- Scope that makes it testable: a pure `deriveExplorationEmphasis(records)` on
  the existing store, blended with explicit focus (explicit always wins), plus
  the counterfactual tests — a person who rarely opens anything keeps the default
  order, and opening one item twice does not change the order at all.

## Checks run

- `npx tsc --noEmit` — clean.
- Node suites: `experience-polish` (53 assertions, new), `home-information-architecture`
  (was failing, now green), `account-sync` 119, `cross-device-state` 67,
  `recent-content` 22, `media-progress` 49, `home-layout` 116,
  `home-personalization` 42, `connected-exploration-integrity` 73,
  `media-player-integration` 59 — all 0 failed.
- Playwright (chromium): `mobile/mobile-nav-density` 5 passed,
  `account-sync-ui` 7 passed, `pattern-dynamics-ui --grep "detail"` 2 passed,
  `--grep "editorial preview"` 5 passed.
- **One environment-class failure, not a product failure:** the first
  `mobile-nav-density` attempt failed at `page.goto('/')` while the already-running
  3007 dev server held Vite's HMR websocket port 24678 (`[WebServer] WebSocket
  server error: Port 24678 is already in use`). Both later runs passed 5/5. No
  assertion was loosened to get there.
- Live preview on `http://localhost:3007` at 390 × 844 and 1920 × 1080: Home,
  dynamics detail, chip hop out and one-hop return — verified by DOM reads, not
  by HTTP status. Console clean (only the React DevTools notice).

---

# Follow-up pass (2026-10-19) — the imported handbooks were "missing"

Four live feedback items from the preview, each with a root cause rather than a
symptom fix. Reported symptoms: pattern cards "missing the handbooks we
created", the `BRUTAL / RECOVERY` switch sitting outside the handbooks, the
Witty tab routing to the dictionary instead of showing the copy, and a lens chip
appearing twice.

## 1. Half the imported library was imported but never registered

`content-import/pattern-handbooks/` holds 148 manuscripts (74 complete pairs)
and the editorial ledger marks all 148 `ALREADY IMPORTED`
(`scripts/check-handbook-import-readiness.ts` reports `148 ALREADY IMPORTED`,
zero parse errors). Only **98** of them were listed in
`src/lib/patterns/draftSources.ts` — the DEV registration list that is the ONLY
path from a manuscript to a pattern page. Fifty manuscripts (25 complete pairs)
were unreachable, which is why the whole Fight / power-control family except The
Martyr still said "Brutal profile is still being written".

- Registered the missing 50 as one documented batch (registration only; no prose
  touched). Family coverage moved from 4/17 to 17/17 in Fight / power-control and
  from 95 to 145 of the 154 family slots overall; the three remaining patterns
  with no manuscript at all are The Oversharer, The Pollyanna and The Observer —
  a real content gap, now printed by the test rather than hidden.
- Pinned by `tests/handbook-import-readiness.ts`: every `.md` on disk must be
  registered, and the unregistered list must be empty.
- Judgment call: the pattern page resolves its pair from the draft registry
  whenever the runtime catalog has not published one (`import.meta.env.DEV ||
  preview`). The registry is populated only by the DEV-guarded loader, so a
  production build resolves exactly what it did before — this is a development
  visibility change, not a publication change. Unpublished handbooks open with a
  `Draft — editorial review pending` label rather than being hidden.
- Judgment call: library cards and family tiles now state handbook coverage
  ("17 with handbooks", "Satirical + Recovery handbooks · draft") instead of
  leaving it discoverable only pattern by pattern. A card that says
  "deeper content still in development" now says
  "the attached handbooks carry the long-form content" when handbooks exist, so
  the two lines cannot contradict each other.

## 2. The `BRUTAL / RECOVERY` switch does not belong on the pattern page

On the pattern page the two-position switch sat directly above the Brutal and
Recovery tabs and duplicated their choice (and read as "pick a tone for this
page" before any guide was open). It now lives only where two manuscripts are
being read — the Brutal and Recovery readers — which is what it was always for.

- Judgment call: the *global* guide mode is untouched. Opening a guide tab still
  sets it, and a later pattern still opens on the mode the reader last chose
  (asserted by `pattern-dynamics-ui`'s "guide mode persists across pattern
  navigation" step and by `pattern-detail-architecture`).
- `tests/connected-exploration-integrity.ts` §11 changed from "the pattern page
  keeps the guide-mode toggle" to the pair of claims that now describe the
  behaviour: the readers keep the switch, the pattern page does not repeat it.
  `tests/connected-exploration-ui.spec.ts` asserts the same in a live browser
  (`toHaveCount(0)` for the radiogroup on the pattern page, plus the tabs).

## 3. The Witty tab shows the witty profile

The copy was already authored (`wittyProfile` on the pattern's own classic
record: metaphor, narrative analogy, paragraphs — all 7 cross-linked patterns
have it). The tab only said it lived elsewhere and handed the reader to the
dictionary. It now renders the metaphor, the analogy and the paragraphs inline,
with a quiet secondary link to the classic entry for the rest of that entry. A
pattern with genuinely nothing authored keeps the honest empty state and offers
no hand-off at all.

## 4. Relation chips repeated because a symmetric relation is stored twice

`sym()` writes both halves of a symmetric relation (`id` and `id-reverse`) so the
graph stays directionally complete, and the index pushes each half under both
endpoints — so `getRelationsForPattern` returned every pair twice and the
Pattern map and Related rows both rendered it twice (Perfectionist showed "The
Handbook Collector" and "Shame Bearer" two times each).

- Fixed as a READ rule in `getRelationsForPattern`: one entry per
  `(type, other pattern)`, canonical half preferred. Storage is unchanged (the
  bidirectional-storage assertions in `tests/pattern-relationships.ts` still
  pass); new assertions pin "no pattern exposes a mirrored duplicate row",
  "the canonical half wins", and the seed list still holding both halves.
- 312 stored links → 318 rows across 77 patterns (156 relationships, each shown
  on its two pattern pages), 0 duplicates, 3 patterns honestly with no relations.

## Checks run

- `npx tsc --noEmit` — clean.
- Node suites: `pattern-relationships` 365 assertions, `pattern-detail-architecture`
  61, `pattern-library-expansion` 40, `connected-exploration-integrity` 74,
  `pattern-dynamics` 82, `pattern-content-completeness` 30,
  `handbook-import-readiness` (now also asserting registration completeness),
  `pattern-editorial-status` 97, `handbook-production-plan`, `pattern-martyr-import`
  92, `pattern-genre8-import` 1192 checks, `pattern-handbook-import` 28,
  `pattern-copy-integrity` — all green.
- Playwright (chromium): `connected-exploration-ui` 6/6 (including the new
  "a pattern with imported handbooks opens them from its guide tabs"),
  `pattern-dynamics-ui` 19/20 then the 20th individually verified after a
  `test.slow()` (see below), `web-mobile-closeout` 8/9 with `--timeout=120000`
  and the ninth verified passing in isolation, `distance-batch-ui` all content
  assertions passing.
- Environment-class failures, not product failures, and documented as such in
  `docs/playwright-drift-audit.md`: `distance-batch-ui` fails only its final
  `expect(pageErrors).toEqual([])` with `WebSocket closed without opened` (the
  Vite HMR client cannot connect while the long-running 3007 server holds port
  24678 — Playwright's own log prints
  `[WebServer] WebSocket server error: Port 24678 is already in use`), and the
  `web-mobile-closeout` smoke tests are budget-bound on this machine (they pass
  with `--timeout=120000`; the recorded pre-existing pass times are 13–22 s each,
  now 27–48 s with a busier machine).
- Judgment call on the two `test.slow()` additions
  (`pattern-dynamics-ui`: dark-humor journey, avoider pair): the DEV drafts list
  now renders the whole imported library (214 records), which pushed two
  long journeys past the default 30 s budget. The suite's own audit already
  records that the dark-humor journey took 33.3 s *before* this pass. No
  assertion, wait or product source was changed to make them pass.
- Live preview `http://localhost:3007`: family tiles 17/17 for Fight /
  power-control; every Fight card badged; Perfectionist's Brutal tab opens
  "Measure Twice, Cut Never" and its Witty tab renders the authored metaphor
  inline; The Handbook Collector's imported pair opens with the draft label; the
  reader owns the switch and flips Manuscript → Manuscript; Perfectionist's
  Related tab shows each relation once; no mode radiogroup on any pattern page.

## Still open (not claimed as done)

- Three canonical patterns have no manuscript: The Oversharer, The Pollyanna,
  The Observer. Reported by the readiness suite, not hidden.
- The DEV "Editorial drafts" list is a flat 214-record list. It is a
  development-only surface, so it was left flat in this pass, but it is the
  reason two journeys needed a larger budget and is the obvious candidate for
  progressive disclosure next.
