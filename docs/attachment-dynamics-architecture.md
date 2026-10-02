# Attachment Dynamics — architecture

Attachment Dynamics is a first-class BodySignal section, peer to the Medical
Dictionary, the Pattern Dictionary, and Understanding the Lenses. This document
explains its data and interaction architecture. Twenty-four educational modules
are approved production copy; only the assessment, results-comparison, and
Journey Across Time educational targets remain unauthored. The Journey tool
foundation is available as a development shell.
Authoring constraints live in `docs/content-authoring-rules.md` (§9–11, C1–C8)
and everything here obeys them.

## 1. Conceptual role

The three dictionaries answer different questions:

| Section | Question |
| --- | --- |
| Medical / Ailment Dictionary | What is happening in the body or condition? |
| Pattern Dictionary | What protective role or strategy do I tend to fall into? |
| **Attachment Dynamics** | What happens to closeness, distance, reassurance, dependence, trust, vulnerability, autonomy, and repair when an important relationship feels uncertain? |

Attachment Dynamics must not be collapsed into the Pattern system, and the
Pattern system must not be collapsed into it. They link, they do not merge.

## 2. Why anxiety and avoidance are dimensional

The scientific foundation models two continuous dimensions — attachment
**anxiety** and attachment **avoidance** — plus separately measured **security
capacities**. The architecture deliberately does **not** require fixed
categorical types. Familiar style names (secure / anxious / avoidant / both) may
eventually appear, but only as a `AttachmentDescriptiveOverlay` derived from the
two dimensions:

- the stored result is always the **dimensional scores**;
- the overlay is optional, flagged `overlay: true`, and never the primary result;
- there are **no clinical thresholds**. `0.5` in `scoring.ts` is only the
  arithmetic midpoint of the response scale, documented as explicitly *not* a
  cut-off.

## 3. Why general vs relationship-specific vs state are separate

Behaviour toward one person does not define a global tendency, and a hard week
does not define a relationship. The model keeps three scopes apart in the data
and in scoring:

- `general` — broad tendency;
- `current-relationship` — attachment toward a specific partner;
- `state` — recent-interaction / activation, not a stable trait;
- `security` — capacities, measured in their own bands.

`scoreDimension()` only ever counts items whose `scope` and `dimension` match,
so an answer in one scope can never leak into another. A result therefore
supports comparison ("general tendency" vs "current partner" vs "recent
conflict state") without pretending the three must agree.

## 4. How N/A is handled

An honest opt-out is a first-class response, not missing data to be filled in:

- `AttachmentResponse.value` is a number **or** `null`;
- when it is `null`, `nonNumericReason` must be one of
  `not-applicable`, `insufficient-experience`, `depends-on-context`,
  `prefer-not-to-answer`;
- opt-outs are **excluded** from the mean and counted in `excludedByReason`;
- **an opt-out is never converted into the numeric midpoint.** If it were, three
  5s and one opt-out would score 4.5; the contract (and test) requires 5.

Confidence and completeness carry the honesty instead:

- `hasInsufficientData` when fewer than three items in a band are answered;
- `complete` when every applicable item has a numeric answer;
- `AttachmentCompletenessSummary` reports answered / excluded / per-reason counts
  and an `overallConfidence` band.

There are no invented clinical labels or thresholds anywhere in the engine.

## 5. Context vs interpretation

Behaviour alone must never decide an attachment verdict. Context is modelled
separately in `ATTACHMENT_CONTEXTS` (16 contexts: calm/safe, ordinary
separation, actual instability, betrayal, hostility, repeated interruption,
coercion, intoxication variants, withdrawal, fatigue, overstimulation, acute
stress, unclear). Each context declares
`mayExplainBehaviourWithoutAttachment`, true for everything except `calm-safe`
and `unclear`.

The user-facing expression of this is **"Attachment or a Reasonable Reaction?"**
(`AttachmentOrContextPanel`, data in `orContext.ts`): every case keeps both the
attachment reading and the context/reasonable-reaction reading live. The goal is
to slow interpretation down, never to tell a reader they are overreacting. When
a context is hostile or coercive, protection is a reasonable act, not a pattern.

## 6. Event model

`AttachmentEvent` traces a possible single incident across twelve stages:

```
trigger → perceived threat → body/arousal cues → working-model prediction
→ strategy → bid/action → partner response → support fit → support reception
→ state/security change → repair/re-engagement → longer-term learning
```

Any stage may be `null`; strategy vocabulary includes `direct-support-seeking`,
`hyperactivation`, `deactivation`, `mixed-approach-avoid`, `secure-response`,
`contextual-disengagement`, and `unclear`. This is a reflection structure — it
**never** classifies the person and is **never** an automated diagnosis.
`createEmptyAttachmentEvent()` and `ATTACHMENT_EVENT_EXAMPLE` show the authored
trace shape. The user-facing `AttachmentEventRecord` is a distinct, optional-field
reflection contract covering the eight prompts: event, interpreted meaning, body
signals, strategy, other-person response, helpfulness/protection/cost,
attachment-versus-context contributions, and a flexible next move. Relationship
target/label, state context (sober, intoxication/withdrawal, recovery,
sleep-deprived, illness, grief, acute stress, other) and safety context (none,
yelling, intimidation, coercion, threat, violence, blocked exit, severe
intoxication, other) are local descriptive metadata; it is not a police report or
assessment.

`attachmentEventStorage.ts` stores versioned envelopes in local storage using
owner namespaces from `ownerScopedStorage`. Create/update, get, list-newest-first,
relationship filtering, and delete all use that key; malformed JSON returns an
invalid-data result and is not uploaded or rewritten. Event data never enters
`scoreAttachmentAssessment`, so it cannot change anxiety, avoidance, or security
capacity scores.

The separate Ailment Reflection store also has owner-scoped autosave drafts under
`bodysignal-reflection-draft:<owner-key>:<ailment-id>`. Account deletion clears
both the saved Ailment Reflection list and all draft keys for the deleted owner;
other owners' lists and drafts are retained.

## 7. Pairings are descriptive, never a ranking

`ATTACHMENT_PAIRINGS` is generated from the four dimensional regions (lower/lower,
higher-anxiety/lower-avoidance, lower-anxiety/higher-avoidance, and higher/higher)
and covers the **ten unordered combinations**. Canonical ids sort the regions so
A+B and B+A produce one conceptual pairing; participant A/B positions remain in
the input for individual interpretation. Familiar labels are secondary metadata.

Pairings are production educational synthesis, not compatibility rankings. There
is no score, rank, match percentage, success probability, breakup forecast, or
stay/leave advice. Anxiety and avoidance remain primary. High/high is not adult
disorganized attachment. Direct evidence for the specific dyad combinations
remains a non-blocking gap; dimensional, relationship-specific, support, and
demand-withdraw sources inform plausible interaction loops, not predicted
outcomes.

The small input surface supports the user's own saved result, an independently
shared partner region, an explicitly labelled manual estimate, unknown, and
hypothetical exploration. Unknown does not silently become a selected region;
manual estimates stay in UI state and are never saved as another person's
assessment.

## 8. Cross-links to Patterns are guarded

An attachment construct may point to a Pattern only through a guarded relation:

- `related`
- `commonly-overlapping`
- `conceptually-distinct`
- `possible-interaction`

There is deliberately **no** `causes` or `equals` relation. The relationship is
rendered with an explicit badge and note in the UI, and the cross-link navigates
to the Pattern Dictionary rather than implying equivalence. Note the trap in the
existing fixture: the construct id `self-reliant-leaning` links to the Pattern
`avoidant-one` as `commonly-overlapping` and explicitly records that the shared
name does **not** mean the two are the same thing.

## 9. Assessment → result → snapshot contract

The development assessment fixture is not a questionnaire and carries no claimed
psychometric validity. The future handoff is explicit and typed:

`AssessmentResponseSet` (the current response-array contract,
`AttachmentResponse[]`) → `scoreAttachmentAssessment()` →
`AttachmentAssessmentResult` → `saveAttachmentResult()` →
`toAttachmentResultSnapshot()` → `saveAttachmentSnapshot()`.

The saved result remains dimension-first: anxiety and avoidance scores, scope and
relationship target, separately scored security capacities, BodySignal-created
Support/Autonomy/Repair summaries, interpretation readiness, completeness, and
optional secondary descriptive overlay. Snapshot conversion is pure and records
assessment/scoring versions and optional state/context; it does not consume
Attachment Events. Results-comparison, Pairings, and Journey can later read this
contract without making partner estimates into results or inferring outcomes.
No questionnaire items or scoring formulas are authored in this pass.

## 9a. Existing scoring scaffold

- `AttachmentAssessmentDefinition` / `...ItemDefinition` are development
  placeholders. Every item is tagged and `development: true`.
- `src/lib/attachment/scoring.ts` is pure and I/O-free:
  `scoreDimension`, `definitionBands`, `computeConfidence`,
  `summarizeCompleteness`, `deriveDescriptiveOverlay`, `scoreAttachmentAssessment`.
- `src/lib/storage/attachmentAssessmentStorage.ts` persists the derived result
  per owner using the shared `getOwnerKey` convention (hashed user id; never
  email; anonymous namespace). It stores the self-describing result, not
  anything keyed by identity.
- `AttachmentAssessmentShell` currently displays only conspicuously tagged
  placeholder items. No assessment questionnaire has been authored and no
  psychometric instrument is claimed.
- The result and its snapshot are saved as separate local records. No event
  reflection is involved, and no assessment question wording is added.
- The UI shell renders the scale, every honest opt-out, dimensional bars,
  per-band confidence, completeness, general/current/state comparison, and the
  overlay clearly labelled as an overlay.

**A note for the future questionnaire author:** each band should keep at least
three items so confidence can express anything above "low"; mark negatively
keyed statements `reverseScored`; keep the four opt-out reasons available on
every item.

## 9b. Questionnaire constraints for future design (metadata only)

No assessment questions are authored in this pass. The length profiles, item
families, scope metadata, and opt-out contracts remain development-only design
scaffolding; question text must wait for a separately reviewed instrument.

## 9c. Research-Grounded Assessment Constraints

These constraints govern the architecture. They are not final copy; they are
what the schema must be able to represent so final copy can be authored safely.

- **Dimensions first.** Anxiety and avoidance are the primary scored result.
  Familiar style names appear only as an optional `AttachmentDescriptiveOverlay`
  derived from the two dimensions. The overlay is guarded by
  `showDescriptiveProfile` and can be switched off without losing any score.
- **Categories are secondary.** No result stores a type as its primary value,
  and no category is treated as mutually exclusive or diagnostic.
- **Fearful-avoidant ≠ adult disorganization.** Higher anxiety together with
  higher avoidance is scored exactly like any other position
  (`higher-anxiety-higher-avoidance`). It is never equated with adult
  disorganized attachment, which is a separate and less settled construct.
- **General ≠ relationship-specific ≠ state.** The three layers live in separate
  scopes, plus a separate `security` scope. A result carries a
  `relationshipTarget` so "relationships in general" is never silently merged
  with "this specific person".
- **Trait vs state.** Momentary activation cannot overwrite the broader
  tendency; the results view shows general, current-relationship, and recent
  state side by side.
- **Context first.** Contexts are modelled independently of orientation, each
  declaring `mayExplainBehaviourWithoutAttachment`. "Attachment or a Reasonable
  Reaction?" keeps both readings live so real threat, betrayal, coercion, or
  intoxication is never relabelled as attachment anxiety.
- **Withdrawal / space is context-sensitive.** `AttachmentSpaceSignal` records
  purpose, whether the pause was communicated, whether a return was intended and
  discussed, whether it happened, punitive intent, perceived safety, and
  recurrence. It never emits a healthy/unhealthy verdict and never encodes
  "taking space = avoidant attachment"; no return-time script is treated as
  validated.
- **N/A is first-class.** The four honest opt-outs are excluded from the mean
  and counted per reason. They never become the midpoint and they reduce
  confidence/completeness rather than hiding inside a score.
- **Substance state is separate.** `AttachmentSubstanceStateId` distinguishes
  sober baseline, intoxicated, withdrawal/comedown, early recovery, partner
  intoxicated, and both intoxicated. States marked `notBaselineOrientation` are
  never read as a baseline orientation.
- **Security capacity is positive.** `AttachmentSecurityCapacityId` names nine
  candidate capacities (direct support seeking, receiving care, tolerating
  ordinary separateness, autonomy with connection, communicated space,
  re-engagement, repair, flexible reassurance, responsive support) that are
  scored in their own right, not inferred from low anxiety + low avoidance.
- **No clinical cutoffs, no diagnosis.** There is no threshold constant. `0.5`
  is only the arithmetic midpoint of the response scale. Language stays on
  tendency, pattern, activation, dimension, response, context, and descriptive
  profile.
- **Childhood is influence, not destiny.** `AttachmentDevelopmentInfluence`
  entries are always `deterministic: false` and sit beside later learning,
  current context, life events, corrective experiences, and relationship-
  specific change.
- **Measurement limits.** `ATTACHMENT_MEASUREMENT_CAVEAT` states that items are
  approximate and vary across culture, context, and relationship. No universality
  claim is implied and no Western norm is hard-coded.
- **Interpretation confidence.** `AttachmentInterpretationConfidence` describes
  how much usable context exists (sparse responses, many opt-outs, unclear
  target, unknown sober baseline, recent stress, heavy substance contamination,
  or divergence between layers). It is not diagnostic confidence and never
  changes a score.
- **Longitudinal support.** `AttachmentResultSnapshot` stores snapshot id/date,
  scope, relationship target/label, general and current-relationship anxiety and
  avoidance, optional recent-state activation, security-capacity values and
  overall summary, BodySignal-created Support/Autonomy/Repair composites,
  interpretation readiness, completeness, context/substance metadata, and
  assessment/scoring versions. Numeric values are normalized 0–1 or null; no
  precision is fabricated for insufficient data. Composites are not validated
  psychometric subscales.

## Journey Across Time (development target)

`attachmentJourneyStorage.ts` stores versioned owner-scoped snapshots, validates
records safely, and lists them chronologically with relationship and scope
filters. `deleteCurrentAccount` also attempts to remove that owner’s attachment
result, event, snapshot, generic reflection, Ailment Reflection records and drafts,
and other account-local stores in the browser before sign-out; browser-local
cleanup cannot be performed server-side, so a cleanup failure is surfaced as a
warning and should be treated as residual local data requiring manual removal.
The Journey shell combines that snapshot history with locally stored events,
renders relationship/scope controls, score and security-capacity values,
BodySignal-created security summaries, and neutral recorded differences, plus
event context/strategy summaries. Events remain descriptive and are not score
inputs. It does not infer cause, healing, prognosis, relationship improvement,
success, or risk. Final Journey educational copy remains unauthored until the
later pass.

## 10. How future authors add researched material

1. Add verified references to `src/data/attachment/sources.ts` only after a
   human checks the source. Never invent a citation. `AttachmentClaim.sourceIds`
   stays empty until then.
2. Classify each claim with `AttachmentEvidenceClass` (the five bands mirror the
   Lens system: established / plausible / emerging / traditional /
   not-established) and set `origin` to `established-construct` or
   `bodysignal-interpretation`. Interpretations must read as lenses, not doctrine.
3. Add constructs and section copy to `constructs.ts` / new data modules, then
   remove the `[Dev placeholder]` tag and set `development` to `false` only once
   reviewed. Keep cautions present whenever a claim is interpretive.
4. Add a "when attachment is probably not the main issue" line to any content
   that could be read as a verdict.
5. Add new sections by extending `ATTACHMENT_SECTIONS`; the navigation renders
   from that registry, so no UI change is needed.

## 11. What is scaffolding

**PLACEHOLDER / DEVELOPMENT ONLY.** Most of what shipped here is structure
awaiting research: constructs, assessment items, pairings, events, space
signals, security-capacity definitions, substance states, relationship targets,
and development influences remain tagged as development data. Assessment items
remain explicit placeholders; the page carries an unmistakable development notice.

An exception now exists: the **authored production modules**
(`src/data/attachment/contentModules.ts`) replaced the scaffolds for twenty-four
targets — the four foundations (`overview`, `development-and-origins`,
`working-models`, `anxiety-and-avoidance`), the ten relationships modules
(`relationships`, `reassurance-and-pursuit`, `space-and-independence`,
`conflict`, `communication`, `digital-communication`, `sex-and-intimacy`,
`receiving-care`, `separation-and-breakups`, `repair-and-reconnection`), the four
Body / State / Context modules (`body-and-nervous-system`,
`context-and-activation`, `substance-state`, `attachment-or-context`), and the
five Reflection / Change modules plus Pairings (`secure-functioning`,
`toward-greater-security`, `attachment-event-reflection`, `journal-reflection`,
`perspectives`, `pairings`) — with approved user-facing copy. Those twenty-four
are `status: 'production'`, `development: false`, reference only registered
sources, are fingerprinted for copy integrity, and carry no development notice.
Only three educational targets remain unauthored: `assessment`,
`results-comparison`, and `journey-across-time`. Journey infrastructure is
functional but remains development. Everything else remains a development
scaffold. Treat none of the scaffolding as psychological guidance, a diagnosis,
or evidence.

### Scaffold suppression in the renderer

The Attachment Dynamics host derives authored-section state from the registry
(`getAttachmentAuthoredModulesForSection(section.id)`) rather than a hard-coded
id list. A content section with production copy renders its authored modules and
**no** generic "Section scaffold" panel; a content section with no authored copy
still renders the scaffold. Functional shells (Overview cross-links, Development
panel, Space panel, event-trace shell, journal action, Pairings and Assessment
shells) are preserved. The interactive event-trace shell
(`AttachmentEventShell`) was re-homed from `body-and-nervous-system` to the new
`attachment-event-reflection` section, and the standalone scaffold `Perspectives`
component was retired so the authored `perspectives` module is the only
Perspectives rendering.

## 12. Final content architecture

The section registry (`ATTACHMENT_SECTIONS`) is the single source of truth and
stays. Existing ids are retained rather than renamed (renaming would churn
navigation and tests for no user benefit), but they are mapped to the conceptual
architecture below. New conceptual areas are delivered through the authoring
manifest. The Body / State / Context cluster added exactly two sections —
`context-and-activation` and `attachment-or-context` — so the four
anti-over-attribution modules get a discoverable tab progression without a
duplicate tab; `attachment-or-context` moved out of the `overview` section (the
interactive Overview *Attachment or Context?* panel is unchanged and unrelated).
The Reflection / Change cluster added one more section,
`attachment-event-reflection` (re-homing `attachment-event-reflection` out of
`body-and-nervous-system` so the interactive event-trace shell sits with its own
authored explanation), and re-homed `perspectives` from the Patterns & State group
into the Reflection group. `secure-functioning` and `toward-greater-security`
share the `toward-security` section. These are moves, not copies.

| Conceptual area | Section ids | Mode |
| --- | --- | --- |
| Foundations | `overview`, `origins` | educational |
| Dimensions | `origins` (`anxiety-and-avoidance` target) | educational |
| Relationships | `relationships`, `space-and-independence`, `conflict`, `communication`, `repair`, `reassurance`, `sex-and-intimacy`, `receiving-care`, `separation` | educational |
| Body / state / context | `body-and-nervous-system`, `context-and-activation`, `substances-and-state`, `attachment-or-context` | educational / contextual |
| Reflection / change | `toward-security`, `attachment-event-reflection`, `journal`, `perspectives` | reflective / perspective |
| Dyadic | `pairings` | educational |
| Assessment | `assessment` | assessment |

The audit found **no duplicated sections and no sections that must be split for
correctness**. Two additions are conceptual rather than navigational: *Working
Models* (an `origins` target) and *Digital Communication* (a `communication`
target), plus *Results / Comparison* and *Journey Across Time* (both
`assessment` targets). These keep the nav stable while giving the authoring pass
precise targets.

Section **order** carries the teaching sequence, so the registry order is not
arbitrary. The Dynamics group is ordered
`relationships → space-and-independence → conflict → communication → repair →
reassurance → sex-and-intimacy → receiving-care → separation` so the authored
relationship progression reads in order after the foundations; the unauthored
sections keep their earlier relative order behind it. `anxiety-and-avoidance` is
an `origins` target (not `overview`) so the foundations progression reads
overview → development-and-origins → working-models → anxiety-and-avoidance.
Both orders are asserted by test, and no duplicate tabs were added to force
them.

## 13. Content modes

Every content unit declares one `AttachmentContentMode`: `educational`,
`reflective`, `assessment`, `contextual`, `practice`, or `perspective`.
Educational teaches theory and evidence; reflective supports self-observation;
assessment contributes structured responses; contextual clarifies whether a
behaviour may reflect circumstance; practice offers exercises; perspective is an
optional interpretive lens. The production contract is `AttachmentContentModule`,
which carries the mode, claim strength, source-tier requirement, and review
status instead of a free-form prose blob.

## 14. Assessment blueprint

The blueprint (`src/data/attachment/assessmentBlueprint.ts`) fixes five bands:

- **`general-romantic`** (required, scored) — broad anxiety and avoidance.
- **`current-relationship`** (optional, scored) — anxiety/avoidance toward one partner.
- **`secure-functioning`** (required, scored) — positive capacities.
- **`context-state-check`** (required, **unscored**) — circumstances that qualify interpretation.
- **`recent-interaction`** (optional, **unscored**) — state-level reflection.

A band that only qualifies interpretation can never contribute to a score
(asserted in tests). The context band exists so circumstances never silently
become trait evidence.

## 15. Item families

`ATTACHMENT_ITEM_FAMILIES` defines one entry per construct with: what it
measures, what it must *not* accidentally measure, contextual confounds, whether
reverse scoring is appropriate, a target item range, explicit scope
compatibility, N/A essentiality, substance sensitivity, a culture note, and a
required source tier. Seven anxiety families, seven avoidance families, nine
security families, and one state family. **No family mixes the `state` scope with
trait scopes** — that is enforced by test.

## 16. Quick vs deep assessment

Two length profiles are defined as design choices, not clinical standards:

- **Quick check** — 12–18 scored items; bands `general-romantic`,
  `secure-functioning`, `context-state-check`.
- **Deep assessment** — 30–50 scored items; adds `current-relationship` and
  `recent-interaction`.

Recommended production counts: general anxiety 6–9, general avoidance 6–9,
current-partner anxiety 4–6, current-partner avoidance 4–6, security capacities
2–3 per composite member, context module brief and unscored.

## 17. Security capacity structure

The nine capacities remain scored individually (they are the precise unit), but
three **BodySignal-created** composites are surfaced so users see three areas
rather than nine fragments: **Support** (direct support seeking, receiving care,
responsive support), **Autonomy** (tolerating ordinary separateness, autonomy with
connection, communicated space), and **Repair** (re-engagement, repair, flexible
reassurance). Composites carry `bodysignalCreated: true` and are never presented
as validated subscales.

## 18. Result page hierarchy

1. **Primary dimensions** — Attachment Anxiety, Attachment Avoidance (never dominated by a style label).
2. **General vs current relationship** — side-by-side, differences expected not contradictory.
3. **Secure functioning** — the three composites with member capacities.
4. **Context / interpretation readiness** — what may be influencing the responses.
5. **Descriptive profile** — optional shorthand, secondary, off by default.
6. **What this may look like** — future authored explanation.
7. **What this does not mean** — future caution block.
8. **Relationship-specific differences.**
9. **Next reflection / learning path.**
10. **Journey over time** (future).

Substance-state contamination and insufficient data must remain visible rather
than hidden behind a score.

## 19. Context / interpretation readiness

Readiness replaces the previous "interpretation confidence". It is described in
plain language — `enough-context`, `some-limits`, `substantial-limits`,
`insufficient-context` — and is explicitly **not** a psychometric score. Its
factors: completion rate, too many opt-outs, a genuinely missing relationship
target, unknown sober baseline, recent unusual stress, substance-state
contamination, and large general/current divergence. All thresholds live in
`ATTACHMENT_INTERPRETATION_HEURISTICS` and are labelled product heuristics.
An explicitly chosen `general` target is **not** treated as unclear.

## 20. Source tiers

Four tiers (`ATTACHMENT_SOURCE_TIERS`): **1** foundational peer-reviewed
(Bowlby, Ainsworth, Mikulincer & Shaver, meta-analyses, validated measures);
**2** high-quality secondary/clinical; **3** practical/popular; **4**
BodySignal-created synthesis. Foundations, developmental claims, dimensional
scoring, relationship-specific attachment, physiology, substance use, the
assessment, and change/stability **must** use Tier 1/2 support; high-sensitivity
authoring targets are asserted to require Tier 1/2. Tier 4 material is never
presented as settled evidence.

## 21. Claim strength governance

`ATTACHMENT_CLAIM_STRENGTHS` defines `well-supported` ("Research consistently
finds…"), `plausible` ("Evidence suggests…"), `interpretive` ("One possible
reading is…"), and `uncertain`. `well-supported` and `plausible` require strong
sources. This is authoring/governance metadata; evidence letters are not surfaced
to users unless a surface already supports them.

## 22. Content review workflow

`ATTACHMENT_CONTENT_STATUSES`: `development` → `draft` → `research-reviewed` →
`editorial-reviewed` → `production`. A target at `production` must never still
carry `development: true` or a `[Dev placeholder]` marker (asserted in tests).
No CMS is built; the manifest plus tests are the governance.

Note (2026-10 hardening pass): the `[Dev placeholder]` tag is now confined to
never-rendered, test-governed data fields (claim/perspective/exercise scaffolds
and the example event). User-visible fields — construct names and short
descriptions, or-context card strings, development-influence titles and texts,
and all component chrome — were cleaned and carry production labels instead.

## 22b. Authored production modules

`src/data/attachment/contentModules.ts` holds the approved, user-facing
Attachment Dynamics copy as `AttachmentContentModule` records. Twenty-four modules
form one reading progression, declared by `ATTACHMENT_AUTHORED_MODULE_SEQUENCE`
and the subset constants `ATTACHMENT_FOUNDATIONS_SEQUENCE` /
`ATTACHMENT_RELATIONSHIP_SEQUENCE` / `ATTACHMENT_STATE_CONTEXT_SEQUENCE` /
`ATTACHMENT_REFLECTION_SEQUENCE` / `ATTACHMENT_PAIRINGS_SEQUENCE`:

| Order | Module id | Section | Content |
| --- | --- | --- | --- |
| 1 | `overview` | `overview` | what the attachment system does; dimensions primary; context; security as capacity |
| 2 | `development-and-origins` | `origins` | early development; influence not destiny; stability ≈ .39 |
| 3 | `working-models` | `origins` | relational predictions; hierarchical models; general vs specific vs state |
| 4 | `anxiety-and-avoidance` | `origins` | the two dimensions; hyperactivation; deactivation; high-high ≠ disorganized; movement |
| 5 | `relationships` | `relationships` | attachment inside relationships; pursue-withdraw loop; relationship-specific layers; real conditions |
| 6 | `reassurance-and-pursuit` | `reassurance` | reassurance as a relationship need; absorbable reassurance; pursuit loop; relationship-generated uncertainty; no forced certainty |
| 7 | `space-and-independence` | `space-and-independence` | space ≠ avoidance; return path; withdrawal context; autonomy with connection |
| 8 | `conflict` | `conflict` | conflict activation; pursuit/withdrawal loop; intensity ≠ importance; pause ≠ abandonment; safety |
| 9 | `communication` | `communication` | attachment information; direct communication; being heard; specific reassurance |
| 10 | `digital-communication` | `communication` | phone ambiguity; digital cues ≠ proof; real secrecy vs inferred threat; texting during conflict; monitoring limits; negotiated expectations |
| 11 | `sex-and-intimacy` | `sex-and-intimacy` | sex and attachment are not reducible to each other; connection seeking; exposure; desire ≠ diagnosis; consensual structures not ranked; consent explicit |
| 12 | `receiving-care` | `receiving-care` | receiving support is its own skill; support matching; care triggers vulnerability; absorbable reassurance; dependence ≠ lost autonomy |
| 13 | `separation-and-breakups` | `separation` | separation activates attachment; ambiguous loss; protest ≠ repair; protective distance; grief is not pathology; security can include letting go |
| 14 | `repair-and-reconnection` | `repair` | repair after disconnection; re-engagement; apology ≠ repair; ruptures that change the relationship; new learning |
| 15 | `body-and-nervous-system` | `body-and-nervous-system` | relationship threat feels physical but is not a biomarker; general stress physiology; mixed attachment physiology; HRV is not a security marker; polyvagal kept as a separate perspective; social buffering ≠ proof; sleep as a small association; body cues still useful |
| 16 | `context-and-activation` | `context-and-activation` | activation is state-dependent; current relationships create current evidence; relationship-specific variation; acute states distort interpretation; baseline ≠ event |
| 17 | `substance-state` | `substances-and-state` | association ≠ causation; intoxicated behaviour is state not identity; withdrawal/comedown changes behaviour; sober-partner vigilance needs context; substance use does not excuse harm; sober baseline as product guidance |
| 18 | `attachment-or-context` | `attachment-or-context` | the alarm may be about the past or about something real; reasonableness test; pattern-beyond-this-situation test; protective distance ≠ avoidance; understandable reassurance need; understandable ≠ effective; attachment and context interact |
| 19 | `secure-functioning` | `toward-security` | security as flexibility across support, autonomy, repair, and responsiveness; BodySignal composites are not validated subscales |
| 20 | `toward-greater-security` | `toward-security` | repeated new experiences and flexible change without guarantees |
| 21 | `attachment-event-reflection` | `attachment-event-reflection` | observable event, meaning, body cues, strategy, response, helpfulness, context, flexible next move |
| 22 | `journal-reflection` | `journal` | event-focused reflection across relationships and time |
| 23 | `perspectives` | `perspectives` | optional traditional and symbolic frames separated from science |
| 24 | `pairings` | `pairings` | ten unordered anxiety/avoidance-region interactions; no compatibility rank or outcome prediction |

The registry array is grouped by authoring batch rather than physically sorted;
the user-facing order comes from `ATTACHMENT_SECTIONS`, so order changes are made
there. `digital-communication` shares the `communication` section and therefore
renders as a second card in that tab.

`communication` and `digital-communication` are deliberately split: general
conversation-level material (inference, direct statements, being heard, specific
reassurance) stays in `communication`, while every digital cue (delayed replies,
read receipts, online status, social-media activity, asynchronous ambiguity,
texting during conflict, checking behaviour) is owned by
`digital-communication`. A test fails if a paragraph is shared between the two or
if a digital cue reappears in `communication`. Two modules — `digital-communication`
(`interpretive`) and `sex-and-intimacy`/`separation-and-breakups` (`plausible`) — are
production as *labelled BodySignal contextual synthesis* with their research gaps
still open; they are never presented as established attachment science.

The copy is reproduced verbatim and is never rewritten in code: the module
records store opening paragraphs (`body`) and titled `subsections`, plus
`reflectionPrompts`. `module.id` is an authoring-manifest target id, `sectionId`
matches that target, and `sourceIds` are existing registry ids only. The reusable
renderer `src/components/attachment/AttachmentAuthoredModule.tsx`
(`AttachmentAuthoredModule` / `AttachmentAuthoredSection`) displays title,
paragraphs, subsections, and the reflection block. `AttachmentDynamics` renders
`<AttachmentAuthoredSection sectionId={section.id} />` once at the top of the
tabpanel, so any newly authored module appears automatically in its section
without further UI wiring. Modules still in review keep the explicit development
notice; production modules do not.

### Claim metadata: backbone vs subsection

Module-level `claimStrength` / `evidenceClass` describe a module's scientific
backbone only. Each subsection declares a required `framing`
(`established-finding`, `evidence-supported-synthesis`,
`bodysignal-contextual-synthesis`, `reflective-editorial`) so BodySignal-created
contextual synthesis never reads as a direct empirical finding.

### Copy integrity

`src/lib/attachment/authoredCopyIntegrity.ts` fingerprints every authored module
(`structureHash`, `wordingHash`, `copySetHash`) and
`tests/attachment-copy-integrity.ts` compares the registry against
`tests/fixtures/attachment-authored-copy.integrity.json`. The reviewed snapshot
covers all 24 modules, including Pairings, while existing module wording hashes
remain unchanged. The three hashes distinguish wording changes from moves or
reorders and structural changes; normalisation is typographic only.

Enforcement is wired into normal validation: `package.json` runs
`tsx tests/attachment-copy-integrity.ts` through `verify:attachment-copy` from a
`prebuild` script, so `npm run build` fails on copy drift. Regenerating or
re-approving the snapshot requires the explicit
`ATTACHMENT_COPY_INTEGRITY_UPDATE=reviewed-copy-approved` token, which the build
never sets, so no build or test run can silently rewrite approved copy. The approved regeneration prints a reviewable change list (`+ added`, `- removed`,
`~ <id>: wording changed / copy moved or reordered / structure changed`).

The approved Pairings delta added one module and changed registry order/ids;
existing production module wording remains unchanged (verified against each
previous module's structure, wording, and copy-set fingerprints). New modules
participate automatically because the snapshot is computed from the registry.
`tests/attachment-authored-content.ts` asserts the copy's content rules,
ordering, framing, the Communication/Digital split, and governance.

## 23. Cross-link rules

Attachment constructs link to Patterns only through `related`,
`commonly-overlapping`, `conceptually-distinct`, or `possible-interaction`.
There is no `causes`, `equals`, `same-as`, or `equivalent` relation (asserted).
Example: attachment avoidance *may interact with* Avoidant One; attachment
anxiety *may interact with* Hypervigilant One, Rescuer, or Controller depending
on behaviour — but there is no one-to-one mapping.

## 24. Perspective separation

`ATTACHMENT_PERSPECTIVE_FRAMES` keeps three frames apart:
`scientific-attachment`, `traditional-perspective` (Buddhism, Stoicism, Somatic,
Chakric/Yogic), and `bodysignal-symbolic` (symbolic, mythology). Everything
except the scientific frame carries `separateFromScience: true`. Traditional
perspectives are represented faithfully in their own logic and are never blended
into scientific attachment theory.

## 25. Authoring manifest

`src/data/attachment/authoringManifest.ts` is the machine-readable list of every
final content target (`id`, `sectionId`, `mode`, `requiredDepth`,
`requiredSourceTier`, `claimSensitivity`, `userFacing`,
`requiredRelatedConstructs`, `assessmentRelevance`, `contextRelevance`,
`status`). A later authoring pass works through it and completion can be measured
against it. It contains no final prose. See
`docs/attachment-content-authoring-plan.md` for the work it represents.

## 26. Source registry

`src/data/attachment/sources.ts` is populated with the known research record,
including the integrated Substance State and Body & Nervous System clusters from
the DeepSeek and Qwen research runs. Each `AttachmentSourceReference` carries id,
label, authors, year (`null` when unknown), title, publication, `sourceType`,
conservative `tier`, topics, `evidenceUse`, `verification`, DOI/URL (`null` when
unknown — never invented), `notebookLmPriority`, and `usedByTargetIds`. Two
optional fields carry governance: `separateFromScientific` (true for polyvagal
theory sources, which must never be presented as the mechanism of adult
attachment) and `disagreementNote` (when the research runs disagreed). See
`docs/attachment-source-map.md`.

## 27. Source verification status

Verification is not binary: `verified-bibliographic`,
`verified-from-research-output` (Elicit-derived, not independently re-checked),
`partially-verified`, and `needs-verification`. `verified: true` is reserved for
a human having checked the citation against the source itself.

## 28. Source coverage matrix

`src/data/attachment/sourceCoverage.ts` holds one `AttachmentSourceCoverageEntry`
per manifest target, referencing target and source ids: `primarySourceIds`,
`supportingSourceIds`, `requiredTier`, `currentCoverage`, `claimSensitivity`,
`gaps`, `authoringReadiness`.

## 29. Authoring readiness

`authoringReadiness` is `ready`, `partially-ready`, `research-needed`, or
`blocked`. `summarizeAttachmentAuthoringReadiness()` returns the counts plus the
P0 blocking gap ids. After the substance/physiology integration no target is
blocked; `substance-state` and `body-and-nervous-system` are `partially-ready`,
never `ready`.

`authoringReadiness` (the state of the *evidence*) and the manifest's `status`
(the state of the *copy*) are separate axes. A target can therefore be authored
and `production` while its readiness stays `research-needed` — which is exactly
what happened to `digital-communication`, `sex-and-intimacy`, and
`separation-and-breakups`: the copy was approved only as labelled BodySignal
contextual synthesis, `claimStrength` stays `interpretive`/`plausible`, the
coverage entry keeps its gap, and the readiness label did not move.

## 30. Research gaps

`src/data/attachment/researchGaps.ts` records each gap with topic, why it
matters, affected targets, current coverage, needed source type, priority
(P0/P1/P2), and blocking flag. The substance and physiology gaps include the
acute-intoxication interaction, withdrawal/comedown, stimulant state, craving ×
relationship behaviour, partner intoxication, avoidant substance pathway,
avoidant decoupling, attachment-specific inflammation, attachment and pain,
adult autonomic signatures, and attachment-specific partner-support
physiology.

## 30b. Preserved research-run disagreements

`src/data/attachment/sourceConflicts.ts` keeps the DeepSeek and Qwen positions
side by side with a conservative resolution, rather than averaging them into
consensus. Reported targets and gaps are always the conservative reading (see
§31). A test asserts both positions are recorded and distinct.

## 30c. Claim prohibitions

`src/data/attachment/claimProhibitions.ts` lists claims the integrated research
does not support, for two governed domains (`substance-state`,
`body-and-nervous-system`): no causal addiction claim, no "intoxicated behaviour
reveals your true style", no "secure = high HRV", no "anxious = sympathetic
dominance", no "avoidant = dorsal-vagal shutdown", no polyvagal-attachment
mapping presented as science, no "body sensations prove attachment", no
"insecure attachment causes nervous-system dysregulation", no "insecure
attachment accelerates cellular ageing". Substance state is barred from the trait
score.

## 31. Source governance and blocking rules

- No target may reach `production` while an open P0 **blocking** gap exists —
  enforced by `tests/attachment-source-governance.ts`. After integration there
  are none.
- A practical Tier 3 source can never satisfy a Tier 1/2 requirement.
- User-facing copy may never claim more than its strongest mapped source
  supports, must distinguish theory from finding, and must keep
  **correlation distinct from causation**.
- HRV is never an attachment-security biomarker and never a scoring input;
  polyvagal content stays a labelled somatic metaphor, not science.
- Substance state (intoxication, withdrawal/comedown, craving) is never read as
  baseline attachment orientation.
- High anxiety + high avoidance is **not** adult disorganized attachment.

## 32. Dimensional id cleanup

`AttachmentConfigurationId` is now purely dimensional: two
`AttachmentDimensionalPositionId` positions joined by `--`. The old `secure-*`,
`anxious-*`, `avoidant-*`, and `high-high-*` ids are gone from types, pairings,
tests, and docs. Familiar style names appear only in the optional
`familiarLabels` metadata on a pairing profile, and 'disorganized' is never a
label. There is no stored-result migration cost because pairing ids were never
persisted in a result.

## 33. Files

- Contracts: `src/types/attachment.ts`
- Scoring: `src/lib/attachment/scoring.ts`
- Storage: `src/lib/storage/attachmentAssessmentStorage.ts`
- Data: `src/data/attachment/{index,common,sections,contexts,sources,constructs,assessment,pairings,events,orContext,targets,security,securityComposites,substances,withdrawal,development,readiness,contentModes,perspectives,itemFamilies,assessmentBlueprint,authoringManifest,sourceCoverage,researchGaps,sourceConflicts,claimProhibitions,sourceReadiness,contentModules}.ts`
- UI: `src/components/attachment/{AttachmentDynamics,AttachmentSectionNav,AttachmentContentSection,AttachmentAuthoredModule,AttachmentOrContextPanel,AttachmentAssessmentShell,AttachmentPairingsShell,AttachmentEventShell,AttachmentSpacePanel,AttachmentDevelopmentPanel}.tsx`
- Docs: `docs/attachment-dynamics-architecture.md`, `docs/attachment-content-authoring-plan.md`, `docs/attachment-source-map.md`
- Copy integrity: `src/lib/attachment/authoredCopyIntegrity.ts`, `tests/attachment-copy-integrity.ts`, `tests/fixtures/attachment-authored-copy.integrity.json`
- Tests: `tests/attachment-{contracts,scoring,navigation,content-system,source-governance,authored-content,copy-integrity}.ts`
