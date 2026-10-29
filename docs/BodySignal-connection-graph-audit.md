# BodySignal Connection Graph Audit

Connected Exploration Part L. Scope: inventory the connections that already
exist across ailments, patterns, attachment, relationship dynamics, safety,
tools, practices, scripts and assessments — and say plainly which are typed,
which are untyped prose, which are missing, which are duplicated, and which
could read as a causal claim.

**Method.** Every number below was read out of the runtime registries by
`tmp-connection-audit-probe.ts` (`npx tsx tmp-connection-audit-probe.ts`). No
count is estimated by hand, and **nothing missing was authored to fill a
category** — Part L forbids inventing psychology, and Part XXVIII forbids
automatic symptom↔pattern causal mapping.

Runtime scale at the time of this audit: **77 canonical patterns** (11
published), **133 ailments**, **24 safe scripts**, **22 attachment sections**,
**2 attachment constructs**.

---

## 1. Typed connections that exist today

| Relation | Shape | Volume | Resolves? |
|---|---|---|---|
| pattern → pattern | person relationship graph (`relation.type` + `relatedPatternIds`) | **624 links**, 74 of 77 patterns have ≥1 | yes — **0** unresolved targets |
| pattern → pattern (declared) | `relatedPatternIds` | 146 links across 36 patterns | yes |
| pattern → practice | `relatedPracticeIds` | 174 links across 43 patterns | yes |
| pattern → tool | `relatedToolIds` | 105 links across 39 patterns | yes |
| pattern → body/symptom | authored `stressAndBody` / `commonLinkedSymptoms` on the 7 patterns with a legacy entry | 97 authored strings → **1** exact symptom resolution (`controller` → `Tension headaches`) | yes, but only 1 |
| pattern → relationship dynamic | `getAdjacentLenses` (published-only) | **0** | registry is empty by design |
| pattern → safety construct | `getAdjacentLenses` (published-only) | **0** | registry is empty by design |
| symptom → pattern | — | **0** | **no typed source exists** |
| symptom → tool / practice | `structuredContent.reset` + `structuredContent.naturalSupport` (101 of 133 records) | rendered as sections, not chips | yes |
| script → tool | Safe Scripts → Message Lab | 24 scripts | yes |
| assessment result → pattern | assessment result chips | present (result surfaces) | yes |
| attachment → pattern | none | **0** | **missing** |

The **relation graph is the load-bearing typed layer**: it is symmetric/
directional-aware, validates its own target ids, and is already rendered as
grouped chips on the Pattern Dynamics detail page.

## 2. Existing but untyped (prose only — not a chip source)

These are authored fields that *read* like connections but cannot be rendered as
chips without guessing, because they are prose, not ids:

- `structuredContent.hero.primaryPattern` on ailment records — a paragraph about
  what the symptom can be, not a pattern id.
- `commonLinkedSymptoms` / `stressAndBody` on legacy pattern entries — mixed
  behaviour and symptom prose ("Insomnia or difficulty quieting the mind",
  "Jaw clenching or teeth grinding"). Only a whole-string, case-insensitive
  exact name match against an ailment name is treated as a connection; 96 of 97
  authored strings resolve to nothing and are therefore **not** rendered.
- `linkedSymptoms?: string` and `bodyThemes?: string` on legacy pattern entries —
  free prose displayed inside the pattern page, never a link.
- `clinicalOverlapIds` — declared on the canonical pattern type, **0 populated**;
  the pattern page shows generic clinical-overlap copy instead. Untyped in
  practice.
- `symbolicBodyMap` / `stressAndBody` area strings — symbolic, not registry ids.

## 3. Missing connections (content gaps for editorial review, not code gaps)

| Missing relation | Why it is missing | Where it must be fixed |
|---|---|---|
| symptom → pattern | The ailment corpus carries no typed pattern crosswalk at all. `getSymptomConnectionChips` therefore renders nothing. | Content authoring: an explicit `relatedPatternIds` on ailment records, human-reviewed. Never infer from prose. |
| pattern → body page | Canonical patterns carry no symptom ids; only 7 have a legacy entry, and only 1 authored string matches a page name exactly. | Content authoring on the canonical records (port + review the legacy symptom lists). |
| attachment → pattern / dynamic / script / body | Attachment sections expose only `id`, `label`, `blurb`, `group`, `kind`. There is no link field at all. | Content authoring: typed link arrays on attachment sections/modules. |
| attachment → body | Same, and Part XLIV forbids inferring body causation from attachment style. | Must be authored explicitly, if at all. |
| relationship dynamic → person pattern | Records exist but the **published registry is empty** (all imported dynamics are `needs-review`, `published:false`). | Publication: human editorial review, then the record moves into the published registry and `getAdjacentLenses` starts returning chips with no code change. |
| safety construct → person pattern | Same: published registry empty. | Publication after human safety review (Part XLVI). |
| practice → pattern / symptom | Practices link *from* patterns only; the reverse index does not exist. | Optional authoring. |

## 4. Duplicate / overlapping connection surfaces

- **Two pattern pages** carry relation chips: `PatternDetailPanel` (legacy
  `patterns` tab, prose body/symptom blocks) and `PatternDynamicsDetail`
  (`patternDynamics` tab, typed `LensChip` rows). Only the latter is typed.
  The legacy page's body/symptom prose is the untyped twin of the typed row.
- `getRelatedPatterns` (catalog) and `getRelationsForPattern` (relation graph)
  both answer "what is near this pattern"; the relation graph is the typed
  source of truth and the catalog helper is a subset view.
- `relatedToolIds` and the pattern page's tool chips are one relation rendered
  in one place — no duplication.
- Field Notes and the Journal were two stores describing the same act; Part
  XXXVIII has now collapsed Field Notes into the shared journal observation
  store (see `BodySignal-journal-architecture.md`), removing that duplicate.

## 5. Connections that could read as a causal claim

- **`commonLinkedSymptoms`** ("commonly linked symptoms") is the sentence a
  reader is most likely to read as aetiology. Rendered as a chip row labelled
  **"Body & symptom pages"** with the note *"A body/symptom page, not a claim
  about what caused anything."* The wording is never "this pattern causes X".
- **`structuredContent.hero.primaryPattern`** on ailments (e.g. chest tightness
  as "cardiac, respiratory, reflux-related, musculoskeletal, anxiety-related, or
  serious") lists possibilities — medically correct as authored, and it stays
  inside the clinical/safety sections, never beside an interpretive lens.
- **Lens adjacency** ("often overlaps with", "may shift toward under stress") is
  a *person* comparison, not a symptom claim; `lensChips.ts` maps each relation
  type to a chip kind so the reader sees the difference.
- The AI connection router can never produce a causal sentence: candidates whose
  copy contains `caused by`, `proves`, `you are a …`, `diagnosis`, etc. are
  discarded before rendering (`PROHIBITED_CONNECTION_PHRASES`), and a label-only
  body observation has no field that can express cause at all.

## 6. What the UI renders from each layer

| Page | Chip row | Source | Renders today |
|---|---|---|---|
| Symptom | "Explore alongside this" | `getSymptomConnectionChips` | nothing (no typed source) |
| Symptom | Tools section | `structuredContent.reset` / `.naturalSupport` | 101 of 133 records |
| Pattern (Dynamics) | "Body & symptom pages" | legacy entry → exact symptom match | 1 chip (`controller` → Tension headaches) |
| Pattern (Dynamics) | "Adjacent lenses" | published dynamic + safety registries | nothing (registries empty) |
| Pattern (Dynamics) | grouped relation chips | relation graph | 74 patterns |
| Pattern (Dynamics) | "Related tools" | `relatedToolIds` | 39 patterns |

Every row collapses to nothing when its source is empty. That is the intended
behaviour: an absent row is honest, an invented row is not.
