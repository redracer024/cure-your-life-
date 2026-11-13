# Long-form manuscripts — second batch (11 files)

**Date:** 12 November 2026
**Archive:** `1.zip` (378 KB, 11 Markdown files, no directories, no metadata of use)
**Surface:** Pattern Dynamics → Understand
**Kind of change:** content integration only — 11 manuscripts added, manifest rows added, three mechanical parser shapes learned. No editorial copy, handbook, video, tagline, approval stage or publication status changed. Nothing was deployed or pushed.

---

## 1. What the archive contained

`unzip -l` reports exactly eleven `.md` files and nothing else:

| File | Manuscript H1 | Canonical id | Slug | SHA-256 (stored file) | Status |
| --- | --- | --- | --- | --- | --- |
| `The_Chronic_Escapist_Editorial_Final.md` | Chronic Escapist | `the-chronic-escapist` | `the-chronic-escapist` | `9581aa853ea03a643bf2783a89b382b19e2a0e5773f7dbd6dd903a8674f6a40b` | added |
| `The_Chronic_Insomniac_Editorial_Final.md` | Chronic Insomniac | `the-chronic-insomniac` | `the-chronic-insomniac` | `80c5bad3d228e53b4199cf8beca41e684f81de8345d4789fd0a803f585afe146` | added |
| `The_Chronic_Rescuer_of_Strays_Editorial_Final.md` | Chronic Rescuer of Strays | `the-chronic-rescuer-of-strays` | `the-chronic-rescuer-of-strays` | `6adc558c01a8ae1564cea576c0e83ce71ea7c9023d7e2f70c0b1c5884fac468f` | added |
| `The_Chronic_Withholder_Editorial_Final.md` | Chronic Withholder | `the-chronic-withholder` | `the-chronic-withholder` | `7812c10da4182b8261e3da274f03627adf5f98c67b661e763bf91579cf1e0e51` | added |
| `The_Compulsive_Caretaker_Editorial_Final.md` | *(no H1; §1 names it "Compulsive Caretaker")* | `the-compulsive-caretaker` | `the-compulsive-caretaker` | `981ea668e76d0ffb3edd474ff2fa2cba9d0891d2bbf233ed98fb4700e1364f17` | added |
| `The_Overloaded_One_Editorial_Final.md` | The Overloaded One — Master Profile | `overloaded-one` | `overloaded-one` | `9289b6edad848a5a5954d6f3df0044660d6747d5a33a442c9ce2c60585c0d94f` | added |
| `The_Self_Righteous_One_Editorial_Final.md` | Self-Righteous One | `self-righteous-one` | `self-righteous-one` | `9ffa7b69e0361a888f37892b96b7af91f9e76a909081fc9aa90d982175f72851` | added |
| `The_Self_Saboteur_Editorial_Final.md` | Self-Saboteur | `self-saboteur` | `self-saboteur` | `af890b29580e94fecb98416c3dc949aa5ce95477e5e8bcde12c095f32141460f` | added |
| `The_Serial_Fixer_Editorial_Final.md` | The Serial Fixer — Final Editorial Master Profile | `serial-fixer` | `serial-fixer` | `89cf2dd8e12adfbd960549d774bb2915560c3f7b14f539f8cf9c657ce08f975d` | added |
| `The_Serial_Monogamist_Editorial_Final.md` | Serial Monogamist | `serial-monogamist` | `serial-monogamist` | `2c3d3be7352e22000127bf59eba6381a595b75399708a3846451604b19002b11` | added |
| `The_White_Knight_Editorial_Final.md` | White Knight | `the-white-knight` | `the-white-knight` | `08cfd16ac8ac260d5812c545c090d19327450f1a2a4a872f75497fcbe625c6d0` | added |

- **New additions:** 11. **Replacements:** 0. **Unresolved:** 0.
- **Duplicates inside the archive:** none (no two files share a title or a hash).
- **Overlap with the existing sixteen:** none. All eleven were patterns that had no manuscript.
- Every stored file is **byte-identical** to the archive: `cmp -s` reports IDENTICAL for all eleven.
- No canonical id was invented and no catalog name changed. Titles that drop the leading "The" (eight of them) match by exact equality after normalisation, never by substring.

### Chronic Rescuer vs Chronic Rescuer of Strays

The pair is the one place a substring match would have been destructive:

- `The_Chronic_Rescuer_Editorial_Final.md` keeps `chronic-rescuer`;
- `The_Chronic_Rescuer_of_Strays_Editorial_Final.md` now belongs to `the-chronic-rescuer-of-strays` — a catalog record that previously had no manuscript.

Neither claims the other's file or fingerprint (`tests/pattern-longform-integration.ts` 1.6/1.6b/1.6c), and the two pages open with their own taglines ("I can save you. What was the question?" vs "We went out for one bag of kibble.") and their own first paragraphs.

## 2. Parser shapes the batch needed

No writing was adapted; three mechanical formats were absent from the first sixteen:

1. **Roadmap steps as a numbered subheading** (`### 4. …`) alongside `### Step 4: …` and `**Step 4:** …`. All three now start a step and keep their heading text.
2. **Journal prompts written as numbered labelled lines** (`1. **Your own goal:** …`). The line still renders as a labelled row, but is remembered as a list item, so it is offered for writing instead of being read as an instruction note. This is what the source prints; nothing is promoted or demoted beyond that.
3. **A trailing editorial section after §15** ("Flags and Corrections Needed", three files) and **§15 titled without "Not App Copy"** (four files). Once a manuscript declares its editorial boundary, everything after it stays editorial: kept with the source, never rendered. A section before the boundary that matches no topic still surfaces as an `extra:` topic rather than being absorbed.

Section placement, block order, tone grouping and relationship grouping are unchanged for the original sixteen.

## 3. Preservation

`tests/pattern-longform-integration.ts` was extended, not loosened:

- inventory (27 files = 27 manifest rows, one row per file, fingerprints match);
- exact-title mapping and the rescuer pair;
- reader-facing completeness: every paragraph, bullet, numbered item and heading compared block by block against the source, in order, per section — the mutation-tested order check is retained;
- section placement (1+2 share the definition topic; no reader section after §15);
- editorial boundary (heading vocabulary, no editorial block in reader copy, no editorial block lost);
- topic mapping has no unplaced section and no `extra:` topic;
- journal prompt identity: source list items counted independently of the parser, prompts unique, ids stable and pattern-scoped.

Result: **1264 passed, 0 failed**.

The journal item check is now counted from the source (list items inside §14) rather than from the parser's own output, so a labelled prompt the parser mis-files fails instead of agreeing with itself.

## 4. Checks run

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | clean |
| `npm run build` (prebuild gates included) | exit 0 |
| `npx tsx tests/pattern-longform-integration.ts` | 1264 passed, 0 failed |
| `npx playwright test -c playwright.longform.config.ts` | 41 passed — includes all 27 manuscripts opened through Browse all → card, plus tones, contexts, topic jump, longest topic, journal save, 390×844, 375×667, desktop column, reading focus, deep links, unknown link, reflow, continuity |
| Browser console during the new-pattern capture | no errors |

## 5. Visual record

Native viewport sizes, captured from the production build: [`docs/content-qa/longform-shots-batch2/`](./longform-shots-batch2/)

| File | Subject | Size |
| --- | --- | --- |
| `01-serial-monogamist-desktop.png` | Hero, The Serial Monogamist | 1440 × 900 |
| `02-serial-monogamist-roadmap-desktop.png` | Practical roadmap | 1440 × 900 |
| `03-serial-monogamist-phone.png` | Roadmap on a phone | 390 × 844 |
| `04-chronic-withholder-short-phone.png` | Tone profiles, short phone | 375 × 667 |
| `05-compulsive-caretaker-tablet.png` | Relationships, tablet | 834 × 1112 |
| `06-white-knight-lookalikes-desktop.png` | Lookalikes with verified adjacent links | 1440 × 900 |
| `07-chronic-rescuer-desktop.png` | Generic rescuer manuscript | 1440 × 900 |
| `08-chronic-rescuer-of-strays-desktop.png` | Strays manuscript (distinct page) | 1440 × 900 |
| `09-self-saboteur-journal-desktop.png` | Journal prompts | 1440 × 900 |

Measured while capturing: 13 topics on every new page, zero horizontal overflow at all four widths, no console errors.

## 6. Total

**27 manuscripts integrated** (16 original + 11 new), each with its own pattern-scoped journal prompts, tone and relationship content where supplied, roadmap, lookalikes and editorial boundary. The pattern catalog still has records with no manuscript (for example `the-angry-one`); those pages keep their honest compact/absence state.

## 7. Preview

Local production preview (builder's browser only — not a public URL): `http://127.0.0.1:3096/`

New pages:

- `http://127.0.0.1:3096/?pattern=serial-monogamist&ptab=understand#/patternDynamics`
- `http://127.0.0.1:3096/?pattern=the-white-knight&ptab=understand#/patternDynamics`
- `http://127.0.0.1:3096/?pattern=the-chronic-rescuer-of-strays&ptab=understand#/patternDynamics`
- `http://127.0.0.1:3096/?pattern=the-compulsive-caretaker&ptab=understand&topic=roadmap#/patternDynamics`

## 8. Unresolved

None for this batch. Limitations inherited from the environment are listed in the [reading pass report](./longform-reading-pass-2026-11-12.md#8-limitations): only Chromium is installed, so Firefox/WebKit/Mobile Safari were not exercised.
