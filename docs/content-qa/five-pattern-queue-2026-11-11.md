# Five-pattern completion queue — 2026-11-11

Baseline: shared-page layout (`src/components/patterns/dynamics/SharedPatternPage.tsx` + `src/data/patterns/pageConfig.ts`). Publishing stays a separate explicit decision — nothing below publishes or promotes ledger stages.

Ledger source: `content-import/pattern-handbooks/editorial-status.json`. Runtime resolution: `getBrutal/RecoveryGuideForPattern` (`src/lib/patterns/catalog.ts`); DEV/preview exact-draft preference over shared fixtures (`src/components/patterns/dynamics/PatternDynamicsDetail.tsx:157-161`). Classic prod set: `src/data/patterns/index.ts` (DEV guard excludes previews from prod bundle).

## 1. Chronic Procrastinator (`chronic-procrastinator`)
- Canon: `src/lib/patterns/seed/catalog.ts` — published, status draft.
- Classic: `src/data/patterns/strategies/chronic-procrastinator.ts` — DEV-only needs-review; prod reach: none (honest minimal page in prod).
- Tones: Serious from Classic; Witty/Brutal empty in Classic → DEV voices (`src/data/patterns/voiceDrafts.ts` 4+5 paras) render in DEV only; revised Serious/Witty/Brutal (`src/data/patterns/pageRevisions.ts`) editorial-preview only.
- Handbooks: `tomorrow-has-an-excellent-business-plan.md` + `name-the-next-action-do-that-part.md`, both needs-review. Runtime: none. DEV/preview resolves exact drafts.
- Mascot/media/journal: no animal, media 0, journal via Classic (needs review).
- Already connected: `pageConfig` triggers (5), developmentalOrigins (5), lensDetails (4), `loopStageLabels: {origin:'Situation'}`, hiddenSections body/clinical.
- Missing writing (for you): final sign-off copy for Classic article; mascot/media decision (leave empty or commission); confirm revised-tones preview vs Classic verbatim.
- Completed needing human review: Classic file, both handbooks (needs-review → review), revised tones, `pageConfig` notes.
- Blocker: needs-review stages + DEV-only classic; prod shows minimal page until publish decision.

## 2. Chronic Interrupter (`the-chronic-interrupter`)
- Canon: `src/lib/patterns/seed/expansion.ts (EXPANDED_DRAFT)` — unpublished, draft.
- Classic: `src/data/patterns/strategies/chronic-interrupter.ts` — DEV-only needs-review; prod reach: none.
- Tones: same DEV-voice pattern as procrastinator (4 witty / 4 brutal in `voiceDrafts.ts`); no revised tones.
- Handbooks: `i-know-how-your-sentence-ends.md` + `give-the-floor-back.md`, both needs-review. Runtime: none (no shared fixture names it).
- Mascot: Chatter the Squirrel via `resolveSourceAnimalForPattern`; media 0; journal via Classic only.
- Already connected: `pageConfig` heroLine/contextNote/educationalNote + `loopStageLabels`; triggers/origins/lenses intentionally omitted (no authored source — origins falls back to Classic where-it-often-starts, lenses render prose only).
- Missing writing (for you): triggers, developmental origins, lens example/impact/repair (5 contexts) — no source exists; EITHER supply OR explicitly approve omission; mascot art/media decision.
- Completed needing human review: Classic file, both handbooks.
- Blocker: unpublished canon + needs-review everything; sparsest of the five in prod (hero + definition + empty states).

## 3. People-Pleaser (`people-pleaser`)
- Canon: `src/lib/patterns/seed/catalog.ts` — unpublished, needs-review (legacy `people-pleaser`).
- Classic: prod `people-pleaser` (`src/data/patterns/strategies/people-pleaser.ts`) + DEV Classic expanded (`people-pleaser-classic.ts`, DEV-only needs-review). Prod reach: YES via base record (6/73/130 tones, 7 journal, 4 sub-patterns).
- Handbooks: OWN pair APPROVED — `sure-whatever-you-want.md` (brutal-people-pleaser-waffles) + `waffles-guide-to-having-a-damn-preference.md` (recovery-people-pleaser-waffles). Runtime prod currently resolves SHARED fixture `brutal/recovery-self-abandoner` (patternIds `[self-abandoner,people-pleaser]`, first id ≠ people-pleaser) — verified NOT its book; DEV/preview already prefers the exact Waffles drafts via the shared-fixture rule. No code change made; promotion/publish is your explicit decision.
- Mascot: Waffles the Border Collie (`waffles-border-collie`); media 0; journal 7.
- Already connected: `pageConfig` hero/context/educational notes; DEV Classic preview wiring.
- Missing writing (for you): none structural — approve DEV Classic vs base Classic delta; media decision.
- Completed needing human review: DEV Classic file, approved Waffles pair (pre-publish verification: patternIds, backlinks, badges), `pageRevisions` n/a.
- Blocker: unpublished canon; prod shows shared-fixture badge until own pair is published (your call).

## 4. Stonewaller (`stonewaller`)
- Canon: `src/lib/patterns/seed/catalog.ts` — published, draft, NO legacyPatternId (hence no prod classic link).
- Classic: `src/data/patterns/strategies/stonewaller.ts` — DEV-only needs-review; prod reach: none. Tones intentionally empty (no approved copy; page renders honest empty states).
- Handbooks: `the-house-with-no-door.md` + `a-door-a-pause-a-way-back.md`, both needs-review. Runtime prod resolves SHARED `brutal/recovery-avoider` (patternIds `[avoider,stonewaller]`, first id avoider) — verified NOT its book, shown with shared-with badge; DEV/preview prefers exact Stonewaller drafts.
- Mascot/media: none / 0; journal 0 in prod (Classic DEV-only).
- Already connected: Classic file documents both wirings; no `pageConfig` entry (no heroLine override — hero comes from `heroTaglines.ts`).
- Missing writing (for you): Witty + Brutal tone copy (explicitly omitted — supply or approve empty); mascot/media decision; Classic review.
- Completed needing human review: Classic file, both handbooks.
- Blocker: needs-review stages; prod minimal page (hero + definition + shared-fixture guides with badge).

## 5. Martyr (`martyr`)
- Canon: `src/lib/patterns/seed/catalog.ts` — unpublished, needs-review (legacy `martyr`).
- Classic: prod `martyr` (`src/data/patterns/strategies/martyr.ts`) — YES (6 serious / 69 witty paras / 105 brutal, 14 journal, 8 loop, 8 lenses, 10 sub-patterns). Richest of the five.
- Handbooks: Brutal `the-complete-morons-handbook-to-behavioral-martyrdom.md` APPROVED; Recovery `ledgers-guide-to-giving-without-a-receipt.md` needs-review. Runtime: NONE published (approved brutal not yet published — publishing is your decision, not taken here).
- Mascot: Ledger Sphynx (`ledger-sphynx`); media 7 (only one of the five with media); journal 14.
- Already connected: all existing wiring; no `pageConfig` entry needed (full classic carries the page).
- Missing writing (for you): none — recovery handbook review to close the pair; publish decision for the approved brutal.
- Completed needing human review: Recovery handbook (needs-review → review); approved brutal pre-publish check.
- Blocker: unpublished canon; prod hides the whole pattern until publish decision despite complete Classic.

## Cross-pattern notes
- No new connections were promoted: approved-but-unpublished books (People-Pleaser Waffles ×2, Martyr brutal, Chronic-Liar ×2, Perfectionist/Shame-Bearer pairs) stay draft-visible-only in DEV/preview per `draftRegistry.ts` + `index.ts` DEV guards. Production bundle unchanged (verified by existing `pattern-shared-page.ts` §4 + pilot-voices dist-leak scan).
- Shared-fixture verification (runtime `patternIds`): `brutal-avoider[avoider,stonewaller]`, `recovery-avoider[avoider,stonewaller]`, `brutal-self-abandoner[self-abandoner,people-pleaser]`, `recovery-self-abandoner[self-abandoner,people-pleaser]` — each shown with shared-with titles, never as the other pattern's own book. All other 73 canonicals resolve to no runtime guide (honest empty states); their exact drafts resolve in DEV/preview only.
- No-ledger patterns (no handbook pair at all): `the-observer`, `the-oversharer`, `the-pollyanna` — genuinely sparse; normal page is hero + definition + empty states.
- Full 77-row table: `docs/content-qa/pattern-content-audit-2026-11-11.md`.
