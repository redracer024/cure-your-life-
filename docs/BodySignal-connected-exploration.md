# BodySignal Connected Exploration

The document of record for the Connected Exploration + Journal Foundation pass:
**questions → journal → AI connections → tools**, with a shared page grammar for
symptom and pattern pages.

The product rule it implements:

> BodySignal should never require the user to understand the whole app. The user
> enters through one door. They see one subject. They read one active lens. The
> app offers small connected doors. Questions help them notice things they would
> not necessarily think to record. Their answers accumulate in one Journal. AI may
> translate messy human language into optional connections. **The app offers. The
> user chooses.**

Sibling documents:

- [`BodySignal-journal-architecture.md`](BodySignal-journal-architecture.md) — the observation model, clusters, AI snapshots.
- [`BodySignal-question-inventory.md`](BodySignal-question-inventory.md) — all 5423 question/prompt rows found in the repo, classified.
- [`BodySignal-connection-graph-audit.md`](BodySignal-connection-graph-audit.md) — typed / untyped / missing / duplicate / misleading connections.

---

## 1. The product model

| Concept | Implementation |
|---|---|
| ONE SUBJECT | The open symptom or pattern. `registerCurrentDoor` publishes it. |
| ONE ACTIVE LENS | `src/lib/ailments/symptomLenses.ts` + `StickyLensSelector` |
| SMALL CONNECTED DOORS | `ConnectionChipRow`, `LensChip`, the origin trail |
| ONE SHARED JOURNAL | `somatic_journal_logs` (see the journal doc) |
| AI AS OPTIONAL ROUTER | `src/lib/connections/router.ts` behind a validation gate |

Entry doors: symptom · pattern · attachment · relationship dynamic · safety
construct · assessment result · journal entry · AI conversation · practice/script.

## 2. Symptom page grammar (Parts XIX–XXIII)

`src/components/ailments/AilmentAccordionItem.tsx` renders the grammar in order:

1. **Hero** — title, tags, clinical reality (`AilmentHeroCard`).
2. **Section navigation** — the `Safety / Lenses / Tools` card row
   (`AilmentTabNav`). A section is only offered when the record can fill it.
3. **Safety** — clinical reality and red flags, opened first. Critical alerts are
   additionally rendered as a red strip *above* the navigation, so a red flag is
   never hidden behind a tab (Part XXI).
4. **Lenses** — one active lens, chosen from the **runtime lens registry**
   (`getSymptomLenses`): Clinical · Witty · Brutal · Influence. A lens exists
   only when the record carries real content for it. `ClinicalToneCard`,
   `WittyToneCard`, `BrutalToneCard` and `AilmentInfluencePanel` render one at a
   time; the comparison panel no longer stacks them. Clinical copy is labelled as
   the medical reading, interpretive lenses are labelled as reflective (Part XXI).
5. **Tools** — the 2-minute reset plus supportive care
   (`AilmentResetPanel`, `AilmentSupportPanel`). Nothing is generated when a
   record carries no tool data.
6. **Connections** — `ConnectionChipRow`, fed by `getSymptomConnectionChips`.
   Empty today (see §5).
7. **Optional questions** — `QuickBodyCheck`, plus the existing Reflection
   Worksheet toggle.

### Sticky lens header (Part XXII)

`StickyLensSelector` is `position: sticky` inside the lens section, so it releases
as soon as the reader scrolls past that section. It is a real `tablist`: arrow /
Home / End keys move between lenses with a roving tabindex, `aria-selected`
carries the state, switching replaces the body in place (lenses never stack), and
on mobile it is one horizontally scrollable chip row respecting the safe-area
inset. To keep sticky working, the accordion's clipping ancestors use
`overflow-x-clip` rather than `overflow-hidden` — `clip` does not create a
scroll container, so the header can still stick to the page's scrollport.

## 3. Pattern page grammar (Parts XXIV–XXIX)

`src/components/patterns/dynamics/PatternDynamicsDetail.tsx` structurally mirrors
the symptom page:

- origin-aware back affordance (`OriginBackButton`) next to the structural back,
- title + families + draft status,
- primary reading surface: the Understand / Witty / Brutal / Recovery tabs with
  the preserved global `GuideModeToggle` (Part XXV — guide mode is not guide
  tone, and the toggle, its storage and its semantics are untouched),
- **questions placed in context** via `ReflectionQuestionSlot`
  (`after-intro` before the reading surface, `field-notes` before tools) instead
  of dumping every prompt at the bottom (Part XXVI),
- compact connections: typed relation chips, "Body & symptom pages", "Adjacent
  lenses", "Related tools",
- optional body check through the reflection prompts themselves.

## 4. Origin-aware navigation (Parts XXX–XXXII)

`src/lib/navigation/explorationOrigin.ts` is a session-scoped, in-memory
**shallow trail** (max 8 entries):

- a page calls `registerCurrentDoor({ type, id, label })` for the subject it is
  showing;
- `noteLeavingCurrentDoor()` (called by `openDoor`) pushes the subject being left;
- `OriginBackButton` renders `← Back to <label>` only when a trail exists and
  returns in **one hop** — no stepping backward through intermediate pages, and
  no visible breadcrumb;
- the browser history API is never used, matching the app's existing
  state-based navigation (`AppBackButton`).

`src/lib/navigation/doorNavigation.ts` maps every door type onto the app's
existing navigation events — a door opens through the same plumbing as unified
search, so there is no second navigation system. Wired: symptom pages, pattern
pages (including pattern → pattern hops), and `bodysignal:origin-back` in
`App.tsx`.

## 5. The connection layer

- **Typed relations only.** A chip is rendered when the record's own authored
  content resolves against a real registry id. There is no inference and no fuzzy
  matching: `resolveSymptomByName` is an exact whole-name match, so 96 of the 97
  authored symptom strings resolve to nothing and render as nothing.
- **Chips, not prose walls.** `ConnectionChipRow` collapses to `null` when it has
  no chips.
- **Empty is normal.** Symptom→pattern chips are empty because the ailment corpus
  carries no typed crosswalk (a documented content gap, not a code gap);
  relationship-dynamic and safety-construct chips are empty because those
  published registries are intentionally empty pending human review.
- **Never causal.** Chip copy offers ("Explore alongside this", "Body & symptom
  pages") and never asserts.

## 6. Questions (Parts VI–VIII, XXVI, XLVIII–XLIX)

- `ReflectionQuestionDefinition` (`src/lib/questions/types.ts`) is the one
  vocabulary: `responseType` **is** `JournalResponseType`, status reuses the
  editorial lifecycle, and `provenance` carries source file + sha256 + section.
- `save-on-answer` saves the moment the reader answers; `offer-save` asks first;
  `do-not-save` is a plain surface. `JournalSaveIndicator` shows a polite
  "Saved to Journal" with undo where undo is safe. All questions are optional and
  skippable — no giant forms, no forced workflow.
- `QuickBodyCheck` records "I noticed X" as an observation in the same
  observation cluster, so one moment stays one journal card.
- **Draft wording never ships.** The production accessor exposes only
  approved/published questions; source/draft wording lives in
  `content-import/reflection-questions/editorial-review-manifest.json`
  (2030 writer-decision entries, each with source text, file, sha256, content id,
  section, proposed runtime surface, duplicate candidates and status).

## 7. What is implemented vs. what is missing

Implemented and verified: the symptom page grammar, one-active-lens + sticky
selector, the pattern page's question placement and origin back, the origin
trail, the journal observation model (clusters, body signals, AI snapshots,
dismissals), Field Notes on the shared store, the question registry + leak gate,
the connection validation gate, and the writer handoff manifest.

Missing on purpose (content, not code): typed symptom↔pattern links, canonical
pattern→symptom ids, attachment link fields, and publication of the relationship
dynamic / safety construct registries. Each is recorded in the connection graph
audit with the surface that must be authored. Nothing was invented to fill them.

## 8. Guardrails

No streaks, points, badges, progress rings, XP, completion pressure, "you should
read next", or "recommended". No mascot animation, social features, new
assessment scoring, new pattern canonicals, new symptom meanings, AI diagnosis,
new payment flow, or constellation visualisation. The app offers; the user
chooses.
