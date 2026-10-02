# BodySignal Content Authoring Rules

Operational reference for anyone (human or coding agent) touching ailment
content in `src/data/ailments-core.json` and `src/data/ailments/*-detail.json`.

The goal is not to remove mind-body content. It is to keep the **epistemic
layers distinct**, so a reader can always tell what is medicine, what is
experience, and what is a reflective lens.

---

## 1. The four epistemic layers

| Layer | Examples of fields | May claim | Must not claim |
| --- | --- | --- | --- |
| **1. Medical Reality** | `physiologicalDescription`, `tones.clinical`, `interpretations.clinical`, `structuredContent.biologyPathway`, medical `influenceLayers`, `medical_safety` | Established mechanism, differential, risk factor, red flag | Emotion/trauma as a proven disease origin; invented citations, percentages, or institutional endorsements |
| **2. Somatic / Psychological Context** | somatic experience, symptom-amplification notes | How stress, sleep, mood, attention, and behaviour may modify severity, course, or perception | That a psychological state *is* the disease |
| **3. BodySignal Reflection Frameworks** | `emotionalRoot`, `metaphor`, `tones.witty`, reflection prompts, symbolic influence layers | Meaning-making, questions to sit with, metaphor | Literal physiology; anything that would be read as diagnosis |
| **4. Traditional / Symbolic / Esoteric Lenses** | TCM/Ayurveda/Jungian/chakra/biodecoding sections | Framework-internal causation, clearly attributed | Being restated as modern biomedical fact |

When in doubt, the layer is decided by the **surface**, not by the sentence.
`contentSafety.ts::classifySurface` is the canonical mapping.

---

## 2. Medical copy rules

- **Do not present emotion (or trauma) as a proven disease origin** without
  evidence. The unsupported template is `EMOTION causes DISEASE` with the causal
  verb attached directly to the emotion as its subject.
- **Distinguish the three strengths**: *cause* (established mechanism) vs
  *contributor/modifier* (may worsen, may influence severity) vs *symptom*.
  Contributor wording is always available and almost always correct:
  "Stress can worsen symptom perception in some people."
- **Do not invent citations, percentages, or institutional endorsements.** No
  `CDC confirms`, no `40-60% of patients`, no `primary risk factor` unless a
  real, checkable source is attached.
- **`medical_safety` is boring on purpose.** Plain, short, actionable,
  non-alarmist, medically conservative. No metaphor, no symbolism, no humour in
  red-flag sections.
- **Red flags must be condition-appropriate.** A cardiac chest-pain block does
  not belong on pneumonia; cauda-equina signs do not belong on a shoulder.
- **Severe, infectious, or emergency conditions must not get casual self-care
  gates.** If self-care is acceptable at all, phrase it conservatively and say
  urgently when it is not enough (e.g. septic arthritis: "Do not rely on
  self-care for a hot, swollen, painful joint.").

## 3. Symbolic copy rules

- **Allowed**: symbolism, metaphor, Jungian framing, reflective prompts,
  meaning-making.
- **Required**: label it as reflection/symbolism where ambiguity could exist
  ("Symbolically, this may invite reflection on…", "From a reflective
  perspective…", "This is a meaning-making lens, not a biomedical
  explanation.").
- **Not allowed**: symbolism masquerading as physiology. If the body is said to
  *create* a physical lesion *because* of an emotional state, that is a
  biomedical claim and belongs in layer 1 — where it is unsupported.

## 4. Traditional system rules

TCM, Ayurveda, chakra, yogic, and biodecoding/conflict-decoding material may be
represented faithfully **inside its own stated framework**:

- Qi stagnation, Damp-Heat, Jing depletion, Spleen Qi deficiency
- doshic imbalance, Agni disturbance, Srotorodha, Apana Vayu disturbance
- chakra and biodecoding interpretive maps

Rules:

- Attribution must stay explicit ("In Traditional Chinese Medicine, this may be
  described as Damp-Heat.").
- Never rewrite them into fake biomedical mechanisms ("Damp-Heat causes
  bacterial vaginosis according to modern physiology" — forbidden).
- Do not delete them merely because biomedical evidence is weak. Label, do not
  erase.

## 5. Special high-caution topics

Extra care, and generally a lower bar for flagging, applies to:

- cancer
- congenital and genetic conditions
- pregnancy / fetal conditions
- infection (especially serious or systemic)
- sexual assault / abuse
- bereavement
- childhood trauma
- severe neurologic and cardiac conditions

For these, default to the most conservative layer: acknowledge the real
mechanism, keep any interpretive material clearly labelled, and never let a
reflective lens read as an origin story.

## 6. Tag rules

- Tags are authored metadata. There is **no** generic psychosomatic tag
  fallback: a record with no authored tags renders with no tags.
- Never emit system-generated `somatic tension`, `posture check`, or `unspoken
  stress` on records that did not author them — they mislabel the condition and
  imply psychosomatic causation.

## 7. Schema rules

- `structuredContent.biologyPathway` is the **single** pathway source. The
  legacy top-level `biologyPath` is retired and must not return.
- `medical_safety` uses the existing keys only: `critical_alerts`,
  `seek_immediate_care_if`, `schedule_care_if`, `self_care_allowed_if`,
  `do_not_ignore`, `disclaimer`. Do not invent new safety schema.
- Every one of the 133 details must own an authored `medical_safety` block. The
  runtime fallback exists only as defensive protection.

## 8. Rules for coding agents

Coding agents **may**:

- move approved text between fields
- wire approved text into components
- add tests and guards
- mechanically preserve or delete content under an explicit instruction
- apply small, provable grammar repairs

Coding agents **should not** casually author disease-specific doctrine,
mechanisms, red flags, or statistics. Content authoring should be deliberate and
separately reviewed. When a fix would require inventing medical content, prefer
to **defer and report** rather than guess.

---

## 9. Biology pathway rules

`structuredContent.biologyPathway` is the one supported pathway source (the
legacy top-level `biologyPath` is retired). It is rendered inside the Clinical
card, so it is a **medical surface** and follows every rule in §2.

A pathway should:

- describe a clinically grounded progression, differential, or mechanism
- use **3–6 nodes** normally (2 minimum, 8 maximum — a differential such as
  urinary incontinence legitimately reaches 8)
- preserve chronological/causal order **only where medically appropriate**
  (an ordered list is fine for a cascade; a differential is a set, not a story)
- keep screening/differential nodes distinguishable from causal-mechanism nodes
- name node roles such as: trigger / initiating process, tissue or system
  response, symptom mechanism, differential screen, complication or risk,
  monitoring/recovery

A pathway must **not**:

- assert an emotion→disease chain (`stress causes…`, `grief produces…`)
- include symbolic, archetypal, or reflective nodes (those belong in Influence
  or Perspectives)
- present TCM/Ayurvedic/metaphysical concepts as biomedical mechanism
- state uncertain mechanisms as established fact
- repeat a node title within the same record
- contain paste/corruption artifacts

Not every record needs a pathway. Records without one are tracked explicitly in
`tests/pathway-coverage-manifest.ts`; adding a pathway is authoring, not wiring.

## 10. Enforcement

The rules above are enforced (not merely documented) by:

- `src/lib/ailments/contentSafety.ts` — reusable, pure detectors
- `tests/content-safety-contract.ts` — broad idempotent smoke guard
- `tests/medical-safety-ownership.ts` — safety-block ownership + drift
- `tests/causal-medical-safety.ts`, `tests/fabricated-claims-safety.ts`,
  `tests/regional-weight-safety.ts` — domain-specific regressions
- `tests/biology-pathway-ui.ts`, `tests/biology-pathway-contract.ts`,
  `tests/legacy-biology-path-retirement.ts` — pathway source + structural integrity
- `tests/pathway-coverage-manifest.ts`, `tests/softener-retirement.ts` —
  coverage governance and the no-render-time-rewrite guard

Run them with `npx tsx tests/<name>.ts`.

---

## 11. Pattern / Inner-Experience Copy Rules

Rules for the pattern corpus in `src/data/patterns/**` (inner-experience,
relationship, substance, recovery, and reflective copy). These are the
authoring conventions the recent pattern-depth work established; they are
guidelines for authors and reviewers, not runtime tests.

### C1 — Epistemic language

Evidence-supported descriptive material may be stated more directly.
**Interpretive** pattern material must stay hedged: *may*, *can*, *sometimes*,
*worth asking*, *one possibility*, *may function as*.

Do not present inferred motive as fact. Avoid in particular:

- "You do this because…"
- "The real reason…"
- "You are projecting…"
- "This proves…"

Grade the claim honestly: a strong, well-supported observation can be stated
plainly; a speculative reading stays a question or a lens. Never silently
upgrade an interpretation to a fact.

### C2 — Dual-function rule

A behaviour may serve more than one function at once. Genuine care and
self-protection can coexist. Do not reduce:

- generosity to manipulation
- vigilance to paranoia
- caregiving to pathology
- criticism to projection
- sacrifice to avoidance

### C3 — Relationship copy

Prefer:

- observable behaviour
- hidden or unspoken expectation framed as a possibility
- the reciprocal loop
- the legitimate underlying need
- the other person's possible experience
- a direct alternative
- repair

Avoid: mind-reading, diagnoses, assigned motives, gender stereotypes, and
simplistic attachment labelling.

### C4 — Substance relationship copy

Keep these distinct: immediate safety action; support; consequence-buffering or
accommodation; and taking ownership of another adult's recovery.

Avoid moralistic labels — *enabler*, *codependent*, *tough love* — unless the
term itself is being discussed critically. Do not provide detox protocols,
dosing, taper schedules, or withdrawal-management instructions; those belong
with medical professionals.

### C5 — Boundary / control nuance

Do not reduce this to a slogan. The general framing is that a **boundary** is
about what I will do, permit, or participate in, while **control** is an attempt
to dictate another adult's behaviour. But legitimate protective restrictions
may still apply around children, driving, violence, shared finances or
property, and medical danger.

### C6 — Cultural context

Do not assume that directness is always healthier, that Western individualism
is the default, that family duty is pathology, that collective caregiving is
unhealthy, or that indirect communication is automatically dysfunctional.

### C7 — Copy length / structure

Word-count targets are guidelines, not tests. For long-form blocks:

- use paragraph boundaries when the idea naturally shifts
- prefer 2–4 readable paragraphs over one 250-word wall
- do not pad short, complete content
- do not split text merely to hit a word-count target

Renderers should preserve an author's intentional `\n\n` blank-line
separators (see `splitParagraphs`) rather than flattening them.

### C8 — Coding-agent rule

Coding agents **may**: insert approved copy verbatim; preserve paragraph
structure; move or wire approved content; and test rendering.

Coding agents must **not** independently deepen psychological doctrine, add
motives, add research claims, or rewrite pattern voice unless explicitly
authorized for a specific task.
