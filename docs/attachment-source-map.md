# Attachment Dynamics — source map

Hand-off map for the research-governance layer. The machine-readable source of
truth is `src/data/attachment/sources.ts` (registry), `sourceCoverage.ts` (matrix),
`researchGaps.ts` (gaps), and `sourceReadiness.ts` (summary).

## Verification status model

Verification is deliberately **not** binary:

- `verified-bibliographic` — publisher/year confirmed from the record (e.g. the
  Mikulincer & Shaver 2023 Guilford volume).
- `verified-from-research-output` — surfaced by a research tool (Elicit) and not
  independently re-checked against the work itself.
- `partially-verified` — some fields known, others not (e.g. Bowlby/Ainsworth,
  where the exact volume/year is unconfirmed; the practical workbook).
- `needs-verification` — reserved for records that cannot yet be used.

`verified: true` is set only when a human has checked the citation against the
source itself. **No DOI or URL is invented**; unknown values are `null`.

## Strongest source clusters

| Cluster | Sources | Why it is strong |
| --- | --- | --- |
| Foundational theory | Mikulincer & Shaver (2023), Bowlby, Ainsworth | Core behavioral system, safe haven/secure base, working models. |
| Dimensionality & measurement | Brennan/Clark/Shaver (1998), Fraley (2015), Fraley (2011 ECR-RS), Sibley (2005), Scharfe (2016) | Direct support for anxiety/avoidance as dimensions and for relationship-specific structure. |
| Relationship-specific / state | Overall (2003), Pierce & Lydon (2001), Bohn (2022), Girme (2017), Tammilehto (2024), Dugan (2022) | Evidence for separating global, relationship-specific, and state layers. |
| Conflict / withdrawal / space | Schrodt (2014 meta-analysis), Gray (2015), Prager (2019), Barry & Lawrence (2013), Bretaña (2022), Lu (2025), time-out/return (2000) | Strong support for pause-vs-disengagement distinctions. |
| Development & change | Carlson (2004), Simpson (2014), Raby (2015), Pinquart (2013) | Longitudinal continuity and stability evidence. |
| Adult disorganization clarity | Pollard (2023 systematic review) | Establishes adult disorganization as separate and less settled. |

## Integrated clusters — Substance State (DeepSeek + Qwen)

Integrated and moved from **blocked** to **partially-ready**. The strongest
sources are the longitudinal meta-analysis (Fairbairn et al., 2018) and the
systematic review (Schindler, 2019); the coping-motive mediations are narrower
(Qwen: McNally 2003, Berry 2021, Fuchshuber 2024) and DeepSeek-only sources are
preserved (Goldstein 2019, Inagaki 2016, Velotti 2018). Two records are kept at
`needs-verification` and must not be cited yet: the Turkish opioid study
(`acidere-2025`, original title in Turkish) and the authorless Spanish review
(`spanish-substance-review-2025`). The ongoing trial (`nct07831135-...`) may be
mentioned only as research in progress.

## Integrated clusters — Body & Nervous System (DeepSeek + Qwen)

Integrated and moved from **blocked** to **partially-ready**. Sleep is the most
replicated finding (Hu et al., 2024, 28-study meta-analysis; Kent de Grey 2019).
General stress physiology (Stalder 2017 on hair cortisol; Groh 2019 infant
meta-analysis) bounds what may be claimed. Attachment-specific findings are thin
(Meuwly 2012; Helm 2011) and the physiology is heavily confounded by
trauma/depression (Lange-von Szczutowski 2026). Polyvagal sources
(`grossman-2023`, `porges-2021`, `suliani-2024`) are marked
`separateFromScientific: true`.

## Integrated clusters — Reflection / Change (Batch 5)

The five Reflection / Change modules are authored. `secure-functioning` maps to
`mikulincer-shaver-2023`, `cutrona-russell-2017`, `prager-2019`, `gray-2015`,
`knee-2005`, `lu-2025`, and `girme-2017`, and stays **partially ready** with
`gap-receiving-care-dyadic` open. `toward-greater-security` maps to
`mikulincer-shaver-2023`, `pinquart-2013`, `carlson-2004`, `simpson-2014`,
`raby-2015`, `girme-2017`, and `tammilehto-2024`, and stays **partially ready**
with `gap-earned-security-change` open. `attachment-event-reflection` and
`journal-reflection` are BodySignal-created reflective tools (not validated
clinical instruments) grounded in `girme-2017`, `tammilehto-2024`,
`overall-2003`, `prager-2019`, `gray-2015`, `fraley-2011-ecrrs`, and
`mikulincer-shaver-2023`; their readiness was already `ready`. `perspectives`
cites `mikulincer-shaver-2023` only for the scientific-frame distinction — the
Buddhist, Stoic, chakra/yogic, symbolic, and mythological frames remain
`separateFromScience: true` and are never used to validate the science (or vice
versa). None of the five cites a practical Tier-3 source in authored `sourceIds`.

## Preserved disagreements (DeepSeek vs Qwen)

Recorded in `src/data/attachment/sourceConflicts.ts`; disagreements are never
averaged into fake consensus.

| Disagreement | DeepSeek | Qwen | Conservative resolution |
| --- | --- | --- | --- |
| Avoidant decoupling | well replicated | not consistently demonstrated | limited / needs-verification; keep a gap |
| HRV direction | mixed, insecure low HRV | secure = lower RSA; anxious = heightened RSA | HRV is not a security biomarker; never a scoring input |
| Attachment and pain | found an association | found none | keep as a research gap |
| Partner support | avoidants reject support physiologically | avoidance did not moderate | preserve only specific findings |
| Avoidant substance pathway | avoidance linked to solitary use | weaker / inconsistent | avoidant findings stated as weaker |

## Pairings research and claim boundaries

Pairings is production copy framed as a **plausible interaction-pattern synthesis**. Its source map uses existing dimensional, relationship-specific, support/reassurance, and demand-withdraw sources (`mikulincer-shaver-2023`, `brennan-clark-shaver-1998`, `fraley-2015-dimensional`, `fraley-2011-ecrrs`, `overall-2003`, `pierce-lydon-2001`, `schrodt-2014`, `bretana-2022`, `gray-2015`, `prager-2019`, `girme-2017`, `cutrona-russell-2017`). These sources support a synthesis of possible interaction loops; they do not provide direct validation of each of the ten pair combinations or establish relationship outcomes. `gap-pair-specific-outcomes` remains open, readiness remains `partially-ready`, and no Tier-3 source establishes pairing science.

The ten unordered dimensional combinations cover the 4×4 matrix of lower/lower, higher-anxiety/lower-avoidance, lower-anxiety/higher-avoidance, and higher/higher regions. Pairings never rank compatibility or predict success, failure, breakup, or whether someone should stay or leave. A manually entered partner region is labelled as the user's estimate, never saved as that person's independently assessed result; high-high is not adult disorganized attachment.

## Claim prohibitions

`src/data/attachment/claimProhibitions.ts` records the claims the integrated
research does **not** support, across Pairings, substance-state, body-and-nervous-system,
and context domains. Examples: "insecure attachment
causes addiction", "intoxicated behaviour reveals your true attachment style",
"secure attachment equals high HRV", "anxious attachment equals sympathetic
dominance", "avoidant attachment equals dorsal-vagal shutdown", "body
sensations prove attachment activation", "insecure attachment accelerates
cellular ageing", "protective disengagement automatically equals avoidant
attachment", and "vigilance toward an unpredictable partner proves anxious
attachment". Substance state is explicitly barred from the trait score.

## Remaining weak source clusters

- **Sex & intimacy (non-substance)** — one intimacy/withdrawal study (Lu 2025).
- **Digital communication** — practical Tier 3 material only.
- **Separation / breakups** — no dedicated source.
- **Cultural breadth** — two cross-cultural measurement studies only.
- **Attachment-specific adult autonomic, inflammation, and pain** — contested or absent.

## Research gaps

**P0 (high priority, no longer blocking):**

- `gap-attachment-substance-use` — the sober-baseline association is now covered;
  the acute-state interaction is not.
- `gap-attachment-physiology` — general stress physiology is covered;
  attachment-specific signatures remain unresolved.

**P1:** coercion/violence context, sex/intimacy, digital communication,
separation/breakups, cultural breadth, partner-intoxication dyadic effects,
acute-intoxication interaction, withdrawal/comedown, stimulant state, craving ×
relationship behaviour, avoidant substance pathway, avoidant decoupling,
attachment-specific inflammation, attachment and pain, adult autonomic
signatures, attachment-specific partner-support physiology.

**P2:** receiving-care dyadic depth, reassurance-vs-support-seeking nuance,
practical-exercise evidence, earned-security mechanisms.

## Authored and in production

Twenty-four targets are **authored and in production** (see
`src/data/attachment/contentModules.ts`). Their approved copy is stored verbatim,
every `sourceIds` reference resolves to a registry id, and no practical Tier 3 source
backs a foundational claim. The Pairings module is the newly approved 24th addition; the reviewed integrity
snapshot covers all 24. Its change is exactly `+ pairings` plus the registry
order/ids hash; all prior production module wording hashes are intact.

**Foundations:** `overview`, `development-and-origins`, `working-models`,
`anxiety-and-avoidance`.

**Relationships (in reading order):** `relationships`, `reassurance-and-pursuit`,
`space-and-independence`, `conflict`, `communication`, `digital-communication`,
`sex-and-intimacy`, `receiving-care`, `separation-and-breakups`,
`repair-and-reconnection`.

**Body / State / Context (in reading order):** `body-and-nervous-system`,
`context-and-activation`, `substance-state`, `attachment-or-context`.

**Reflection / Change (in reading order):** `secure-functioning`, `toward-greater-security`,
`attachment-event-reflection`, `journal-reflection`, `perspectives`.

**Pairings:** `pairings` (production plausible synthesis; ten unordered dimensional combinations, no outcome ranking).

The authored modules map to the coverage matrix like this:

| Module | Sources cited (all registry ids) | Claim strength | Framing of the module |
| --- | --- | --- | --- |
| `overview` | `mikulincer-shaver-2023`, `bowlby-foundational`, `ainsworth-foundational`, `brennan-clark-shaver-1998`, `bartholomew-horowitz-1991`, `fraley-2015-dimensional`, `prager-2019`, `babcock-2011` | well-supported | established / synthesis |
| `development-and-origins` | `bowlby-foundational`, `ainsworth-foundational`, `carlson-2004`, `simpson-2014`, `raby-2015`, `pinquart-2013`, `mikulincer-shaver-2023` | well-supported | established / synthesis |
| `working-models` | `bowlby-foundational`, `overall-2003`, `pierce-lydon-2001`, `fraley-2011-ecrrs`, `dugan-2022`, `bohn-2022`, `mikulincer-shaver-2023` | well-supported | established / synthesis |
| `anxiety-and-avoidance` | `brennan-clark-shaver-1998`, `fraley-2015-dimensional`, `mikulincer-shaver-2023`, `pollard-2023-disorganized-review`, `bartholomew-horowitz-1991`, `girme-2017` | well-supported | established / synthesis |
| `relationships` | `overall-2003`, `pierce-lydon-2001`, `bohn-2022`, `fraley-2011-ecrrs`, `mikulincer-shaver-2023`, `knee-2005`, `schrodt-2014`, `bretana-2022` | well-supported | synthesis / contextual |
| `reassurance-and-pursuit` | `mikulincer-shaver-2023`, `schrodt-2014`, `bretana-2022`, `girme-2017`, `cutrona-russell-2017` | plausible | synthesis / contextual |
| `space-and-independence` | `gray-2015`, `prager-2019`, `barry-lawrence-2013`, `lu-2025`, `timeout-writing-2000`, `bretana-2022`, `mikulincer-shaver-2023` | well-supported | synthesis / contextual |
| `conflict` | `schrodt-2014`, `bretana-2022`, `knee-2005`, `gray-2015`, `foran-2020`, `babcock-2011`, `mikulincer-shaver-2023`, `prager-2019` | well-supported | synthesis / contextual |
| `communication` | `schrodt-2014`, `cutrona-russell-2017`, `timeout-writing-2000`, `mikulincer-shaver-2023`, `prager-2019` | plausible | editorial / synthesis |
| `digital-communication` | `mikulincer-shaver-2023`, `girme-2017`, `tammilehto-2024`, `schrodt-2014` | **interpretive** | mostly BodySignal contextual |
| `sex-and-intimacy` | `lu-2025`, `mikulincer-shaver-2023`, `cutrona-russell-2017` | plausible | synthesis / contextual |
| `receiving-care` | `cutrona-russell-2017`, `mikulincer-shaver-2023`, `knee-2005` | plausible | established / synthesis |
| `separation-and-breakups` | `bowlby-foundational`, `mikulincer-shaver-2023`, `carlson-2004`, `pinquart-2013`, `girme-2017` | plausible | synthesis / contextual |
| `repair-and-reconnection` | `lu-2025`, `prager-2019`, `gray-2015`, `timeout-writing-2000`, `schrodt-2014`, `mikulincer-shaver-2023`, `babcock-2011`, `pinquart-2013` | plausible | synthesis / contextual |
| `body-and-nervous-system` | `groh-2019`, `hu-2024`, `gander-2015`, `stalder-2017`, `meyer-2020`, `diamond-fagundes-2010`, `vrticka-2012`, `lange-von-szczutowski-2026`, `foran-2020`, `meuwly-2012`, `kent-de-grey-2019`, `murdock-2018`, `ein-dor-2017`, `troxel-2007`, `helm-2011`, `ehrlich-2018`, `meredith-2006`, `grossman-2023`, `porges-2021`, `mikulincer-shaver-2023` | **plausible** | synthesis; HRV limitation; polyvagal separation |
| `context-and-activation` | `girme-2017`, `tammilehto-2024`, `pierce-lydon-2001`, `overall-2003`, `pollard-2023-disorganized-review`, `foran-2020`, `schindler-2019`, `mikulincer-shaver-2023` | plausible | synthesis / contextual |
| `substance-state` | `fairbairn-2018`, `schindler-2019`, `cooper-1998`, `velotti-2018`, `mikulincer-shaver-2007`, `mcnally-2003`, `berry-2021`, `gliksberg-2026`, `fuchshuber-2025`, `fuchshuber-2024`, `testa-2023`, `testa-2020`, `levitt-2015`, `nummenmaa-tuominen-2018`, `mikulincer-shaver-2023` | plausible | synthesis / contextual |
| `attachment-or-context` | `prager-2019`, `babcock-2011`, `barry-lawrence-2013`, `gray-2015`, `schrodt-2014`, `bretana-2022`, `foran-2020`, `knee-2005`, `mikulincer-shaver-2023` | **interpretive** | mostly BodySignal contextual |
| `secure-functioning` | `mikulincer-shaver-2023`, `cutrona-russell-2017`, `prager-2019`, `gray-2015`, `knee-2005`, `lu-2025`, `girme-2017` | plausible | evidence-supported synthesis |
| `toward-greater-security` | `mikulincer-shaver-2023`, `pinquart-2013`, `carlson-2004`, `simpson-2014`, `raby-2015`, `girme-2017`, `tammilehto-2024` | plausible | change synthesis |
| `attachment-event-reflection` | BodySignal-created reflective tool; existing event/context sources | interpretive | reflective structure, not a measure |
| `journal-reflection` | BodySignal-created reflective tool; existing longitudinal sources | interpretive | reflective structure, not treatment |
| `perspectives` | `mikulincer-shaver-2023` (scientific-frame distinction only) | interpretive | non-scientific frames kept separate |
| `pairings` | `mikulincer-shaver-2023`, `brennan-clark-shaver-1998`, `fraley-2015-dimensional`, `fraley-2011-ecrrs`, `schrodt-2014`, `overall-2003`, `pierce-lydon-2001`, `girme-2017`, `bretana-2022`, `barry-lawrence-2013`, `gray-2015`, `prager-2019`, `cutrona-russell-2017` | plausible | dimensional/dyadic interaction synthesis; no pair-specific outcome evidence |

(Exact per-module `sourceIds` and per-subsection `framing` live in
`src/data/attachment/contentModules.ts`; the table above is a map, not a second
source of truth.)

### Evidence-limited productions (gaps stay open)

`digital-communication` and `sex-and-intimacy` are production **as labelled
BodySignal contextual synthesis**, not as established attachment science:

- `digital-communication` requires only `sourceTierRequired: 2`, carries
  `claimStrength: 'interpretive'` / `evidenceClass: 'emerging'`, and
  `gap-digital-communication` (P1) stays open. No registered source measures read
  receipts, online status, or asynchronous ambiguity as attachment variables.
- `sex-and-intimacy` carries `claimStrength: 'plausible'` /
  `evidenceClass: 'emerging'` and `gap-sex-intimacy` (P1) stays open. The copy
  explicitly refuses to rank consensual relationship structures, diagnose libido
  differences, or treat reduced emotional disclosure during sex as avoidant
  attachment.

`body-and-nervous-system`, `context-and-activation`, `substance-state`, and
`attachment-or-context` are likewise production **as labelled BodySignal
synthesis** with their gaps and readiness unchanged: `body-and-nervous-system`
(`plausible`/`emerging`) keeps the physiology, avoidant-decoupling, pain,
autonomic, inflammation, and partner-support gaps open; `substance-state`
(`plausible`/`emerging`) keeps the acute-intoxication, withdrawal, stimulant,
craving, avoidant-pathway, and partner-intoxication gaps open; and
`attachment-or-context` (`interpretive`/`emerging`) keeps
`gap-coercion-violence-context` open. `context-and-activation`
(`plausible`/`plausible`) keeps its substance-interaction gap open.

The practical Tier 3 workbook (`practical-anxious-recovery-workbook`) is listed as
supporting cover for `space-and-independence`, `communication` and
`digital-communication` in the coverage matrix but is **not** cited by the
authored copy at all, because it cannot support a foundational requirement.
`tests/attachment-authored-content.ts` fails if any Tier 3+ source id appears in
authored `sourceIds`.

## Event, snapshot, and result contracts

Attachment Event Reflection persists optional-field, version-1 owner-local
records: relationship target/label, event and interpretation text, body and
strategy signals, partner response, helpfulness/protection/cost, context factors,
attachment/context contribution, next flexible move, state context, and safety
context. Events support resume/update/delete and relationship filtering. Stored
event data never enters scoring, so it cannot change general or
relationship-specific anxiety/avoidance or security-capacity results.

`AttachmentResultSnapshot` remains a distinct, versioned longitudinal record:
created-at/id; general/current-relationship/recent-interaction scope; optional
relationship target; nullable 0–1 anxiety/avoidance and state activation;
optional security capacity/composite summaries; readiness; completeness; state
and context metadata; assessment/scoring versions. Snapshot and event history is
owner-local and malformed storage is handled safely. Journey reports only
recorded values/differences and event counts/context/strategies; it does not
attribute causes, prognosis, healing, risk, or relationship outcomes.

The integration seam is `AttachmentResponse[]` → `scoreAttachmentAssessment()`
→ `AttachmentAssessmentResult` → result storage and pure
`toAttachmentResultSnapshot()` conversion → snapshot storage. Results expose
dimensions first, relationship target/scope and readiness, separate security
capacities, BodySignal-created (not validated) Support/Autonomy/Repair summaries,
and an optional secondary familiar-position overlay. Assessment question text
and scoring formulas remain untouched.

## Targets safe to author first

The low-sensitivity reflective targets (`journal-reflection`,
`attachment-event-reflection`, `perspectives`) are authored. Pairings is also
production. Exactly three final educational modules remain unauthored:
`assessment`, `results-comparison`, and `journey-across-time`; the Journey
snapshot/event UI foundation is functional but does not count as authored copy.

## Targets that should NOT be fully authored yet

- **Partially ready (authored only inside the cautions and prohibitions, with
  readiness NOT promoted):** `body-and-nervous-system`, `context-and-activation`,
  `substance-state`, `attachment-or-context` (all four authored as
  evidence-limited modules), plus `secure-functioning` and
  `toward-greater-security` (both authored as evidence-supported synthesis with
  `gap-receiving-care-dyadic` / `gap-earned-security-change` still open), and
  `pairings` (production plausible interaction-pattern synthesis with
  `gap-pair-specific-outcomes` still open). None of these is fully ready, and
  authoring did not change source readiness.
- **Authored as separated interpretive content:** `perspectives` (readiness was
  already `ready`); every non-scientific frame stays `separateFromScience`.
- **Research-needed (targets, not blockers):** `digital-communication`,
  `sex-and-intimacy`, `separation-and-breakups` — all three are now authored as
  explicitly evidence-limited modules while their gaps stay open, which is why
  the *targets* remain `research-needed` even though production copy exists.
- **Authored but deliberately evidence-limited:** `digital-communication`
  (interpretive) and `sex-and-intimacy` (plausible). Authoring them did not close
  `gap-digital-communication` or `gap-sex-intimacy`.

## Source governance rules for user-facing copy

1. Never make a stronger claim than the strongest mapped source supports.
2. Distinguish **theory** from **direct empirical finding**.
3. **Correlation is not causation.** Do not convert "associated with" into
   "causes".
4. Preserve source disagreement; do not present one source's framing as consensus.
5. Do not cite a practical workbook (Tier 3) as primary evidence for causation,
   psychometrics, neurobiology, or developmental certainty.
6. Do not map infant classifications directly onto adult romantic self-report
   without caveat.
7. **Fearful / high-anxiety-high-avoidance is NOT adult disorganized attachment.**
   They are separate constructs; adult disorganization is less settled (see
   Pollard 2023).
8. Do not infer childhood history from an adult assessment result. Childhood is
   influence, not destiny.
9. Keep the source registry's `verification` field honest — never mark a source
   `verified` without checking it against the work.
10. Respect `authoringReadiness`: no target may reach `production` while a P0
    blocking gap is open (there are none now), and `research-needed` targets must
    not be authored beyond their evidence. `partially-ready` targets may be
    authored only within the claim prohibitions.
11. Never present HRV as an attachment-security biomarker, and never map
    polyvagal states onto attachment styles as science.
12. Never treat intoxicated, craving, or withdrawing behaviour as baseline
    attachment orientation.
