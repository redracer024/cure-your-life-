# Attachment Dynamics — content authoring plan

This is the hand-off document for the **final researched content pass**. The
architecture is locked; this file says exactly what content remains to be
written and the rules it must follow. Nothing here is final content.

The machine-readable source of truth is
`src/data/attachment/authoringManifest.ts`
(`ATTACHMENT_AUTHORING_MANIFEST`). Work through its targets; each one is a
measurable unit of completion.

## Authoring workflow

1. Pick an `AttachmentAuthoringTarget` from the manifest.
2. Gather sources at its `requiredSourceTier` (see below).
3. Draft an `AttachmentContentModule` (see `src/types/attachment.ts`) with the
   target's mode and claim strength.
4. Route it through `development → draft → research-reviewed →
   editorial-reviewed → production`.
5. On reaching `production`, set `development: false` and remove every
   `[Dev placeholder]` marker. Tests fail if a production target still carries a
   development marker. (Since the 2026-10 hardening pass the tag survives only
   in never-rendered, test-governed fields; rendered strings are cleaned as a
   matter of course.)

## Authored production modules (already written)

Twenty-four targets are no longer awaiting authorship. Their approved copy lives
verbatim in `src/data/attachment/contentModules.ts`, they are at status
`production` with `development: false`, and they render through
`AttachmentAuthoredModule`. They form one reading progression, in this order:

**Foundations**

1. `overview` — section `overview`
2. `development-and-origins` — section `origins`
3. `working-models` — section `origins`
4. `anxiety-and-avoidance` — section `origins`

**Relationships**

5. `relationships` — section `relationships`
6. `reassurance-and-pursuit` — section `reassurance`
7. `space-and-independence` — section `space-and-independence`
8. `conflict` — section `conflict`
9. `communication` — section `communication`
10. `digital-communication` — section `communication` (renders directly after `communication`)
11. `sex-and-intimacy` — section `sex-and-intimacy`
12. `receiving-care` — section `receiving-care`
13. `separation-and-breakups` — section `separation`
14. `repair-and-reconnection` — section `repair`

**Body / State / Context**

15. `body-and-nervous-system` — section `body-and-nervous-system`
16. `context-and-activation` — section `context-and-activation`
17. `substance-state` — section `substances-and-state`
18. `attachment-or-context` — section `attachment-or-context`

**Reflection / Change**

19. `secure-functioning` — section `toward-security`
20. `toward-greater-security` — section `toward-security` (renders directly after `secure-functioning`)
21. `attachment-event-reflection` — section `attachment-event-reflection`
22. `journal-reflection` — section `journal`
23. `perspectives` — section `perspectives`
24. `pairings` — section `pairings` (dimensional interaction-pattern synthesis; no compatibility ranking)

`anxiety-and-avoidance` deliberately lives in the `origins` section (not
`overview`) so the live foundations order is overview → development-and-origins →
working-models → anxiety-and-avoidance. The Dynamics sections in
`ATTACHMENT_SECTIONS` are ordered so the tab order and the reading order agree
with the sequence above; `digital-communication` is the one module that shares a
section, so it renders as a second card inside the Communication tab. The Body /
State / Context cluster gets its own `context-and-activation` and
`attachment-or-context` sections (so the reading order and tab order both run
Body → Context → Substance → Attachment-or-Context) and is declared by
`ATTACHMENT_STATE_CONTEXT_SEQUENCE`. All of these orders are asserted in
`tests/attachment-authored-content.ts` and
`tests/attachment-state-context-content.ts`.

`attachment-event-reflection` was re-homed out of `body-and-nervous-system` into
its own Reflection section so the interactive event-trace shell
(`AttachmentEventShell`) sits beneath the authored event-reflection explanation
instead of under unrelated body/nervous copy. `perspectives` was re-homed from
the Patterns & State group into the Reflection group, because it is a set of
reflective lenses rather than a state/context module. Pairings and Journey remain
tool tabs with their own authored/future copy boundaries. The educational
sequence and tool shells do not introduce duplicate content.
The Reflection / Change cluster is declared by `ATTACHMENT_REFLECTION_SEQUENCE`; Pairings is tracked by `ATTACHMENT_PAIRINGS_SEQUENCE` as a distinct closing module.

`secure-functioning` and `toward-greater-security` share the `toward-security`
section (the one section, like `communication`, that renders two modules); the
order inside the tab and the tab order itself agree with the reading sequence.

### Scaffold suppression

The Attachment Dynamics host derives whether a section has authored copy from the
authored registry (`getAttachmentAuthoredModulesForSection`), not from a
hard-coded id list. A content section with production copy no longer renders the
generic "Section scaffold" panel beneath it; a content section with no authored
copy still does. Functional shells (the Overview cross-links, the Development
panel, the Space panel, the event-trace shell, the journal action, the Pairings
and Assessment shells) are unaffected. The old standalone scaffold `Perspectives`
component was retired so the authored module is the only Perspectives rendering.

A batch 5 test (`tests/attachment-security-change-content.ts`) asserts the
renderer rule and that the shells stay in their proper sections.

The module array is grouped by authoring batch (foundations, relationships,
relationships-continued, body/state/context, reflection/change, Pairings) for
reviewability; the *user-facing* order comes from the section registry, not the
array. Pairings is the 24th production module and closes the authored
progression. It uses anxiety and avoidance regions as the primary representation,
offers no success/breakup prediction or compatibility ranking, and labels manual
partner input as an estimate rather than an independently assessed result. Its ten
unordered dimensional region combinations are generated from the four regions;
direct evidence for pair-specific outcomes remains a non-blocking research gap.
Pairings is sourced only from the existing dimensional, relationship-specific,
reassurance/support, conflict, and demand-withdraw registry, and its claim band
is `plausible` / `plausible`. No Tier-3 source establishes pairing-specific
science; each dyad description is explicitly BodySignal synthesis, not a direct
outcome finding.

The Event Reflection shell saves owner-scoped version-1 local records with
optional relationship target/label, observable event, interpretation, body and
strategy signals, partner response, helpfulness/protection/cost notes,
attachment/context contribution, flexible next move, state context, and safety
context. Events can be resumed, edited by stable id, deleted with confirmation,
and filtered by relationship. The event store is never passed into
`scoreAttachmentAssessment`; event reflection cannot alter anxiety, avoidance,
relationship-specific dimensions, or security-capacity scores.

Journey Across Time remains a development target, but its data/tool foundation is
live. Versioned owner-scoped snapshots retain general/current-relationship
anxiety and avoidance, optional state activation, security capacities and
BodySignal-created Support/Autonomy/Repair summaries (not validated subscales),
readiness, relationship target, context, assessment version, and scoring version.
The viewer presents snapshots and event timelines, scope/relationship filters,
and neutral descriptive differences only—no cause, prognosis, healing, or
relationship-outcome inference. Saving a future result can create a separate
snapshot through the result-to-snapshot converter without involving events.
The target's final educational copy remains unauthored. The converter preserves
normalized dimensions (nullable when insufficient), optional relationship
metadata, security-capacity and composite values, readiness, versions, and
context. Results remain dimension-first, with an optional secondary
familiar-position overlay; Pairings and Journey read saved records without using
events as score inputs.

Do not rewrite this copy in code. To change it, change it at the source and paste
the approved text in. The rows for these twenty-four targets are marked
**(production)** in the table below.

### Communication vs Digital Communication (deliberate split)

`communication` covers conversation-level material only: what communication
signals, inference and ambiguity in general, direct statements that reduce
guessing, being heard / not being interrupted, and specific reassurance. It does
**not** cover digital cues.

`digital-communication` owns the digital surface: delayed replies, read receipts,
online/last-seen status, typing and social-media activity, asynchronous
ambiguity, texting during conflict, checking behaviour, digital reassurance that
becomes monitoring, negotiated reply expectations, and digital privacy. The
former "Digital communication creates special ambiguity" subsection was removed
from `communication` and replaced by the standalone module; the copy-integrity
snapshot was regenerated for that approved change, and
`tests/attachment-authored-content.ts` fails if any whole paragraph is shared
between the two modules or if a digital cue reappears in `communication`.

`digital-communication` is production **as labelled BodySignal contextual
synthesis**: required tier is only 2, its claim strength is `interpretive`, and
`gap-digital-communication` (P1) stays open. Authoring it did not close the gap
and did not upgrade the research target from `research-needed`.

## Copy integrity (do not paraphrase)

`src/lib/attachment/authoredCopyIntegrity.ts` fingerprints each authored module
and `tests/attachment-copy-integrity.ts` compares the live registry against
`tests/fixtures/attachment-authored-copy.integrity.json`. Three hashes per module
(`structureHash`, `wordingHash`, `copySetHash`) separate a *wording* change from
a *move/reorder* and from a *structural* change. Normalisation is typographic
only (whitespace, line endings, smart quotes/dashes/ellipsis), so re-escaping
punctuation cannot trip it while any real wording edit still fails.

**Build-time enforcement.** `package.json` wires the suite into the normal
validation path, so authored-copy drift fails the standard build:

```
"prebuild": "npm run verify:attachment-copy"
"verify:attachment-copy": "tsx tests/attachment-copy-integrity.ts"
```

The `prebuild` script never sets the confirmation token, so `npm run build` can
fail on drift but can never rewrite the snapshot. A test asserts both facts.

**Adding a new authored module:** paste the approved copy, run the suite, and it
fails with “module(s) present in the registry but absent from the snapshot”.
Regenerating the snapshot is intentionally explicit, and it is also the way to
re-approve an existing snapshot after an approved edit (for example moving a
subsection between modules):

```
ATTACHMENT_COPY_INTEGRITY_UPDATE=reviewed-copy-approved npx tsx tests/attachment-copy-integrity.ts
```

The command prints exactly what it changed (`+ added module`, `- removed module`,
`~ <id>: wording changed` / `copy moved or reordered` / `structure changed`) so
the approval is reviewable rather than blind.

Never regenerate the snapshot merely to make a failing test pass after rewording
copy; the copy change must be approved first, and the snapshot diff is reviewed
alongside it.

## Editorial vs empirical metadata

Module-level `claimStrength` / `evidenceClass` describe a module's **scientific
backbone only** — they do not certify every sentence. Each authored subsection
declares its own `framing`:

- `established-finding` — reports a replicated research finding;
- `evidence-supported-synthesis` — BodySignal synthesis of supported findings;
- `bodysignal-contextual-synthesis` — BodySignal framing/boundaries, no single
  finding reported (e.g. “Attachment is not the only explanation”);
- `reflective-editorial` — guidance/reflection framing, not evidence.

`framing` is required, so BodySignal-created synthesis can never masquerade as a
direct empirical finding, and a test asserts synthesis subsections are not titled
like findings.

## Content that remains to be written

Twenty-four targets are authored; the table marks them **(production)** and the
remaining rows are outstanding. Exactly three educational targets remain:
`assessment`, `results-comparison`, and `journey-across-time`. Journey has
functional data/UI infrastructure, but its final educational copy remains
unauthored. Nothing outside this table may be authored without a manifest target.

| Target id | Section | Mode | Depth | Min tier | Sensitivity |
| --- | --- | --- | --- | --- | --- |
| overview **(production)** | overview | educational | standard | 1 | high |
| attachment-or-context **(production, evidence-limited)** | attachment-or-context | contextual | standard | 1 | high |
| anxiety-and-avoidance **(production)** | origins | educational | standard | 1 | high |
| development-and-origins **(production)** | origins | educational | deep | 1 | high |
| working-models **(production)** | origins | educational | standard | 1 | high |
| relationships **(production)** | relationships | educational | standard | 1 | high |
| reassurance-and-pursuit **(production)** | reassurance | educational | standard | 1 | moderate |
| space-and-independence **(production)** | space-and-independence | educational | standard | 1 | high |
| conflict **(production)** | conflict | educational | standard | 1 | high |
| communication **(production)** | communication | educational | standard | 1 | moderate |
| digital-communication **(production, evidence-limited)** | communication | educational | brief | 2 | moderate |
| sex-and-intimacy **(production, evidence-limited)** | sex-and-intimacy | educational | standard | 2 | moderate |
| receiving-care **(production)** | receiving-care | educational | standard | 1 | moderate |
| separation-and-breakups **(production, evidence-limited)** | separation | educational | standard | 1 | moderate |
| repair-and-reconnection **(production)** | repair | educational | standard | 1 | moderate |
| body-and-nervous-system **(production, evidence-limited)** | body-and-nervous-system | educational | standard | 1 | high |
| context-and-activation **(production, evidence-limited)** | context-and-activation | contextual | standard | 1 | high |
| substance-state **(production, evidence-limited)** | substances-and-state | educational | standard | 1 | high |
| secure-functioning **(production, evidence-supported synthesis)** | toward-security | educational | deep | 2 | high |
| toward-greater-security **(production)** | toward-security | reflective | standard | 2 | moderate |
| attachment-event-reflection **(production, BodySignal-created)** | attachment-event-reflection | reflective | brief | 4 | low |
| journal-reflection **(production, BodySignal-created)** | journal | reflective | brief | 4 | low |
| perspectives **(production, separated interpretive)** | perspectives | perspective | brief | 4 | low |
| pairings **(production, plausible interaction synthesis)** | pairings | educational | deep | 2 | moderate |
| assessment | assessment | assessment | deep | 1 | high |
| results-comparison | assessment | contextual | standard | 2 | high |
| journey-across-time | assessment | reflective | brief | 4 | low |

## Assessment remains to be authored

- Final item wording for every item family (`ATTACHMENT_ITEM_FAMILIES`), within
  each family's `targetItemCount` and `scopeCompatibility`.
- The **quick** (12–18 scored items) and **deep** (30–50 scored items) forms
  (`ATTACHMENT_ASSESSMENT_LENGTH_PROFILES`) — wording only, the bands are fixed.
- The context/state qualifier questions (unscored).
-  No item may mix `state` scope with `general`/`current-relationship` scope.

The authored production modules are dimension-first; the assessment questions
remain explicit placeholders pending a separately reviewed instrument. The
future integration contract is `AttachmentResponse[]` →
`scoreAttachmentAssessment()` → `AttachmentAssessmentResult` → local result save
and explicit `toAttachmentResultSnapshot()` conversion → snapshot storage. That
contract does not authorize questionnaire wording or psychometric scoring claims.

## Source tiers

1. Foundational peer-reviewed — Bowlby, Ainsworth, Mikulincer & Shaver, Fraley,
   meta-analyses, systematic reviews, validated measures.
2. High-quality secondary / clinical — reputable researchers, major clinical
   frameworks, rigorous textbooks.
3. Practical / popular — workbooks and practitioner material.
4. BodySignal-created synthesis — clearly labelled, never presented as evidence.

Foundations, developmental claims, dimensional scoring, relationship-specific
attachment, physiology, substance use, the assessment, and change/stability
**require** Tier 1/2. `well-supported` and `plausible` claims require strong
sources.

## Source registry

`src/data/attachment/sources.ts` is now populated. Each record carries id,
label, authors, year (or `null`), title, publication, source type, tier, topics,
`evidenceUse`, verification status, DOI/URL (or `null` — never invented),
`notebookLmPriority`, and `usedByTargetIds`. No DOI, URL, or year is fabricated.

## Source verification status

Verification is not binary:

- `verified-bibliographic` — publisher/year confirmed from the record.
- `verified-from-research-output` — surfaced by a research tool, not re-checked
  against the work itself.
- `partially-verified` — some fields known, others not.
- `needs-verification` — reserved for records not yet usable.

`verified: true` is set only when a human has checked the citation against the
source itself. Currently no source is marked `verified`.

## Source coverage matrix

`src/data/attachment/sourceCoverage.ts` has one entry per manifest target
(referencing target ids, not duplicating them): `primarySourceIds`,
`supportingSourceIds`, `requiredTier`, `currentCoverage`, `claimSensitivity`,
`gaps`, and `authoringReadiness` (`ready` / `partially-ready` /
`research-needed` / `blocked`).

## Authoring readiness

`summarizeAttachmentAuthoringReadiness()` (`sourceReadiness.ts`) reports counts by
readiness plus the P0 blocking gap ids. After the Substance State and Body &
Nervous System integration, **no target is blocked**: readiness is 16 ready, 8
partially ready, 3 research-needed, 0 blocked. `substance-state` and
`body-and-nervous-system` are **partially ready, never fully ready**. A target
with an open **P0 *blocking* gap** must not reach `production` — a test enforces
this. (The two former P0 blocking gaps are now non-blocking research priorities.)

Readiness (the evidence) and manifest `status` (the copy) are separate axes. The
three research-needed relationship targets (`digital-communication`,
`sex-and-intimacy`, `separation-and-breakups`) are authored and `production`
while their readiness labels and gaps are unchanged, because their copy was
approved only as labelled BodySignal contextual synthesis. The Batch 4 cluster
(`body-and-nervous-system`, `context-and-activation`, `substance-state`,
`attachment-or-context`) is likewise authored and `production` while all four
stay **partially ready** with their gaps open. The Batch 5 Reflection / Change
cluster (`secure-functioning`, `toward-greater-security`,
`attachment-event-reflection`, `journal-reflection`, `perspectives`) is authored
and `production`: `secure-functioning` and `toward-greater-security` stay
**partially ready** (`gap-receiving-care-dyadic`, `gap-earned-security-change`),
while the BodySignal-created reflective and perspective modules were already
`ready`. Do not read `production` as "the evidence matured".

## Claim prohibitions (substance state, body & nervous system, context)

`src/data/attachment/claimProhibitions.ts` records claims the integrated research
does **not** support. They are governance data, not copy. A future author must
not produce any of them.

**Pairings must never claim:**

- an attachment pairing predicts relationship success, failure, breakup, or whether
  someone should stay or leave;
- one combination is best, worst, most compatible, or doomed;
- anxious + avoidant is automatically toxic, secure + insecure automatically
  healthy, or similar/opposite regions automatically compatible/incompatible;
- one partner heals another by default;
- a manual estimate is the partner's assessment;
- higher anxiety + higher avoidance equals adult disorganized attachment.

Pairings remains `partially-ready`, claim strength/evidence class are `plausible`,
and `gap-pair-specific-outcomes` remains open. Its dimensional/dyadic sources
support a BodySignal interaction-pattern synthesis, not ten validated dyadic
outcome profiles. No Tier-3 source is used to establish pairing science.

**Substance State must never claim:**

- "insecure attachment causes addiction";
- "intoxicated behaviour reveals your true attachment style";
- "anxious people become clingy when high";
- "avoidants use drugs to avoid intimacy";
- "withdrawal activates attachment anxiety";
- that substance state feeds the trait attachment score.

**Body & Nervous System must never claim:**

- "secure attachment equals high HRV";
- "anxious attachment equals sympathetic dominance";
- "avoidant attachment equals dorsal-vagal shutdown";
- that polyvagal states map one-to-one onto attachment styles as science;
- "body sensations prove attachment activation";
- "insecure attachment causes nervous-system dysregulation";
- "insecure attachment accelerates cellular ageing".

**Context (attachment vs a reasonable reaction) must never claim:**

- that protective disengagement automatically equals avoidant attachment;
- that vigilance toward an unpredictable partner proves anxious attachment.

## Body / State / Context cluster (Batch 4)

The four Batch 4 modules exist to prevent one specific attachment-theory error:
mistaking general stress physiology, intoxication/withdrawal, real relationship
instability, or reasonable self-protection for proof of an attachment style. They
are authored, `production`, and evidence-limited:

- `body-and-nervous-system` (`plausible` / `emerging`). General stress physiology
  is taught as broader than attachment; body sensations are explicitly not
  biomarkers. **HRV is not an attachment-security marker** and the module states
  that no `higher HRV = secure` / `lower HRV = insecure` equation is supported.
  **Polyvagal terms are kept as a labelled Somatic Perspective**, never the
  scientific mechanism, and the one-to-one state→style mappings are named only to
  be rejected. Sleep is described as a small association, not a cause.
- `context-and-activation` (`plausible` / `plausible`). **State vs trait is the
  governing rule:** acute states change activation and capacity without creating a
  new attachment style, and the body of the module separates the general,
  relationship-specific, and recent-event layers by name. Real current-partner
  behaviour is kept in play alongside attachment expectations.
- `substance-state` (`plausible` / `emerging`). The sober-baseline association is
  evidence-supported; the acute-state reading is contextual synthesis grounded in
  pharmacology; the attachment × acute-drug predictions are explicitly
  unsupported. **Substance state is a stored qualifier, never a trait score.**
  The sober / relatively calm / not-withdrawing baseline is named as **BodySignal
  product guidance**, not as a claim that every validated measure screened for
  sobriety. Substance use does not excuse harm.
- `attachment-or-context` (`interpretive` / `emerging`). Primarily BodySignal
  contextual synthesis: real instability is not pathologised, protective distance
  is not automatically avoidance, a reasonable reassurance need is not
  automatically anxiety, understandable ≠ effective, coercion/unsafe conflict is
  not erased, and attachment and context are allowed to co-contribute.

Every physiology, substance, and context research gap the cluster rests on stays
open (see `docs/attachment-source-map.md`); authoring did not close them and did
not promote source readiness. The four modules are fingerprinted for copy
integrity like every other production module.

## Reflection / Change cluster (Batch 5)

The five Batch 5 modules turn the body/state/context material into practice. They
are authored and `production`:

- `secure-functioning` (`plausible` / `plausible`). **Security is flexibility,
  not perfection.** The module covers all nine security capacities — direct
  support seeking, receiving care, responsive support, tolerating ordinary
  separateness, autonomy with connection, communicated space, re-engagement,
  repair, and flexible reassurance — without rewriting the names into the copy.
  Reassurance and space are explicitly **not** prohibited, receiving care is kept
  distinct from asking, and return/re-engagement is explicit. The three composite
  groupings (`support`, `autonomy`, `repair`) stay `bodysignalCreated: true` and
  are **never** labelled validated subscales; no scoring changes.
- `toward-greater-security` (`plausible` / `plausible`). Attachment can change;
  insight alone is not treated as sufficient, and repeated new experience is the
  change mechanism without guaranteeing an outcome. Greater security does **not**
  mean tolerating instability, betrayal, disrespect, or abuse, and progress is
  explicitly not linear.
- `attachment-event-reflection` (`interpretive` / `emerging`). A BodySignal-created
  reflective structure — **not a validated clinical instrument** — that separates
  the observable event from interpretation, treats a body cue as non-diagnostic,
  separates strategy from trigger, includes the partner's response, examines
  attachment vs context explicitly, and ends with one flexible next-step option.
  It alters no trait score.
- `journal-reflection` (`interpretive` / `emerging`). BodySignal-created reflective
  guidance that tracks **events rather than style labels**, preserves
  relationship-specific differences, includes context/state, tracks exceptions,
  and treats change as more than attachment-score movement. It does not claim
  journaling is validated treatment.
- `perspectives` (`interpretive` / `traditional`). Explicitly **separated
  interpretive content**: Buddhist "attachment" is distinguished from attachment
  theory, Stoicism is not used to dismiss grief or harm, chakra/yogic material is
  not biomedical, symbolic interpretation is not causation, myth/archetype is
  metaphor, polyvagal stays a separate framework here too, and every
  non-scientific frame stays `separateFromScience: true`. Safety and reality
  override symbolic framing.

`gap-receiving-care-dyadic` (`secure-functioning`) and `gap-earned-security-change`
(`toward-greater-security`) stay open; production status does not promote
readiness. All five modules are fingerprinted for copy integrity.

## Preserved disagreements

`src/data/attachment/sourceConflicts.ts` keeps the DeepSeek and Qwen positions
side by side with a conservative resolution. BodySignal uses the conservative
reading; disagreements are never averaged into fake consensus. The standing
resolutions: avoidant decoupling is **limited / needs-verification**; the
conservative HRV reading wins (secure ≠ high HRV); attachment and pain stays a
**gap**; avoidant support-rejection is **not** generalised; the avoidant
substance pathway is stated as **weaker and less consistent** than the anxious
one.

## Research gaps

`src/data/attachment/researchGaps.ts` lists every gap with topic, why it matters,
affected targets, current coverage, needed source type, priority (P0/P1/P2), and
whether it blocks. See `docs/attachment-source-map.md` for the human-readable
summary.

## Blocking rules

- A target with an open P0 **blocking** gap cannot be moved to `production`
  until it is resolved, or the module is explicitly relabelled as BodySignal
  interpretive/limited-evidence. (After integration, no such gap is open.)
- `research-needed` targets must not be authored beyond what their mapped
  sources support.
- `partially-ready` targets may be authored only within the claim-prohibition
  list, and must state where research is absent rather than filling it.
- A practical Tier 3 source can never satisfy a Tier 1/2 requirement.

## Substance State and Body & Nervous System authoring guidance

- **Safe to teach (Substance State):** the sober-baseline association between
  insecure attachment and substance-use vulnerability; that anxious attachment
  is linked to coping-motivated use; that substances can produce behaviours
  that look like attachment anxiety or avoidance; that a partner's distress may
  reflect a genuinely unpredictable relationship rather than their attachment.
- **Requires cautious language:** substance-specific interactions, marijuana and
  intimacy (one specific sample), disorganized-attachment and opioid tendencies
  (needs replication), attachment change during treatment.
- **Safe to teach (Body & Nervous System):** insecure attachment is associated
  with poorer sleep quality (strongest finding); general social buffering;
  preliminary and inconsistent stress-reactivity findings.
- **Requires cautious language:** cortisol, HRV/RSA, inflammation, telomeres —
  all preliminary, confounded, or inconsistent.
- **Somatic perspective only, clearly labelled as metaphor:** polyvagal state
  descriptions and "what attachment activation might feel like in the body".
- **Never:** anything on the claim-prohibition list above.

## Source governance for user-facing copy

- Never claim more than the strongest mapped source supports.
- Distinguish theory from direct empirical finding; **correlation is not
  causation** — do not turn "associated with" into "causes".
- Preserve source disagreement; do not present one source as consensus.
- Do not cite a practical workbook as primary evidence.
- Do not map infant classifications onto adult romantic self-report without caveat.
- **Fearful / high-anxiety high-avoidance is not adult disorganized
  attachment.**
- Do not infer childhood history from an adult assessment result.

## Dimensional id cleanup

Internal dyadic ids (`AttachmentConfigurationId`) are now purely dimensional:
two positions joined by `--` (e.g.
`lower-anxiety-lower-avoidance--higher-anxiety-lower-avoidance`). The old
`secure-*` / `anxious-*` / `avoidant-*` / `high-high-*` ids are gone. Familiar
style names survive only in the optional `familiarLabels` field as secondary
metadata — never as ids, never as the stored result, and never as
'disorganized'.

## Non-negotiable rules

- Dimensions first; style names are secondary descriptive shorthand only.
- High anxiety + high avoidance is **never** adult disorganized attachment.
- General ≠ relationship-specific ≠ state; do not collapse them.
- Space ≠ avoidance; do not flatten temporary regulated space, chronic
  distancing, punitive silence, intoxicated withdrawal, and leaving unsafe
  conflict into one construct.
- Distress during real betrayal, threat, instability, or unsafe behaviour is
  contextually reasonable; do not relabel it as attachment anxiety.
- N/A, insufficient experience, depends-on-context, and prefer-not-to-answer are
  real data and never a midpoint.
- Childhood is influence, not destiny; keep later learning, life events,
  corrective experiences, and relationship-specific change in view.
- No diagnosis, disorder, pathology, or clinical cut-off language.
- Traditional/symbolic perspectives stay separate from scientific attachment
  content.
- Cross-links to Patterns use only `related`, `commonly-overlapping`,
  `conceptually-distinct`, or `possible-interaction`.

## Definition of done

- Every manifest target is at `production`, `development: false`, and free of
  dev markers.
- The source registry (`src/data/attachment/sources.ts`) is populated with
  human-verified references; claims reference them by id.
- `npm run lint`, `npm run build`, and all attachment tests pass.
- No user-facing copy implies diagnosis, compatibility, or psychometric
  precision.
