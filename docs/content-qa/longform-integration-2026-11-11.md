# Long-form manuscript integration — 11 November 2026

Sixteen supplied editorial manuscripts are now the reader-facing long-form content
of their patterns, rendered inside the existing shared pattern page. The
manuscripts are stored verbatim, parsed by a dedicated adapter, and checked
block-by-block against the rendered model.

Baseline: `0d28eb9 checkpoint: verified structure and reader pass before long-form import`
(local only — nothing pushed, published or deployed).

## 1. The mapping

Every row resolved by **exact normalized title equality** against the canonical
catalog (case, smart quotes, hyphenation and a leading “The” aside). No substring
match, no fuzzy score, no filename guessing.

| # | File (`content-import/pattern-longforms/`) | Manuscript title | Canonical id (slug) | Words |
| --- | --- | --- | --- | --- |
| 1 | `Approval_Seeker_Editorial_Final.md` | Approval Seeker — Master Profile | `approval-seeker` (`approval-seeker`) | 13,039 |
| 2 | `The_Boundary_Less_One_Editorial_Final.md` | The Boundary-Less One — Master Profile | `the-boundary-less-one` (`the-boundary-less-one`) | 12,498 |
| 3 | `The_Chaotic_One_Editorial_Final.md` | The Chaotic One — Editorial Master Profile | `chaotic-one` (`chaotic-one`) | 15,495 |
| 4 | `The_Chronic_Binger_Editorial_Final.md` | The Chronic Binger — Final Editorial Manuscript | `chronic-binger` (`chronic-binger`) | 14,767 |
| 5 | `The_Chronic_Dater_Editorial_Final.md` | The Chronic Dater *(no H1 in the supplied file)* | `chronic-dater` (`chronic-dater`) | 14,820 |
| 6 | `The_Chronic_Rescuer_Editorial_Final.md` | The Chronic Rescuer — Master Profile | `chronic-rescuer` (`chronic-rescuer`) | 14,832 |
| 7 | `The_Commitment_Phobe_Editorial_Final.md` | The Commitment-Phobe — Master Profile | `commitment-phobe` (`commitment-phobe`) | 11,988 |
| 8 | `The_Cynic_Editorial_Final.md` | The Cynic — Master Profile | `cynic` (`cynic`) | 15,189 |
| 9 | `The_Emotional_Manipulator_Editorial_Final.md` | The Emotional Manipulator — Master Profile | `emotional-manipulator` (`emotional-manipulator`) | 14,287 |
| 10 | `The_Energy_Vampire_Editorial_Final.md` | The Energy Vampire — Master Profile | `energy-vampire` (`energy-vampire`) | 14,278 |
| 11 | `The_Guilt_Tripper_Editorial_Final.md` | The Guilt-Tripper — Final Editorial Manuscript | `guilt-tripper` (`guilt-tripper`) | 15,087 |
| 12 | `The_Hypervigilant_One_Editorial_Final.md` | The Hypervigilant One — Master Profile | `hypervigilant-one` (`hypervigilant-one`) | 14,147 |
| 13 | `The_Hypochondriac_Editorial_Final.md` | The Hypochondriac — Master Profile | `hypochondriac` (`hypochondriac`) | 11,057 |
| 14 | `The_Im_Not_Angry_One_Editorial_Final.md` | The I’m-Not-Angry One — Master Profile | `im-not-angry-one` (`im-not-angry-one`) | 12,775 |
| 15 | `The_Negative_Nelly_Editorial_Final.md` | The Negative Nelly — Master Profile | `negative-nelly` (`negative-nelly`) | 13,016 |
| 16 | `The_Over_Responsible_One_Editorial_Final.md` | The Over-Responsible One — Master Profile | `over-responsible-one` (`over-responsible-one`) | 13,973 |

**Totals:** 16 files, 16 canonical patterns, ~221,000 reader-facing words, 0
unmatched files, 0 duplicate claims, 0 ambiguous matches.

### Ambiguity that had to be resolved deliberately

- **The Chronic Rescuer vs The Chronic Rescuer of Strays.** Two catalog records.
  The manuscript is the generic profile and maps to `chronic-rescuer` by exact
  title. Substring matching would have been ambiguous; it is not used.
- **The Angry One vs The “I’m Not Angry” One.** Two catalog records. The
  manuscript maps to `im-not-angry-one`; the two titles are equal only after
  punctuation normalisation.
- **Four canonical titles drop a leading “The”** (`approval-seeker`,
  `energy-vampire`, `hypochondriac`, `negative-nelly`). Normalisation is
  documented per row in `manifest.ts`; no canonical title or id was changed.
- **The Chronic Dater has no H1** in the supplied file. Its id was verified from
  the canonical title plus its own section 15 provenance note (“The Chronic
  Dater_Corrected.md”); the manifest records that explicitly.

### Existing long-form content

None of the sixteen had a long-form Understand column — they rendered compact
classic fields or an honest “still being developed” state. The editorial packages
in `content-import/pattern-library/editorial-packages/` are provenance for four
of these patterns’ *satire/recovery handbooks*, not body copy, so nothing was
overwritten. Prior page copy remains in git (`0d28eb9`).

## 2. Where the manuscripts live

```
content-import/pattern-longforms/        18 files in total
  README.md            provenance, mapping, boundary, editing rules
  manifest.ts          file → manuscript title → canonical id → slug → sha256
  *_Editorial_Final.md 16 manuscripts, byte-identical to the supplied ZIP
```

Sixteen manuscripts plus `README.md` plus `manifest.ts` is eighteen files (an
earlier note in this report's review said “seventeen”, which was a miscount). The
integration test counts only the `*.md` manuscripts and excludes `README.md`, so
its “16 files on disk” refers to the sixteen and not to the directory listing.

Stored files were copied once and verified byte-for-byte by sha256 (recorded in
the manifest; the check re-computes the digest). Handbooks, publication status,
canonical ids, taglines and chapter-video mappings were not touched.

Loading: `src/lib/patterns/longformSources.ts` uses Vite’s lazy `?raw` glob, so
each manuscript is its own chunk (~90 KB) fetched the first time that pattern is
opened. The entry bundle carries no manuscript prose. `src/hooks/usePatternLongform.ts`
fetches and parses it; the page shows an honest loading state, and a load failure
says so rather than silently reverting to old copy.

## 3. How it renders

`src/lib/patterns/longform.ts` (pure parser/model) → `LongformUnderstand.tsx`
(renderer) → `SharedPatternPage.tsx` (Understand tab). The page shell, split-title
hero, taglines, Satire/Recovery/Media tabs, journal dialog, reading positions and
review labels are the existing ones.

Manuscript headings map onto the page’s topic vocabulary:

| Manuscript section | Topic |
| --- | --- |
| 1 Short Definition + 2 Recognition | Definition and recognition |
| 3 When This Lens Fits | When the lens fits |
| 4 Overview | Overview |
| 5 Tone Profiles | Tone profiles (Serious / Witty / Brutal switcher) |
| 6 The Pattern Loop | The pattern loop (interruption points kept as subheadings) |
| 7 How It Can Develop | Developmental pathways |
| 8 What Can Set It Off Now | Present-day triggers *(separate topic from development)* |
| 9 Common Forms | Common forms |
| 10 Relationships | Relationships (Partnership / Friendships / Family / Work switcher + cross-context notes below) |
| 11 Lookalikes and Adjacent Patterns | Lookalikes and adjacent patterns |
| 12 Body and Inner Experience | Body and inner experience |
| 13 Recovery Roadmap | Practical roadmap (step cards) |
| 14 Journal Prompts | Journal prompts (existing editor) |
| 15 Research and Editorial Notes — Not App Copy | parsed as `editorial`, never rendered |

Unmapped sections would become an extra topic with their own heading rather than
being dropped; none of the sixteen needed one, and the test now fails if an
`extra:` topic ever appears.

**Fourteen reader sections, thirteen topics.** The page vocabulary is the
topic list, not a count of manuscript sections: sections 1 and 2 are the two
halves of “Definition and recognition”, and section 15 is editorial-only. That
mapping is pinned per printed number (test 3.8–3.12) and documented in the
source README, so “thirteen topics” cannot come to mean a section was merged
away. Layout: ~68ch measure, 15px/1.9
body prose, no line clamp, no max-height, no hidden overflow, topic chips with
`scroll-mt-28` so a jump clears the sticky tab bar, and a jump moves keyboard/AT
focus to the section. Each topic is a labelled `<section>`; the manuscript’s own
H3/H4 headings keep their outline levels.

Journal prompts go through the unchanged prompt-save contract
(`JournalPromptDialog` with `patternId={pattern.id}`), so answers land under
`source: { type: 'pattern', id: <canonical id> }`. Lookalike references are linked
**only** when a catalog title or alias matches verbatim (`longformLinks.ts`);
everything else stays as text.

## 4. Editorial boundary

All sixteen mark their own boundary in `## 15. Research and Editorial Notes —
Not App Copy`; The Chronic Dater also states “Sections 1–14 are reader-facing;
this section is editorial documentation.” The parser puts section 15 in a separate
`editorial` list, keeps it with the source, and never renders it. Two manuscripts
(The Guilt-Tripper, The Commitment-Phobe) *name* that boundary inside readable
copy — those sentences are reader-facing and stay.

## 5. Content-preservation results

`npm run verify:pattern-longform` — **741 assertions, 0 failed**, including:

- **0.1–0.5 inventory:** 16 files on disk, 16 manifest rows, exact name match,
  one pattern per file, every sha256 still equal to the imported digest.
- **1.1–1.9 mapping:** every id resolves, title/slug match the catalog, no
  publication state changed, H1 (where present) supports the match, and the two
  near-duplicate records remain unclaimed.
- **2.1–2.4 preservation:** the source is re-read by an *independent* tokenizer
  (no parser code) and compared as a multiset against the rendered model —
  headings separately, then every paragraph, bullet, numbered prompt and
  labelled field. Nothing missing, nothing invented, per file.
- **2.5–2.7 order and placement:** a second independent read keeps each
  section's blocks in document order (subheadings inline, in position) and
  requires the model to match **list-for-list**, plus section order and the
  pre-section block's place at the front of section 1. A multiset passes a
  shuffled manuscript; this does not. Verified by mutation: reversing each
  section's blocks leaves the multiset checks green and fails 2.6/2.7 (43
  assertions), then the parser was restored and the suite returned to green.
- **3.1–3.7 boundary:** exactly one editorial section per file, named “not app
  copy”, absent from every reader topic, no reader topic outside the vocabulary,
  no editorial block > 55 chars surviving inside reader copy, no canonical topic
  absent.
- **3.8–3.12 mapping:** the fourteen reader sections appear in printed order
  1–14, each printed number maps to its documented topic, sections 1 and 2 both
  sit in `definition`, section 15 is the only editorial section, and no `extra:`
  topic exists.
- **4.1–4.9 structure:** three non-empty tone profiles with no block lost between
  them, four separated relationship contexts with nothing lost, every journal
  prompt carried and unique, roadmap steps complete.
- **5.1–5.4 preserved mappings:** the sixteen stay drafts/unpublished with no
  published guide pointers; the chapter-video map is still 53 clips.
- **6.1–6.11 wiring:** the shared page loads and renders the model, the journal
  editor still receives the pattern id, the renderer has no clamp/max-height/
  hidden overflow, prose is capped at 68ch, jumps use `scroll-mt-28` and move
  focus, and manuscripts load lazily.
- **7.1–7.8 journal prompt identity:** the saved question id (`patternPromptId`)
  and the draft key both derive from the prompt's own text — not its array
  position and not a random id — so ids are unique per pattern, identical on a
  fresh parse of the same source, and never a bare position string. The browser
  suite reloads the page and asserts the rendered `data-prompt-id` list is
  byte-identical afterwards.

## 6. Verification runs

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | clean |
| `npm run build` (prebuild gates + vite + esbuild) | exit 0; gates 77 / 135 / 36 + attachment copy |
| `npm run verify:pattern-longform` | 741 passed, 0 failed |
| `npm run verify:pattern-copy` | ALL PASSED |
| `npm run verify:pattern-integration` | 49 passed, 0 failed |
| `npm run verify:pattern-structure` | 1035 passed, 0 failed |
| `tests/pattern-depth-contract.ts` | ALL PASSED |
| `tests/pattern-content-completeness.ts` | ALL PASSED (30) |
| `tests/library-unified.ts` | all assertions pass |
| `tests/handbook-chapter-videos.ts` | 53 clips verified |
| `playwright.longform.config.ts` (production build, Chrome) | 25 passed (11 Nov: 23; two layout cases added) |

The long-form browser suite opens **all sixteen** patterns through Pattern
Dynamics → Browse all → card and proves, per pattern: the manuscript’s own
opening sentence is on screen, thirteen topics are offered in order, and the
editorial heading/body is absent. It also covers the three tone profiles, the
four relationship contexts, a topic jump (focus + clearance below the sticky
bar), the longest topic (88 blocks, scrolled to its last row, 15px/14px type, no
clamp), a real journal save stored under the pattern’s id, the 390 px phone
layout (no horizontal overflow, wrapping navigation), and the untouched
split-title hero.

Existing suites (dev build, `playwright.ui-audit.config.ts`): **41 of 43 passed**
in the full run. The two failures were dev-server timeouts under load
(`page.goto` 40 s, and a click that hung on scheduled navigation) in
`guide-reading-position-ui` and `journal-prompt-ui`; both **pass when re-run in
isolation**, and neither touches the sixteen patterns or the Understand path.

### Visual record

`docs/content-qa/longform-shots/` holds thirteen production-build screenshots plus
[index.html](./longform-shots/index.html), a gallery: hero, definition, tone
profiles, relationships (Family), roadmap, end of the longest topic, journal
prompts, lookalikes, the measured desktop column, and four phone views
(390 × 844 and a 375 × 667 short phone). Each file is the viewport it was
captured at, so any of them can be opened at native size.

The 12 November layout pass — centered reading column, larger type, phone chrome
that steps aside while reading, a readable topic list, roadmap/lookalike
breathing room, provenance behind the disclosure — is written up separately in
[longform-layout-pass-2026-11-12.md](./longform-layout-pass-2026-11-12.md).

## 7. Editorial observations (no rewrite performed)

- Four manuscripts (Chronic Dater, Chronic Binger, Hypervigilant, Hypochondriac
  and others in part) carry a short reader-facing boundary line at the top of
  section 1 that names section 15. It reads well and is preserved.
- Roadmap shapes differ legitimately: `**Step N: …**`, `### Step N: …`, and
  `**N. Title.**` all appear, and all are recognised. No manuscript was
  normalised to another shape.
- Tone sections sometimes carry a second illustration (“A Serious Contrast…”,
  “Additional serious illustration”, “The Serious Version From the Other Side of
  the Bed”). Each stays inside the tone it belongs to, with its own subheading.
- The Guilt-Tripper includes a subsection addressed to a reader “on the receiving
  end”; the Emotional Manipulator roadmap explicitly addresses the person using
  pressure. Both are preserved as written — they are the manuscripts’ own safety
  framing, not app-added advice.

## 8. Remaining limitations

- Firefox, WebKit and Mobile Safari were not exercised (binaries absent in this
  environment); the phone layout was checked in Chrome at 390 × 844.
- The two-account journal isolation check still needs a configured test account;
  the save spot-check uses the anonymous namespace, which is the same store the
  existing journal suite exercises.
- Nothing is committed beyond the checkpoint, published or deployed. The finished
  integration is local and reviewable.
