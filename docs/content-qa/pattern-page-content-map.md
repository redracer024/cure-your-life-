# Pattern page content map — Chronic Procrastinator (pilot)

Written **before** rewriting Serious, Witty, or Brutal. Every substantive idea in
the existing Classic record has a named home on the shared page. Nothing is
dropped; ideas that used to sit inside the Serious article now sit in a section,
and the revised Serious copy points at them.

Sources read: `src/data/patterns/strategies/chronic-procrastinator.ts` (Classic),
`src/lib/patterns/seed/catalog.ts` (canonical), the two draft handbooks, the
media registry, and the Classic journal prompts.

## Where each idea lives

| # | Idea (as it appears today) | Source field | Home on the shared page |
|---|---|---|---|
| 1 | Definition: repeated delay despite anticipated cost, feasible action available | `shortDescription` / canonical `description` | Hero definition (one line, under the title) |
| 2 | To-do list as literature; the folder ordered, unopened; "you are not lazy, you have been busy" | `seriousProfile[0]` | **Serious** (kept verbatim in the original; opening of the revised copy) |
| 3 | Core belief — "tomorrow has more time" | `coreBelief` | **Overview → Core belief** |
| 4 | Protective strategy — the monument task, research instead of action, waiting for conditions | `protectiveStrategy` | **Overview → Protective strategy** |
| 5 | Emotional signature — busyness with stuckness, relief and shame, dread maturing into urgency | `emotionalSignature[]` | **Overview → Emotional signature** |
| 6 | What a witness notices (partner, friend, coworker) | canonical `observed.looksLike` | **Overview → What a witness might notice** (behavioral observations) |
| 7 | Strengths underneath: thoroughness, early overwhelm signal, follow-through | `strengths[]` | **Overview → Strengths underneath** (moved, as requested) |
| 8 | What this is not: deliberate wait, limited capacity, perfectionism, withdrawal, overload | `whatItIsNot[]` | **Overview → What this is not** (lookalikes, moved) |
| 9 | What to look for / the pattern in one paragraph | `seriousProfile[1]` | Distributed: recognition in **Overview**, the four variants in **Common Forms**, the "single delayed task is not the pattern" line in **Overview → What this is not** |
| 10 | The February taxes loop, week by week, and the interrupt points | `seriousProfile[2]`, `patternLoop[]` | **The loop** (8 numbered steps) + **Serious** (the incident narrative stays in the original) |
| 11 | Why the pattern serves a function; the capacity underneath | `seriousProfile[3]`, `howItProtectsYou` | **Serious** (revised keeps this paragraph) + Overview strengths |
| 12 | When delay is legitimate: resources, illness/disability, unclear requirements, priorities, danger | `seriousProfile[4]` | **Serious** + **Hero → context note** (short version, near the top) |
| 13 | Variants: Researcher, Conditional Starter, Busy Detourer, Urgency Worker | `subPatterns[]` | **Common Forms** (renamed from Sub-Patterns) |
| 14 | Lookalike patterns: Perfectionist, Overloaded, Avoidant | `patternPairings[]` | **Pairings** — only where the catalog resolves the target |
| 15 | Boundary with neighbouring patterns (withdrawn, escapist, screen addict) | `seriousProfile[5]` | **Overview → What this is not** + **Pairings** |
| 16 | Relationship contexts: partner, friend, family, work | `relationshipLenses[]` | **Relationships** — each with its own example, impact, repair agreement |
| 17 | Relationship examples and what each person should notice | `relationshipLenses[].description` | **Relationships** (prose) + example/impact/repair panels |
| 18 | Paths that are developmental vs situational | `whereItOftenStarts[]` | **Origins & triggers** — split: triggers vs developmental origins |
| 19 | Situational triggers (first contact, judgment tasks, distant deadline) | pattern loop `trigger` stage + config | **Origins & triggers → Triggers** |
| 20 | Body claims | `bodyThemes` (explicitly: none asserted) | **Omitted** — the record asserts no body material, so no body panel; survivors are behavioral observations in Overview |
| 21 | Clinical overlap | generic panel copy | **Omitted** for this pattern (no authored overlap ids); replaced by the concise educational note |
| 22 | Journal questions | `journalPrompts[]` | **Journal prompts** — each opens "Write about this" |
| 23 | Reset protocol + boundary practice | `resetProtocol`, `boundaryPractice` | **Recovery → Start here — the original Classic sequence** |
| 24 | The two companion handbooks | draft registry | **Satire** and **Recovery** tabs (+ chapter read-aloud) |
| 25 | Animal metaphor (Sid the sloth) | source animal registry | Hero meta line + **Satire** |

## Tone copy decisions

- **Serious** — revised copy exists (`src/data/patterns/pageRevisions.ts`) but is
  **editorial preview only**. It keeps the opening scene, the function
  paragraph, and the legitimate-delay paragraph, and replaces the moved blocks
  (recognition list, loop, variants, relationship examples) with a pointer to
  the sections that now hold them. The full original Classic article is one
  switch away in the same panel.
- **Witty** — no revision written. The DEV review draft is the only copy that
  exists; it renders behind its "needs editorial review" badge, and the full
  original stays available.
- **Brutal** — no revision written, same as Witty.

## What still lacks a home

- Day-in-the-life / inner-monologue material: the Classic source records none,
  so no section renders (previously an honest empty accordion).
- Perspectives and Visuals: no source material exists for this pattern.
