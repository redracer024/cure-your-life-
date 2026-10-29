# BodySignal Genre 10 — Relationship Dynamics: Content-Model Ruling & Architecture

This document is the architectural and editorial **source of truth** for Genre 10
(`relationship-dynamics`, "Relationship Dynamics"). It resolves the content-model
question left open by the Genre 9 closeout: Genre 10 members are **interaction
loops**, not person patterns, and they will not be imported through the
person-pattern pipeline. Nothing in this document writes reader-facing content;
the next editorial task uses these rulings to produce source packages.

Part mapping to the handoff's §43 outline: I Executive ruling · II Definition ·
III Difference from person patterns / attachment / safety (+ IV model rules) ·
IV–V Data/content model (+ lifecycle) · V.6/VI UI & content architecture ·
VII Safety architecture · VIII Dynamic-by-dynamic rulings · IX Source/provenance ·
X Editorial rules · XI Production board & plan encoding · IX/XIV Package
templates · XV Implementation plan · XVI Test plan · XII Final roster ·
XIII Next editorial writing order.

Verified against the repository on 2026-10-14:
`content-import/pattern-library/handbook-production-plan.ts` (Genre 10, order 10,
5 refs, all `kind: 'relationship-dynamic'`, none carrying a canonical id),
`docs/handbook-production-status.md` (5 rows, all `not-started · Await source`),
`docs/BodySignal-master-roadmap.md` (Genre 10 handoff section), the raw inventory
(rows 104–107; Trauma-Bonder rows 38/85/110), the Pattern Dynamics taxonomy
(`src/lib/patterns/taxonomy.ts`), the relationship graph
(`src/lib/patterns/relationshipGraph.ts`), the canonical catalog
(`src/lib/patterns/canonicalPattern.ts`), the Relationship Lab surfaces, and the
approved source location (`~/Downloads` package probe + web provenance research,
cited inline).

---

## PART I — Executive ruling

1. **A Relationship Dynamic is a new content class** with its own entity
   (`RelationshipDynamicDefinition`), its own registry
   (`src/lib/relationshipDynamics/`), its own package format, and its own
   reader modules. It is **not** a `PatternDefinition`, is never a person-pattern
   canonical, and never reuses the Satirical+Recovery pair requirement.
2. **Final roster ruling** (details in Part XII):
   - **Demand-Withdraw** — KEEP as relationship dynamic (interaction-loop).
   - **Pursuer-Distancer** — KEEP as relationship dynamic (interaction-loop),
     distinct from Demand-Withdraw but cross-pinned as commonly-confused.
   - **Persecutor/Victim/Rescuer Triangle** — KEEP with mandatory dual-label
     role naming and an actual-victimization guardrail (role-loop).
   - **Enabler/Martyr Combo** — RETIRE to **crossover-only**: it is not a
     dyadic interaction loop; the two existing person-pattern canonicals
     (`the-enabler`, `martyr`) carry the education. No dynamic record, no book.
   - **Trauma Bond** — MOVE TO **safety-class** (`contentClass:
     'safety-construct'`): education/safety only, no satire, no roles, no
     accountability framing toward the harmed person. The "Trauma-Bonder"
     person title stays parked behind the Genre 11 human taxonomy ruling.
3. **Genre 10 active registry count = 4** (3 loop-dynamics + 1 safety-construct)
   plus 1 retired crossover row retained in the plan for traceability. The
   denominator stays honest: the plan genre keeps all 5 rows; none is deleted
   to make the roster look clean.
4. **Content architecture = refined Option D**: a flexible per-dynamic module
   set with a **mandatory safety core** (Part V). Satire is an optional module
   allowed only where its target is a cultural myth or the loop itself — never a
   person, and never for safety-class content.
5. **Safety override** (Part VII): interaction-loop framing never redistributes
   responsibility for abuse, coercion, violence, stalking, threats, or control
   onto the person harmed. Loop analysis is secondary whenever coercive conduct
   is present.
6. **No id collisions**: `relationship-dynamics` is simultaneously the Genre 10
   genre id and an existing *person-pattern family id* (used by canonicals like
   `martyr` and `the-avoidant-anxious-pendulum`). The family stays a
   person-pattern browse lens; the new registry is a separate namespace, and a
   test will pin that no dynamic id ever equals a canonical pattern id.

---

## PART II — Definition of a Relationship Dynamic

Refined definition (the handoff wording interrogated and tightened):

> A BodySignal **Relationship Dynamic** is a recurring interaction system with
> two or more named **positions**, where each position's moves change the
> conditions the other positions respond to, the sequence re-enters itself
> across episodes, and **the loop — not any participant — is the teaching
> subject**.

Necessary conditions (all five must hold):

- **(a) Positions, not people.** The unit is a role/position inside a loop
  ("the pressing position", "the one-down position"), never a kind of person.
- **(b) Recurrence.** A pattern that repeats across episodes. A single conflict
  event is not a dynamic.
- **(c) Mutual conditioning.** Each position's behavior alters the options,
  incentives, or interpretations available to the others. Two parallel habits
  that never touch are not a dynamic.
- **(d) Loop-level teachability.** Understanding the *sequence* teaches
  something the individual moves alone do not (why it re-enters, where it can
  be interrupted).
- **(e) Asymmetry is allowed and expected.** Multi-participant does not mean
  symmetric (Part IV rule 4).

Explicit exclusions — none of these is a Relationship Dynamic:

- **A. Person-pattern canonical** — what one person repeatedly does (Genres 1–9).
- **B. Attachment style** — dimensional individual tendencies
  (Attachment Dynamics; `docs/attachment-dynamics-architecture.md`). A dynamic
  may *interact* with attachment dimensions but never reduces to them.
- **C. One person's coping strategy** — see A.
- **D. Clinical/diagnostic construct** — kept in its own epistemic lane; no
  dynamic is a diagnosis and none maps to one.
- **E. Abuse label** — coercion, violence, coercive control are **conduct
  facts**, not "a dynamic both people are in" (Part VII).
- **F. Relationship outcome** — incompatibility, breakup, or dissatisfaction
  without a self-reinforcing loop is not a dynamic.
- **G. Single conflict event** — one argument, one betrayal, one incident.

Also excluded: **a healthy or ordinary mismatch** (e.g., different desired
contact frequency) unless a self-reinforcing escalating loop exists. A mismatch
that both people can name and negotiate is not pathology and not a dynamic.

---

## PART III — The conceptual hierarchy

| Layer | Question | Example | Never means |
| --- | --- | --- | --- |
| **Person pattern** | What does one person repeatedly do? | Stonewaller, People-Pleaser, Persecutor (canonical) | that the pattern explains the other person's conduct |
| **Relationship dynamic** | What repeatedly happens *between* positions? | Demand-Withdraw, Drama Triangle | that participants are equally responsible |
| **Attachment dynamic** | How are closeness, reassurance, distance, vulnerability, trust organized when a bond feels uncertain? | anxiety/avoidance dimensions, Pairings synthesis | that dimensions predict a couple's outcome |
| **Clinical / psychological reality** | What is diagnostically or clinically established? | DSM/ICD constructs, peer-reviewed measures | that a BodySignal label is one of them |
| **Safety / abuse reality** | What harmful conduct is occurring? | coercive control, violence, stalking, threats, sexual coercion, financial control, forced isolation, intimidation, retaliation, child endangerment | that it is "one side of a dynamic" |

**Rule of precedence:** safety reality > dynamic framing. When harmful conduct
is present, the loop description is explicitly secondary and never shifts
responsibility for that conduct onto the person harmed. A dynamic description
may *coexist* with abuse reality ("a demand-withdraw loop can exist in a
relationship where one partner is also being coerced") but never *subsumes* it.

---

## PART IV — Model rules (mandatory)

1. **Positions, never identities.** No copy may say "You are the Pursuer" or
   "You are the Victim." Positions are occupiable by either person, switchable
   mid-conflict, relationship-specific, and sometimes not cleanly occupied at
   all. Every dynamic carries a position-switching note.
2. **Loop-first teaching.** The detail page teaches the sequence; participant
   moves are described as position functions, not personality traits.
3. **No symmetry by default.** Multi-participant ≠ equal responsibility, equal
   power, equal harm, equal choice, equal awareness, equal capacity to
   disengage, or equal consequences. "It takes two" is never encoded as an
   epistemic rule. One position may hold structural power; one may use
   coercion; one may be far more harmful; one role may be entirely reasonable
   in context.
4. **Safety override** (Part VII) is data-model + UI law, not editorial vibe.
5. **Source fidelity over invention.** Named-model content (Karpman, Dutton &
   Painter, Christensen & Heavey) is attributed precisely; BodySignal
   interpretation is labeled as such; nothing is presented as doctrine the
   source did not teach.
6. **Assessment ban.** No scoring, no percentages, no auto-assignment, no
   "your partner is X" (Part X).
7. **Registry separation.** Dynamic ids never enter
   `PATTERN_DYNAMICS_CATALOG`, `EXPANDED_DRAFT_IDS`, or the person-pattern
   search index; the existing `relationshipGraph` is untouched (Part VI §26).

---

## PART V — Data / content model

### V.1 The entity (smallest coherent model, audited against existing conventions)

`RelationshipDynamicDefinition` in a new `src/lib/relationshipDynamics/` module,
mirroring `PatternDefinition` conventions (kebab ids, aliases, status enum,
provenance, version, published flag, sourceNote) but with loop-native fields.
Field list proposed (Part VII §7 of the handoff — audited, not adopted blindly):

```ts
export const DYNAMIC_CONTENT_CLASSES = ['interaction-loop', 'role-loop', 'safety-construct'] as const;

export const DYNAMIC_PROVENANCE_LEVELS = [
  'established-psychology',   // peer-reviewed construct lineage
  'named-model',              // a specific authored model (e.g. Karpman 1968)
  'tradition-or-school',      // therapy/practitioner formulation, not an empirical construct
  'bodysignal-framework',     // BodySignal-created teaching structure
] as const;

export interface DynamicPosition {
  id: string;                  // e.g. 'pressing', 'withdrawing'
  label: string;               // display label (dual-label rules apply, Part VIII)
  sourceName?: string;         // the named-model's own role name, if any
  description: string;         // the position's function inside the loop
  switchingNote: string;       // how/when people enter, leave, or hold this position
}

export interface RelationshipDynamicDefinition {
  id: string;                  // separate namespace; disjoint from pattern ids
  slug: string;
  title: string;
  aliases: string[];           // e.g. 'The Demand-Withdraw Pattern' (raw #106)
  status: PatternContentStatus;            // reuse: draft | needs-review | approved | published | archived
  editorialReviewRequired?: boolean;
  contentClass: DYNAMIC_CONTENT_CLASSES;
  summary: string;             // one paragraph
  teachingCenter: string;      // the single sentence the whole module hangs on
  provenance: DynamicProvenanceLevel;
  provenanceNote: string;      // what is source-attributable vs BodySignal interpretation
  positions: DynamicPosition[];            // >=2 for loops; FORBIDDEN (empty) for safety-construct
  loopSteps?: string[];        // ordered recurring sequence; required for loops
  entryPoints?: string[];      // how the loop commonly starts (plural on purpose)
  reinforcingMoves?: string[]; // what re-enters / tightens the loop
  deEscalatingMoves?: string[];// what changes the loop without blaming either position
  notAutomatically?: string[]; // "what does NOT automatically count"
  contextNotes?: string[];     // cultural/context limits; incl. the coercion check
  safetyNotes?: string[];      // mandatory for safety-construct; allowed elsewhere
  relatedPersonPatternIds: string[];      // links into canonical patterns
  relatedAttachmentConcepts?: string[];   // prose-level attachment links, not scores
  relatedDynamicIds: string[];
  reflectionPrompts?: string[];           // unscored, role-flexible
  repairPrinciples?: string[];
  relatedPracticeIds: string[];           // real published Guided Practice ids only
  relatedToolIds: string[];
  modules: DynamicModuleRef[];            // reader-facing modules (V.3)
  sourceMaterialStatus?: SourceMaterialStatus;  // reuse existing enum
  sourceNote?: string;
  version: string;
  published: boolean;
}
```

Fields deliberately **not** adopted from the handoff list: `loopSequence`
merged into `loopSteps`; `roleDefinitions` merged into `DynamicPosition`;
`safetyNotes` kept mandatory-by-class rather than a boolean flag; `published`
and `status` reuse the existing enums so the editorial lifecycle vocabulary
stays shared with Genres 1–9.

### V.2 Validation rules (per contentClass)

- `interaction-loop` / `role-loop`: `positions.length >= 2` (Triangle = 3);
  `loopSteps` non-empty; `teachingCenter`, `provenanceNote`, `contextNotes`
  non-empty; at least the required modules (V.3) present.
- `safety-construct`: `positions` and `loopSteps` must be **empty** (a bond in
  a power-imbalanced abusive relationship is not modeled as co-equal roles);
  `safetyNotes` non-empty; **satire module forbidden**; no `repairPrinciples`
  that imply the harmed person has a "part" in the abuse.
- Every dynamic (all classes): a `coercionCheck` entry inside `contextNotes`
  (Part VII) and id-disjointness from the person-pattern catalog.

### V.3 Reader-facing modules (flexible, class-gated)

Module kinds: `understand`, `loop-map`, `positions`, `reality-check`,
`repair`, `safety`, `satirical-dynamic`, `conversation-examples`, `practice`.

| Module | Loop-dynamic | Safety-construct |
| --- | --- | --- |
| `understand` (teaching center) | **required** | **required** |
| `loop-map` (+ `positions`) | **required** | forbidden |
| `reality-check` (notAutomatically + context limits) | **required** | required (reframed: what does NOT establish abuse; what does) |
| `repair` (principles + de-escalation) | **required** | replaced by `safety` (options/support, not mutual repair) |
| `safety` (coercion check + victimization guardrail) | **required** | **required** (opens the detail page) |
| `satirical-dynamic` | optional, target-audited | **forbidden** |
| `conversation-examples`, `practice` | optional | optional, safety-reviewed |

### V.4 Lifecycle (Part XI §28 answered here)

Per-module `contentStatus` (draft → needs-review → approved → published) plus a
per-dynamic derived editorial stage: `model-required` → `source-ready` →
`draft-content` → `needs-review` → `approved` → `published` (plus
`cross-over-only` and `safety-class` terminal planning markers). **Publication
requirement = all required modules approved** — the Satirical/Recovery pair
completeness rule does **not** apply, because the pair models person books.

---

## PART VI — UI / content architecture

- **Entry point:** Relationship Lab (`relationshipLab` tab) gains "Explore
  Relationship Dynamics" → Browse → Detail. Dynamics do **not** live in the
  Pattern Dictionary or the Pattern Dynamics family browse; the family
  `relationship-dynamics` remains a person-pattern lens and never renders a
  dynamic as a family member.
- **Browse:** cards with a hard badge — **"Relationship Dynamic — what happens
  between people, not a label for a person."** Safety-class entries carry an
  additional "Safety" badge and sort after loop dynamics.
- **Detail tabs (smallest useful set):** Understand · The Loop · Positions ·
  What Keeps It Going · Repair (or Support, for safety-class) · Safety ·
  Related. Safety-class pages open **on** the Safety tab.
- **Position interactivity (content requirements only; not built now):** each
  position needs "When this position is yours", "When the other position is
  yours", and a switching note; loop steps must be written so any person can
  occupy any position; a "what changes the loop" section lists de-escalating
  moves. No assignment widget, no picker that says "which one are you".
- **Person context integration (specified, not built):** a dynamic page may
  deep-link to Message Lab, Safe Scripts, Pause/No Contact, Event Reflection,
  and Guided Practices. **Unsafe and prohibited:** auto-deriving dynamics from
  saved messages or timeline events, verdict-style "your relationship is
  Demand-Withdraw", or feeding dynamic observations into attachment scores.
- **Graph/reference model (§26 ruling):** **Option D — explicit typed
  references inside the dynamic records.** The person-pattern
  `relationshipGraph` is NOT extended with new node types now; no graph edges
  are added to any person record by this model. Person→dynamic education links
  live only in `relatedPersonPatternIds` (one direction, zero regression risk).
  A typed heterogeneous graph remains a possible future, explicitly not now.

---

## PART VII — Safety architecture

**Safety override rule (data model + UI):**

1. Every dynamic carries a `coercionCheck` context note, pinned verbatim at
   review time, of the form: *"If coercion, violence, sexual coercion,
   stalking, threats, intimidation, financial control, forced isolation,
   retaliation, or credible danger are present, this loop description is
   secondary. Interaction analysis never redistributes responsibility for
   abusive conduct onto the person harmed. Safety and support come first."*
2. `safety-construct` content opens with a safety banner and never renders
   repair/accountability framing toward the harmed person.
3. The actual-victimization guardrail (Part VIII, Triangle) is mandatory,
   test-pinned copy.
4. Future AI analysis (Part X §23) must surface safety framing before dynamic
   framing and must state uncertainty explicitly for safety constructs.
5. No dynamic module may describe danger as "both sides", instruct a reader to
   confront an abusive person, announce an exit, or prove strength through a
   risky encounter. (Consistent with the Trauma-Bonder companion package's own
   safety section and the standing trust-and-safety rules.)

---

## PART VIII — Dynamic-by-dynamic rulings

### VIII.1 Demand-Withdraw — KEEP (interaction-loop)

- **Definitive name:** Demand-Withdraw (alias: "The Demand-Withdraw Pattern",
  raw #106). Display: "The Demand-Withdraw Loop".
- **Teaching center:** a recurring conflict-turn structure in which one
  position presses for discussion, change, or resolution and the other avoids
  or disengages, and each move makes the other's move more likely.
- **Positions:** `pressing` (source: "demand") · `withdrawing` (source:
  "withdraw"), both with switching notes; neither is gendered — the research
  records both configurations (Christensen & Heavey 1990; Papp et al. 2009).
- **Typical loop:** pressing move → withdrawal (silence, exit, distraction,
  topic-change) → experienced as rejection/abandonment of the issue →
  intensified pressing (louder, broader, more personal) → deeper withdrawal →
  re-entry next episode.
- **Entry points:** an unresolved issue carried across episodes; a request
  framed as character criticism; a withdrawal that reads as indifference;
  timing mismatches (tiredness, activation) that harden into positions.
- **Reinforcing moves / de-escalating moves:** per package (e.g., mind-reading
  demands, contempt-laced withdrawal reinforce; naming the topic, time-boxing,
  genuine breaks with a return time de-escalate).
- **Major distinctions (notAutomatically, pinned):** ordinary request + need
  for space (no escalation loop); **Stonewalling** (the Stonewaller canonical:
  refusal + shutdown + contempt context — withdrawal inside this loop is not
  automatically stonewalling); **Anxious Clinger** (person pattern, one side
  only, no loop); **Conflict-Avoidant** (person pattern of avoiding one's own
  conflicts; the withdraw position here is contextual, not an identity);
  **Pursuer-Distancer** (proximity regulation vs conflict-turn, cross-pinned
  as commonly-confused); **coercive interrogation** (pressing for answers under
  threat, intimidation, or punishment is coercion — safety override, not a
  "demand" position); and the reverse safety note: withdrawal is not
  automatically avoidant attachment.
- **Do NOT assume:** the demander is unreasonable, or the withdrawer is
  avoidantly attached.
- **Provenance:** `established-psychology` — Christensen & Heavey (1990,
  JPSP); Schrodt, Witt & Shimkowski (2014) meta-analysis (74 studies) — the
  repo's own Attachment sources registry already carries `schrodt-2014`
  (tier 1) and `bretana-2022`. Requirement: cite, keep claims to association
  (not outcome prediction), keep the "not universally maladaptive" nuance
  (Ross et al. 2018: withdrawal's association varies with couple resources).
- **Package type:** Understand + Loop Map + Positions + Reality Check + Repair
  + Safety required; **satire allowed** (target: cultural myths about
  communication — "the silent treatment", the demander-as-nag script — never
  either person).
- **Neighbors:** `anxious-clinger`, `stonewaller`, `the-conflict-avoidant`,
  `the-defensive-one`, `the-chronic-withholder` (distinctions at package time;
  no graph edges into the person graph).

### VIII.2 Pursuer-Distancer — KEEP DISTINCT, cross-pinned (interaction-loop)

- **Ruling:** KEEP DISTINCT — not alias, not subtype, not merge. **Reason:**
  the research literature treats demand-withdraw as an empirical conflict
  construct but pursuer-distancer as a broader closeness/autonomy *formulation*
  (family-therapy tradition; Thomas Fogarty, "The Distancer and the Pursuer";
  contemporary usage e.g. Gottman Institute). A couple can run demand-withdraw
  in conflict *and* pursuer-distancer around proximity; merging would erase the
  proximity-regulation loop that has no conflict-turn equivalent, and
  aliasing would misrepresent a therapy formulation as a research synonym.
  Accuracy over inventory cuts both ways: the two records exist, are distinct,
  and carry a mandatory `commonly-confused-with` cross-reference so no reader
  experiences them as duplicate books.
- **Teaching center:** a recurring proximity-regulation loop in which one
  position moves toward closeness/connection and the other maintains distance,
  and each move shifts the other's position.
- **Distinction from Demand-Withdraw:** Demand-Withdraw is about *a conflict
  turn* (pressing for discussion of a problem vs avoiding the discussion);
  Pursuer-Distancer is about *closeness and autonomy* across contexts, not
  necessarily conflict at all.
- **Required comparisons (notAutomatically):** vs Demand-Withdraw (above);
  vs **Anxious Clinger + Avoider** (two person patterns on one side each — the
  loop is not a double diagnosis); vs **Pendulum** (`the-avoidant-anxious-
  pendulum` is a *within-person* approach–distance–return canonical; PD is a
  *between-persons* loop); vs **Attachment Dynamics** (dimensions describe
  individual tendencies; this record describes a sequence between positions);
  vs **healthy mismatch in desired contact** (no self-reinforcing escalation;
  a nameable, negotiable difference is not the dynamic).
- **Provenance:** `tradition-or-school` — requirement: name the formulation's
  therapy lineage, label it explicitly as a practitioner formulation rather
  than an independent empirical construct, and cross-reference the
  established-psychology demand-withdraw record.
- **Package type:** same required set as Demand-Withdraw; satire optional.

### VIII.3 Persecutor / Victim / Rescuer Triangle — KEEP with role guardrails (role-loop)

- **Provenance:** `named-model` — Stephen B. Karpman, "Fairy Tales and Script
  Drama Analysis", *Transactional Analysis Bulletin* 7(26), 1968 (archival
  record verified). Directly attributable: three roles — Persecutor, Victim,
  Rescuer — arranged on a triangle, moving around it as script drama.
  School-level: decades of TA/coaching usage; later measurement attempts
  (Drama Triangle Scale, Lac & Donaldson, *J Interpersonal Violence*) exist but
  do **not** make the model a diagnostic system. BodySignal interpretation:
  the loop framing, the position-switching teaching, and the links to person
  patterns — labeled as such.
- **Role model:** three positions (≥3 confirmed — this is why the loop model
  is not hardwired to two nodes), each with switching notes; the same exchange
  rotates positions.
- **Naming policy (dual-label, evaluated):** Karpman's names are preserved for
  source fidelity but UI **display labels** lead with the position's function:
  - Blaming/Control position *(Karpman: "Persecutor")*
  - One-down position *(Karpman: "Victim")*
  - Rescue position *(Karpman: "Rescuer")*
  Tradeoff assessed: renaming outright would lose source fidelity and make the
  model unrecognizable to anyone who knows it; keeping raw names alone invites
  identity readings and victim-blaming. Dual-labeling keeps both.
- **ACTUAL VICTIMIZATION GUARDRAIL (mandatory, test-pinned copy):** *"In this
  model, 'Victim' names a position in a conflict drama — not a person who is
  actually being harmed. If you are being abused, coerced, assaulted,
  stalked, threatened, exploited, harassed, discriminated against, or
  controlled, you are not 'occupying a position.' You are dealing with harmful
  conduct, and that conduct is the responsibility of the person choosing it.
  Safety and support come before any interaction analysis."* The words
  "victim mentality" never appear in dynamic content.
- **Required distinctions:** **Persecutor person-pattern canonical** (Genre 4:
  punitive blaming beyond supported responsibility) ≠ **Persecutor triangle
  role** (any move that blames/attacks/controls in a given exchange) — this
  boundary is already test-pinned in the Genre 4 suite and stays there;
  **Chronic Rescuer / White Knight** person patterns ≠ **Rescuer role** (a
  one-move function in an exchange); **actual victimization ≠ Victim
  position** (above).
- **Accountability:** the triangle explains recurring moves; it never implies
  equal blame, and it never reframes real harm as "everyone plays a role".
- **Repair model:** teach the exit moves; the Winner's Triangle (Acey Choy,
  1990, *TA Journal* 20(1):40–46 — vulnerability, assertiveness, caring) is
  cited by name as the tradition's own de-roling revision. (Emerald's later
  "Creator/Challenger/Coach" TED names are NOT attributed to Choy.)
- **Package type:** required set + Role/Position cards; **satire allowed**
  (target: the drama itself and cultural scripts, never a person in the
  one-down position).

### VIII.4 Enabler/Martyr Combo — CROSSOVER-ONLY (retired as a dynamic)

- **Interrogation result:** the row does **not** survive as a relationship
  dynamic. Raw #104 ("The Enabler/Martyr Combo", Henrietta the hen,
  sourceStatus `written`) names **one person performing two person-pattern
  functions** — cushioning/covering consequences (Enabler) and collecting
  sacrifice debt (Martyr). That is within-person territory, already covered by
  two definitive Genre 2 person-pattern packages (`the-enabler`,
  `martyr`) with an established overlap edge. The genuinely dyadic loops
  adjacent to it (Enabler ↔ person causing harm; Martyr ↔ taker/dependent) are
  each already taught inside those canonicals' own content. A "combo" dynamic
  would be two person books pasted together — precisely what the standing rule
  forbids — and no combo editorial package exists in the approved source
  location.
- **Decision category:** **CROSSOVER-ONLY** (retire from the dynamic roster;
  keep the plan row for traceability; no dynamic record; no book; no mascot —
  Henrietta stays with the Martyr/Caretaker person patterns).
- **Forward rule:** if sourcing later supports a genuine recurring *dyad*
  (e.g., a "cover-and-consequences" loop), it may be proposed as a **new**
  dynamic with its own name, package, and ruling — never retrofitted under
  this title. The existing `the-enabler` and `martyr` canonicals remain
  untouched.

### VIII.5 Trauma Bond — MOVE TO SAFETY (safety-construct)

- **Final placement:** stays visible in Genre 10 as a relational construct but
  with `contentClass: 'safety-construct'`. It is not modeled as an
  interaction loop with positions: trauma bonding (Dutton & Painter, 1981
  *Victimology*; 1993 *Violence and Victims*) is an **asymmetric** emotional
  attachment that develops within power-imbalanced, abusive relationships with
  intermittent reinforcement — modeled on the harmed person's side, never as a
  co-created two-way "dynamic" (research lineage verified via encyclopedia and
  IPV-literature sources; scope acknowledged as contested, not a diagnosis).
- **Epistemic status:** `established-psychology` with mandatory caveats: not a
  diagnosis; not a universal chemical mechanism; no predictable timeline; not
  established by intensity, chemistry, conflict, grief, or inconsistency alone.
- **Satire ruling: NO satirical guide.** The LIMITED option (myth-only satire)
  was considered and rejected: even myth-targeted humor sits on the same page
  as a reader who may be in danger, and the person-shaped source title is
  blocked-taxonomy anyway. Any future humor anywhere near this material must be
  separately human-ruled; the default is none.
- **Recovery/education model:** safety-oriented — options, constraints
  (housing, children, money, disability, transport, legal arrangements,
  monitored communication), confidential support, and how to review actual
  conduct. **No accountability framing toward the harmed person**; the person
  choosing abusive conduct owns that conduct. No instruction to confront,
  announce an exit, or prove strength.
- **Roles:** forbidden by validation (V.2). "Both sides of a trauma bond" is
  never the framing.
- **Companion package status:** `BodySignal_Trauma_Bonder_Companion_
  Editorial_Package.md` exists in the approved source location, targets the
  person-shaped "Trauma-Bonder" title (Genre 11 sensitive-title row:
  rename-required, trauma-term, blocked-taxonomy), and is **route-blocked**:
  routing it into Genre 10 would launder a blocked-taxonomy concept past its
  human ruling. It stays **unconsumed** until the Genre 11 human taxonomy
  ruling; if approved, it feeds **only** the safety-class module registry, and
  the recognizable-title question belongs to that ruling, not this one.
- **Relation to Genre 11:** the "Trauma-Bonder" **person** identity is never
  created — not under this ruling, not by any future import. The construct
  name "Trauma Bonding" (relational, safety-class) and the person name
  "Trauma-Bonder" (blocked) are kept strictly apart.

---

## PART IX — Source / provenance requirements

Per-dynamic source requirements (what a future package must cite or carry):

| Dynamic | Provenance level | Source requirements |
| --- | --- | --- |
| Demand-Withdraw | established-psychology | cite Christensen & Heavey (1990) + Schrodt et al. (2014 meta-analysis; `schrodt-2014` already tier-1 in `src/data/attachment/sources.ts`); claims limited to association, gender-invariance noted; BodySignal interpretation labeled |
| Pursuer-Distancer | tradition-or-school | name the family-therapy formulation lineage (Fogarty); label "practitioner formulation, not an independent empirical construct"; cross-reference Demand-Withdraw |
| Drama Triangle | named-model | Karpman (1968) exact citation; role names + triangle structure fidelity; Choy (1990) Winner's Triangle cited for the de-roling side; no diagnostic or abuse-taxonomy claims |
| Enabler/Martyr Combo | bodysignal-framework (retired) | no package required; retirement rationale recorded here + plan note |
| Trauma Bond | established-psychology (caveated) | Dutton & Painter (1981/1993) lineage; asymmetry + not-a-diagnosis + contested-scope caveats; survivor-safety copy reviewed by a human before any publication |

Provenance enum gains no new members beyond Part V; `bodysignal-framework`
covers interpretation layers; a future `draft-import` value may be used for
unreviewed imported modules, mirroring the person-pattern convention.

---

## PART X — Editorial rules that bind future content

- **Assessment/quiz ban (§22):** no scoring quizzes. Reflection prompts are
  unscored, context-sensitive, non-diagnostic, role-flexible. Forbidden: "You
  are 82% Rescuer", "Your partner is a Persecutor", any automatic assignment
  from messages.
- **AI analysis rules (§23):** a future analyzer may say "this exchange has
  features that resemble a demand-withdraw loop because…". It must not say
  "your partner is avoidant", "you are the victim", or "they are gaslighting
  you" without strong behavioral evidence and explicit uncertainty; for
  safety constructs it surfaces safety framing first; it never concludes a
  relationship is safe. (Consistent with the standing trust-and-safety rules.)
- **Saved dynamics (§21):** the save unit is an **observation of a loop**, not
  a label on a person: `{ id, owner, personContextId?, dynamicId (registry
  only), observation ≤1000 chars ("I notice…"), positionsNoticed? (position
  ids from that dynamic), createdAt, updatedAt, schemaVersion }`, stored
  locally per the `attachmentEventStorage` conventions, deletable, never
  scored, never synced into attachment or profile claims. Language contract:
  "I see a demand-withdraw loop in this relationship" is saveable; "my
  partner is a Withdrawer" is not representable in the schema.
- **Animal/mascot policy:** dynamics carry **no mascots**. A loop is not a
  character; the raw rows say "Multiple" animals; Henrietta stays with the
  Martyr/Caretaker person patterns; the Moth stays parked with the blocked
  Trauma-Bonder title and is never used to cute-ify trauma bonding.

---

## PART XI — Production board & plan encoding

- The plan genre `relationship-dynamics` keeps all 5 refs with
  `kind: 'relationship-dynamic'` (the existing invariant in
  `tests/handbook-production-plan.ts` — every Genre 10 ref is
  relationship-dynamic with no canonical id — stays true).
- **This task encodes the ruling in per-ref `note` strings only** (no schema
  jamming): per §44 of the handoff, the current status enum
  (`not-started … superseded`) has no `model-required` / `moved-module` /
  `crossover-only` / `safety-class` values.
- **Documented schema extension (for the implementation task, not done now):**
  add an optional per-ref `dynamicDisposition?: 'model-complete-await-package'
  | 'crossover-only' | 'safety-class'` and render it in
  `handbookProductionBoard.ts` as a Genre 10 column, so the board stops saying
  a row is "not started" merely because no Satirical pair exists — the content
  model no longer requires one. Until that lands, board rows truthfully read
  `not-started · Await source` because **no Genre 10 package in the new format
  exists anywhere**.
- Publication of dynamic modules remains its own reviewed, separately gated
  step, exactly like Genres 1–9.

## PART XII — Final Genre 10 roster

| # | Plan ref | Ruling | Content class | Content types | Reason (one line) |
| --- | --- | --- | --- | --- | --- |
| 1 | Demand-Withdraw | **KEEP as relationship dynamic** | interaction-loop | required set + optional myth-targeted satire | established dyadic construct; loop-level teaching is the point |
| 2 | Pursuer-Distancer | **KEEP as relationship dynamic** | interaction-loop | required set + optional satire | distinct proximity-regulation loop; therapy formulation, cross-pinned with #1 |
| 3 | Persecutor/Victim/Rescuer Triangle | **KEEP BUT RENAME (dual-label display)** | role-loop | required set + position cards + optional satire | named-model fidelity + actual-victim guardrail |
| 4 | Enabler/Martyr Combo | **CROSSOVER-ONLY (retired row)** | — (no record) | none | one person doing two person-pattern functions; `the-enabler` + `martyr` canonicals carry it |
| 5 | Trauma Bond | **MOVE TO SAFETY** | safety-construct | Understand + Safety/Support (no satire, no roles, no mutual-repair) | asymmetric bond in abusive power-imbalanced relationships; never mutual, never cute |

**Active registry count: 4** (3 loop + 1 safety) · **retired: 1** · plan
denominator unchanged at 5. Genre 10 does **not** gain or lose canonical ids.

## PART XIII — Next editorial writing order

1. **Package template first:** publish the Genre 10 editorial-package
   template (Part XIV below) as the contract; nothing is written before it
   exists.
2. **Demand-Withdraw** package first (established-psychology provenance,
   clearest sourcing, exercises every required module).
3. **Drama Triangle** second (named-model fidelity + the dual-label +
   victimization guardrails are the highest editorial risk — do them while the
   format is fresh, not last).
4. **Pursuer-Distancer** third (depends on Demand-Withdraw's distinctions
   being written).
5. **Trauma Bond safety module** last and separate: human safety review
   required; remains blocked on the **Genre 11 Trauma-Bonder taxonomy ruling**
   for its source package; written as Understand + Safety/Support only.
6. Enabler/Martyr Combo: nothing to write; retirement recorded.

Which dynamics can use satire: Demand-Withdraw, Pursuer-Distancer, Drama
Triangle — always myth/loop-targeted, never person-targeted, audited at
review. Which need repair/safety instead: Trauma Bond (safety only).

---

## PART XIV — Genre 10 editorial package template (future contract)

```markdown
# BodySignal: [Dynamic] — Relationship Dynamic Package

## Editorial assessment
(provenance level + citation; source-attributable vs BodySignal interpretation; module plan incl. satire yes/no and satire target)
## Teaching center
## Loop map            (ordered steps; position-neutral wording)
## Positions           (display label · source name · function · switching note)
## Entry points
## Reinforcing moves
## De-escalating moves
## Repair principles
## What this is not    (notAutomatically rows)
## Context and limits  (incl. the coercion check)
## Safety              (coercion check + actual-victimization guardrail where applicable)
## Related person patterns   (neighbor table: pattern · distinction)
## Related attachment concepts
## Related dynamics
## Unscored reflection
## Source adaptation record
```

Marked-body contract (per module, mirroring the Genre 1–9 marker discipline so
a future importer stays mechanical and verbatim):

```
<!-- BEGIN UNDERSTAND BODY --> … <!-- END UNDERSTAND BODY -->
<!-- BEGIN LOOP MAP BODY --> … <!-- END LOOP MAP BODY -->
<!-- BEGIN POSITIONS BODY --> … <!-- END POSITIONS BODY -->
<!-- BEGIN REALITY CHECK BODY --> … <!-- END REALITY CHECK BODY -->
<!-- BEGIN REPAIR BODY --> … <!-- END REPAIR BODY -->
<!-- BEGIN SAFETY BODY --> … <!-- END SAFETY BODY -->
<!-- BEGIN SATIRICAL DYNAMIC BODY --> … <!-- END SATIRICAL DYNAMIC BODY -->   (optional; target audited)
```

YAML header per package: dynamic id, content class, provenance level,
positions, module list, `animal_name: null` (always, per Part X).

Future packages land in a **separate** directory
(`content-import/relationship-dynamics/`) so the person-pattern import
pipeline, its tests, and its promotion scripts can never consume them by
accident.

---

## PART XV — Implementation plan (file-level, not implemented now)

- **NEW `src/lib/relationshipDynamics/types.ts`** — `RelationshipDynamicDefinition`,
  `DynamicPosition`, `DynamicModuleRef`, `DYNAMIC_CONTENT_CLASSES`,
  `DYNAMIC_PROVENANCE_LEVELS`, validators (V.2).
- **NEW `src/lib/relationshipDynamics/safetyRules.ts`** — coercion-check
  requirement, satire prohibition for safety-construct, actual-victim guardrail
  text constant.
- **NEW `src/lib/relationshipDynamics/registry.ts`** — data (initially **empty**;
  no records ship until an approved package exists — no fabricated metadata
  records), accessors `getRelationshipDynamics({ publishedOnly })`,
  `getRelationshipDynamic(id)`.
- **NEW `content-import/relationship-dynamics/`** — future packages + imported
  module manuscripts; DEV-only raw-source registration mirroring the
  `draftSources.ts` ?raw tree-shaking pattern so unpublished prose never enters
  a production bundle (dist-scan tested, as with Genres 1–9).
- **EXTEND `src/lib/search/unifiedSearch.ts`** — new
  `UnifiedSearchType: 'relationship-dynamic'`, published-only, subtitle
  "What happens between people — not a personal label", destination
  `relationshipLab`. Dynamics never enter `buildPatternDynamicsSearchIndex()`.
- **NEW UI** `src/components/relationships/dynamics/RelationshipDynamicsBrowse.tsx`
  + `DynamicDetail.tsx`, routed from the Relationship Lab surface (no new
  top-level tab).
- **FUTURE saved state** `src/lib/storage/dynamicObservationStorage.ts`
  (Part X shape).
- **BOARD** — the Part XI schema extension when the first package lands.
- **TESTS** — five suites (Part XVI). Id-disjointness test between dynamic
  registry and person catalog is mandatory from day one.

**Migration (§39):** no destructive change — raw inventory rows 104–107 and the
Trauma-Bonder rows keep their dispositions (reconciliation suite stays green);
plan history preserved via notes; aliases carried into future dynamic records
(`'The Demand-Withdraw Pattern'` etc.).

## PART XVI — Test plan (invariants; suites created only when the registry lands)

- **`tests/relationship-dynamics-catalog.ts`** — schema validation; ≥2
  positions for loops; 0 positions for safety-construct; loopSteps present;
  provenance + provenanceNote present; ids disjoint from every canonical
  pattern id and absent from `EXPANDED_DRAFT_IDS`; all 5 plan rows mapped to a
  documented disposition; roster honesty (4 active + 1 retired).
- **`tests/relationship-dynamic-detail.ts`** — required modules per class;
  satire forbidden for safety-construct; module references resolve to real
  practices/tools.
- **`tests/relationship-dynamics-search.ts`** — results typed/badged
  `relationship-dynamic`; published-only; zero dynamics inside the person
  pattern search index (probe list, as in the Genre 9 leak scan).
- **`tests/relationship-dynamics-safety.ts`** — coercionCheck present on every
  record; the Triangle actual-victimization guardrail pinned verbatim;
  Trauma-Bond: no satire module, no positions, no mutual/accountability
  framing; no "it takes two"/equal-responsibility phrasing anywhere.
- **`tests/relationship-dynamics-editorial-status.ts`** — plan ↔ registry ↔
  board consistency; the crossover-only row never renders as a missing package;
  Genre 11 Trauma-Bonder stays `blocked-taxonomy`; the Trauma-Bonder companion
  package remains unconsumed.

**Regression safety (§41):** this task changes no shared runtime structure
(planning notes only), so the Genre 1–9 suites are not re-run for it. When the
registry lands, re-run: `pattern-library-expansion` (forbidden-id list),
`pattern-dynamics`, `pattern-detail-architecture`, `pattern-editorial-status`,
`handbook-production-plan`, `pattern-library-reconciliation`, plus the search
integration points (`home-information-architecture`, `guided-practices` tool
ids). No person-pattern canonical id is ever repurposed.

---

## Genre 11 read-only handoff (recorded here for continuity)

- **id:** `sensitive-title-review` · **name:** Sensitive Title Review ·
  **status:** `blocked-taxonomy` · **roster (12 planned refs):** Narcissist,
  Gaslighter, Hypochondriac, **Trauma-Bonder**, Love Addict, Avoidant Addict,
  Emotional Manipulator, Energy Vampire, Soul Eater, Predator, User, Hollow
  One — every row `Resolve taxonomy`, no books, no canonicals.
- **Package availability:** several companion/person packages for blocked
  titles exist in the approved source location (Trauma-Bonder, Emotional
  Manipulator, Energy Vampire, Hypochondriac, Predator, User companions) — all
  **route-blocked** behind their human taxonomy rulings; none may be consumed
  by any pipeline.
- **Effect of the Genre 10 ruling:** exactly one — the **Trauma-Bonder**
  companion package may, *after* the human ruling, feed the Genre 10
  safety-class module registry (never a person-pattern). Every other Genre 11
  row is unaffected by this ruling. No Genre 11 row was imported, promoted, or
  re-typed here.
