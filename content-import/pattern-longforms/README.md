# Long-form pattern manuscripts

Sixteen supplied editorial manuscripts, stored **byte-for-byte** as they arrived
(`1.zip`, 11 November 2026). These are the authoritative long-form version of
each pattern's reader-facing content. Nothing here is rewritten, summarised, or
reflowed: the app parses these files at build time and renders them.

They are **not** handbooks. The Satire and Recovery handbooks in
`content-import/pattern-handbooks/` are a separate, already-imported layer and
are untouched by this directory. These manuscripts feed the *Understand* column
of the shared pattern page.

## The mapping

| File | Manuscript title | Canonical id |
| --- | --- | --- |
| `Approval_Seeker_Editorial_Final.md` | Approval Seeker — Master Profile | `approval-seeker` |
| `The_Boundary_Less_One_Editorial_Final.md` | The Boundary-Less One — Master Profile | `the-boundary-less-one` |
| `The_Chaotic_One_Editorial_Final.md` | The Chaotic One — Editorial Master Profile | `chaotic-one` |
| `The_Chronic_Binger_Editorial_Final.md` | The Chronic Binger — Final Editorial Manuscript | `chronic-binger` |
| `The_Chronic_Dater_Editorial_Final.md` | The Chronic Dater (no H1 in the supplied file) | `chronic-dater` |
| `The_Chronic_Rescuer_Editorial_Final.md` | The Chronic Rescuer — Master Profile | `chronic-rescuer` |
| `The_Commitment_Phobe_Editorial_Final.md` | The Commitment-Phobe — Master Profile | `commitment-phobe` |
| `The_Cynic_Editorial_Final.md` | The Cynic — Master Profile | `cynic` |
| `The_Emotional_Manipulator_Editorial_Final.md` | The Emotional Manipulator — Master Profile | `emotional-manipulator` |
| `The_Energy_Vampire_Editorial_Final.md` | The Energy Vampire — Master Profile | `energy-vampire` |
| `The_Guilt_Tripper_Editorial_Final.md` | The Guilt-Tripper — Final Editorial Manuscript | `guilt-tripper` |
| `The_Hypervigilant_One_Editorial_Final.md` | The Hypervigilant One — Master Profile | `hypervigilant-one` |
| `The_Hypochondriac_Editorial_Final.md` | The Hypochondriac — Master Profile | `hypochondriac` |
| `The_Im_Not_Angry_One_Editorial_Final.md` | The I’m-Not-Angry One — Master Profile | `im-not-angry-one` |
| `The_Negative_Nelly_Editorial_Final.md` | The Negative Nelly — Master Profile | `negative-nelly` |
| `The_Over_Responsible_One_Editorial_Final.md` | The Over-Responsible One — Master Profile | `over-responsible-one` |

The machine-readable version (with a sha256 per file) is
[`manifest.ts`](./manifest.ts). It is the only place a file is associated with a
pattern id, and `tests/pattern-longform-integration.ts` fails if the catalog
disagrees with it.

### How each match was made

The supplied title — not the filename — decides the match, by **exact equality
after normalisation** (case, smart quotes, hyphenation, a leading “The”). No
substring matching, no fuzzy scoring. Four rows needed that normalisation:
`approval-seeker`, `energy-vampire`, `hypochondriac` and `negative-nelly` are
canonical titles without the leading “The”; `im-not-angry-one` hyphenates what
its canonical title quotes. Two records in the catalog are *near* matches and
are deliberately not used:

- **The Chronic Rescuer of Strays** — a separate record. The manuscript maps to
  the generic `chronic-rescuer`, which is an exact title match; substring
  matching would have been ambiguous.
- **The Angry One** — a separate record. The manuscript maps to
  `im-not-angry-one`.

Nothing was left unmatched, and no two files claim one pattern.

### Existing long-form content

None of these sixteen patterns had a long-form Understand column: their pages
rendered the compact classic fields (or an honest “still being developed”
state). The previously contributed editorial packages in
`content-import/pattern-library/editorial-packages/` are provenance for the
*satire/recovery handbooks* of four of these patterns, not long-form body copy,
so nothing was overwritten. Where a page previously rendered compact fields,
that copy still exists in git — this directory is the intended long-form
replacement, not an edit of the old text.

## Where each section goes

Every manuscript carries fifteen printed H2 sections. The page draws thirteen
topics, which is **not** a count of source sections: section 1 (Short
Definition) and section 2 (Recognition) are the two halves of the single
“Definition and recognition” topic. Nothing else is merged.

| Printed section | Topic id on the page |
| --- | --- |
| 1. Short Definition | `definition` |
| 2. Recognition — … | `definition` (same topic as 1) |
| 3. When This Lens Fits | `fit` |
| 4. Overview | `overview` |
| 5. Tone Profiles | `tones` |
| 6. The Pattern Loop | `loop` |
| 7. How It Can Develop | `development` |
| 8. What Can Set It Off Now | `triggers` |
| 9. Common Forms | `forms` |
| 10. Relationships | `relationships` |
| 11. Lookalikes and Adjacent Patterns | `lookalikes` |
| 12. Body and Inner Experience | `body` |
| 13. Recovery Roadmap | `roadmap` |
| 14. Journal Prompts | `journal` |
| 15. Research and Editorial Notes — Not App Copy | none — `editorial`, never rendered |

A section that matched no rule would be surfaced as its own `extra:` topic
rather than folded into a neighbour, and `tests/pattern-longform-integration.ts`
fails if one appears. The same test pins the table above: each printed number
must map to the topic listed, in printed order, with section 15 the only
editorial section.

### Order is part of the contract

The integration test re-reads each source section by section and compares its
**ordered** block list with the ordered list in the rendered model, so a dropped
paragraph, a swapped dialogue exchange, or a paragraph moved into another
section fails even though every word is still present somewhere. It also pins
section placement: the source's `##` order is the model's section order, and a
manuscript that opens with a block above `## 1` (fourteen of the sixteen carry a
short editorial label there; The Chronic Dater has none) keeps that block at the
front of the first reader section.

## Directory contents

Eighteen files: sixteen manuscripts (`*_Editorial_Final.md`), this `README.md`,
and [`manifest.ts`](./manifest.ts) — the machine-readable mapping and sha256
fingerprints.

## Reader-facing boundary

Every manuscript marks its own boundary in section 15:
`## 15. Research and Editorial Notes — Not App Copy`. `The Chronic Dater` states
it explicitly as well: *“Sections 1–14 are reader-facing; this section is
editorial documentation.”*

The parser honours that line:

- sections 1–14 become the reader-facing content model;
- section 15 (and any section whose own heading declares it not-app-copy) is
  parsed into a separate `editorial` list, kept **with its source**, and never
  rendered in a reader section;
- the preservation test proves no editorial block reaches the reader model, and
  that no editorial block was dropped from the stored source either.

## Editing rules

1. The Markdown is the authority. Change the manuscript, then let the app pick
   it up — never paste fragments into components.
2. Re-run `npm run verify:pattern-longform` after any change. It compares the
   rendered model against the source block by block; there is no threshold to
   adjust.
3. If a manuscript changes, update its `sha256` in `manifest.ts` deliberately.
   The test reports a fingerprint mismatch rather than ignoring it.
