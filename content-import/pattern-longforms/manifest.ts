// Long-form pattern manuscripts — the authoritative mapping.
//
// One row per supplied manuscript. Nothing here is inferred at runtime: the
// pattern id is an editorial decision recorded at import time, verified against
// the canonical catalog (tests/pattern-longform-integration.ts fails if a row
// names a pattern the catalog does not have, if two rows claim one pattern, or
// if a file on disk is missing from this list).
//
// `manuscriptTitle` is the supplied H1 heading, or — for a manuscript that
// starts at its first numbered section — the title its own editor named in the
// front matter/notes. Two records in the catalog carry near-identical titles
// (The Chronic Rescuer vs The Chronic Rescuer of Strays); the mapping below
// resolves by EXACT normalized title, never by substring, and the studio reads
// the canonical record's own title from the catalog rather than this file.
//
// `sha256` is the fingerprint of the stored file at import time. A changed
// source is an editorial change: update the row deliberately, never silently.

export interface LongformManifestEntry {
  /** File inside content-import/pattern-longforms/. */
  fileName: string;
  /** Exact H1 heading of the supplied manuscript (provenance). */
  manuscriptTitle: string;
  /** Canonical pattern id resolved by exact normalized title. */
  patternId: string;
  /** Canonical title at import time (the catalog remains the authority). */
  patternTitle: string;
  /** Canonical slug, for the reader's own links. */
  patternSlug: string;
  /** sha256 of the stored manuscript. */
  sha256: string;
  /** Why this id, when the match needed normalization. */
  matchNote?: string;
}

export const LONGFORM_SOURCE_DIRECTORY = 'content-import/pattern-longforms';

export const LONGFORM_MANIFEST: readonly LongformManifestEntry[] = [
  {
    fileName: 'Approval_Seeker_Editorial_Final.md',
    manuscriptTitle: 'Approval Seeker — Master Profile',
    patternId: 'approval-seeker',
    patternTitle: 'The Approval Seeker',
    patternSlug: 'approval-seeker',
    sha256: '4f66ba1ce088541b39e9564af9e029a56a39c43afcc43c9f3f0c5d7c88c7387f',
    matchNote: 'Manuscript omits the leading "The" the canonical title carries; exact after normalization.',
  },
  {
    fileName: 'The_Boundary_Less_One_Editorial_Final.md',
    manuscriptTitle: 'The Boundary-Less One — Master Profile',
    patternId: 'the-boundary-less-one',
    patternTitle: 'The Boundary-Less One',
    patternSlug: 'the-boundary-less-one',
    sha256: '77dab13fb1b652f63e2e55336be702b3a7c2a78e7b78b272d4e27be420dcaeb7',
  },
  {
    fileName: 'The_Chaotic_One_Editorial_Final.md',
    manuscriptTitle: 'The Chaotic One — Editorial Master Profile',
    patternId: 'chaotic-one',
    patternTitle: 'The Chaotic One',
    patternSlug: 'chaotic-one',
    sha256: 'b92210c6278c6c8c3902c8a34861a997b7fbef2a7c6dc541ee7b0ac4b8fbaa7d',
  },
  {
    fileName: 'The_Chronic_Binger_Editorial_Final.md',
    manuscriptTitle: 'The Chronic Binger — Final Editorial Manuscript',
    patternId: 'chronic-binger',
    patternTitle: 'The Chronic Binger',
    patternSlug: 'chronic-binger',
    sha256: '54c076054cecd0a1fe9720d24ce076c520cf1e2a162cc2b80d086bae4483fbb0',
  },
  {
    fileName: 'The_Chronic_Dater_Editorial_Final.md',
    manuscriptTitle: 'The Chronic Dater',
    patternId: 'chronic-dater',
    patternTitle: 'The Chronic Dater',
    patternSlug: 'chronic-dater',
    sha256: '20b988c3db6d973d2a799ec594cf179c000e1ae59101027974dd404dc746642a',
    matchNote: 'Supplied file starts at "## 1. Short Definition" with no H1; the id is verified from the canonical title and the manuscript\'s own section 15 provenance note.',
  },
  {
    fileName: 'The_Chronic_Rescuer_Editorial_Final.md',
    manuscriptTitle: 'The Chronic Rescuer — Master Profile',
    patternId: 'chronic-rescuer',
    patternTitle: 'The Chronic Rescuer',
    patternSlug: 'chronic-rescuer',
    sha256: 'd77dd73b877e9e32605d83d616887c7bd2143875d222705d8780eb1e9e619ada',
    matchNote: 'Distinct from the catalog\'s separate "The Chronic Rescuer of Strays" record; exact title equality picks the generic record, never the substring match.',
  },
  {
    fileName: 'The_Commitment_Phobe_Editorial_Final.md',
    manuscriptTitle: 'The Commitment-Phobe — Master Profile',
    patternId: 'commitment-phobe',
    patternTitle: 'The Commitment-Phobe',
    patternSlug: 'commitment-phobe',
    sha256: 'b42d08733b1d4131a0e005a2fe13219befb726f1ac28a6615f5d719fe793f7ee',
  },
  {
    fileName: 'The_Cynic_Editorial_Final.md',
    manuscriptTitle: 'The Cynic — Master Profile',
    patternId: 'cynic',
    patternTitle: 'The Cynic',
    patternSlug: 'cynic',
    sha256: 'b6f130dab954c24b5f6181540e5e8f6d2a71e19c1fc542644a323b9adf3cd744',
  },
  {
    fileName: 'The_Emotional_Manipulator_Editorial_Final.md',
    manuscriptTitle: 'The Emotional Manipulator — Master Profile',
    patternId: 'emotional-manipulator',
    patternTitle: 'The Emotional Manipulator',
    patternSlug: 'emotional-manipulator',
    sha256: '0c82bc1df2af5086d448d55abdafa59a2b4ad298417d47d73320e08ed2aa8f15',
  },
  {
    fileName: 'The_Energy_Vampire_Editorial_Final.md',
    manuscriptTitle: 'The Energy Vampire — Master Profile',
    patternId: 'energy-vampire',
    patternTitle: 'Energy Vampire',
    patternSlug: 'energy-vampire',
    sha256: '4414ae98ff1d37599c31fddde935cf27e5725f833b64a5c05d854a096fd19fd3',
    matchNote: 'Canonical title drops the leading "The"; exact after normalization. Canonical id deliberately unchanged.',
  },
  {
    fileName: 'The_Guilt_Tripper_Editorial_Final.md',
    manuscriptTitle: 'The Guilt-Tripper — Final Editorial Manuscript',
    patternId: 'guilt-tripper',
    patternTitle: 'The Guilt-Tripper',
    patternSlug: 'guilt-tripper',
    sha256: '5b15521f44d4682c044ff215f0039a66073b617251b18f33dad6cc314c1da08a',
  },
  {
    fileName: 'The_Hypervigilant_One_Editorial_Final.md',
    manuscriptTitle: 'The Hypervigilant One — Master Profile',
    patternId: 'hypervigilant-one',
    patternTitle: 'The Hypervigilant One',
    patternSlug: 'hypervigilant-one',
    sha256: 'b4d50ad0e4f2d4c25f42e2d6e0fe839fced69ae230403dbb9f4b18c619be2b6b',
  },
  {
    fileName: 'The_Hypochondriac_Editorial_Final.md',
    manuscriptTitle: 'The Hypochondriac — Master Profile',
    patternId: 'hypochondriac',
    patternTitle: 'Hypochondriac',
    patternSlug: 'hypochondriac',
    sha256: '1e238239fc32c68de5640a8f80722107b3eac7287436107206cbc4a8fe7af1fe',
    matchNote: 'Canonical title drops the leading "The"; normalized titles are identical.',
  },
  {
    fileName: 'The_Im_Not_Angry_One_Editorial_Final.md',
    manuscriptTitle: 'The I’m-Not-Angry One — Master Profile',
    patternId: 'im-not-angry-one',
    patternTitle: 'The "I\'m Not Angry" One',
    patternSlug: 'im-not-angry-one',
    sha256: '455604a5cad5daadf551b523c1cd1e0a44bd09f2f981fa3ae36793278acac7e3',
    matchNote: 'Canonical title quotes the phrase; manuscript hyphenates it. Equal after punctuation normalization. Not the separate "The Angry One" record.',
  },
  {
    fileName: 'The_Negative_Nelly_Editorial_Final.md',
    manuscriptTitle: 'The Negative Nelly — Master Profile',
    patternId: 'negative-nelly',
    patternTitle: 'Negative Nelly',
    patternSlug: 'negative-nelly',
    sha256: '0f4951bb44f6586b07318ac3c2bbde038085953c2a1fdeb0e9b2cdcaefac9245',
    matchNote: 'Canonical title drops the leading "The"; normalized titles are identical.',
  },
  {
    fileName: 'The_Over_Responsible_One_Editorial_Final.md',
    manuscriptTitle: 'The Over-Responsible One — Master Profile',
    patternId: 'over-responsible-one',
    patternTitle: 'The Over-Responsible One',
    patternSlug: 'over-responsible-one',
    sha256: '183d9b814280bb61cf4aa3d2b54d9dc265d1df81743ac29534d68890dffcfb08',
  },
];

/** Lookup by canonical pattern id (one row per pattern, enforced by tests). */
export function findLongformEntry(patternId: string): LongformManifestEntry | null {
  return LONGFORM_MANIFEST.find((entry) => entry.patternId === patternId) ?? null;
}
