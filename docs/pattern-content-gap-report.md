# Pattern Content Gap Report

Generated deterministically from the runtime catalog on 2026-10-12.
No hand-counted numbers, no editorial judgement ranking. State describes
the PAGE, never the person — this is editorial tooling only.

## Totals

Total canonical patterns                       56
Published                                      11
Draft / unpublished                            45
Families                                       12
Patterns in more than one family               45
Patterns with zero typed relations             35
Patterns with typed relations                  21
Patterns with contextNotes                     4
Patterns with notAutomatically                 4
Patterns with reflectionPrompts                2
Patterns with an animal metaphor               8
Patterns with a tone-bearing classic entry     7
Patterns with Brutal Guide                     2
Patterns with Recovery Guide                   2
Patterns with a practice link                  15
Patterns with typed sourceMaterialStatus       41
Metadata state complete                        56
Metadata state partial                         0

## Family distribution

Fight / power-control                          11 (2 published)
Flight / escape-avoidance                      9 (3 published)
Freeze / shutdown-withdrawal                   8 (2 published)
Fawn / appeasement-self-erasure                17 (1 published)
Attachment pursuit                             7 (1 published)
Attachment push-pull                           2 (1 published)
Self-regulation                                10 (3 published)
Identity                                       23 (4 published)
Meta / intellectualization-observer            7 (2 published)
Relationship dynamics                          12 (5 published)
Trauma-response-related                        2 (1 published)
Other / emerging                               0 (0 published)

## Top editorial gaps (deterministic priority)

Priority = published record (+8) + raw written source material (+4) +
classic entry exists (+2) + family-hub degree (min(families, 3)) +
aggregate completeness / 1000 tie-break, then id order.

1. **Perfectionist** — missing: Brutal Guide, Recovery
2. **The Avoider** — missing: none
3. **Shame Bearer** — missing: Brutal Guide, Recovery
4. **Emotional Flooder** — missing: Relations, Brutal tone, Brutal Guide, Recovery
5. **Fearful-Avoidant** — missing: Relations, Brutal tone, Brutal Guide, Recovery
6. **The Self-Abandoner** — missing: Brutal tone
7. **The Intellectualizer** — missing: Brutal tone, Brutal Guide, Recovery
8. **Stonewaller** — missing: Brutal tone, Brutal Guide, Recovery
9. **Anxious Clinger** — missing: Relations, Brutal tone, Brutal Guide, Recovery
10. **Chronic Comparer** — missing: Relations, Brutal tone, Brutal Guide, Recovery
11. **Chronic Procrastinator** — missing: Relations, Brutal tone, Brutal Guide, Recovery
12. **The Hypervigilant One** (draft) — missing: Brutal Guide, Recovery
13. **The Unheld One** (draft) — missing: Relations, Brutal Guide, Recovery
14. **The Workaholic** (draft) — missing: Relations, Brutal tone, Brutal Guide, Recovery
15. **The Chronic Apologizer** (draft) — missing: Brutal tone, Brutal Guide, Recovery
16. **The Compulsive Caretaker** (draft) — missing: Brutal tone, Brutal Guide, Recovery
17. **The Enabler** (draft) — missing: Brutal tone, Brutal Guide, Recovery
18. **The Handbook Collector** (draft) — missing: Brutal tone, Brutal Guide, Recovery
19. **The Self-Silencer** (draft) — missing: Brutal tone, Brutal Guide, Recovery
20. **The White Knight** (draft) — missing: Brutal tone, Brutal Guide, Recovery

## People-Pleaser depth-contract report (stabilization pass, 2026-10-16)

### 1. Definitive source and provenance

People-Pleaser has NO located definitive editorial package. The editorial
retrieval report states it directly: "Definitive-book gaps: People-Pleaser
and Chronic Liar packages not located in this retrieval; not evidence of
nonexistence" and "Locate People-Pleaser and Chronic Liar" is still on the
mapping batch. Exhaustive re-search this pass (repo, `content-import/`,
`/home/ni/Downloads/` — 95 BodySignal packages, tmp importers, /tmp) found no
file carrying People-Pleaser deep-section material (nervous-system profile,
six lenses, roadmap, relationship lenses, body maps).

Authoritative material that DOES exist (all verified this pass):

| Artifact | sha256 (first 16) | State |
| --- | --- | --- |
| `src/data/patterns/strategies/people-pleaser.ts` (untracked, added 2026-10-10) | `b6fef60b9af94090` | classic record: approved Batch-1 witty/brutal copy, serious profile, pairings, quiz phrases |
| `content-import/pattern-handbooks/sure-whatever-you-want.md` (Brutal) | `0e9773b12e78193a` | approved · published:false |
| `content-import/pattern-handbooks/waffles-guide-to-having-a-damn-preference.md` (Recovery) | `705bc7258e42b609` | approved · published:false |
| Raw source inventory #58 "The People-Pleaser" (Fawn, Waffles, written) | (transcribed metadata only) | no raw manuscript in repo |

### 2. Prior failing depth assertions → classification → action

| # | Assertion | Class | Action |
| --- | --- | --- | --- |
| 1 | pattern count is 15 (found 16) | E — contract stale | FIXED: `EXPECTED_PATTERN_COUNT` → 16 with provenance comment (pins exact corpus size; still fails on any change) |
| 2 | every pattern has all required sections | D — content genuinely missing | LEFT FAILING |
| 3 | every pattern carries all six perspectives | D | LEFT FAILING |
| 4 | every recovery roadmap has ≥4 complete stages | D | LEFT FAILING |
| 5 | core relationship contexts (7) | D | LEFT FAILING |
| 6 | explicit stressAndBody + symbolicBodyMap | D | LEFT FAILING |
| 7 | corpus carries 6 lenses per pattern (90 of 96) | D | LEFT FAILING |

No assertion was weakened, deleted, or waived. Classification D applies to
all six remaining: the required prose does not exist in any authoritative
People-Pleaser source, so authoring it here would fabricate psychology —
explicitly forbidden by the source-of-truth rule.

### 3. Sections present vs missing (current record)

Present and substantive: shortDescription, coreBelief, protectiveStrategy,
emotionalSignature, relationshipPattern, bodyThemes, commonLinkedSymptoms,
subPatterns (4), whereItOftenStarts, howItProtectsYou, howItHurtsYouNow,
serious/witty/brutal profiles, resetProtocol (7 steps), boundaryPractice,
journalPrompts (7), safetyGuardrail, quizAnswerPhrases (10), patternPairings
(3), color/glow.

**Still missing (editorial gaps — exact structural slots):**

1. `nervousSystemProfile` — object with `defaultResponse`, `threatScan`,
   `activationSigns[]`, `shutdownSigns[]`, `bodyHoldingPatterns[]`,
   `regulationNeeds[]` (shape: see any sibling, e.g. rescuer).
2. `wisdomPerspectives` — six lenses with ids `buddhism, stoicism, somatic,
   chakra, symbolic, mythology`, each `question` + ≥50-word `content` +
   `reflection`.
3. `recoveryRoadmap` — ≥4 ordered stages each with `goal`, ≥30-word
   `description`, `practice` (siblings carry 5).
4. `relationshipLenses` — 7 required contexts (dating, partnership,
   friendships, parenting, work, conflict, receiving; substance strongly
   recommended), each ≥3 substantive sentences; `substance` is separately
   claim-checked corpus-wide.
5. `stressAndBody[]` — explicit body entries (currently fallback-derived).
6. `symbolicBodyMap[]` — entries with `area` + reflectively-framed `meaning`.

Depth result after this pass: **6 People-Pleaser content assertions still
failing, by design** (was 7 — the stale count expectation was reconciled).
Next step for an editor: locate/obtain the definitive People-Pleaser package
and import these six sections verbatim; do not ask a builder to write them.
