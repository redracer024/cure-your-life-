// Stable, deterministic guide section ids (Guide Experience Foundation §5–§6).
//
// Section ids are PRESENTATION METADATA derived from manuscript headings.
// They are never written back into the definitive manuscripts: source-fidelity
// tests keep comparing the prose itself, and the renderer/import layer is the
// only place ids exist.
//
// The derivation below is the exact rule the handbook importer has always
// used; it lives here so the importer, the section-link registry, the audit
// script, and the runtime all agree byte-for-byte.

/**
 * Slugifies a heading into a section id: lowercased, every run of non
 * `[a-z0-9]` collapsed to a single `-`, leading/trailing `-` trimmed.
 * Special punctuation (colons, apostrophes, em dashes, smart quotes) is
 * removed rather than escaped, so "Chapter 1: Predict the Ending" and
 * "Chapter 1 — Predict the Ending" both become `chapter-1-predict-the-ending`.
 */
export function slugifyHeading(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Derives a section id from a heading. `fallbackIndex` is the 1-based position
 * the section would occupy, used only when the heading contains no usable
 * characters (e.g. a heading of only punctuation), so the id stays stable for
 * a given manuscript.
 */
export function deriveSectionId(heading: string, fallbackIndex: number): string {
  return slugifyHeading(heading) || `section-${fallbackIndex}`;
}

/**
 * Deterministically disambiguates repeated ids (a recurring "The Principle"
 * beat across chapters) by appending `-2`, `-3`, … to later occurrences, in
 * document order. Headings and prose are never touched — only the derived id.
 */
export function disambiguateSectionIds(ids: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return ids.map((id) => {
    const count = seen.get(id) ?? 0;
    seen.set(id, count + 1);
    return count > 0 ? `${id}-${count + 1}` : id;
  });
}
