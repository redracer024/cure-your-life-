// Page-level typed connections (Connected Exploration Parts XXVIII–XXIX, L).
//
// Two rules drive everything here:
//
//   1. NEVER FABRICATE. A chip is rendered only when the authored content on
//      the record itself names a target that resolves against a REAL registry
//      id. There is no inference, no fuzzy matching, no "this pattern probably
//      lives in your gut". An empty list is a correct, common answer.
//   2. NEVER A CAUSAL CLAIM. Chips read "Body & symptom pages" / "Explore
//      alongside this" — a pointer to a page, never aetiology.
//
// Known gap (recorded in docs/BodySignal-connection-graph-audit.md): the
// ailment corpus carries NO typed pattern reference (its `hero.primaryPattern`
// is prose), so symptom pages have no authored pattern chips today. That is a
// content gap for editorial review, not something this module may invent.

import AILMENT_CORE from '../../data/ailments-core.json';
import type { PageConnectionChip } from '../../components/common/ConnectionChipRow';

const AILMENT_BY_NAME = new Map<string, { id: string; name: string }>(
  (AILMENT_CORE as { id: string; name: string }[]).map((record) => [record.name.trim().toLowerCase(), record]),
);

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Resolve an authored symptom label to a real symptom page — EXACT whole-name
 * match only (case/whitespace-insensitive). Anything else is left unresolved
 * rather than guessed.
 */
export function resolveSymptomByName(label: string): { id: string; name: string } | null {
  return AILMENT_BY_NAME.get(normalize(label)) ?? null;
}

/**
 * Body & symptom page chips for a pattern page, derived from the pattern's own
 * authored `commonLinkedSymptoms` / `stressAndBody` entries that resolve
 * EXACTLY to a real symptom page.
 */
export function getPatternBodyLinkChips(pattern: {
  commonLinkedSymptoms?: string[];
  stressAndBody?: string[];
}): PageConnectionChip[] {
  const authored = [...(pattern.stressAndBody ?? []), ...(pattern.commonLinkedSymptoms ?? [])];
  const chips: PageConnectionChip[] = [];
  const seen = new Set<string>();
  for (const entry of authored) {
    if (typeof entry !== 'string') continue;
    const resolved = resolveSymptomByName(entry);
    if (!resolved || seen.has(resolved.id)) continue;
    seen.add(resolved.id);
    chips.push({
      id: resolved.id,
      label: resolved.name,
      kind: 'symptom',
      note: 'A body/symptom page, not a claim about what caused anything.',
    });
  }
  return chips;
}

/**
 * Pattern chips for a symptom page.
 *
 * Returns [] unless the record carries an explicit typed crosswalk
 * (`structuredContent.relatedPatternIds`, the same naming the relationship
 * dynamic and safety construct records use for their own outbound links). The
 * ailment corpus does not carry it, so this is empty today — deliberately,
 * because the brief forbids automatic symptom↔pattern causal mapping
 * (Part XXVIII) and forbids authoring missing psychology (Part L).
 */
export function getSymptomConnectionChips(enriched: {
  structuredContent?: { relatedPatternIds?: unknown };
}): PageConnectionChip[] {
  const linked = enriched?.structuredContent?.relatedPatternIds;
  if (!Array.isArray(linked)) return [];
  return linked
    .filter((entry): entry is { id: string; title: string } => Boolean(entry) && typeof entry === 'object')
    .map((entry) => ({ id: entry.id, label: entry.title, kind: 'pattern' as const }));
}
