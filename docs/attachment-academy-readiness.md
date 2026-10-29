# Attachment Academy — Readiness Audit (no build, no UI)

Status: **readiness note only** — Attachment Academy is explicitly out of scope
for the stabilization pass. Nothing below was created for this audit; it
inventories what already exists so the eventual Academy workstream can reuse
it instead of duplicating it.

Target loop: **Assess → Learn → Notice → Practice → Review**

## What the current platform already provides

| Loop stage | Existing piece | Where | Reuse notes |
| --- | --- | --- | --- |
| **Assess** | Assessment Hub with three families: Attachment Dynamics (live), Pattern Profile (draft), Relationship & Conflict Profile (draft) | `AssessmentHub` via the `assessments` tab (`src/components/layout/TabContentRouter.tsx`); draft gating in `src/lib/billing`-adjacent entitlement/`isDevDraft` surfaces + `scripts/verify-assessment-leak.ts` | Draft families stay out of production leak gates; an Academy module sequence can deep-link into the live Attachment assessment only |
| **Assess → results** | Quick/Deep entitlement model, results view, explicit save | `src/components/attachment/AttachmentAssessmentShell.tsx`, `src/lib/quiz/assessmentUiModel.ts` | Results are the natural entry point for Learn modules; Deep mode = optional relationship context, never required |
| **Review** | Saved snapshots + Journey history | `src/lib/profile/assessmentSnapshots.ts` (`listAttachmentSnapshots`), `AttachmentJourneyShell`, My BodySignal “Attachment Journey” section | Owner-scoped, account-deletion covered; Academy “review” stage maps directly onto snapshots + journey timeline |
| **Learn** | Authored Attachment content library (dimensions, pairings, section labels) + semantic section anchors | `src/data/attachment/sources.ts`, attachment dictionary section links | Already indexed by unified search; Academy modules should link, not copy |
| **Notice** | Event Reflection, PersonContext, relationship timeline | `eventReflection` tab, `src/lib/relationships/personContext.ts`, `relationshipTimeline` | PersonContext lets a module ask “notice this in *this* relationship” without new storage |
| **Practice** | Guided Practices: 53-practice authored library, three-question chooser, player (Read/Guided modes), favorites/history/reflections (owner-scoped), recommendations, contextual handoffs | `src/components/practices/*`, `src/lib/practices/*` | Roadmap already states the Academy must reuse Guided Practices architecture rather than duplicate it |
| **Practice → reflect** | Field Notes (guide-attached, capped 200 notes × 600 chars, versioned schema) | `src/lib/guideMode/fieldNotesStorage.ts`, used by `RecoveryGuideReader` | The same storage pattern can back per-module notes |
| **Guide modes** | Brutal/Recovery tone preference, persisted across navigation | `src/hooks/useGuideMode.ts`, guide-tone profile preference in profile storage | If Academy text needs tone control it can ride the existing mode rather than a new setting |
| **Routing** | Tab router + previous/next pattern navigation + semantic section links | `src/components/layout/TabContentRouter.tsx`, `useDictionaryNavigation`, `verify:guide-links` / `audit:guide-links` gates | Guide-link gates already validate mapped/unmapped anchors honestly — same discipline fits module sequencing |

## Gaps the Academy would still need (report only — not built)

1. **Module content model**: there is no “module” entity today (sequence of
   Learn → Notice → Practice steps with completion state). Closest analogs are
   Guided Practices (single activity) and the onboarding flow (linear steps).
2. **Progress/completion persistence**: practices have history + reflections;
   there is no per-lesson completion ledger for a multi-lesson track.
3. **Assess → module routing**: assessment results currently hand off to
   practices/journal via the existing destinations, not to a curriculum path.
4. **No new UI, storage, taxonomy, or question banks were added in this pass.**

## Verdict

Reusable today: Assessment Hub, snapshots/Journey, Guided Practices (full
stack), Field Notes storage, guide modes, PersonContext, semantic section
routing, unified search, owner-scoped storage + account-deletion coverage.
The Academy is feasible as a thin sequencing layer over these pieces; the only
genuinely new engineering is a module/progress model and result→module routing.
