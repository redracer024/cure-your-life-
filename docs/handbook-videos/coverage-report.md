# Handbook video coverage — actionable report

Generated from `docs/handbook-videos/sync-report.json` (bucket listed 2026-12-03T11:34:24.811Z).
This report is derived, not hand-maintained. Regenerate with `npx tsx scripts/handbook-video-coverage.ts`.

## What the numbers mean — five different counts

- **Objects in `video/handbooks/`**: 909 — every file the bucket returned, including non-clips and duplicates.
- **Objects matched to a chapter**: 424 — assigned to exactly one (handbook, chapter).
- **Chapters covered**: 424 — the only number the shelf's `Videos: n/N` uses.
- **Competing objects (conflicts)**: 178 — extra objects for a chapter that already has one.
- **Unmatched objects**: 116 — present in the bucket, assigned to nothing.

A file existing is not coverage; a filename match is not correctness; the chosen version is not an editorial approval.

## Chapters still needing a clip

**28 chapters across 16 handbooks** — within the 49
handbooks the bucket already has clips for (452 chapters).
Shelved handbooks outside this list have no clip program yet at all: their chapters are missing too, and
the dashboard reports that as a separate number rather than mixing the two.


| Handbook | Pattern | Chapters | Missing |
| --- | --- | --- | --- |
| `brutal-chronic-comparer-keeping-score` | `chronic-comparer` | 8 | 8 |
| `brutal-chronic-interrupter-sentence-ends` | `the-chronic-interrupter` | 8 | 8 |
| `brutal-guilt-tripper-everyone-owes` | `guilt-tripper` | 8 | 8 |
| `brutal-hypervig-radar` | `hypervigilant-one` | 8 | 8 |
| `brutal-negative-nelly-forecast` | `negative-nelly` | 8 | 8 |
| `brutal-over-explainer-appendix` | `the-over-explainer` | 8 | 8 |
| `brutal-persecutor-on-trial` | `persecutor` | 8 | 8 |
| `brutal-self-righteous-above-review` | `self-righteous-one` | 8 | 8 |
| `recovery-chronic-interrupter-give-the-floor` | `the-chronic-interrupter` | 12 | 11, 12 |
| `recovery-controller-not-a-permit` | `controller` | 12 | 7, 8, 9, 10, 11, 12 |
| `recovery-guilt-tripper-ask` | `guilt-tripper` | 12 | 11, 12 |
| `recovery-hypervig-alarm-information` | `hypervigilant-one` | 12 | 11, 12 |
| `recovery-negative-nelly-whole-truth` | `negative-nelly` | 12 | 11, 12 |
| `recovery-over-explainer-make-the-point` | `the-over-explainer` | 12 | 11, 12 |
| `recovery-persecutor-address-the-act` | `persecutor` | 12 | 11, 12 |
| `recovery-self-righteous-lose-exemption` | `self-righteous-one` | 12 | 11, 12 |

## Unmatched objects

These exist in the bucket and are assigned to no chapter. Most are non-clip markers or
duplicate uploads of a clip that already has a chapter; none of them are coverage.

| Object key | Reason |
| --- | --- |
| `video/handbooks/` | not-an-mp4 — cannot be placed |
| `video/handbooks/angry-one/batch4__prompt-093__angry-one-b07-v01.mp4` | chapter-not-in-manuscript — brutal-angry-one-human-hand-grenade has chapters 1, 2, 3, 4, 5, 6; no chapter 7 |
| `video/handbooks/angry-one/batch4__prompt-178__angry-one-b07-v03.mp4` | chapter-not-in-manuscript — brutal-angry-one-human-hand-grenade has chapters 1, 2, 3, 4, 5, 6; no chapter 7 |
| `video/handbooks/hypervigilant-one/batch4__prompt-018__hypervigilant-one-bs01-v02.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-019__hypervigilant-one-bs02-v02.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-020__hypervigilant-one-bs03-v02.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-021__hypervigilant-one-bs04-v02.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-022__hypervigilant-one-bs05-v02.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-023__hypervigilant-one-bs06-v02.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-024__hypervigilant-one-bs07-v02.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-025__hypervigilant-one-rs01-v02.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-026__hypervigilant-one-rs02-v02.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-027__hypervigilant-one-rs03-v02.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-028__hypervigilant-one-rs04-v02.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-029__hypervigilant-one-rs05-v02.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-030__hypervigilant-one-rs06-v02.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-031__hypervigilant-one-rs07-v02.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-032__hypervigilant-one-rs08-v02.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-033__hypervigilant-one-rs09-v02.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/hypervigilant-one/batch4__prompt-034__hypervigilant-one-rs10-v02.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-035__im-not-angry-one-bs01-v01.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-036__im-not-angry-one-bs02-v01.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-037__im-not-angry-one-bs03-v01.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-038__im-not-angry-one-bs04-v01.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-039__im-not-angry-one-bs05-v01.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-040__im-not-angry-one-bs06-v01.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-041__im-not-angry-one-bs07-v01.mp4` | unrecognized-mode — mode "bs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-042__im-not-angry-one-rs01-v01.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-043__im-not-angry-one-rs02-v01.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-044__im-not-angry-one-rs03-v01.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-045__im-not-angry-one-rs04-v01.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-046__im-not-angry-one-rs05-v01.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-047__im-not-angry-one-rs06-v01.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-048__im-not-angry-one-rs07-v01.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-049__im-not-angry-one-rs08-v01.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-050__im-not-angry-one-rs09-v01.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-051__im-not-angry-one-rs10-v01.mp4` | unrecognized-mode — mode "rs" is not b (brutal) or r (recovery); not guessed |
| `video/handbooks/im-not-angry-one/batch4__prompt-058__im-not-angry-one-b07-v02.mp4` | chapter-not-in-manuscript — brutal-im-not-angry-thermostat has chapters 1, 2, 3, 4, 5, 6; no chapter 7 |
| `video/handbooks/im-not-angry-one/batch4__prompt-144__im-not-angry-one-b07-v03.mp4` | chapter-not-in-manuscript — brutal-im-not-angry-thermostat has chapters 1, 2, 3, 4, 5, 6; no chapter 7 |
| `video/handbooks/passive-aggressive-one/batch4__prompt-075__passive-aggressive-one-b07-v01.mp4` | chapter-not-in-manuscript — brutal-pasagg-smiling-standoff has chapters 1, 2, 3, 4, 5, 6; no chapter 7 |
| `video/handbooks/passive-aggressive-one/batch4__prompt-161__passive-aggressive-one-b07-v03.mp4` | chapter-not-in-manuscript — brutal-pasagg-smiling-standoff has chapters 1, 2, 3, 4, 5, 6; no chapter 7 |
| `video/handbooks/resentful-one/batch4__prompt-110__resentful-one-b07-v01.mp4` | chapter-not-in-manuscript — brutal-resentful-museum-of-every-wrong has chapters 1, 2, 3, 4, 5, 6; no chapter 7 |
| `video/handbooks/resentful-one/batch4__prompt-195__resentful-one-b07-v03.mp4` | chapter-not-in-manuscript — brutal-resentful-museum-of-every-wrong has chapters 1, 2, 3, 4, 5, 6; no chapter 7 |
| `video/handbooks/sarcastic one/prompt-021__sarcastic-one-r01-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-021__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-022__sarcastic-one-r02-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-022__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-023__sarcastic-one-r03-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-023__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-024__sarcastic-one-r04-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-024__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-025__sarcastic-one-r05-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-025__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-026__sarcastic-one-r06-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-026__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-027__sarcastic-one-r07-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-027__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-028__sarcastic-one-r08-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-028__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-029__sarcastic-one-r09-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-029__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-030__sarcastic-one-r10-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-030__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-031__sarcastic-one-r11-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-031__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-032__sarcastic-one-r12-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-032__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-033__sarcastic-one-b01-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-033__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-034__sarcastic-one-b02-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-034__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-035__sarcastic-one-b03-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-035__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-036__sarcastic-one-b04-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-036__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-037__sarcastic-one-b05-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-037__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-038__sarcastic-one-b06-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-038__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-039__sarcastic-one-b07-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-039__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-040__sarcastic-one-b08-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-040__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-041__sarcastic-one-b01-v02.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-041__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-042__sarcastic-one-b02-v02.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-042__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-043__sarcastic-one-b03-v02.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-043__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-044__sarcastic-one-b04-v02.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-044__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-045__sarcastic-one-b05-v02.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-045__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-046__sarcastic-one-b06-v02.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-046__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-047__sarcastic-one-b07-v02.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-047__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-048__sarcastic-one-b08-v02.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-048__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-049__sarcastic-one-r01-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-049__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-050__sarcastic-one-r02-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-050__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-051__sarcastic-one-r03-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-051__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-052__sarcastic-one-r04-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-052__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-053__sarcastic-one-r05-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-053__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-054__sarcastic-one-r06-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-054__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-055__sarcastic-one-r07-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-055__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-056__sarcastic-one-r08-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-056__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-057__sarcastic-one-r09-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-057__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-058__sarcastic-one-r10-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-058__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-059__sarcastic-one-r11-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-059__sarcastic-one" |
| `video/handbooks/sarcastic one/prompt-060__sarcastic-one-r12-v02.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-060__sarcastic-one" |
| `video/handbooks/self rigfhteuos one/prompt-120__self-righteous-one-b01-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-120__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-121__self-righteous-one-b02-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-121__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-122__self-righteous-one-b03-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-122__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-123__self-righteous-one-b04-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-123__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-124__self-righteous-one-b05-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-124__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-125__self-righteous-one-b06-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-125__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-126__self-righteous-one-b07-v01.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-126__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-127__self-righteous-one-r01-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-127__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-128__self-righteous-one-r02-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-128__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-129__self-righteous-one-r03-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-129__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-130__self-righteous-one-r04-v03.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-130__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-131__self-righteous-one-r05-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-131__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-132__self-righteous-one-r06-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-132__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-133__self-righteous-one-r07-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-133__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-134__self-righteous-one-r08-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-134__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-135__self-righteous-one-r09-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-135__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-136__self-righteous-one-r10-v01.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-136__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-137__self-righteous-one-b01-v03.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-137__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-138__self-righteous-one-b02-v03.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-138__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-139__self-righteous-one-b03-v03.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-139__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-140__self-righteous-one-b04-v02.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-140__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-141__self-righteous-one-b05-v02.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-141__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-142__self-righteous-one-b06-v03.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-142__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-143__self-righteous-one-b07-v03.mp4` | folder-does-not-match-pattern — no brutal handbook claims pattern "prompt-143__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-144__self-righteous-one-r01-v03.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-144__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-145__self-righteous-one-r02-v03.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-145__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-146__self-righteous-one-r03-v03.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-146__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-147__self-righteous-one-r04-v04.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-147__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-148__self-righteous-one-r05-v03.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-148__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-149__self-righteous-one-r06-v03.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-149__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-150__self-righteous-one-r07-v03.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-150__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-152__self-righteous-one-r09-v03.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-152__self-righteous-one" |
| `video/handbooks/self rigfhteuos one/prompt-153__self-righteous-one-r10-v03.mp4` | folder-does-not-match-pattern — no recovery handbook claims pattern "prompt-153__self-righteous-one" |

## Chapters with competing versions

**178 chapters** have more than one object. The sync picks the newest
version by filename; nothing here is editorially reviewed. Use `--pin` in
`scripts/handbook-video-curate.ts` to override a choice, and re-run the sync.

| Handbook | Chapter | Chosen | Candidates |
| --- | --- | --- | --- |
| `brutal-angry-one-human-hand-grenade` | 1 | `video/handbooks/angry-one/angry-one-b01-v03.mp4` | 3 |
| `brutal-angry-one-human-hand-grenade` | 2 | `video/handbooks/angry-one/angry-one-b02-v03.mp4` | 3 |
| `brutal-angry-one-human-hand-grenade` | 3 | `video/handbooks/angry-one/angry-one-b03-v03.mp4` | 3 |
| `brutal-angry-one-human-hand-grenade` | 4 | `video/handbooks/angry-one/angry-one-b04-v03.mp4` | 3 |
| `brutal-angry-one-human-hand-grenade` | 5 | `video/handbooks/angry-one/angry-one-b05-v03.mp4` | 3 |
| `brutal-angry-one-human-hand-grenade` | 6 | `video/handbooks/angry-one/angry-one-b06-v03.mp4` | 3 |
| `recovery-angry-one-keep-the-anger` | 1 | `video/handbooks/angry-one/angry-one-r01-v03.mp4` | 3 |
| `recovery-angry-one-keep-the-anger` | 2 | `video/handbooks/angry-one/angry-one-r02-v03.mp4` | 3 |
| `recovery-angry-one-keep-the-anger` | 3 | `video/handbooks/angry-one/angry-one-r03-v03.mp4` | 3 |
| `recovery-angry-one-keep-the-anger` | 4 | `video/handbooks/angry-one/angry-one-r04-v03.mp4` | 3 |
| `recovery-angry-one-keep-the-anger` | 5 | `video/handbooks/angry-one/angry-one-r05-v03.mp4` | 3 |
| `recovery-angry-one-keep-the-anger` | 6 | `video/handbooks/angry-one/angry-one-r06-v03.mp4` | 3 |
| `recovery-angry-one-keep-the-anger` | 7 | `video/handbooks/angry-one/angry-one-r07-v03.mp4` | 3 |
| `recovery-angry-one-keep-the-anger` | 8 | `video/handbooks/angry-one/angry-one-r08-v03.mp4` | 3 |
| `recovery-angry-one-keep-the-anger` | 9 | `video/handbooks/angry-one/angry-one-r09-v03.mp4` | 3 |
| `recovery-angry-one-keep-the-anger` | 10 | `video/handbooks/angry-one/angry-one-r10-v03.mp4` | 3 |
| `brutal-chronic-interrupter-sentence-ends` | 1 | `video/handbooks/chronic interrupter/prompt-086__chronic-interrupter-b01-v04.mp4` | 4 |
| `brutal-chronic-interrupter-sentence-ends` | 2 | `video/handbooks/chronic interrupter/prompt-104__chronic-interrupter-b02-v06.mp4` | 4 |
| `brutal-chronic-interrupter-sentence-ends` | 3 | `video/handbooks/chronic interrupter/prompt-105__chronic-interrupter-b03-v05.mp4` | 4 |
| `brutal-chronic-interrupter-sentence-ends` | 4 | `video/handbooks/chronic interrupter/prompt-106__chronic-interrupter-b04-v05.mp4` | 4 |
| `brutal-chronic-interrupter-sentence-ends` | 5 | `video/handbooks/chronic interrupter/prompt-107__chronic-interrupter-b05-v05.mp4` | 4 |
| `brutal-chronic-interrupter-sentence-ends` | 6 | `video/handbooks/chronic interrupter/prompt-108__chronic-interrupter-b06-v05.mp4` | 4 |
| `brutal-chronic-interrupter-sentence-ends` | 7 | `video/handbooks/chronic interrupter/prompt-092__chronic-interrupter-b07-v05.mp4` | 4 |
| `recovery-chronic-interrupter-give-the-floor` | 1 | `video/handbooks/chronic interrupter/prompt-110__chronic-interrupter-r01-v06.mp4` | 4 |
| `recovery-chronic-interrupter-give-the-floor` | 2 | `video/handbooks/chronic interrupter/prompt-111__chronic-interrupter-r02-v06.mp4` | 4 |
| `recovery-chronic-interrupter-give-the-floor` | 3 | `video/handbooks/chronic interrupter/prompt-112__chronic-interrupter-r03-v05.mp4` | 4 |
| `recovery-chronic-interrupter-give-the-floor` | 4 | `video/handbooks/chronic interrupter/prompt-113__chronic-interrupter-r04-v05.mp4` | 4 |
| `recovery-chronic-interrupter-give-the-floor` | 5 | `video/handbooks/chronic interrupter/prompt-114__chronic-interrupter-r05-v06.mp4` | 4 |
| `recovery-chronic-interrupter-give-the-floor` | 6 | `video/handbooks/chronic interrupter/prompt-115__chronic-interrupter-r06-v06.mp4` | 4 |
| `recovery-chronic-interrupter-give-the-floor` | 7 | `video/handbooks/chronic interrupter/prompt-099__chronic-interrupter-r07-v04.mp4` | 4 |
| `recovery-chronic-interrupter-give-the-floor` | 8 | `video/handbooks/chronic interrupter/prompt-117__chronic-interrupter-r08-v06.mp4` | 4 |
| `recovery-chronic-interrupter-give-the-floor` | 9 | `video/handbooks/chronic interrupter/prompt-118__chronic-interrupter-r09-v06.mp4` | 4 |
| `recovery-chronic-interrupter-give-the-floor` | 10 | `video/handbooks/chronic interrupter/prompt-119__chronic-interrupter-r10-v06.mp4` | 4 |
| `recovery-guilt-tripper-ask` | 10 | `video/handbooks/guilt tripper/prompt-187__persecutor-r10-v03.mp4` | 4 |
| `brutal-guilt-tripper-everyone-owes` | 1 | `video/handbooks/guilt tripper/prompt-205__guilt-tripper-b01-v03.mp4` | 3 |
| `brutal-guilt-tripper-everyone-owes` | 2 | `video/handbooks/guilt tripper/prompt-206__guilt-tripper-b02-v03.mp4` | 3 |
| `brutal-guilt-tripper-everyone-owes` | 3 | `video/handbooks/guilt tripper/prompt-207__guilt-tripper-b03-v03.mp4` | 3 |
| `brutal-guilt-tripper-everyone-owes` | 4 | `video/handbooks/guilt tripper/prompt-208__guilt-tripper-b04-v02.mp4` | 3 |
| `brutal-guilt-tripper-everyone-owes` | 5 | `video/handbooks/guilt tripper/prompt-209__guilt-tripper-b05-v03.mp4` | 3 |
| `brutal-guilt-tripper-everyone-owes` | 6 | `video/handbooks/guilt tripper/prompt-210__guilt-tripper-b06-v03.mp4` | 3 |
| `brutal-guilt-tripper-everyone-owes` | 7 | `video/handbooks/guilt tripper/prompt-211__guilt-tripper-b07-v03.mp4` | 3 |
| `recovery-guilt-tripper-ask` | 1 | `video/handbooks/guilt tripper/prompt-212__guilt-tripper-r01-v03.mp4` | 3 |
| `recovery-guilt-tripper-ask` | 2 | `video/handbooks/guilt tripper/prompt-213__guilt-tripper-r02-v03.mp4` | 3 |
| `recovery-guilt-tripper-ask` | 3 | `video/handbooks/guilt tripper/prompt-214__guilt-tripper-r03-v03.mp4` | 3 |
| `recovery-guilt-tripper-ask` | 4 | `video/handbooks/guilt tripper/prompt-215__guilt-tripper-r04-v03.mp4` | 3 |
| `recovery-guilt-tripper-ask` | 5 | `video/handbooks/guilt tripper/prompt-216__guilt-tripper-r05-v03.mp4` | 3 |
| `recovery-guilt-tripper-ask` | 6 | `video/handbooks/guilt tripper/prompt-217__guilt-tripper-r06-v03.mp4` | 3 |
| `recovery-guilt-tripper-ask` | 7 | `video/handbooks/guilt tripper/prompt-218__guilt-tripper-r07-v03.mp4` | 3 |
| `recovery-guilt-tripper-ask` | 8 | `video/handbooks/guilt tripper/prompt-219__guilt-tripper-r08-v03.mp4` | 3 |
| `recovery-guilt-tripper-ask` | 9 | `video/handbooks/guilt tripper/prompt-220__guilt-tripper-r09-v03.mp4` | 3 |
| `brutal-hypervig-radar` | 1 | `video/handbooks/hypervigilant-one/batch4__prompt-121__hypervigilant-one-b01-v03.mp4` | 3 |
| `brutal-hypervig-radar` | 2 | `video/handbooks/hypervigilant-one/batch4__prompt-122__hypervigilant-one-b02-v03.mp4` | 3 |
| `brutal-hypervig-radar` | 3 | `video/handbooks/hypervigilant-one/batch4__prompt-123__hypervigilant-one-b03-v03.mp4` | 3 |
| `brutal-hypervig-radar` | 4 | `video/handbooks/hypervigilant-one/batch4__prompt-124__hypervigilant-one-b04-v03.mp4` | 3 |
| `brutal-hypervig-radar` | 5 | `video/handbooks/hypervigilant-one/batch4__prompt-125__hypervigilant-one-b05-v03.mp4` | 3 |
| `brutal-hypervig-radar` | 6 | `video/handbooks/hypervigilant-one/hypervigilant-one-b06-v02.mp4` | 2 |
| `brutal-hypervig-radar` | 7 | `video/handbooks/hypervigilant-one/batch4__prompt-127__hypervigilant-one-b07-v03.mp4` | 3 |
| `recovery-hypervig-alarm-information` | 1 | `video/handbooks/hypervigilant-one/batch4__prompt-128__hypervigilant-one-r01-v03.mp4` | 3 |
| `recovery-hypervig-alarm-information` | 2 | `video/handbooks/hypervigilant-one/batch4__prompt-129__hypervigilant-one-r02-v03.mp4` | 3 |
| `recovery-hypervig-alarm-information` | 3 | `video/handbooks/hypervigilant-one/batch4__prompt-130__hypervigilant-one-r03-v03.mp4` | 3 |
| `recovery-hypervig-alarm-information` | 4 | `video/handbooks/hypervigilant-one/batch4__prompt-131__hypervigilant-one-r04-v03.mp4` | 3 |
| `recovery-hypervig-alarm-information` | 5 | `video/handbooks/hypervigilant-one/batch4__prompt-132__hypervigilant-one-r05-v03.mp4` | 3 |
| `recovery-hypervig-alarm-information` | 6 | `video/handbooks/hypervigilant-one/batch4__prompt-133__hypervigilant-one-r06-v03.mp4` | 3 |
| `recovery-hypervig-alarm-information` | 7 | `video/handbooks/hypervigilant-one/batch4__prompt-134__hypervigilant-one-r07-v03.mp4` | 3 |
| `recovery-hypervig-alarm-information` | 8 | `video/handbooks/hypervigilant-one/batch4__prompt-135__hypervigilant-one-r08-v03.mp4` | 3 |
| `recovery-hypervig-alarm-information` | 9 | `video/handbooks/hypervigilant-one/batch4__prompt-136__hypervigilant-one-r09-v03.mp4` | 3 |
| `recovery-hypervig-alarm-information` | 10 | `video/handbooks/hypervigilant-one/batch4__prompt-137__hypervigilant-one-r10-v03.mp4` | 3 |
| `recovery-hypochondriac-care-plan` | 1 | `video/handbooks/hypochondriac/hypochondriac-r01-v01.mp4` | 2 |
| `recovery-hypochondriac-care-plan` | 2 | `video/handbooks/hypochondriac/hypochondriac-r02-v02.mp4` | 3 |
| `recovery-hypochondriac-care-plan` | 3 | `video/handbooks/hypochondriac/hypochondriac-r03-v02.mp4` | 3 |
| `recovery-hypochondriac-care-plan` | 4 | `video/handbooks/hypochondriac/hypochondriac-r04-v02.mp4` | 2 |
| `recovery-hypochondriac-care-plan` | 5 | `video/handbooks/hypochondriac/hypochondriac-r05-v02.mp4` | 3 |
| `recovery-hypochondriac-care-plan` | 6 | `video/handbooks/hypochondriac/hypochondriac-r06-v01.mp4` | 2 |
| `recovery-hypochondriac-care-plan` | 7 | `video/handbooks/hypochondriac/hypochondriac-r07-v02.mp4` | 3 |
| `recovery-hypochondriac-care-plan` | 8 | `video/handbooks/hypochondriac/hypochondriac-r08-v01.mp4` | 2 |
| `recovery-hypochondriac-care-plan` | 9 | `video/handbooks/hypochondriac/hypochondriac-r09-v02.mp4` | 3 |
| `recovery-hypochondriac-care-plan` | 10 | `video/handbooks/hypochondriac/hypochondriac-r10-v02.mp4` | 3 |
| `recovery-hypochondriac-care-plan` | 11 | `video/handbooks/hypochondriac/hypochondriac-r11-v02.mp4` | 3 |
| `recovery-hypochondriac-care-plan` | 12 | `video/handbooks/hypochondriac/hypochondriac-r12-v02.mp4` | 3 |
| `brutal-im-not-angry-thermostat` | 1 | `video/handbooks/im-not-angry-one/batch4__prompt-138__im-not-angry-one-b01-v03.mp4` | 3 |
| `brutal-im-not-angry-thermostat` | 2 | `video/handbooks/im-not-angry-one/batch4__prompt-139__im-not-angry-one-b02-v03.mp4` | 3 |
| `brutal-im-not-angry-thermostat` | 3 | `video/handbooks/im-not-angry-one/batch4__prompt-140__im-not-angry-one-b03-v03.mp4` | 3 |
| `brutal-im-not-angry-thermostat` | 4 | `video/handbooks/im-not-angry-one/batch4__prompt-141__im-not-angry-one-b04-v03.mp4` | 3 |
| `brutal-im-not-angry-thermostat` | 5 | `video/handbooks/im-not-angry-one/batch4__prompt-142__im-not-angry-one-b05-v03.mp4` | 3 |
| `brutal-im-not-angry-thermostat` | 6 | `video/handbooks/im-not-angry-one/batch4__prompt-143__im-not-angry-one-b06-v03.mp4` | 3 |
| `recovery-im-not-angry-admit` | 1 | `video/handbooks/im-not-angry-one/batch4__prompt-145__im-not-angry-one-r01-v03.mp4` | 3 |
| `recovery-im-not-angry-admit` | 2 | `video/handbooks/im-not-angry-one/batch4__prompt-146__im-not-angry-one-r02-v03.mp4` | 3 |
| `recovery-im-not-angry-admit` | 3 | `video/handbooks/im-not-angry-one/batch4__prompt-147__im-not-angry-one-r03-v03.mp4` | 3 |
| `recovery-im-not-angry-admit` | 4 | `video/handbooks/im-not-angry-one/batch4__prompt-148__im-not-angry-one-r04-v03.mp4` | 3 |
| `recovery-im-not-angry-admit` | 5 | `video/handbooks/im-not-angry-one/batch4__prompt-149__im-not-angry-one-r05-v03.mp4` | 3 |
| `recovery-im-not-angry-admit` | 6 | `video/handbooks/im-not-angry-one/batch4__prompt-150__im-not-angry-one-r06-v03.mp4` | 3 |
| `recovery-im-not-angry-admit` | 7 | `video/handbooks/im-not-angry-one/batch4__prompt-151__im-not-angry-one-r07-v03.mp4` | 3 |
| `recovery-im-not-angry-admit` | 8 | `video/handbooks/im-not-angry-one/batch4__prompt-152__im-not-angry-one-r08-v03.mp4` | 3 |
| `recovery-im-not-angry-admit` | 9 | `video/handbooks/im-not-angry-one/batch4__prompt-153__im-not-angry-one-r09-v03.mp4` | 3 |
| `recovery-im-not-angry-admit` | 10 | `video/handbooks/im-not-angry-one/batch4__prompt-154__im-not-angry-one-r10-v03.mp4` | 3 |
| `brutal-negative-nelly-forecast` | 1 | `video/handbooks/negative nelly/prompt-018__negative-nelly-b01-v03.mp4` | 3 |
| `brutal-negative-nelly-forecast` | 2 | `video/handbooks/negative nelly/prompt-019__negative-nelly-b02-v02.mp4` | 3 |
| `brutal-negative-nelly-forecast` | 3 | `video/handbooks/negative nelly/prompt-020__negative-nelly-b03-v03.mp4` | 3 |
| `brutal-negative-nelly-forecast` | 4 | `video/handbooks/negative nelly/prompt-021__negative-nelly-b04-v02.mp4` | 3 |
| `brutal-negative-nelly-forecast` | 5 | `video/handbooks/negative nelly/prompt-022__negative-nelly-b05-v03.mp4` | 3 |
| `brutal-negative-nelly-forecast` | 6 | `video/handbooks/negative nelly/prompt-023__negative-nelly-b06-v03.mp4` | 3 |
| `brutal-negative-nelly-forecast` | 7 | `video/handbooks/negative nelly/prompt-024__negative-nelly-b07-v02.mp4` | 3 |
| `recovery-negative-nelly-whole-truth` | 1 | `video/handbooks/negative nelly/prompt-008__negative-nelly-r01-v03.mp4` | 3 |
| `recovery-negative-nelly-whole-truth` | 2 | `video/handbooks/negative nelly/prompt-026__negative-nelly-r02-v02.mp4` | 3 |
| `recovery-negative-nelly-whole-truth` | 3 | `video/handbooks/negative nelly/prompt-027__negative-nelly-r03-v02.mp4` | 3 |
| `recovery-negative-nelly-whole-truth` | 4 | `video/handbooks/negative nelly/prompt-028__negative-nelly-r04-v02.mp4` | 3 |
| `recovery-negative-nelly-whole-truth` | 5 | `video/handbooks/negative nelly/prompt-012__negative-nelly-r05-v03.mp4` | 3 |
| `recovery-negative-nelly-whole-truth` | 6 | `video/handbooks/negative nelly/prompt-030__negative-nelly-r06-v02.mp4` | 3 |
| `recovery-negative-nelly-whole-truth` | 7 | `video/handbooks/negative nelly/prompt-031__negative-nelly-r07-v03.mp4` | 3 |
| `recovery-negative-nelly-whole-truth` | 8 | `video/handbooks/negative nelly/prompt-032__negative-nelly-r08-v03.mp4` | 3 |
| `recovery-negative-nelly-whole-truth` | 9 | `video/handbooks/negative nelly/prompt-033__negative-nelly-r09-v02.mp4` | 3 |
| `recovery-negative-nelly-whole-truth` | 10 | `video/handbooks/negative nelly/prompt-034__negative-nelly-r10-v03.mp4` | 3 |
| `brutal-over-explainer-appendix` | 1 | `video/handbooks/over explainer/prompt-052__over-explainer-b01-v03.mp4` | 3 |
| `brutal-over-explainer-appendix` | 2 | `video/handbooks/over explainer/prompt-053__over-explainer-b02-v03.mp4` | 3 |
| `brutal-over-explainer-appendix` | 3 | `video/handbooks/over explainer/prompt-054__over-explainer-b03-v03.mp4` | 3 |
| `brutal-over-explainer-appendix` | 4 | `video/handbooks/over explainer/prompt-055__over-explainer-b04-v03.mp4` | 3 |
| `brutal-over-explainer-appendix` | 5 | `video/handbooks/over explainer/prompt-056__over-explainer-b05-v03.mp4` | 3 |
| `brutal-over-explainer-appendix` | 6 | `video/handbooks/over explainer/prompt-057__over-explainer-b06-v03.mp4` | 3 |
| `brutal-over-explainer-appendix` | 7 | `video/handbooks/over explainer/prompt-058__over-explainer-b07-v03.mp4` | 3 |
| `recovery-over-explainer-make-the-point` | 1 | `video/handbooks/over explainer/prompt-059__over-explainer-r01-v03.mp4` | 3 |
| `recovery-over-explainer-make-the-point` | 2 | `video/handbooks/over explainer/prompt-060__over-explainer-r02-v03.mp4` | 3 |
| `recovery-over-explainer-make-the-point` | 3 | `video/handbooks/over explainer/prompt-061__over-explainer-r03-v03.mp4` | 3 |
| `recovery-over-explainer-make-the-point` | 4 | `video/handbooks/over explainer/prompt-062__over-explainer-r04-v03.mp4` | 3 |
| `recovery-over-explainer-make-the-point` | 5 | `video/handbooks/over explainer/prompt-063__over-explainer-r05-v03.mp4` | 3 |
| `recovery-over-explainer-make-the-point` | 6 | `video/handbooks/over explainer/prompt-064__over-explainer-r06-v03.mp4` | 3 |
| `recovery-over-explainer-make-the-point` | 7 | `video/handbooks/over explainer/prompt-065__over-explainer-r07-v03.mp4` | 3 |
| `recovery-over-explainer-make-the-point` | 8 | `video/handbooks/over explainer/prompt-066__over-explainer-r08-v03.mp4` | 3 |
| `recovery-over-explainer-make-the-point` | 9 | `video/handbooks/over explainer/prompt-067__over-explainer-r09-v03.mp4` | 3 |
| `recovery-over-explainer-make-the-point` | 10 | `video/handbooks/over explainer/prompt-068__over-explainer-r10-v03.mp4` | 3 |
| `brutal-pasagg-smiling-standoff` | 1 | `video/handbooks/passive-aggressive-one/batch4__prompt-155__passive-aggressive-one-b01-v03.mp4` | 4 |
| `brutal-pasagg-smiling-standoff` | 2 | `video/handbooks/passive-aggressive-one/batch4__prompt-156__passive-aggressive-one-b02-v03.mp4` | 3 |
| `brutal-pasagg-smiling-standoff` | 3 | `video/handbooks/passive-aggressive-one/batch4__prompt-157__passive-aggressive-one-b03-v03.mp4` | 3 |
| `brutal-pasagg-smiling-standoff` | 4 | `video/handbooks/passive-aggressive-one/batch4__prompt-158__passive-aggressive-one-b04-v03.mp4` | 3 |
| `brutal-pasagg-smiling-standoff` | 5 | `video/handbooks/passive-aggressive-one/batch4__prompt-159__passive-aggressive-one-b05-v03.mp4` | 3 |
| `brutal-pasagg-smiling-standoff` | 6 | `video/handbooks/passive-aggressive-one/batch4__prompt-160__passive-aggressive-one-b06-v03.mp4` | 3 |
| `recovery-pasagg-say-the-no` | 1 | `video/handbooks/passive-aggressive-one/batch4__prompt-162__passive-aggressive-one-r01-v03.mp4` | 3 |
| `recovery-pasagg-say-the-no` | 2 | `video/handbooks/passive-aggressive-one/batch4__prompt-163__passive-aggressive-one-r02-v03.mp4` | 3 |
| `recovery-pasagg-say-the-no` | 3 | `video/handbooks/passive-aggressive-one/batch4__prompt-164__passive-aggressive-one-r03-v03.mp4` | 3 |
| `recovery-pasagg-say-the-no` | 4 | `video/handbooks/passive-aggressive-one/batch4__prompt-165__passive-aggressive-one-r04-v03.mp4` | 3 |
| `recovery-pasagg-say-the-no` | 5 | `video/handbooks/passive-aggressive-one/batch4__prompt-166__passive-aggressive-one-r05-v03.mp4` | 3 |
| `recovery-pasagg-say-the-no` | 6 | `video/handbooks/passive-aggressive-one/batch4__prompt-167__passive-aggressive-one-r06-v03.mp4` | 3 |
| `recovery-pasagg-say-the-no` | 7 | `video/handbooks/passive-aggressive-one/batch4__prompt-168__passive-aggressive-one-r07-v03.mp4` | 3 |
| `recovery-pasagg-say-the-no` | 8 | `video/handbooks/passive-aggressive-one/batch4__prompt-169__passive-aggressive-one-r08-v03.mp4` | 3 |
| `recovery-pasagg-say-the-no` | 9 | `video/handbooks/passive-aggressive-one/batch4__prompt-170__passive-aggressive-one-r09-v03.mp4` | 3 |
| `recovery-pasagg-say-the-no` | 10 | `video/handbooks/passive-aggressive-one/batch4__prompt-171__passive-aggressive-one-r10-v03.mp4` | 3 |
| `brutal-persecutor-on-trial` | 1 | `video/handbooks/persecutor/persecutor-b01-v03.mp4` | 3 |
| `brutal-persecutor-on-trial` | 2 | `video/handbooks/persecutor/persecutor-b02-v03.mp4` | 3 |
| `brutal-persecutor-on-trial` | 3 | `video/handbooks/persecutor/persecutor-b03-v03.mp4` | 3 |
| `brutal-persecutor-on-trial` | 4 | `video/handbooks/persecutor/persecutor-b04-v03.mp4` | 3 |
| `brutal-persecutor-on-trial` | 5 | `video/handbooks/persecutor/persecutor-b05-v03.mp4` | 3 |
| `brutal-persecutor-on-trial` | 6 | `video/handbooks/persecutor/persecutor-b06-v03.mp4` | 3 |
| `brutal-persecutor-on-trial` | 7 | `video/handbooks/persecutor/persecutor-b07-v03.mp4` | 3 |
| `recovery-persecutor-address-the-act` | 1 | `video/handbooks/persecutor/persecutor-r01-v03.mp4` | 3 |
| `recovery-persecutor-address-the-act` | 2 | `video/handbooks/persecutor/persecutor-r02-v03.mp4` | 3 |
| `recovery-persecutor-address-the-act` | 3 | `video/handbooks/persecutor/persecutor-r03-v03.mp4` | 3 |
| `recovery-persecutor-address-the-act` | 4 | `video/handbooks/persecutor/persecutor-r04-v03.mp4` | 3 |
| `recovery-persecutor-address-the-act` | 5 | `video/handbooks/persecutor/persecutor-r05-v03.mp4` | 3 |
| `recovery-persecutor-address-the-act` | 6 | `video/handbooks/persecutor/persecutor-r06-v03.mp4` | 3 |
| `recovery-persecutor-address-the-act` | 7 | `video/handbooks/persecutor/persecutor-r07-v03.mp4` | 3 |
| `recovery-persecutor-address-the-act` | 8 | `video/handbooks/persecutor/persecutor-r08-v03.mp4` | 3 |
| `recovery-persecutor-address-the-act` | 9 | `video/handbooks/persecutor/persecutor-r09-v03.mp4` | 3 |
| `recovery-persecutor-address-the-act` | 10 | `video/handbooks/persecutor/persecutor-r10-v03.mp4` | 2 |
| `brutal-resentful-museum-of-every-wrong` | 1 | `video/handbooks/resentful-one/batch4__prompt-189__resentful-one-b01-v03.mp4` | 3 |
| `brutal-resentful-museum-of-every-wrong` | 2 | `video/handbooks/resentful-one/batch4__prompt-190__resentful-one-b02-v03.mp4` | 3 |
| `brutal-resentful-museum-of-every-wrong` | 3 | `video/handbooks/resentful-one/batch4__prompt-191__resentful-one-b03-v03.mp4` | 3 |
| `brutal-resentful-museum-of-every-wrong` | 4 | `video/handbooks/resentful-one/batch4__prompt-192__resentful-one-b04-v03.mp4` | 3 |
| `brutal-resentful-museum-of-every-wrong` | 5 | `video/handbooks/resentful-one/batch4__prompt-193__resentful-one-b05-v03.mp4` | 3 |
| `brutal-resentful-museum-of-every-wrong` | 6 | `video/handbooks/resentful-one/batch4__prompt-194__resentful-one-b06-v03.mp4` | 3 |
| `recovery-resentful-stop-living-in-the-evidence-room` | 1 | `video/handbooks/resentful-one/batch4__prompt-196__resentful-one-r01-v03.mp4` | 3 |
| `recovery-resentful-stop-living-in-the-evidence-room` | 2 | `video/handbooks/resentful-one/batch4__prompt-197__resentful-one-r02-v03.mp4` | 3 |
| `recovery-resentful-stop-living-in-the-evidence-room` | 3 | `video/handbooks/resentful-one/batch4__prompt-198__resentful-one-r03-v03.mp4` | 3 |
| `recovery-resentful-stop-living-in-the-evidence-room` | 4 | `video/handbooks/resentful-one/batch4__prompt-199__resentful-one-r04-v03.mp4` | 3 |
| `recovery-resentful-stop-living-in-the-evidence-room` | 5 | `video/handbooks/resentful-one/batch4__prompt-200__resentful-one-r05-v03.mp4` | 3 |
| `recovery-resentful-stop-living-in-the-evidence-room` | 6 | `video/handbooks/resentful-one/batch4__prompt-201__resentful-one-r06-v03.mp4` | 3 |
| `recovery-resentful-stop-living-in-the-evidence-room` | 7 | `video/handbooks/resentful-one/batch4__prompt-202__resentful-one-r07-v03.mp4` | 3 |
| `recovery-resentful-stop-living-in-the-evidence-room` | 8 | `video/handbooks/resentful-one/batch4__prompt-203__resentful-one-r08-v03.mp4` | 3 |
| `recovery-resentful-stop-living-in-the-evidence-room` | 9 | `video/handbooks/resentful-one/batch4__prompt-204__resentful-one-r09-v03.mp4` | 3 |
| `recovery-resentful-stop-living-in-the-evidence-room` | 10 | `video/handbooks/resentful-one/batch4__prompt-205__resentful-one-r10-v03.mp4` | 3 |

