# Assessment Platform Architecture

Status: implemented and gated (2026-10-16). Covers the generic assessment
platform described in the master roadmap (§ assessment families, generic
snapshot model, §89 leak rules).

## Shape

The platform is one registry-driven pipeline with three live families:

- **Attachment (Quick & Deep)** — the existing full assessment, adapted by
  reference through the same runner surface (`AttachmentAssessmentShell`).
- **Pattern Profile** — maps a respondent to canonical person-pattern ids.
- **Relationship & Conflict Profile** — maps to relationship-tendency and
  pattern targets.

### Source layout

| Layer | File | Role |
| --- | --- | --- |
| Types | `src/lib/assessments/types.ts` | `AssessmentDefinition`, `AssessmentQuestionBank`, options/scores, result targets |
| Registry | `src/lib/assessments/registry.ts` | The three family definitions; `loadAssessmentQuestionBank` |
| Scoring | `src/lib/assessments/engine.ts` | `runGenericAssessment` — deterministic, versioned scoring model |
| Entitlement | `src/lib/assessments/entitlement.ts` | Tier access: quick free, deep premium (`isPremiumEntitled`) |
| Snapshots | `src/lib/assessments/snapshotStorage.ts` | Versioned local snapshot records (cap 100), owner-scoped |
| Validation | `src/lib/assessments/validation.ts` | Bank/option/target integrity checks |
| Dev fixtures | `src/data/assessments/devFixtureBanks.ts` | DEV-only fixture question banks for the two new families |
| Dev entitlement | `src/lib/assessments/devEntitlementFixture.ts` | DEV-only premium fixture for exercising deep-tier gating |
| Hub UI | `src/components/assessments/AssessmentHub.tsx` | Family cards, tiers, coming-soon for dev families in production |
| Runner UI | `src/components/assessments/AssessmentRunner.tsx` | Question flow, `filterProductionQuestions`, result + next-step routing |

## Hard rules (enforced by tests + leak gate)

1. **Fixture banks never ship.** `loadAssessmentQuestionBank` loads fixtures
   only inside a POSITIVE `if (import.meta.env.DEV)` branch with the dynamic
   imports written literally in that branch (a loader lambda stored on the
   definition defeats Rollup's dead-branch elimination — this exact bug was
   found and fixed by the leak gate). `scripts/verify-assessment-leak.ts`
   scans the fresh `dist/` for every fixture id, version string, and prompt
   fragment, and fails the build on any hit.
2. **Only published questions reach a production run.**
   `filterProductionQuestions(bank)` strips unpublished items regardless of
   what a bank contains.
3. **Snapshots describe the measurement, never the person.** Identity labels
   are banned at this layer; new completions are new records, history is
   never overwritten. Attachment Journey snapshots remain the single source
   of truth for attachment and are adapted by reference — never copied into
   a second silo.
4. **Deep tier is premium-gated** through the shared entitlement path; the
   DEV fixture lets development exercise the gated branch without billing.
5. **Development families show a coming-soon state in production** — the
   family card metadata ships (title only), the questions and results do not.

## Publication path for a new family

1. Write the editorial bank and set it as the definition's `questionBank`.
2. Remove/replace the DEV fixture branch reference for that family id.
3. Re-run `npm run build && npm run verify:assessment-leak` — the positive
   controls prove the hub still ships; the negative controls prove the draft
   content does not.
4. Keep result targets on canonical ids only (patterns / tendencies), so
   every result routes to an existing published surface.
