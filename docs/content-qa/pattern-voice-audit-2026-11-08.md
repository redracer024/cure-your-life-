# Pattern voice audit — 2026-11-08

One reader-facing page per pattern: Understand / Witty / Brutal / Satire / Recovery.
This audit records what the current checkout actually renders, per stable canonical
pattern ID, so it can be re-checked later. Audit findings are separate from changes
made in this pass.

## Method and environment

- Source of truth is the working tree on `feature/ux-overhaul-v3` (this checkout),
  not older reports. Where this disagrees with `docs/content-qa/report-2026-11-06.md`,
  this file wins.
- Public = production build (`import.meta.env.DEV` false). DEV = `vite dev`
  (`import.meta.env.DEV` true). There is no other preview flag; a `DEV_PREVIEW`
  env var does nothing. tsx scripts see `import.meta.env` as undefined, i.e.
  production behavior.
- "Renders" means reachable through the normal UI, not merely present on disk:
  `src/lib/patterns/catalog.ts` (canonical catalog + published seed guides),
  `src/data/patterns/index.ts` (classic registry; DEV-only previews behind the
  `import.meta.env?.DEV === true` guard), `src/lib/patterns/unifiedPatternSystem.ts`
  (canonical↔classic links), `src/lib/patterns/handbookPromotion.ts` +
  `src/lib/patterns/draftRegistry.ts` (DEV draft overlay),
  `content-import/pattern-handbooks/editorial-status.json` (ledger stages),
  `src/components/patterns/dynamics/PatternDynamicsDetail.tsx` (pattern page),
  `src/components/patterns/PatternDetailPanel.tsx` (dictionary card panel).
- Generated from a tree dump (`tmp-audit-dump.ts`, deleted after use) cross-checked
  against file frontmatter in `content-import/pattern-handbooks/*.md`.

## Legend

- **Understand**: `FULL-n` = full Classic article (recognition scene, incident loop,
  distinctions, relationship examples, first practice), n serious paragraphs.
  `THIN-3` = thin Classic (3 serious paragraphs). `OVERVIEW` = short canonical
  overview only, no Classic article.
- **Witty / Brutal profile**: `COPY (via <classic-id>)` = substantive authored profile
  copy that renders in the UI. `—` = blank field (renders an empty-tab placeholder
  or nothing, depending on surface).
- **Satire / Recovery (public)**: `FIXTURE "Title" [id]` = published seed demo
  fixture. `SHARED from <pattern>` = another pattern's fixture shown under this
  pattern's tab. `—` = no public book; tab shows the empty placeholder.
- **Draft (DEV-only)**: `"Title" [id, stage]` = exact-pattern manuscript resolvable in
  `vite dev` through the ledger + draft registry. Never bundled to production
  (positive `if (import.meta.env.DEV)` guard, mechanically verified by dist scans).
- **Opens**: what the normal card opens. Dictionary cards (Pattern Dictionary tab)
  open the classic record panel; dynamics library cards open the pattern page.
  Dictionary panel defaults to the Witty tone tab when copy exists, else Serious.

## Totals

- Canonical patterns: **77** (11 published, 66 DEV-only).
- Understand: **11** full Classic, **4** thin Classic, **62** canonical overview.
- Witty copy: **14** patterns. Brutal profile copy: **14** patterns (same 14).
- Public Satire books: **4** patterns, all seed demo fixtures (2 unique pairs shared
  across 4 patterns). Public Recovery books: same 4.
- Ledger manuscripts: **148 entries** (143 needs-review + 5 approved) covering
  **74 of 77** canonical IDs. No manuscript at all: **3** (the-oversharer,
  the-pollyanna, the-observer).
- DEV classic previews (dictionary cards + Serious articles, DEV-only, never in
  production bundle): **5** (self-abandoner, avoider, stonewaller,
  the-chronic-interrupter, chronic-procrastinator). All 5 have blank Witty/Brutal
  profile fields.

## Explicit answers

- **Which patterns already have Witty?** 14, all via mapped Classic copy:
  people-pleaser, avoider (via avoidant-one), shame-bearer, perfectionist, martyr,
  invisible-one, the-angry-one (via anger-shield), the-self-silencer (via
  silenced-one), the-white-knight (via rescuer), over-responsible-one,
  overloaded-one, the-unheld-one, controller, hypervigilant-one.
- **Which have a real Brutal profile?** The same 14 (brutalProfile paragraphs in the
  same Classic entries). Note: on the dynamics pattern page, Brutal-profile copy
  never renders inline — the Brutal tab shows the handbook (or its empty state)
  plus a cross-link back to the dictionary Brutal tone tab. The copy itself only
  renders in the dictionary card panel.
- **Which are currently calling a satire handbook "Brutal"?** All 4 patterns with a
  public handbook: people-pleaser, self-abandoner, stonewaller, avoider. Their
  Brutal tabs render seed guides with `brutal-*` data IDs
  (`brutal-self-abandoner`, `brutal-avoider`).
- **Which have full manuscripts but show a demo?** people-pleaser (approved pair
  "Sure, Whatever You Want" + "Waffles' Guide to Having a Damn Preference", still
  shows self-abandoner's fixture pair), self-abandoner + avoider + stonewaller
  (needs-review exact manuscripts; stonewaller shows avoider's fixture pair,
  people-pleaser shows self-abandoner's).
- **Approved but unpublished (shows nothing public):** chronic-liar pair (both
  approved) and martyr satire `brutal-martyr-ledger` (approved; its recovery
  companion is still needs-review).
- **Which need writing vs a wiring fix?** Writing (no manuscript exists):
  the-oversharer, the-pollyanna, the-observer. Wiring/review (manuscript exists,
  needs editorial pass + promotion): the other 71 without public books, including
  both pilots. No pattern needs prose invented from scratch except those three.
- **Complete article behind a detour:** the 5 DEV-preview Classics (Serious
  articles of 7–8 paragraphs in `src/data/patterns/strategies/`) are reachable in
  DEV only through dictionary cards; the canonical pattern pages for
  the-chronic-interrupter and chronic-procrastinator show only the short overview,
  and the other three canonicals' pages don't link their preview Classics at all.
  In production these articles don't exist in the bundle.

## Per-pattern table

| Pattern | Understand | Witty | Brutal profile | Satire (public / DEV draft) | Recovery (public / DEV draft) | Normal card opens | Next action |
|---|---|---|---|---|---|---|---|
| people-pleaser | FULL-6 | COPY (via people-pleaser) | COPY (via people-pleaser) | SHARED from self-abandoner: FIXTURE "How to Disappear Politely" [brutal-self-abandoner] / "Sure, Whatever You Want" [brutal-people-pleaser-waffles, approved] | SHARED from self-abandoner: FIXTURE "Coming Back to Yourself" [recovery-self-abandoner] / "Waffles' Guide to Having a Damn Preference" [recovery-people-pleaser-waffles, approved] | DEV-only page (unpublished canonical); dictionary card opens Classic panel | Promote approved pair; stop showing another pattern's fixture |
| chronic-liar | FULL-8 | — | — | — / "The Version You Told Last Time" [brutal-chronic-liar-echo, approved] | — / "Echo's Guide to Having Only One Version" [recovery-chronic-liar-echo, approved] | DEV-only page; dictionary card opens Classic panel | Promote approved pair (wiring, no writing) |
| self-abandoner | OVERVIEW | — | — | FIXTURE "How to Disappear Politely" [brutal-self-abandoner] / "The House With Someone Else's Furniture" [brutal-self-abandoner-house-with-someone-elses-furniture, needs-review] | FIXTURE "Coming Back to Yourself" [recovery-self-abandoner] / "Put Yourself Back in the Decision" [recovery-self-abandoner-put-yourself-back-in-the-decision, needs-review] | Published page (fixture books); DEV dictionary card opens preview Classic (Serious 8) | Review + promote exact manuscripts; also lent its fixture to people-pleaser |
| avoider | FULL-5 | COPY (via avoidant-one) | COPY (via avoidant-one) | FIXTURE "The Noble Art of Never Being Reachable" [brutal-avoider] / "The Phantom Exit" [brutal-avoider-phantom-exit, needs-review] | FIXTURE "Staying Within Reach" [recovery-avoider] / "The Door You Can Choose" [recovery-avoider-door-you-can-choose, needs-review] | Published page (fixture books); dictionary card opens Classic panel | Review + promote exact manuscripts; also lent its fixture to stonewaller |
| shame-bearer | FULL-7 | COPY (via shame-bearer) | COPY (via shame-bearer) | — / "I Apologize for My Own Reflection" [brutal-shame-bearer-i-apologize-for-my-own-reflection, needs-review] | — / "Name the Act. Drop the Life Sentence." [recovery-shame-bearer-name-the-act, needs-review] | Published page (no books); dictionary card opens Classic panel | Review + promote (wiring) |
| intellectualizer | OVERVIEW | — | — | — / "The Feeling Has Been Referred to Committee" [brutal-intellectualizer-feeling-referred-to-committee, needs-review] | — / "Answer the Question Your Theory Is Avoiding" [recovery-intellectualizer-answer-the-question-your-theory-is-avoiding, needs-review] | Published page (no books); no dictionary card | Review + promote (wiring) |
| perfectionist | FULL-5 | COPY (via perfectionist) | COPY (via perfectionist) | — / "Measure Twice, Cut Never" [brutal-perfectionist-measure-twice-cut-never, needs-review] | — / "Set the Standard. Finish the Work." [recovery-perfectionist-set-the-standard, needs-review] | Published page (no books); dictionary card opens Classic panel | Review + promote (wiring) |
| chronic-procrastinator | OVERVIEW | — | — | — / "Tomorrow Has an Excellent Business Plan" [brutal-procrastinator-excellent-business-plan, needs-review] | — / "Name the Next Action. Do That Part." [recovery-procrastinator-next-action, needs-review] | Published page (no books, overview only); DEV dictionary card opens preview Classic (Serious 8) | PILOT: wire DEV drafts + new Witty/Brutal review copies; review + promote manuscripts |
| emotional-flooder | OVERVIEW | — | — | — / "The House With No Drain" [brutal-emotional-flooder-house-with-no-drain, needs-review] | — / "Stop Adding Water" [recovery-emotional-flooder-stop-adding-water, needs-review] | Published page (no books); no dictionary card | Review + promote (wiring) |
| anxious-clinger | OVERVIEW | — | — | — / "Do You Hate Me Now?" [brutal-anxious-clinger-do-you-hate-me-now, needs-review] | — / "Let the Answer Count" [recovery-anxious-clinger-let-the-answer-count, needs-review] | Published page (no books); no dictionary card | Review + promote (wiring) |
| fearful-avoidant | OVERVIEW | — | — | — / "The Door That Never Gives an Answer" [brutal-fearful-avoidant-door-no-answer, needs-review] | — / "Make a Choice Both Signals Can Survive" [recovery-fearful-avoidant-choice-both-survive, needs-review] | Published page (no books); no dictionary card | Review + promote (wiring) |
| stonewaller | OVERVIEW | — | — | SHARED from avoider: FIXTURE "The Noble Art of Never Being Reachable" [brutal-avoider] / "The House With No Door" [brutal-stonewaller-house-with-no-door, needs-review] | SHARED from avoider: FIXTURE "Staying Within Reach" [recovery-avoider] / "A Door, a Pause, a Way Back" [recovery-stonewaller-door-a-pause-a-way-back, needs-review] | Published page (another pattern's fixtures); DEV dictionary card opens preview Classic (Serious 8) | Review + promote exact manuscripts; stop showing another pattern's fixture |
| chronic-comparer | OVERVIEW | — | — | — / "Keeping Score in a Game Nobody Else Is Playing" [brutal-chronic-comparer-keeping-score, needs-review] | — / "Your Life, Your Measures" [recovery-chronic-comparer-your-life-your-measures, needs-review] | Published page (no books); no dictionary card | Review + promote (wiring) |
| martyr | FULL-6 | COPY (via martyr) | COPY (via martyr) | — / "The Complete Moron's Handbook to Behavioral Martyrdom" [brutal-martyr-ledger, approved] | — / "Ledger's Guide to Giving Without a Receipt" [recovery-martyr-giving-without-a-receipt, needs-review] | DEV-only page; dictionary card opens Classic panel | Promote approved satire; review recovery companion |
| invisible-one | THIN-3 | COPY (via invisible-one) | COPY (via invisible-one) | — / "Sorry, Did You Say Something?" [brutal-invisible-one-claude, needs-review] | — / "Claude's Guide to Taking Up a Little Space" [recovery-invisible-one-claude, needs-review] | DEV-only page; dictionary card opens Classic panel | Review + promote (wiring) |
| the-angry-one | FULL-5 | COPY (via anger-shield) | COPY (via anger-shield) | — / "The Human Hand Grenade" [brutal-angry-one-human-hand-grenade, needs-review] | — / "Keep the Anger. Stop the Damage." [recovery-angry-one-keep-the-anger, needs-review] | DEV-only page; dictionary card opens Classic panel | Review + promote (wiring) |
| the-defensive-one | OVERVIEW | — | — | — / "The Drawbridge Goes Up Before the Sentence Ends" [brutal-defensive-drawbridge, needs-review] | — / "Hear the Point Before You Fight It" [recovery-defensive-hear-the-point, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-passive-aggressive-one | OVERVIEW | — | — | — / "The Smiling Standoff" [brutal-pasagg-smiling-standoff, needs-review] | — / "Say the No. Drop the Penalty." [recovery-pasagg-say-the-no, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-chronic-interrupter | OVERVIEW | — | — | — / "I Know How Your Sentence Ends" [brutal-chronic-interrupter-sentence-ends, needs-review] | — / "Give the Floor Back" [recovery-chronic-interrupter-give-the-floor, needs-review] | DEV-only page (overview only); DEV dictionary card opens preview Classic (Serious 8) | PILOT: wire DEV drafts + new Witty/Brutal review copies; review + promote manuscripts |
| the-over-explainer | OVERVIEW | — | — | — / "The Statement Is Somewhere in the Appendix" [brutal-over-explainer-appendix, needs-review] | — / "Make the Point. Let Them Answer." [recovery-over-explainer-make-the-point, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-workaholic | OVERVIEW | — | — | — / "One More Thing, Until There Is Nothing Else" [brutal-workaholic-one-more-thing, needs-review] | — / "Give Work an Ending" [recovery-workaholic-give-an-ending, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-chronic-escapist | OVERVIEW | — | — | — / "How to Leave Every Room You're Standing In" [brutal-chronic-escapist-leave-every-room, needs-review] | — / "Finish the Decision Before You Change the Scenery" [recovery-chronic-escapist-finish-the-decision, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-oversharer | OVERVIEW | — | — | — / — | — / — | DEV-only page; no dictionary card | WRITING NEEDED: no manuscript exists |
| the-undersharer | OVERVIEW | — | — | — / "The Vault With No Visitor Policy" [brutal-undersharer-vault-with-no-visitor-policy, needs-review] | — / "Choose What They Need to Know" [recovery-undersharer-choose-what-they-need-to-know, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-doom-spiraler | OVERVIEW | — | — | — / "The Sequel Has Not Happened" [brutal-doom-spiraler-sequel, needs-review] | — / "Answer the Fact, Not the Whole Disaster Film" [recovery-doom-spiraler-answer-the-fact, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-withdrawn-one | OVERVIEW | — | — | — / "The Human Ghost" [brutal-withdrawn-one-human-ghost, needs-review] | — / "A Way Back That Fits" [recovery-withdrawn-one-way-back-that-fits, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-self-silencer | THIN-3 | COPY (via silenced-one) | COPY (via silenced-one) | — / "The Art of the Void" [brutal-self-silencer-art-of-the-void, needs-review] | — / "A Voice With Choices" [recovery-self-silencer-voice-with-choices, needs-review] | DEV-only page; dictionary card opens Classic panel | Review + promote (wiring) |
| the-chronic-withholder | OVERVIEW | — | — | — / "The Door That Never Opens" [brutal-chronic-withholder-door-that-never-opens, needs-review] | — / "Make Your Participation Real" [recovery-chronic-withholder-make-your-participation-real, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-deflector | OVERVIEW | — | — | — / "Every Question Except the One Asked" [brutal-deflector-every-question, needs-review] | — / "Answer, Decline, or Name What You Don't Know" [recovery-deflector-answer-decline, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-chronic-insomniac | OVERVIEW | — | — | — / "The Bedside Performance Review" [brutal-insomniac-bedside-review, needs-review] | — / "Stop Prosecuting Your Sleep. Get the Right Help." [recovery-insomniac-stop-prosecuting, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| commitment-phobe | OVERVIEW | — | — | — / "The Next Clearing" [brutal-commitment-phobe-next-clearing, needs-review] | — / "Choose It, Negotiate It, or End It" [recovery-commitment-phobe-choose-negotiate-or-end, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-boundary-less-one | OVERVIEW | — | — | — / "The House With No Doors" [brutal-boundary-less-house-with-no-doors, needs-review] | — / "Put a Door on It" [recovery-boundary-less-put-a-door-on-it, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-compulsive-caretaker | OVERVIEW | — | — | — / "I Swear I'm Not Your Mother" [brutal-compulsive-caretaker-i-swear-im-not-your-mother, needs-review] | — / "Help Without Taking Over" [recovery-compulsive-caretaker-help-without-taking-over, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-enabler | OVERVIEW | — | — | — / "The Co-Pilot of the Crash" [brutal-enabler-co-pilot-of-the-crash, needs-review] | — / "Stop Covering for the Damage" [recovery-enabler-stop-covering-for-the-damage, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-white-knight | FULL-5 | COPY (via rescuer) | COPY (via rescuer) | — / "I Can Fix Them" [brutal-white-knight-i-can-fix-them, needs-review] | — / "Put Down the Cape" [recovery-white-knight-put-down-the-cape, needs-review] | DEV-only page; dictionary card opens Classic panel | Review + promote (wiring) |
| the-chronic-apologizer | OVERVIEW | — | — | — / "Sorry About the Apology" [brutal-chronic-apologizer-sorry-about-the-apology, needs-review] | — / "Apologize for the Actual Thing" [recovery-chronic-apologizer-apologize-for-the-actual-thing, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-conflict-avoidant | OVERVIEW | — | — | — / "The Hard Conversation That Never Happens" [brutal-conflict-avoidant-hard-conversation, needs-review] | — / "Peace With Room for Disagreement" [recovery-conflict-avoidant-peace-with-room, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-pollyanna | OVERVIEW | — | — | — / — | — / — | DEV-only page; no dictionary card | WRITING NEEDED: no manuscript exists |
| the-spiritual-bypasser | OVERVIEW | — | — | — / "The Complaint Has Been Raised to a Higher Vibration" [brutal-spiritual-bypasser-complaint-raised-to-a-higher-vibration, needs-review] | — / "Keep the Practice. Answer the Problem." [recovery-spiritual-bypasser-keep-the-practice-answer-the-problem, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-chronic-rescuer-of-strays | OVERVIEW | — | — | — / "No One Left Behind Except the Care Plan" [brutal-chronic-rescuer-of-strays-no-one-left-behind-except-the-care-plan, needs-review] | — / "Make the Rescue Real" [recovery-chronic-rescuer-of-strays-make-the-rescue-real, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| over-responsible-one | FULL-6 | COPY (via over-responsible-one) | COPY (via over-responsible-one) | — / "The Human Safety Net" [brutal-over-responsible-human-safety-net, needs-review] | — / "Carry Your Part" [recovery-over-responsible-carry-your-part, needs-review] | DEV-only page; dictionary card opens Classic panel | Review + promote (wiring) |
| overloaded-one | FULL-6 | COPY (via overloaded-one) | COPY (via overloaded-one) | — / "Atlas Accepted Another Meeting" [brutal-overloaded-atlas-accepted-another-meeting, needs-review] | — / "Make the Load Fit" [recovery-overloaded-make-the-load-fit, needs-review] | DEV-only page; dictionary card opens Classic panel | Review + promote (wiring) |
| approval-seeker | OVERVIEW | — | — | — / "Clapping for Your Own Captivity" [brutal-approval-seeker-clapping-for-your-own-captivity, needs-review] | — / "A Life That Does Not Need a Standing Ovation" [recovery-approval-seeker-without-a-standing-ovation, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| serial-fixer | OVERVIEW | — | — | — / "In Love With the Blueprint" [brutal-serial-fixer-in-love-with-the-blueprint, needs-review] | — / "Their Life Is Not Your Draft" [recovery-serial-fixer-their-life-is-not-your-draft, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| chronic-rescuer | OVERVIEW | — | — | — / "Dispatch Is on His Way" [brutal-chronic-rescuer-dispatch-is-on-his-way, needs-review] | — / "Check the Scene Before You Launch" [recovery-chronic-rescuer-check-the-scene, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-unheld-one | THIN-3 | COPY (via unheld-one) | COPY (via unheld-one) | — / "The Fortress of Solitude" [brutal-unheld-fortress-of-solitude, needs-review] | — / "Let Useful Help Through" [recovery-unheld-let-the-useful-help-through, needs-review] | DEV-only page; dictionary card opens Classic panel | Review + promote (wiring) |
| the-avoidant-anxious-pendulum | OVERVIEW | — | — | — / "Forever Until the Flicker" [brutal-pendulum-forever-until-the-flicker, needs-review] | — / "Stop Promising From the Top of the Swing" [recovery-pendulum-stop-promising-from-the-top, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-restrictor | OVERVIEW | — | — | — / "Permission Has Been Denied Again" [brutal-restrictor-permission-denied, needs-review] | — / "Review the Rule. Meet the Need." [recovery-restrictor-review-the-rule, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-over-exerciser | OVERVIEW | — | — | — / "The Rest Day Has Been Rescheduled Again" [brutal-over-exerciser-rest-day, needs-review] | — / "Train for a Purpose. Stop Paying With Yourself." [recovery-over-exerciser-train-for-purpose, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-saboteur | OVERVIEW | — | — | — / "The Fire Was Not in the Original Plan" [brutal-saboteur-fire-plan, needs-review] | — / "Stop the Damage. Make the Actual Decision." [recovery-saboteur-stop-the-damage, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-handbook-collector | OVERVIEW | — | — | — / "Read the Manual, Never Build the Shelf" [brutal-handbook-collector-read-the-manual-never-build-the-shelf, needs-review] | — / "Use One Lesson Before Collecting the Next" [recovery-handbook-collector-use-one-lesson-before-collecting-the-next, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-handbook-writer | OVERVIEW | — | — | — / "Everyone Else Is in the Book" [brutal-handbook-writer-everyone-else-is-in-the-book, needs-review] | — / "Write the Page. Make the Move." [recovery-handbook-writer-write-the-page-make-the-move, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-naive-one | OVERVIEW | — | — | — / "The Visitor Has Approved Their Own Access" [brutal-naive-one-visitor-approved-access, needs-review] | — / "Make the Kindness. Check the Terms." [recovery-naive-one-keep-the-kindness, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-fantasy-prone-one | OVERVIEW | — | — | — / "Nobody Else Received the Script" [brutal-fantasy-prone-nobody-else-received-the-script, needs-review] | — / "Let the Real Person Answer" [recovery-fantasy-prone-let-the-real-person-answer, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-mask | OVERVIEW | — | — | — / "Fine Is the Costume" [brutal-mask-fine-is-the-costume, needs-review] | — / "Let the Relevant Truth Into the Room" [recovery-mask-let-the-relevant-truth-in, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-performer | OVERVIEW | — | — | — / "The Show Is Excellent. The Answer Is Missing." [brutal-performer-the-show-is-excellent, needs-review] | — / "Give an Accurate Answer, Even if It Does Not Land." [recovery-performer-give-an-accurate-answer, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-resentful-one | OVERVIEW | — | — | — / "The Museum of Every Wrong" [brutal-resentful-museum-of-every-wrong, needs-review] | — / "Stop Living in the Evidence Room" [recovery-resentful-stop-living-in-the-evidence-room, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-envious-one | OVERVIEW | — | — | — / "The Next Nest" [brutal-envious-next-nest, needs-review] | — / "Want Something You Actually Want" [recovery-envious-want-something-you-actually-want, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-jealous-one | OVERVIEW | — | — | — / "Love With a Search Warrant" [brutal-jealous-search-warrant, needs-review] | — / "Your Fear Is Not a Warrant" [recovery-jealous-your-fear-is-not-a-warrant, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-observer | OVERVIEW | — | — | — / — | — / — | DEV-only page; no dictionary card | WRITING NEEDED: no manuscript exists |
| controller | THIN-3 | COPY (via controller) | COPY (via controller) | — / "My Way or the Lonely Way" [brutal-controller-my-way, needs-review] | — / "Your Preference Is Not a Permit" [recovery-controller-not-a-permit, needs-review] | DEV-only page; dictionary card opens Classic panel | Review + promote (wiring) |
| hypervigilant-one | FULL-6 | COPY (via hypervigilant-one) | COPY (via hypervigilant-one) | — / "An Alarm Is Information, Not a Verdict" [brutal-hypervig-alarm-information, needs-review] | — / "Your Fear Is Not a Warrant" [recovery-jealous-your-fear-is-not-a-warrant, needs-review] | DEV-only page; dictionary card opens Classic panel | NOTE: recovery draft ID looks copy-pasted from the-jealous-one — verify before promoting; otherwise review + promote |
| im-not-angry-one | OVERVIEW | — | — | — / "The Thermostat Says Fine" [brutal-im-not-angry-thermostat, needs-review] | — / "Admit the Feeling. Choose the Response." [recovery-im-not-angry-admit, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| guilt-tripper | OVERVIEW | — | — | — / "The House Where Everyone Owes You" [brutal-guilt-tripper-everyone-owes, needs-review] | — / "Ask Without Putting Their Character on Trial" [recovery-guilt-tripper-ask, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| persecutor | OVERVIEW | — | — | — / "Everyone Else Is on Trial" [brutal-persecutor-on-trial, needs-review] | — / "Address the Act. Stop Prosecuting the Person." [recovery-persecutor-address-the-act, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| self-righteous-one | OVERVIEW | — | — | — / "Correct, Certified, and Above Review" [brutal-self-righteous-above-review, needs-review] | — / "Keep Your Principles. Lose the Exemption." [recovery-self-righteous-lose-exemption, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| negative-nelly | OVERVIEW | — | — | — / "The Forecast Is Terrible, Regardless of the Weather" [brutal-negative-nelly-forecast, needs-review] | — / "Tell the Whole Truth, Including What Is Going Right" [recovery-negative-nelly-whole-truth, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| cynic | OVERVIEW | — | — | — / "There Must Be a Catch, Even if I Have to Supply It" [brutal-cynic-must-be-a-catch, needs-review] | — / "Check the Evidence. Stop Rigging the Verdict." [recovery-cynic-check-evidence, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| chronic-binger | OVERVIEW | — | — | — / "One More, With Tomorrow Paying" [brutal-binger-one-more-tomorrow, needs-review] | — / "Name the Behavior. Use the Right Help." [recovery-binger-name-the-behavior, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| self-saboteur | OVERVIEW | — | — | — / "The Obstacle Has a Very Good Explanation" [brutal-self-saboteur-good-explanation, needs-review] | — / "Find the Point You Can Change" [recovery-self-saboteur-find-the-point, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| chronic-dater | OVERVIEW | — | — | — / "Someone Is Always Next" [brutal-chronic-dater-someone-is-always-next, needs-review] | — / "Choose the Person, Not Just the Occupied Evening" [recovery-chronic-dater-choose-the-person, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| serial-monogamist | OVERVIEW | — | — | — / "A New Life, Before the Old Decision Is Finished" [brutal-serial-monogamist-new-life-before-old-decision, needs-review] | — / "Build an Agreement, Not a Replacement Life" [recovery-serial-monogamist-build-an-agreement, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| chaotic-one | OVERVIEW | — | — | — / "Nothing Was Wrong Until the Committee Arrived" [brutal-chaotic-one-committee-arrived, needs-review] | — / "Stop Adding to the Fire" [recovery-chaotic-one-stop-adding-to-the-fire, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| hypochondriac | OVERVIEW | — | — | — / "One More Check and Then I'll Relax" [brutal-hypochondriac-one-more-check, needs-review] | — / "Get a Care Plan. Stop Asking for Forever." [recovery-hypochondriac-care-plan, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| emotional-manipulator | OVERVIEW | — | — | — / "Your Complaint Has Been Returned as an Apology" [brutal-emotional-manipulator-complaint-apology, needs-review] | — / "Answer Without Rewriting the Other Person" [recovery-emotional-manipulator-answer-directly, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| energy-vampire | OVERVIEW | — | — | — / "Your Friend Has Been Promoted to Infrastructure" [brutal-energy-vampire-friend-infrastructure, needs-review] | — / "Ask for Support Without Taking Over the Person" [recovery-energy-vampire-support-without-taking-over, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |
| the-user | OVERVIEW | — | — | — / "Paid in Compliments" [brutal-user-paid-in-compliments, needs-review] | — / "State the Terms. Meet the Obligation." [recovery-user-state-the-terms, needs-review] | DEV-only page; no dictionary card | Review + promote (wiring) |

Notes on the table:

- Witty paragraph counts run 2–4 paragraphs for most entries (people-pleaser and
  martyr entries carry longer multi-beat copy); all 14 are substantive authored
  copy, not placeholders.
- `the-naive-one` recovery draft title is recorded verbatim from frontmatter
  ("Make the Kindness…"); flag as a possible typo during editorial review.
- `hypervigilant-one`'s recovery draft row resolves to the-jealous-one's draft ID
  in the ledger — likely a backlink copy-paste error; verify before promoting.
- Dictionary coverage: 17 classic cards in production, 22 in DEV (adds
  people-pleaser-classic swap plus previews self-abandoner, avoider, stonewaller,
  the-chronic-interrupter, chronic-procrastinator). 60 of 77 canonicals have no
  dictionary card in any env.
- Canonicals whose Classic record is a *different* concept (non-exact mapping:
  `the-angry-one → anger-shield`, `the-self-silencer → silenced-one`,
  `the-white-knight → rescuer`, `avoider → avoidant-one`) inherit that entry's
  Witty/Brutal copy and full/thin article as shown above.

## The five biggest gaps

1. **73 of 77 patterns show no handbook at all in production.** Only the 4
   fixture-sharing patterns have any Satire/Recovery book public.
2. **2 patterns publicly wear another pattern's book.** people-pleaser shows
   self-abandoner's fixture pair; stonewaller shows avoider's — while their own
   exact manuscripts sit in the ledger (approved for people-pleaser).
3. **5 approved manuscripts are unpublished**, including both chronic-liar books
   and the martyr satire: editorial sign-off with zero reader impact.
4. **Both pilots' pattern pages show only the short overview** while full Classic
   Serious articles (8 paras each) exist in source as DEV previews — plus no Witty
   or Brutal profile copy exists for them anywhere yet.
5. **3 patterns have nothing to promote** (the-oversharer, the-pollyanna,
   the-observer): no manuscript in the ledger, no Classic article. Everything else
   is review + promotion wiring, not writing.

## Ordered work queue

1. Page behavior (this pass): one pattern page with Understand/Witty/Brutal/Satire/
   Recovery sections; Brutal tab means the blunt profile; Satire keeps book title +
   data IDs; unavailable tabs fall back to Understand.
2. Promote the 5 approved manuscripts (people-pleaser pair, chronic-liar pair,
   martyr satire) — unblocks 3 patterns, fixes 1 shared-fixture case.
3. Review + promote stonewaller, self-abandoner, avoider exact manuscripts —
   fixes the remaining shared-fixture cases.
4. Pilot voices for interrupter + procrastinator (this pass, review files) →
   review → promote with their manuscripts.
5. Roll through remaining needs-review pairs oldest-first; write the 3 missing
   manuscripts last (they need writing, everything else needs review).

## Addendum — implementation pass 2026-11-08 (feature/ux-overhaul-v3, uncommitted)

The findings above are the pre-change snapshot. This pass changed the checkout
as follows (audit rows unchanged; re-run the table to verify):

- One pattern page: Understand (default; full Classic article inline where the
  environment has one) + Witty / Brutal / Satire / Recovery sections in
  `PatternDynamicsDetail.tsx`; pattern name and navigation persist; handbook
  chapters open inside the pattern. Voice tabs render only with substantive
  copy; unavailable tabs fall back to Understand.
- Brutal tab now means the blunt profile copy inline (`BrutalProfileTab`);
  the satirical handbook moved to the Satire tab with original titles + data IDs
  intact (`brutal-*` IDs unchanged). Old explicit-brutal guide-mode deep links
  still land on the Satire handbook (the old destination).
- Pilots (interrupter + procrastinator): DEV-only exact-manuscript resolution
  through the ledger + draft registry; draft voices render only in DEV behind
  `import.meta.env.DEV` with a "Draft voice — needs editorial review" label.
  Production bundle verified free of pilot copy and draft titles (dist scan).
- New review files: `content-review/pattern-voices/` (4 drafts, all
  Needs-editorial-review; procrastinator-witty trimmed to 164 words).
- People-pleaser check: existing Witty/Brutal profiles still render from its
  Classic record and stay distinct from the Waffles satire.
