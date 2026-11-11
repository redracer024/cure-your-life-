# BodySignal Pattern-System Reconciliation

_Generated from repository sources. Canonical registry is the single source of truth; the Dictionary is a legacy view layer._

- Canonical patterns: **77** (11 published, 66 draft)
- Legacy Dictionary entries: **17** files, **153** sub-patterns
- Unification: **12 exact** (same concept, incl. renames) · **3 broader/related** · **2 distinct**
- Handbook manuscripts: 148 files (74 satire + 74 recovery), ledger 143 needs-review / 5 approved
- Genres: Distance / Withdrawal (12) · Caretaking / Approval (14) · Pursuit / Reassurance (10) · Anger / Defense / Control (14) · Shame / Performance (7) · Escape / Regulation (11) · Identity / Visibility (8) · Meta / Intellectualization (9) · Dating / Commitment (6)
- Media: 74 registry items across 11 patterns

## Legacy → canonical map

| Legacy entry | Canonical | Relation | Note |
|---|---|---|---|
| The Martyr (`martyr`) | `martyr` | exact | Verified self-link: same concept, same id. |
| The Overloaded One (`overloaded-one`) | `overloaded-one` | exact | Verified self-link: same concept, same id. |
| The Unheld One (`unheld-one`) | `the-unheld-one` | exact | Verified self-link: renamed id, same concept (canonical the-unheld-one). |
| The Controller (`controller`) | `controller` | exact | Verified self-link: same concept, same id. |
| The Invisible One (`invisible-one`) | `invisible-one` | exact | Verified self-link: same concept, same id. |
| The Perfectionist (`perfectionist`) | `perfectionist` | exact | Verified self-link: same concept, same id. |
| The Shame-Bearer (`shame-bearer`) | `shame-bearer` | exact | Verified self-link: same concept, same id. |
| The Over-Responsible One (`over-responsible-one`) | `over-responsible-one` | exact | Verified self-link: same concept, same id. |
| The People-Pleaser (`people-pleaser`) | `people-pleaser` | exact | Verified self-link: same concept, same id. |
| The Avoidant One (`avoidant-one`) | `avoider` | exact | Verified self-link: renamed id (legacy avoidant-one → canonical avoider), same concept. |
| The Hypervigilant One (`hypervigilant-one`) | `hypervigilant-one` | exact | Verified self-link: same concept, same id. |
| The Chronic Liar (`chronic-liar`) | `chronic-liar` | exact | Verified self-link: same concept, same id. |
| The Silenced One (`silenced-one`) | `the-self-silencer` | broader-narrower | Legacy Silenced One is the broader umbrella (people-pleasing, conflict avoidance, tension-and-silence, blurt-or-freeze); canonical the-self-silencer is the narrower voice-suppression center. Route to the canonical; keep the legacy entry as the umbrella view. |
| The Grief-Bearer (`grief-bearer`) | — | distinct | No canonical grief-bearer record and no verified self-link; grief media stays unlinked. Distinct until an approved canonical + package exist — never force-mapped. |
| The Entangled One (`entangled-one`) | — | distinct | Relational entanglement umbrella (rescuer/pursuer/appeaser/crisis-pair facets). No single canonical equivalent; overlaps fearful-avoidant and pursuer-side canonicals without being any one of them. Retained as its own concept. |
| The Anger Shield (`anger-shield`) | `the-angry-one` | broader-narrower | Legacy Anger Shield is a shield-style umbrella (explosive, cold, contempt, debater, sniper); canonical anger-defense-control patterns are narrower centers. No verified self-link — route by genre, do not merge silently. |
| The Rescuer / White Knight (`rescuer`) | `the-white-knight` | related-concept | Legacy Rescuer/White Knight umbrella vs canonical the-white-knight + the-enabler split. Related but not identical — cross-link, never merge without human ruling. |

## Ambiguous merges held for human decision (NOT auto-merged)

- **The Silenced One**: Legacy Silenced One is the broader umbrella (people-pleasing, conflict avoidance, tension-and-silence, blurt-or-freeze); canonical the-self-silencer is the narrower voice-suppression center. Route to the canonical; keep the legacy entry as the umbrella view.
- **The Grief-Bearer**: No canonical grief-bearer record and no verified self-link; grief media stays unlinked. Distinct until an approved canonical + package exist — never force-mapped.
- **The Entangled One**: Relational entanglement umbrella (rescuer/pursuer/appeaser/crisis-pair facets). No single canonical equivalent; overlaps fearful-avoidant and pursuer-side canonicals without being any one of them. Retained as its own concept.
- **The Anger Shield**: Legacy Anger Shield is a shield-style umbrella (explosive, cold, contempt, debater, sniper); canonical anger-defense-control patterns are narrower centers. No verified self-link — route by genre, do not merge silently.
- **The Rescuer / White Knight**: Legacy Rescuer/White Knight umbrella vs canonical the-white-knight + the-enabler split. Related but not identical — cross-link, never merge without human ruling.

## Retired / redirect plan (safe, verified-first)

- KEEP `src/data/patterns/*` (PATTERNS_DATA) as the legacy view layer until every exact mapping is verified in the browser; it is now read through `unifiedPatternSystem`, not as a competing registry.
- KEEP both navigation doors (`Patterns` classic view, `Dynamics` canonical) — they resolve to one identity via `legacyDictionaryRouteToCanonicalSlug` + unified search.
- RETIRE ONLY AFTER VERIFICATION: the standalone `pattern:` search branch for mapped entries (already redirects to canonical), duplicated conceptual prose, and any route that forks identity. No legacy content deleted until its replacement is verified.
- Legacy Dictionary URLs: resolve via `legacyDictionaryRouteToCanonicalSlug(legacyId)` → canonical slug; unmapped entries keep the legacy view (no dead links).

## What was NOT invented

- No new canonical patterns for the 26 (actually 16-file / 165-concept) classic entries.
- No grief-bearer canonical, no Recovery narration audio, no placeholder coverage content.
- No silent merges: silenced-one, anger-shield, rescuer, entangled-one, grief-bearer stay explicitly ruled, not folded.
