# Long-form completion checklist — every canonical Pattern Dynamics pattern

**Audit date:** 13 November 2026
**Catalog size at this audit:** 77 canonical patterns
**Branch:** `feature/ux-overhaul-v3` at `83f3851`
**Scope:** Pattern Dynamics → Understand. Read-only inventory: no manuscript, status, layout or app behaviour was changed.
**Companion data:** [longform-completion-checklist.csv](./longform-completion-checklist.csv) — one row per canonical pattern (77 at this audit), with every field named below.

---

## Counts that reconcile to the catalog

| Group | Meaning | Patterns | Published |
| --- | --- | ---: | ---: |
| **A** | New editorial long form integrated **and** reachable in Understand | **27** | 0 |
| **B** | Older substantive long form present and rendering — review before rewriting | **13** | 6 |
| **C** | Partial: older long-form prose exists but is **not wired** to the record | **2** | 0 |
| **D** | No long form — writing still needed | **35** | 5 |
| **Total** | | **77** | **11** |

`27 + 13 + 2 + 35 = 77` — the catalog size at this audit. The four groups partition the catalog, so their total must equal whatever the catalog currently holds; **77 is the value today, not a constant**. When a record is added to or removed from the catalog, the groups are re-derived against the new total rather than forced back to 77.

The seventeen names in [Earlier planned entries awaiting reconciliation](#earlier-planned-entries-awaiting-reconciliation--17-names-not-in-the-catalog) are **not part of this partition** and are never added to its total.

The publication column is deliberately separate from content: 11 patterns are published, and **none of them is in group A**. Six published pages render an older Classic; five published pages render only a definition and the "still being developed" empty state.

| Status (canonical record) | Count |
| --- | ---: |
| `draft` | 73 |
| `needs-review` | 4 |
| `editorialReviewRequired: true` | 77 |

---

## What was measured, and what does not count

A pattern counts as **A** only when all of the following held:

1. a stored manuscript exists and is listed in [`manifest.ts`](../../content-import/pattern-longforms/manifest.ts) for that canonical id;
2. the app's own parser ([`longform.ts`](../../src/lib/patterns/longform.ts)) turns it into the reader topics the **current renderer contract** defines — 13 at this audit — with every source block accounted for in the model: nothing dropped, nothing padded, no empty section heading, and any genuinely absent topic declared as absent rather than invented;
3. the real production build, opened at `?pattern=<slug>&ptab=understand#/patternDynamics` in Chrome, rendered the topic navigation the current contract defines (13 topics at this audit) for that pattern.

**13/13 is a renderer contract, not a completeness score.** The Understand renderer currently knows how to draw thirteen topics; that number describes the renderer, not the manuscript or its editorial quality. A manuscript may merge two printed sections into one topic, carry extra printed sections that map onto a topic, declare an editorial boundary, or document why a topic is legitimately absent. What matters is that the mapping is explicit and lossless: every source block reaches the model exactly once, and no prose is added or removed to make the topic count come out to thirteen. Nothing here authorises padding a thin manuscript or cutting a rich one to fit a topic count, and a clean 13/13 parse says nothing about whether the writing has been editorially approved.

Proof of the runtime path, not just files on disk: `SharedPatternPage` calls `usePatternLongform`, which calls `loadPatternLongform` (manifest → the `?raw` glob → `parseLongform`) and renders `LongformUnderstand` only when the state is `ready`. Without a manuscript it renders the Classic fallback (`longform.status === 'none'`). The probe visited all 77 patterns: **77/77 headings visible**, **27 patterns with the 13-topic manuscript navigation**, zero console errors, and no pattern showing a manuscript it is not mapped to.

**Not counted as a long form:** Satire and Recovery handbooks (149 Markdown files in `content-import/pattern-handbooks/`, a separate layer), canonical definitions/descriptions, hero taglines, aliases, "what it can look like" bullets, `pageConfig` notes, tone/voice drafts, and headings without prose. No manuscript in group A depends on any of those for its length: each carries 335–476 parsed blocks and 11,057–15,741 reader words.

**Manuscript totals:** 27 files, 380,083 reader words, average 14,077; every one carries 3 tone profiles, 4 relationship contexts and at least 12 journal prompts; **0 empty sections** across all 378 reader sections (14 per manuscript), and the thinnest topic still has 5 non-heading blocks.

---

## A. New editorial long forms integrated — 27

Every one is unpublished, also `draft`, and `editorialReviewRequired`. Four have an older Classic available as well; on those pages the manuscript wins and the Classic is not shown, so nothing is rendered twice.

- [ ] **The Chronic Escapist** (`the-chronic-escapist`) — 14,084 words · 13/13 topics · `The_Chronic_Escapist_Editorial_Final.md` (Editorial Final · 2026-11-12 · sha256:9581aa853ea0) · unpublished/draft · `/?pattern=the-chronic-escapist&ptab=understand#/patternDynamics`
- [ ] **The Chronic Withholder** (`the-chronic-withholder`) — 13,887 words · 13/13 topics · `The_Chronic_Withholder_Editorial_Final.md` (Editorial Final · 2026-11-12 · sha256:7812c10da418) · unpublished/draft · `/?pattern=the-chronic-withholder&ptab=understand#/patternDynamics`
- [ ] **The Chronic Insomniac** (`the-chronic-insomniac`) — 13,566 words · 13/13 topics · `The_Chronic_Insomniac_Editorial_Final.md` (Editorial Final · 2026-11-12 · sha256:80c5bad3d228) · unpublished/draft · `/?pattern=the-chronic-insomniac&ptab=understand#/patternDynamics`
- [ ] **The Commitment-Phobe** (`commitment-phobe`) — 11,988 words · 13/13 topics · `The_Commitment_Phobe_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:b42d08733b1d) · unpublished/draft · `/?pattern=commitment-phobe&ptab=understand#/patternDynamics`
- [ ] **The Boundary-Less One** (`the-boundary-less-one`) — 12,498 words · 13/13 topics · `The_Boundary_Less_One_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:77dab13fb1b6) · unpublished/draft · `/?pattern=the-boundary-less-one&ptab=understand#/patternDynamics`
- [ ] **The Compulsive Caretaker** (`the-compulsive-caretaker`) — 13,981 words · 13/13 topics · `The_Compulsive_Caretaker_Editorial_Final.md` (Editorial Final · 2026-11-12 · sha256:981ea668e76d) · unpublished/draft · `/?pattern=the-compulsive-caretaker&ptab=understand#/patternDynamics`
- [ ] **The White Knight** (`the-white-knight`) — 13,832 words · 13/13 topics · `The_White_Knight_Editorial_Final.md` (Editorial Final · 2026-11-12 · sha256:08cfd16ac8ac) · unpublished/draft · older Classic also exists (`rescuer`, 6,346 words, related-concept (editorial ruling required)) · `/?pattern=the-white-knight&ptab=understand#/patternDynamics`
- [ ] **The Chronic Rescuer of Strays** (`the-chronic-rescuer-of-strays`) — 14,705 words · 13/13 topics · `The_Chronic_Rescuer_of_Strays_Editorial_Final.md` (Editorial Final · 2026-11-12 · sha256:6adc558c01a8) · unpublished/draft · `/?pattern=the-chronic-rescuer-of-strays&ptab=understand#/patternDynamics`
- [ ] **The Over-Responsible One** (`over-responsible-one`) — 13,973 words · 13/13 topics · `The_Over_Responsible_One_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:183d9b814280) · unpublished/draft · older Classic also exists (`over-responsible-one`, 6,265 words, exact) · `/?pattern=over-responsible-one&ptab=understand#/patternDynamics`
- [ ] **The Overloaded One** (`overloaded-one`) — 13,755 words · 13/13 topics · `The_Overloaded_One_Editorial_Final.md` (Editorial Final · 2026-11-12 · sha256:9289b6edad84) · unpublished/draft · older Classic also exists (`overloaded-one`, 6,044 words, exact) · `/?pattern=overloaded-one&ptab=understand#/patternDynamics`
- [ ] **The Approval Seeker** (`approval-seeker`) — 13,039 words · 13/13 topics · `Approval_Seeker_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:4f66ba1ce088) · unpublished/draft · `/?pattern=approval-seeker&ptab=understand#/patternDynamics`
- [ ] **The Serial Fixer** (`serial-fixer`) — 15,741 words · 13/13 topics · `The_Serial_Fixer_Editorial_Final.md` (Editorial Final · 2026-11-12 · sha256:89cf2dd8e12a) · unpublished/draft · `/?pattern=serial-fixer&ptab=understand#/patternDynamics`
- [ ] **The Chronic Rescuer** (`chronic-rescuer`) — 14,832 words · 13/13 topics · `The_Chronic_Rescuer_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:d77dd73b877e) · unpublished/draft · `/?pattern=chronic-rescuer&ptab=understand#/patternDynamics`
- [ ] **The Hypervigilant One** (`hypervigilant-one`) — 14,147 words · 13/13 topics · `The_Hypervigilant_One_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:b4d50ad0e4f2) · unpublished/draft · older Classic also exists (`hypervigilant-one`, 6,425 words, exact) · `/?pattern=hypervigilant-one&ptab=understand#/patternDynamics`
- [ ] **The "I'm Not Angry" One** (`im-not-angry-one`) — 12,775 words · 13/13 topics · `The_Im_Not_Angry_One_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:455604a5cad5) · unpublished/draft · `/?pattern=im-not-angry-one&ptab=understand#/patternDynamics`
- [ ] **The Guilt-Tripper** (`guilt-tripper`) — 15,087 words · 13/13 topics · `The_Guilt_Tripper_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:5b15521f44d4) · unpublished/draft · `/?pattern=guilt-tripper&ptab=understand#/patternDynamics`
- [ ] **The Self-Righteous One** (`self-righteous-one`) — 14,818 words · 13/13 topics · `The_Self_Righteous_One_Editorial_Final.md` (Editorial Final · 2026-11-12 · sha256:9ffa7b69e036) · unpublished/draft · `/?pattern=self-righteous-one&ptab=understand#/patternDynamics`
- [ ] **Negative Nelly** (`negative-nelly`) — 13,016 words · 13/13 topics · `The_Negative_Nelly_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:0f4951bb44f6) · unpublished/draft · `/?pattern=negative-nelly&ptab=understand#/patternDynamics`
- [ ] **The Cynic** (`cynic`) — 15,189 words · 13/13 topics · `The_Cynic_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:b6f130dab954) · unpublished/draft · `/?pattern=cynic&ptab=understand#/patternDynamics`
- [ ] **The Chronic Binger** (`chronic-binger`) — 14,767 words · 13/13 topics · `The_Chronic_Binger_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:54c076054cec) · unpublished/draft · `/?pattern=chronic-binger&ptab=understand#/patternDynamics`
- [ ] **The Self-Saboteur** (`self-saboteur`) — 15,345 words · 13/13 topics · `The_Self_Saboteur_Editorial_Final.md` (Editorial Final · 2026-11-12 · sha256:af890b29580e) · unpublished/draft · `/?pattern=self-saboteur&ptab=understand#/patternDynamics`
- [ ] **The Chronic Dater** (`chronic-dater`) — 14,820 words · 13/13 topics · `The_Chronic_Dater_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:20b988c3db6d) · unpublished/draft · `/?pattern=chronic-dater&ptab=understand#/patternDynamics`
- [ ] **The Serial Monogamist** (`serial-monogamist`) — 15,121 words · 13/13 topics · `The_Serial_Monogamist_Editorial_Final.md` (Editorial Final · 2026-11-12 · sha256:2c3d3be7352e) · unpublished/draft · `/?pattern=serial-monogamist&ptab=understand#/patternDynamics`
- [ ] **The Chaotic One** (`chaotic-one`) — 15,495 words · 13/13 topics · `The_Chaotic_One_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:b92210c6278c) · unpublished/draft · `/?pattern=chaotic-one&ptab=understand#/patternDynamics`
- [ ] **Hypochondriac** (`hypochondriac`) — 11,057 words · 13/13 topics · `The_Hypochondriac_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:1e238239fc32) · unpublished/draft · `/?pattern=hypochondriac&ptab=understand#/patternDynamics`
- [ ] **The Emotional Manipulator** (`emotional-manipulator`) — 14,287 words · 13/13 topics · `The_Emotional_Manipulator_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:0c82bc1df2af) · unpublished/draft · `/?pattern=emotional-manipulator&ptab=understand#/patternDynamics`
- [ ] **Energy Vampire** (`energy-vampire`) — 14,278 words · 13/13 topics · `The_Energy_Vampire_Editorial_Final.md` (Editorial Final · 2026-11-11 · sha256:4414ae98ff1d) · unpublished/draft · `/?pattern=energy-vampire&ptab=understand#/patternDynamics`

**Read of this group:** the supplied manuscripts are complete editorial artefacts and are live in the renderer, but **none has been promoted to published**. Publication is the remaining decision, not more writing. The four with older Classics (`the-white-knight`, `over-responsible-one`, `overloaded-one`, `hypervigilant-one`) should be compared before the old prose is retired; the White Knight's older record is only a `related-concept` match to the legacy Rescuer, which needs an editorial ruling.

---

## B. Older long forms present — review before rewriting — 13

These render real Classic prose today (verified in the browser: the "On this page" contents plus overview/loop/forms sections), but none has a supplied long-form manuscript. Word counts are the measured prose fields of the Classic record, not section headings.

- [ ] **The People-Pleaser** (`people-pleaser`) — Classic `people-pleaser` · 4,950 words · `src/data/patterns/strategies/people-pleaser-classic.ts` · Classic PatternEntry (unversioned) · unpublished/needs-review · `/?pattern=people-pleaser&ptab=understand#/patternDynamics`
- [ ] **The Chronic Liar** (`chronic-liar`) — Classic `chronic-liar` · 2,667 words · `src/data/patterns/strategies/chronic-liar.ts` · Classic PatternEntry (unversioned) · unpublished/needs-review · `/?pattern=chronic-liar&ptab=understand#/patternDynamics`
- [ ] **The Self-Abandoner** (`self-abandoner`) — Classic `self-abandoner` · 3,223 words · `src/data/patterns/strategies/self-abandoner.ts` · Classic PatternEntry (unversioned) · published/draft · Classic prose is a needs-review draft. · `/?pattern=self-abandoner&ptab=understand#/patternDynamics`
- [ ] **The Avoider** (`avoider`) — Classic `avoidant-one` · 6,018 words · `src/data/patterns/core/avoidant-one.ts` · Classic PatternEntry (unversioned) · published/draft · `/?pattern=avoider&ptab=understand#/patternDynamics`
- [ ] **Shame Bearer** (`shame-bearer`) — Classic `shame-bearer` · 6,283 words · `src/data/patterns/core/shame-bearer.ts` · Classic PatternEntry (unversioned) · published/draft · `/?pattern=shame-bearer&ptab=understand#/patternDynamics`
- [ ] **Perfectionist** (`perfectionist`) — Classic `perfectionist` · 4,466 words · `src/data/patterns/strategies/perfectionist.ts` · Classic PatternEntry (unversioned) · published/draft · `/?pattern=perfectionist&ptab=understand#/patternDynamics`
- [ ] **Chronic Procrastinator** (`chronic-procrastinator`) — Classic `chronic-procrastinator` · 3,151 words · `src/data/patterns/strategies/chronic-procrastinator.ts` · Classic PatternEntry (unversioned) · published/draft · Classic prose is a needs-review draft. · `/?pattern=chronic-procrastinator&ptab=understand#/patternDynamics`
- [ ] **Stonewaller** (`stonewaller`) — Classic `stonewaller` · 3,388 words · `src/data/patterns/strategies/stonewaller.ts` · Classic PatternEntry (unversioned) · published/draft · Classic prose is a needs-review draft. · `/?pattern=stonewaller&ptab=understand#/patternDynamics`
- [ ] **The Martyr** (`martyr`) — Classic `martyr` · 7,269 words · `src/data/patterns/strategies/martyr.ts` · Classic PatternEntry (unversioned) · unpublished/needs-review · `/?pattern=martyr&ptab=understand#/patternDynamics`
- [ ] **The Invisible One** (`invisible-one`) — Classic `invisible-one` · 4,894 words · `src/data/patterns/core/invisible-one.ts` · Classic PatternEntry (unversioned) · unpublished/needs-review · `/?pattern=invisible-one&ptab=understand#/patternDynamics`
- [ ] **The Chronic Interrupter** (`the-chronic-interrupter`) — Classic `the-chronic-interrupter` · 3,189 words · `src/data/patterns/strategies/chronic-interrupter.ts` · Classic PatternEntry (unversioned) · unpublished/draft · Classic prose is a needs-review draft. · `/?pattern=the-chronic-interrupter&ptab=understand#/patternDynamics`
- [ ] **The Unheld One** (`the-unheld-one`) — Classic `unheld-one` · 4,987 words · `src/data/patterns/core/unheld-one.ts` · Classic PatternEntry (unversioned) · unpublished/draft · `/?pattern=the-unheld-one&ptab=understand#/patternDynamics`
- [ ] **The Controller** (`controller`) — Classic `controller` · 5,056 words · `src/data/patterns/core/controller.ts` · Classic PatternEntry (unversioned) · unpublished/draft · `/?pattern=controller&ptab=understand#/patternDynamics`

**Read of this group:** do not commission new writing here before an editorial review. Six are already published on Classic prose; four of those (`self-abandoner`, `avoider`, `chronic-procrastinator`, `stonewaller`) are explicitly needs-review draft prose, so their published state and their review state disagree in public. The oldest, thinnest record is `chronic-liar` (2,667 words); the richest is `martyr` (7,269).

---

## C. Partial long forms — 2

Two canonical records have substantial older prose written for a **different or broader** entry, mapped by an editorial ruling, and **not wired** as the page's Classic. All 77 patterns were opened: both render the definition-only empty state despite 4,855–5,278 words existing in the repository. This is the "files exist but are not connected" case.

- [ ] **The Angry One** (`the-angry-one`) — older prose `anger-shield` · 5,278 words · `src/data/patterns/strategies/anger-shield.ts` · Classic PatternEntry (unversioned) · mapping broader-narrower (editorial ruling required) · not wired, page shows the empty state · unpublished/draft · `/?pattern=the-angry-one&ptab=understand#/patternDynamics`
- [ ] **The Self-Silencer** (`the-self-silencer`) — older prose `silenced-one` · 4,855 words · `src/data/patterns/core/silenced-one.ts` · Classic PatternEntry (unversioned) · mapping broader-narrower (editorial ruling required) · not wired, page shows the empty state · unpublished/draft · `/?pattern=the-self-silencer&ptab=understand#/patternDynamics`

**What is missing is not writing.** `anger-shield` is the broader umbrella around "The Angry One"; `silenced-one` is the broader umbrella around "The Self-Silencer". Each needs an editorial ruling on whether to adopt the umbrella prose, split a narrower profile out of it, or leave the canonical record empty. Until then the prose stays unconnected by design (`LEGACY_ENTRY_MAP` marks both `needsHumanDecision`); both umbrella entries remain browsable in the legacy Pattern Dictionary, but neither canonical Understand page can reach them.

---

## D. No long form — writing still needed — 35

No manuscript, no legacy Classic record, and no mapped older prose. Each page currently shows the honest empty state ("Detailed explanation is still being developed"). The link opens the exact record in Understand.

- [ ] **The Intellectualizer** (`intellectualizer`) — **PUBLISHED with no long form**/draft · no source file · `/?pattern=intellectualizer&ptab=understand#/patternDynamics`
- [ ] **Emotional Flooder** (`emotional-flooder`) — **PUBLISHED with no long form**/draft · no source file · `/?pattern=emotional-flooder&ptab=understand#/patternDynamics`
- [ ] **Anxious Clinger** (`anxious-clinger`) — **PUBLISHED with no long form**/draft · no source file · `/?pattern=anxious-clinger&ptab=understand#/patternDynamics`
- [ ] **Fearful-Avoidant** (`fearful-avoidant`) — **PUBLISHED with no long form**/draft · no source file · `/?pattern=fearful-avoidant&ptab=understand#/patternDynamics`
- [ ] **Chronic Comparer** (`chronic-comparer`) — **PUBLISHED with no long form**/draft · no source file · `/?pattern=chronic-comparer&ptab=understand#/patternDynamics`
- [ ] **The Defensive One** (`the-defensive-one`) — unpublished/draft · no source file · `/?pattern=the-defensive-one&ptab=understand#/patternDynamics`
- [ ] **The Passive-Aggressive One** (`the-passive-aggressive-one`) — unpublished/draft · no source file · `/?pattern=the-passive-aggressive-one&ptab=understand#/patternDynamics`
- [ ] **The Over-Explainer** (`the-over-explainer`) — unpublished/draft · no source file · `/?pattern=the-over-explainer&ptab=understand#/patternDynamics`
- [ ] **The Workaholic** (`the-workaholic`) — unpublished/draft · no source file · `/?pattern=the-workaholic&ptab=understand#/patternDynamics`
- [ ] **The Oversharer** (`the-oversharer`) — unpublished/draft · no source file · `/?pattern=the-oversharer&ptab=understand#/patternDynamics`
- [ ] **The Undersharer** (`the-undersharer`) — unpublished/draft · no source file · `/?pattern=the-undersharer&ptab=understand#/patternDynamics`
- [ ] **The Doom-Spiraler** (`the-doom-spiraler`) — unpublished/draft · no source file · `/?pattern=the-doom-spiraler&ptab=understand#/patternDynamics`
- [ ] **The Withdrawn One** (`the-withdrawn-one`) — unpublished/draft · no source file · `/?pattern=the-withdrawn-one&ptab=understand#/patternDynamics`
- [ ] **The Deflector** (`the-deflector`) — unpublished/draft · no source file · `/?pattern=the-deflector&ptab=understand#/patternDynamics`
- [ ] **The Enabler** (`the-enabler`) — unpublished/draft · no source file · `/?pattern=the-enabler&ptab=understand#/patternDynamics`
- [ ] **The Chronic Apologizer** (`the-chronic-apologizer`) — unpublished/draft · no source file · `/?pattern=the-chronic-apologizer&ptab=understand#/patternDynamics`
- [ ] **The Conflict-Avoidant** (`the-conflict-avoidant`) — unpublished/draft · no source file · `/?pattern=the-conflict-avoidant&ptab=understand#/patternDynamics`
- [ ] **The Pollyanna** (`the-pollyanna`) — unpublished/draft · no source file · `/?pattern=the-pollyanna&ptab=understand#/patternDynamics`
- [ ] **The Spiritual Bypasser** (`the-spiritual-bypasser`) — unpublished/draft · no source file · `/?pattern=the-spiritual-bypasser&ptab=understand#/patternDynamics`
- [ ] **The Avoidant/Anxious Pendulum** (`the-avoidant-anxious-pendulum`) — unpublished/draft · no source file · `/?pattern=the-avoidant-anxious-pendulum&ptab=understand#/patternDynamics`
- [ ] **The Restrictor** (`the-restrictor`) — unpublished/draft · no source file · `/?pattern=the-restrictor&ptab=understand#/patternDynamics`
- [ ] **The Over-Exerciser** (`the-over-exerciser`) — unpublished/draft · no source file · `/?pattern=the-over-exerciser&ptab=understand#/patternDynamics`
- [ ] **The Saboteur** (`the-saboteur`) — unpublished/draft · no source file · `/?pattern=the-saboteur&ptab=understand#/patternDynamics`
- [ ] **The Handbook Collector** (`the-handbook-collector`) — unpublished/draft · no source file · `/?pattern=the-handbook-collector&ptab=understand#/patternDynamics`
- [ ] **The Handbook Writer** (`the-handbook-writer`) — unpublished/draft · no source file · `/?pattern=the-handbook-writer&ptab=understand#/patternDynamics`
- [ ] **The Naive One** (`the-naive-one`) — unpublished/draft · no source file · `/?pattern=the-naive-one&ptab=understand#/patternDynamics`
- [ ] **The Fantasy-Prone One** (`the-fantasy-prone-one`) — unpublished/draft · no source file · `/?pattern=the-fantasy-prone-one&ptab=understand#/patternDynamics`
- [ ] **The Mask** (`the-mask`) — unpublished/draft · no source file · `/?pattern=the-mask&ptab=understand#/patternDynamics`
- [ ] **The Performer** (`the-performer`) — unpublished/draft · no source file · `/?pattern=the-performer&ptab=understand#/patternDynamics`
- [ ] **The Resentful One** (`the-resentful-one`) — unpublished/draft · no source file · `/?pattern=the-resentful-one&ptab=understand#/patternDynamics`
- [ ] **The Envious One** (`the-envious-one`) — unpublished/draft · no source file · `/?pattern=the-envious-one&ptab=understand#/patternDynamics`
- [ ] **The Jealous One** (`the-jealous-one`) — unpublished/draft · no source file · `/?pattern=the-jealous-one&ptab=understand#/patternDynamics`
- [ ] **The Observer** (`the-observer`) — unpublished/draft · no source file · `/?pattern=the-observer&ptab=understand#/patternDynamics`
- [ ] **The Persecutor** (`persecutor`) — unpublished/draft · no source file · `/?pattern=persecutor&ptab=understand#/patternDynamics`
- [ ] **The User** (`the-user`) — unpublished/draft · no source file · `/?pattern=the-user&ptab=understand#/patternDynamics`

**Priority:** the five marked **PUBLISHED** (`intellectualizer`, `emotional-flooder`, `anxious-clinger`, `fearful-avoidant`, `chronic-comparer`) are public pages whose Understand column is a definition and an empty-state note. They are the strongest argument for writing group D in that order; the other thirty are not published and can wait behind the review work in B and the rulings in C.

---

## Earlier planned entries awaiting reconciliation — 17 names not in the catalog

These seventeen names were planned or carried in earlier editorial layers but have **no record in the current canonical catalog** (77 at this audit). They are listed so they are not silently lost, and they stay **outside A/B/C/D and outside every total above**: they have no canonical pattern id, no manuscript row and no Understand page to audit. Some are typed `planned` in the handbook production plan, some are relationship dynamics that by ruling must never become person-pattern canonicals, and some are legacy classic-dictionary ids that map only non-exactly.

Nothing here is to be added, merged or discarded automatically, and none of these names is a catalog gap (D) or a partial long form (C). Some already carry a ruling that places them outside the catalog (a safety construct, attachment education, a merge, a retirement); the rest still await one. In both cases the placement is only reconciled when it is recorded here — reconciliation can mean writing down an existing ruling, never silently creating a canonical. A name leaves this list only when its placement is explicit: as a canonical record (then it enters A–D), as an alias or merge target (then it is recorded on the surviving record), as a named non-canonical surface, or as explicitly retired.

**Planned sensitive-title entries — 8** (no canonical; disposition from the Genre 11 ruling)

- **The Narcissist** — `planned` · move to clinical / psychological reality · blocked on clinical sources; no record, no package.
- **The Gaslighter** — `planned` · keep as a person pattern · blocked on an approved package; no record.
- **The Trauma-Bonder** — `planned` · moved to safety · implemented as the separate **Trauma Bonder safety construct**, not a catalog pattern; human safety review still pending.
- **The Love Addict** — `planned` · moved to attachment education; no own canonical.
- **The Avoidant Addict** — `planned` · merge into an existing canonical, carried by `the-avoidant-anxious-pendulum`; no separate record by ruling.
- **The Soul Eater** — `planned` · retired per the Genre 11 ruling; no record.
- **The Predator** — `planned` · moved to safety, implemented as a safety construct; no catalog pattern.
- **The Hollow One** — `planned` · move to clinical / psychological reality · blocked on clinical sources; no record.

**Relationship dynamics named in the same plan — 4** (the fifth plan name, Trauma Bonder, is counted once above)

- **The Demand-Withdraw Pattern** — imported relationship dynamic, needs review; never a person-pattern canonical.
- **The Pursuer-Distancer Pattern** — imported relationship dynamic, needs review; never a person-pattern canonical.
- **The Persecutor/Victim/Rescuer Triangle** — imported relationship dynamic, needs review; never a person-pattern canonical.
- **The Enabler/Martyr Combo** — retired as a dynamic (crossover-only); the centers live in person-pattern records, so it has no canonical id of its own.

**Legacy classic-dictionary names that map only non-exactly — 5**

- **Silenced One** (`silenced-one`) — broader umbrella mapped to `the-self-silencer`; the group C ruling decides adoption, split or an empty canonical.
- **Grief Bearer** (`grief-bearer`) — `distinct`; no canonical and no verified equivalent, never force-mapped.
- **Entangled One** (`entangled-one`) — `distinct`; relational umbrella with no single canonical equivalent, retained as its own concept.
- **Anger Shield** (`anger-shield`) — broader umbrella mapped to `the-angry-one`; the group C ruling decides adoption, split or an empty canonical.
- **Rescuer** (`rescuer`) — related concept mapped to `the-white-knight`; related, not identical, never merged without a human ruling.

**Count check: 8 + 4 + 5 = 17.** Re-derive it rather than trusting the number: every `HANDBOOK_GENRES` ref typed `planned` or `relationship-dynamic`, plus every `LEGACY_ENTRY_MAP` id with no catalog record and a relation other than `exact`, deduplicated by name, gives this list. If a name now resolves to a canonical id or alias, remove it; if the catalog grows, re-run the diff. Seventeen is this audit's count, not a constant.

---

## Files and connections that need attention

| Item | State | Evidence |
| --- | --- | --- |
| `src/data/patterns/core/grief-bearer.ts` | **No canonical owner.** 4,989 words of Classic prose, browsable in the legacy Pattern Dictionary (`PATTERNS_DATA`), but `LEGACY_ENTRY_MAP` maps it to `null` (no canonical equivalent), so **no canonical Understand page renders it**. | Mapping note; no canonical id owns the file. |
| `src/data/patterns/core/entangled-one.ts` | **No canonical owner.** 5,596 words, still listed in the legacy Pattern Dictionary; deliberately `distinct`, with no canonical record to render it in Understand. | Mapping note. |
| `src/data/patterns/strategies/avoider.ts` | **Not the Avoider page's Classic.** 3,460 words of needs-review draft prose mapped as `exact` to `avoider`, but the canonical record's `legacyPatternId` is `avoidant-one` (6,018 words), which is what renders. The same-name draft stays browsable in the legacy Pattern Dictionary only. `SHARED_LEGACY_ID_EXEMPTIONS` records the uncertainty. | Browser probe: `avoider` renders `avoidant-one`. |
| `content-import/pattern-longforms/README.md` | Not a manuscript; the only `.md` in that directory outside the manifest. | Directory inventory: 27 manuscripts + README + manifest. |
| `src/data/patterns/strategies/people-pleaser.ts` | Superseded at registration by `people-pleaser-classic.ts` (same id, expanded needs-review prose). The base file still exists and is spread into the registered record. | `src/data/patterns/index.ts`. |

No manuscript file exists outside the manifest, and no manifest row points at a missing file. All 27 manuscript rows resolve to a file that the app bundles.

---

## Publication status, separately

| | Published | Unpublished |
| --- | ---: | ---: |
| A — new manuscript | 0 | 27 |
| B — older Classic | 6 | 7 |
| C — unconnected older prose | 0 | 2 |
| D — nothing | 5 | 30 |
| **Total** | **11** | **66** |

Every record carries `editorialReviewRequired: true`; 73 are `draft` and 4 are `needs-review` (`people-pleaser`, `chronic-liar`, `martyr`, `invisible-one`). Published-but-draft is normal in this catalog and is reported as-is, not as an approval.

---

## Verification performed

| Check | Result |
| --- | --- |
| `npm run verify:pattern-longform` (inventory, mapping, byte-for-byte preservation, editorial boundary, structure, renderer wiring, journal identity) | **1,264 passed, 0 failed** |
| Playwright probe, all 77 patterns through the real Understand renderer at 1440 × 900 (`?pattern=<slug>&ptab=understand#/patternDynamics`) | **77/77 headings**, **27 manuscripts × 13 topics** (current renderer contract), 0 unexpected manuscripts, 0 page errors |
| Parser census over the 27 stored manuscripts | 13/13 topics each (current renderer contract), 0 absent topics, 0 empty sections, 335–476 blocks, 380,083 reader words |
| Catalog-size reconciliation | A/B/C/D = 77 = `PATTERN_DYNAMICS_CATALOG.patterns.length` at this audit; the earlier-planned section holds 17 names, none with a canonical id, and is excluded from every total |
| CSV integrity | 77 data rows, 25 columns, every row the same width, every A row has a file and a reachable verdict, every legacy row has a source file |

Run against the production build served from `dist/` at `http://127.0.0.1:3096`. The CSV `app_link` column is origin-relative; prefix it with whatever origin is serving the build, local or deployed.

## Limits of this audit

- Availability is a content statement, not an editorial approval: no manuscript was read for clinical accuracy or tone, and no publication flag was touched.
- "Substantive" for older prose means the measured prose fields reach four figures (the minimum in this repo is 2,667 words); it is not a quality judgement.
- The probe runs in desktop Chrome only. It proves the desktop Understand renderer for all 77 records; phone layout was not re-audited here.
- Word counts are the parser's own (`counts.words`) for manuscripts and a prose-field extraction for Classics, so the two columns are comparable in order of magnitude, not to the word.
- The topic count (13 at this audit) is the renderer's contract on the audit date, not a property of good writing. A correct manuscript may map its printed sections differently as long as the documented mapping is lossless; no manuscript was padded or trimmed to reach the number.

---

## Maintaining this checklist

This file and its CSV are the durable tracker, kept under version control so the inventory survives a lost machine. They are not generated artifacts to be regenerated wholesale; edit them in place.

When a manuscript is imported, promoted, published or withdrawn:

1. Update that pattern's row in **both** files — group, manuscript file and edition hash, word/topic counts, older-form status, partial/missing note, publication status, content status, review flag.
2. Re-derive the group from evidence, not from intent: **A** needs a manifest entry, a clean parse against the renderer's current topic contract (13 topics at this audit), *and* that topic navigation rendering in the real Understand page. A file on disk or a passing parse alone is not A. A documented manuscript structure — merged printed sections, extra sections mapped onto a topic, an editorial boundary, or a topic declared legitimately absent — passes on its own documented mapping, without padding or dropping content to reach thirteen.
3. Recompute the A/B/C/D totals against the **current canonical catalog count** (`PATTERN_DYNAMICS_CATALOG.patterns.length`), not against a remembered 77, and move the publication column with them. The audit's 77 is a recorded snapshot, not a target.
4. Keep the [Earlier planned entries](#earlier-planned-entries-awaiting-reconciliation--17-names-not-in-the-catalog) section outside A/B/C/D and out of every total. Re-derive those names by diffing the catalog against the plan's `planned` / `relationship-dynamic` refs and the legacy map's non-exact rows; add, merge or discard nothing without an explicit editorial ruling, and update the stated count when the diff changes.
5. Never flip `editorialReviewRequired` or call a manuscript editorially approved because it parses, renders, or is long enough. Editorial approval is a separate human decision; this tracker records availability and flags the gap. A clean 13/13 parse is evidence about the renderer contract, not about editorial completeness.
6. Do not mark a pattern complete while its Understand column is a definition plus an empty-state note, and do not count handbooks, definitions, taglines, placeholders or headings without prose as a long form.
