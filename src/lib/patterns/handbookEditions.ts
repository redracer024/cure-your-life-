// Which manuscript a guide id resolves to when more than one edition exists.
//
// A guide id is stable editorial identity; editions are not. Two files can
// carry `id: brutal-martyr-ledger` — an earlier draft and the second edition
// the editorial ledger records as approved — and "whichever source is listed
// first in draftSources" is not a resolution rule. It is an accident waiting to
// serve the wrong book.
//
// So resolution is declared here, once, and the runtime registry enforces it:
//
//   - `primary` is the source the editorial ledger names for this guide
//     (content-import/pattern-handbooks/editorial-status.json `sourceFile`).
//     It is the edition the app serves, in Book view and Continuous view, from
//     a pattern page and from the Handbook Library.
//   - `earlier` editions stay in the repository as editorial history. They are
//     labelled, so no surface can call the primary "the manuscript" while
//     another edition exists, and they are NOT served: an edition selector is
//     a publishing decision this module does not make on its own.
//
// Adding an edition is an editorial act: name it, state whether it is the
// primary, and keep the ledger's `sourceFile` in agreement. A guide with no
// entry here has exactly one registered source.

export interface HandbookEdition {
  /** File in content-import/pattern-handbooks/ (basename, no paths). */
  sourceFile: string;
  /** Reader-facing name for this edition, e.g. "Second edition". */
  label: string;
  /** True for the edition the app serves. */
  primary: boolean;
  /** One sentence a reader can act on, or null when the label says enough. */
  note: string | null;
}

export interface HandbookEditionResolution {
  guideId: string;
  editions: readonly HandbookEdition[];
}

const RESOLUTIONS: readonly HandbookEditionResolution[] = [
  {
    guideId: 'brutal-martyr-ledger',
    editions: [
      {
        sourceFile: 'the-complete-morons-handbook-to-behavioral-martyrdom.md',
        label: 'Second edition',
        primary: true,
        note: 'The source the editorial ledger records as approved.',
      },
      {
        sourceFile: 'look-what-i-did-for-you.md',
        label: 'First edition',
        primary: false,
        note: 'Superseded by the approved second edition. Kept as editorial history and not served by the app.',
      },
    ],
  },
];

const BY_GUIDE = new Map(RESOLUTIONS.map((resolution) => [resolution.guideId, resolution]));

/** The declared editions for a guide id, primary first; empty when there is one source. */
export function handbookEditionsFor(guideId: string): readonly HandbookEdition[] {
  const resolution = BY_GUIDE.get(guideId);
  if (!resolution) return [];
  return [...resolution.editions].sort((a, b) => Number(b.primary) - Number(a.primary));
}

/** The edition the app serves for this guide id, or null when resolution is single-source. */
export function primaryHandbookEdition(guideId: string): HandbookEdition | null {
  return handbookEditionsFor(guideId).find((edition) => edition.primary) ?? null;
}

/**
 * True when this source is a declared NON-primary edition — it exists in the
 * repository, but the registry must not serve it under the shared guide id.
 */
export function isSupersededEdition(guideId: string, sourceFile: string): boolean {
  return handbookEditionsFor(guideId).some((edition) => !edition.primary && edition.sourceFile === sourceFile);
}

/** The edition label for a guide id ("Second edition"), or null. */
export function handbookEditionLabelFor(guideId: string): string | null {
  return primaryHandbookEdition(guideId)?.label ?? null;
}

/** Every declared multi-edition resolution, for audits and tests. */
export function listHandbookEditionResolutions(): readonly HandbookEditionResolution[] {
  return RESOLUTIONS;
}
