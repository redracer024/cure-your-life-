/**
 * RAW HANDBOOK INVENTORY — editorial intake registry (100+ Pattern Library migration, Phase 1).
 *
 * This module is EDITORIAL PLANNING DATA ONLY. It lives under content-import/
 * and is imported ONLY by scripts/tests that generate the reconciliation
 * report. Nothing in production runtime (src/) imports it, so the raw
 * inventory never enters the production Pattern Dynamics catalog, browse,
 * unified search, user-profile inference, AI context, the saved-pattern
 * system, assessment, Timeline, or Message Lab (§4, §31).
 *
 * provenance: transcribed from the original handbook source inventory
 * (task spec §7–§20), row order preserved. The raw source name is preserved
 * verbatim in `rawName`; normalization (§21) never erases provenance.
 *
 * Editorial principle (§6): a raw handbook name is NOT automatically a
 * canonical psychological construct. `editorialDisposition` is assigned ONLY
 * by the deterministic rules in §28 via `deriveRawDisposition()`; all other
 * rows default to 'pending-review'. Dispositional decisions in rows themselves
 * are transcribed from pre-decided BodySignal safety directions (§25) only.
 *
 * Field vocabulary:
 *   - sourceOrdinal: the raw source's own numbering (1–120)
 *   - sourceFamily: raw source family label
 *   - sourceAnimal: raw source animal, verbatim when the source lists one
 *   - sourceStatus / sourceKind / editorialFlags follow task §5 / §24 vocab
 *   - notes marked 'source-derived:' preserve raw framing clearly labeled;
 *     'editor:' notes are bookkeeping only — never psychology (§26). No
 *     coreBelief/coreWound/developmentalRoot fields exist anywhere here.
 *
 * NO user-facing copy is authored in this file (§29). None of this reaches a
 * PatternDefinition, no publication state exists here, and no clinical
 * mapping is created.
 */

export type RawSourceStatus = 'written' | 'written-thin' | 'written-redo' | 'written-rewrite' | 'unwritten' | 'unknown';
export type RawSourceKind =
  | 'behavioral-pattern'
  | 'relationship-dynamic'
  | 'response-concept'
  | 'meta-pattern'
  | 'hidden-pattern'
  | 'attachment-label'
  | 'core-strategy';
export type EditorialDisposition =
  | 'canonical'
  | 'alias'
  | 'subpattern'
  | 'behavior-or-cue'
  | 'relationship-dynamic'
  | 'rename-required'
  | 'merge-candidate'
  | 'defer'
  | 'exclude'
  | 'pending-review';

export interface RawPatternInventoryEntry {
  sourceOrdinal: number;
  rawName: string;
  sourceFamily: string;
  sourceAnimal?: string;
  sourceStatus: RawSourceStatus;
  sourceKind: RawSourceKind;
  /** Deterministic result of normalizeRawPatternName(rawName) per §21. */
  normalizedKey: string;
  /** sourceOrdinal of the representative (first) occurrence of this cluster. */
  clusterOrdinal: number;
  /** Existing canonical Pattern Dynamics id, ONLY on exact match (§23). */
  possibleCanonicalId?: string;
  editorialDisposition: EditorialDisposition;
  editorialFlags: string[];
  notes?: string;
}

// ---------------------------------------------------------------------------
// §21 — deterministic normalization
// ---------------------------------------------------------------------------

/**
 * Strip one leading "The ", lowercase, drop punctuation, collapse whitespace,
 * hyphenate. Pure function of the input string (same input always yields the
 * same key), so duplicate detection is deterministic.
 */
export function normalizeRawPatternName(rawName: string): string {
  return rawName
    .trim()
    .replace(/^the\s+/i, '')
    .toLowerCase()
    .replace(/[’'"`!.,/()&\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s/g, '-');
}

// ---------------------------------------------------------------------------
// §23 — conservative exact canonical matching (repository truth only)
// ---------------------------------------------------------------------------

import { PATTERN_DYNAMICS_CATALOG } from '../../src/lib/patterns/catalog';

interface ExactMatch {
  possibleCanonicalId: string;
  matchedVia: 'canonical-id' | 'canonical-title' | 'canonical-alias' | 'legacyPatternId';
}

/**
 * §23 conservative matching — repository truth only, DELIBERATELY NARROW:
 * a raw row maps to an existing canonical id ONLY when the raw NAME itself is
 * the canonical record's exact id / title / shortTitle / legacyPatternId.
 *
 * Aliases alone do NOT establish identity: an alias is a navigation hint on
 * the canonical record, NOT a verified statement that an independent raw
 * handbook concept is the same thing. Aliased equivalences ('The Self-Silencer'
 * vs the self-silencer alias of people-pleaser; 'The Approval Seeker' vs the
 * approval-seeker alias) stay pending-review for human reconciliation.
 *
 * legacyPatternId earns a match when present, because the repository itself
 * already documents that continuity.
 * NO semantic/AI similarity — deliberately conservative, so "close" names
 * stay pending-review.
 */
export function findExistingCanonicalMatch(rawName: string): ExactMatch | null {
  const key = normalizeRawPatternName(rawName);
  // Pass 1 — exact id/title/shortTitle/legacyPatternId equality. Deliberately
  // runs before the alias pass: when a raw name IS a canonical record's own
  // name (Genre 2 precedent: approval-seeker promoted from an alias), the
  // dedicated canonical wins over an earlier-cataloged alias on another
  // record.
  for (const p of PATTERN_DYNAMICS_CATALOG.patterns) {
    if (normalizeRawPatternName(p.id) === key) return { possibleCanonicalId: p.id, matchedVia: 'canonical-id' };
    if (normalizeRawPatternName(p.title) === key) return { possibleCanonicalId: p.id, matchedVia: 'canonical-title' };
    if (normalizeRawPatternName(p.shortTitle) === key) return { possibleCanonicalId: p.id, matchedVia: 'canonical-title' };
    if (typeof p.legacyPatternId === 'string' && normalizeRawPatternName(p.legacyPatternId) === key) {
      return { possibleCanonicalId: p.id, matchedVia: 'legacyPatternId' };
    }
  }
  // Pass 2 — allowlisted alias equality only (never a one-way alias hint),
  // resolved in the catalog's own order: the raw name's alias strength comes
  // from the canonical record that carries it (Genre 2: the approval-seeker
  // canonical carries the raw row's own name as its title).
  for (const p of PATTERN_DYNAMICS_CATALOG.patterns) {
    for (const alias of p.aliases) {
      const aliasKey = normalizeRawPatternName(alias);
      if (aliasKey === key && ALIAS_MATCH_ALLOWLIST.has(aliasKey)) {
        const dedicated = PATTERN_DYNAMICS_CATALOG.patterns.find((c) => c.id === aliasKey);
        if (dedicated) return { possibleCanonicalId: dedicated.id, matchedVia: 'canonical-alias' };
        return { possibleCanonicalId: p.id, matchedVia: 'canonical-alias' };
      }
    }
  }
  return null;
}

/**
 * Alias matches are permitted ONLY for this explicit allowlist, reviewed per
 * alias by repository truth. 'approval-seeker' is asserted as a same-concept
 * alias in the canonical record's own alias list (seed/catalog.ts). Since the
 * authorized Genre 2 closeout promoted approval-seeker to its own canonical
 * (distinct approval center), an allowlisted alias resolves to the dedicated
 * canonical where one exists, and otherwise to the record carrying the alias
 * (pre-promotion truth). Self-silencer remains explicitly excluded because
 * the raw row is a distinct handbook concept pending review.
 */
const ALIAS_MATCH_ALLOWLIST = new Set(['approval-seeker']);

// ---------------------------------------------------------------------------
// §24 — sensitive-name flags (flag only; nothing is renamed silently)
// ---------------------------------------------------------------------------

export const SENSITIVE_NAME_FLAGS: { key: string; flags: string[] }[] = [
  { key: 'narcissist', flags: ['rename-required', 'diagnostic-sounding', 'identity-essentializing'] },
  { key: 'gaslighter', flags: ['rename-required', 'diagnostic-sounding', 'identity-essentializing'] },
  { key: 'hypochondriac', flags: ['rename-required', 'medical-term', 'stigmatizing-language'] },
  { key: 'trauma-bonder', flags: ['rename-required', 'trauma-term', 'relationship-dynamic-not-person'] },
  { key: 'love-addict', flags: ['rename-required', 'substance-or-compulsion-term'] },
  { key: 'avoidant-addict', flags: ['rename-required', 'substance-or-compulsion-term'] },
  { key: 'emotional-manipulator', flags: ['pending-review', 'behavior-not-identity', 'stigmatizing-language'] },
  { key: 'energy-vampire', flags: ['behavior-not-identity', 'stigmatizing-language'] },
  { key: 'soul-eater', flags: ['behavior-not-identity', 'stigmatizing-language'] },
  { key: 'predator', flags: ['behavior-not-identity', 'stigmatizing-language'] },
];

// ---------------------------------------------------------------------------
// The 120 raw source rows (§7–§20)
// ---------------------------------------------------------------------------

interface RawRowSpec {
  sourceOrdinal: number;
  rawName: string;
  sourceFamily: string;
  sourceAnimal?: string;
  sourceStatus: RawSourceStatus;
  sourceKind: RawSourceKind;
  editorialFlags?: string[];
  notes?: string;
}

const RAW_SOURCE_ROWS: RawRowSpec[] = [
  // §7 Core strategies (1–5): already reflection dimensions/lenses → exclude (§28)
  { sourceOrdinal: 1, rawName: 'Fight', sourceFamily: 'Core Strategies', sourceStatus: 'written', sourceKind: 'core-strategy', notes: 'existing survival-strategy lens; no duplicate behavioral pattern page' },
  { sourceOrdinal: 2, rawName: 'Flight', sourceFamily: 'Core Strategies', sourceStatus: 'written', sourceKind: 'core-strategy', notes: 'existing survival-strategy lens' },
  { sourceOrdinal: 3, rawName: 'Freeze', sourceFamily: 'Core Strategies', sourceStatus: 'written', sourceKind: 'core-strategy', notes: 'existing survival-strategy lens' },
  { sourceOrdinal: 4, rawName: 'Fawn', sourceFamily: 'Core Strategies', sourceStatus: 'written', sourceKind: 'core-strategy', notes: 'existing survival-strategy lens' },
  { sourceOrdinal: 5, rawName: 'Flock', sourceFamily: 'Core Strategies', sourceStatus: 'written', sourceKind: 'core-strategy', notes: 'existing survival-strategy lens' },

  // §8 Attachment labels (6–9): dedicated Attachment Dynamics system → exclude (§28)
  { sourceOrdinal: 6, rawName: 'Anxious', sourceFamily: 'Attachment Labels', sourceStatus: 'written', sourceKind: 'attachment-label', notes: 'dedicated Attachment Dynamics system; high anxiety + high avoidance is NOT conflated with adult disorganized attachment' },
  { sourceOrdinal: 7, rawName: 'Avoidant', sourceFamily: 'Attachment Labels', sourceStatus: 'written', sourceKind: 'attachment-label', notes: 'dedicated Attachment Dynamics system' },
  { sourceOrdinal: 8, rawName: 'Disorganized', sourceFamily: 'Attachment Labels', sourceStatus: 'written', sourceKind: 'attachment-label', notes: 'dedicated Attachment Dynamics system' },
  { sourceOrdinal: 9, rawName: 'Secure', sourceFamily: 'Attachment Labels', sourceStatus: 'written', sourceKind: 'attachment-label', notes: 'dedicated Attachment Dynamics system' },

  // §9 Family 1 — FIGHT (10–26)
  { sourceOrdinal: 10, rawName: 'The Angry One', sourceFamily: 'Fight', sourceAnimal: 'Gunther the goose', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 11, rawName: 'The Controller', sourceFamily: 'Fight', sourceAnimal: 'Petey the parakeet', sourceStatus: 'written', sourceKind: 'behavioral-pattern', notes: 'same-name entry exists in the legacy classic dictionary (controller); alias/merge decision NOT made here' },
  { sourceOrdinal: 12, rawName: 'The Narcissist', sourceFamily: 'Fight', sourceAnimal: 'Apollo the peacock / Naga the snake', sourceStatus: 'written-rewrite', sourceKind: 'behavioral-pattern', notes: '§25 pre-decided direction: do NOT adopt as a canonical diagnostic identity; possible future framing Grandiose / Admiration-Seeking Pattern is NOT finalized in code' },
  { sourceOrdinal: 13, rawName: 'The Persecutor', sourceFamily: 'Fight', sourceAnimal: 'Talon the hawk', sourceStatus: 'written', sourceKind: 'behavioral-pattern', notes: 'overlaps Karpman-triangle row 105 (source-derived framing); not decided automatically' },
  { sourceOrdinal: 14, rawName: 'The Self-Righteous One', sourceFamily: 'Fight', sourceAnimal: 'Rooster', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 15, rawName: 'The Gaslighter', sourceFamily: 'Fight', sourceAnimal: 'Pip the magpie', sourceStatus: 'written', sourceKind: 'behavioral-pattern', notes: '§25: behavior-pattern / relationship-behavior review; lying or disagreement is NOT automatically gaslighting' },
  { sourceOrdinal: 16, rawName: 'The Guilt-Tripper', sourceFamily: 'Fight', sourceAnimal: 'Guinevere the cat', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 17, rawName: 'The Defensive One', sourceFamily: 'Fight', sourceAnimal: 'Sheldon the turtle', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 18, rawName: 'The "I\'m Not Angry" One', sourceFamily: 'Fight', sourceAnimal: 'Gunther the goose (return)', sourceStatus: 'written', sourceKind: 'behavioral-pattern', notes: 'source marks the same animal as row 10 (goose return); possible alias, left for editorial review' },
  { sourceOrdinal: 19, rawName: 'The Passive-Aggressive One', sourceFamily: 'Fight', sourceAnimal: 'Marigold the cat', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 20, rawName: 'The Chronic Interrupter', sourceFamily: 'Fight', sourceAnimal: 'Chatter the squirrel', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 21, rawName: 'The Over-Explainer', sourceFamily: 'Fight', sourceAnimal: 'Professor the owl', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 22, rawName: 'The Negative Nelly', sourceFamily: 'Fight', sourceAnimal: 'Cassandra the vulture', sourceStatus: 'written', sourceKind: 'behavioral-pattern', notes: 'colloquial dismissive nickname; rename review TBD' },
  { sourceOrdinal: 23, rawName: 'The Cynic', sourceFamily: 'Fight', sourceAnimal: 'Vulture', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 24, rawName: 'The Resentful One', sourceFamily: 'Fight', sourceAnimal: 'Badger', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 25, rawName: 'The Envious One', sourceFamily: 'Fight', sourceAnimal: 'Crow', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 26, rawName: 'The Jealous One', sourceFamily: 'Fight', sourceAnimal: 'Cat', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },

  // §10 Family 2 — FLIGHT (27–45)
  { sourceOrdinal: 27, rawName: 'The Avoider', sourceFamily: 'Flight', sourceAnimal: 'Scout the feral cat', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 28, rawName: 'The Commitment-Phobe', sourceFamily: 'Flight', sourceAnimal: 'Ghost the feral cat', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern', notes: 'colloquial pop-psych label; rename review TBD' },
  { sourceOrdinal: 29, rawName: 'The Chronic Dater', sourceFamily: 'Flight', sourceAnimal: 'Buzz the bee', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 30, rawName: 'The Serial Monogamist', sourceFamily: 'Flight', sourceAnimal: 'Cygnus the swan', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 31, rawName: 'The Screen Addict', sourceFamily: 'Flight', sourceAnimal: 'Chatter the squirrel', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern', notes: 'compulsion-term framing; rename review TBD' },
  { sourceOrdinal: 32, rawName: 'The Chronic Binger', sourceFamily: 'Flight', sourceAnimal: 'Bandit the raccoon', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern', notes: 'compulsion-term framing; rename review TBD' },
  { sourceOrdinal: 33, rawName: 'The Avoidant Addict', sourceFamily: 'Flight', sourceAnimal: 'Snail', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern', notes: 'compulsion-term framing; "addict" rows are a rename-review cluster, not decided here' },
  { sourceOrdinal: 34, rawName: 'The Workaholic', sourceFamily: 'Flight', sourceAnimal: 'Bucky the beaver', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern', notes: 'compulsion-term framing' },
  { sourceOrdinal: 35, rawName: 'The Chronic Procrastinator', sourceFamily: 'Flight', sourceAnimal: 'Sid the sloth', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 36, rawName: 'The Chronic Escapist', sourceFamily: 'Flight', sourceAnimal: 'Jellyfish', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 37, rawName: 'The Love Addict', sourceFamily: 'Flight', sourceAnimal: 'Ember the moth', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 38, rawName: 'The Trauma-Bonder', sourceFamily: 'Flight', sourceAnimal: 'Ember the moth', sourceStatus: 'written-redo', sourceKind: 'response-concept' },
  { sourceOrdinal: 39, rawName: 'The Chaotic One', sourceFamily: 'Flight', sourceAnimal: 'Bandit the raccoon', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 40, rawName: 'The Night Owl / Revenge Procrastinator', sourceFamily: 'Flight', sourceAnimal: 'Owl', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern', notes: 'slash compound raw name; may be two related behaviors — separation review TBD' },
  { sourceOrdinal: 41, rawName: 'The Hoarder', sourceFamily: 'Flight', sourceAnimal: 'Packrat', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern', notes: 'hoarding disorder is a clinical term; do not borrow casually' },
  { sourceOrdinal: 42, rawName: 'The Oversharer', sourceFamily: 'Flight', sourceAnimal: 'Magpie', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 43, rawName: 'The Undersharer', sourceFamily: 'Flight', sourceAnimal: 'Clam', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 44, rawName: 'The Emotional Flooder', sourceFamily: 'Flight', sourceAnimal: 'Riptide the otter', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 45, rawName: 'The Doom-Spiraler', sourceFamily: 'Flight', sourceAnimal: 'Thistle the rabbit', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },

  // §11 Family 3 — FREEZE (46–57)
  { sourceOrdinal: 46, rawName: 'The Withdrawn One', sourceFamily: 'Freeze', sourceAnimal: 'Bartholomew the tortoise', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 47, rawName: 'The Stonewaller', sourceFamily: 'Freeze', sourceAnimal: 'Boulder the tortoise', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 48, rawName: 'The Self-Silencer', sourceFamily: 'Freeze', sourceAnimal: 'Opal the rabbit', sourceStatus: 'written', sourceKind: 'behavioral-pattern', editorialFlags: [], notes: 'a same-name entry exists in the legacy classic dictionary (silenced-one); the canonical people-pleaser record also carries a self-silencer ALIAS, but this raw row stays pending-review — an alias collision is not an exact rawName match and no alias decision is made here' },
  { sourceOrdinal: 49, rawName: 'The Invisible One', sourceFamily: 'Freeze', sourceAnimal: 'Claude the chameleon', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 50, rawName: 'The Chronic Withholder', sourceFamily: 'Freeze', sourceAnimal: 'Stonewall the cat', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern', notes: 'redone variant of row 47 (stonewaller); merge-candidate review pending' },
  { sourceOrdinal: 51, rawName: 'The Intellectualizer', sourceFamily: 'Freeze', sourceAnimal: 'Ophelia the octopus', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 52, rawName: 'The Shame Bearer', sourceFamily: 'Freeze', sourceAnimal: 'Nigel the ferret', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 53, rawName: 'The Deflector', sourceFamily: 'Freeze', sourceAnimal: 'Houdini the raccoon', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 54, rawName: 'The Hypochondriac', sourceFamily: 'Freeze', sourceAnimal: 'Sentinel the meerkat', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern', notes: '§25: possible future direction Health-Anxiety Pattern; NOT finalized in code' },
  { sourceOrdinal: 55, rawName: 'The Flop Response', sourceFamily: 'Freeze', sourceAnimal: 'Possum', sourceStatus: 'unwritten', sourceKind: 'response-concept' },
  { sourceOrdinal: 56, rawName: 'The Fawn Response', sourceFamily: 'Freeze', sourceAnimal: 'Deer', sourceStatus: 'unwritten', sourceKind: 'response-concept' },
  { sourceOrdinal: 57, rawName: 'The Chronic Insomniac', sourceFamily: 'Freeze', sourceAnimal: 'Owl', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern', notes: 'symptom-adjacent name; symptom/behavior separation review TBD' },

  // §12 Family 4 — FAWN (58–73)
  { sourceOrdinal: 58, rawName: 'The People-Pleaser', sourceFamily: 'Fawn', sourceAnimal: 'Waffles the border collie', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 59, rawName: 'The Boundary-Less One', sourceFamily: 'Fawn', sourceAnimal: 'Barnaby the golden retriever', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 60, rawName: 'The Martyr', sourceFamily: 'Fawn', sourceAnimal: 'Henrietta the hen', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 61, rawName: 'The Compulsive Caretaker', sourceFamily: 'Fawn', sourceAnimal: 'Henrietta the hen', sourceStatus: 'written', sourceKind: 'behavioral-pattern', notes: 'same source animal as row 60; sub-pattern/alias review TBD' },
  { sourceOrdinal: 62, rawName: 'The Enabler', sourceFamily: 'Fawn', sourceAnimal: 'Barnaby the golden retriever', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 63, rawName: 'The White Knight', sourceFamily: 'Fawn', sourceAnimal: 'Duchess the greyhound', sourceStatus: 'written', sourceKind: 'behavioral-pattern', notes: 'overlaps classic legacy entry rescuer (white-knight variant); NOT decided automatically' },
  { sourceOrdinal: 64, rawName: 'The Over-Responsible One', sourceFamily: 'Fawn', sourceAnimal: 'Bernard the tortoise', sourceStatus: 'written', sourceKind: 'behavioral-pattern', notes: 'a same-name entry exists in the legacy classic dictionary (over-responsible-one); same family center as martyr — relatedPatternIds review TBD' },
  { sourceOrdinal: 65, rawName: 'The Overloaded One', sourceFamily: 'Fawn', sourceAnimal: 'Clementine the donkey', sourceStatus: 'written', sourceKind: 'behavioral-pattern', notes: 'a same-name entry exists in the legacy classic dictionary (overloaded-one); NOT decided automatically' },
  { sourceOrdinal: 66, rawName: 'The Self-Abandoner', sourceFamily: 'Fawn', sourceAnimal: 'Hector the hermit crab', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 67, rawName: 'The Approval Seeker', sourceFamily: 'Fawn', sourceAnimal: 'Biscuit the golden retriever', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 68, rawName: 'The Chronic Apologizer', sourceFamily: 'Fawn', sourceAnimal: 'Pip the mouse', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 69, rawName: 'The Conflict-Avoidant', sourceFamily: 'Fawn', sourceAnimal: 'Peace the dove', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 70, rawName: 'The Pollyanna', sourceFamily: 'Fawn', sourceAnimal: 'Joy the hummingbird', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 71, rawName: 'The Spiritual Bypasser', sourceFamily: 'Fawn', sourceAnimal: 'Serenity the butterfly', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 72, rawName: 'The Chronic Rescuer of Strays', sourceFamily: 'Fawn', sourceAnimal: 'All animals', sourceStatus: 'written', sourceKind: 'behavioral-pattern', notes: 'source framing: rescuing animals (not people); distinguish from row 111' },
  { sourceOrdinal: 73, rawName: 'The Fawn Response', sourceFamily: 'Fawn', sourceAnimal: 'Deer', sourceStatus: 'unwritten', sourceKind: 'response-concept' },

  // §13 Family 5 — ANXIOUS ATTACHMENT (74–79)
  { sourceOrdinal: 74, rawName: 'The Anxious Clinger', sourceFamily: 'Anxious Attachment', sourceAnimal: 'Pip the cockatiel', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 75, rawName: 'The Unheld One', sourceFamily: 'Anxious Attachment', sourceAnimal: 'Earl the rooster', sourceStatus: 'written', sourceKind: 'behavioral-pattern', notes: 'a same-name entry exists in the legacy classic dictionary (unheld-one); NOT decided automatically' },
  { sourceOrdinal: 76, rawName: 'The Chronic Comparer', sourceFamily: 'Anxious Attachment', sourceAnimal: 'Percy the peacock', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 77, rawName: 'The Jealous One', sourceFamily: 'Anxious Attachment', sourceAnimal: 'Cat', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 78, rawName: 'The Envious One', sourceFamily: 'Anxious Attachment', sourceAnimal: 'Crow', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 79, rawName: 'The Resentful One', sourceFamily: 'Anxious Attachment', sourceAnimal: 'Badger', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },

  // §14 Family 6 — DISORGANIZED ATTACHMENT (80–85)
  { sourceOrdinal: 80, rawName: 'The Fearful-Avoidant', sourceFamily: 'Disorganized Attachment', sourceAnimal: 'Quill the hedgehog', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 81, rawName: 'The Disorganized One', sourceFamily: 'Disorganized Attachment', sourceAnimal: 'Mayhem the raccoon', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 82, rawName: 'The Avoidant/Anxious Pendulum', sourceFamily: 'Disorganized Attachment', sourceAnimal: 'Boomerang the cat', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 83, rawName: 'The Chaotic One', sourceFamily: 'Disorganized Attachment', sourceAnimal: 'Bandit the raccoon', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 84, rawName: 'The Emotional Flooder', sourceFamily: 'Disorganized Attachment', sourceAnimal: 'Riptide the otter', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 85, rawName: 'The Trauma-Bonder', sourceFamily: 'Disorganized Attachment', sourceAnimal: 'Ember the moth', sourceStatus: 'written-redo', sourceKind: 'response-concept' },

  // §15 Family 7 — SELF-REGULATION (86–93)
  { sourceOrdinal: 86, rawName: 'The Restrictor', sourceFamily: 'Self-Regulation', sourceAnimal: 'Sparrow the hummingbird', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern', notes: 'eating/compulsion-adjacent; sensitivity review TBD' },
  { sourceOrdinal: 87, rawName: 'The Over-Exerciser', sourceFamily: 'Self-Regulation', sourceAnimal: 'Dash the rabbit', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern', notes: 'compulsion-term framing; sensitivity review TBD' },
  { sourceOrdinal: 88, rawName: 'The Chronic Binger', sourceFamily: 'Self-Regulation', sourceAnimal: 'Bear', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern', notes: 'compulsion-term framing; same cluster as row 32 (different status/animal rows)' },
  { sourceOrdinal: 89, rawName: 'The Shame Bearer', sourceFamily: 'Self-Regulation', sourceAnimal: 'Nigel the ferret', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 90, rawName: 'The Perfectionist', sourceFamily: 'Self-Regulation', sourceAnimal: 'Reginald the betta fish', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 91, rawName: 'The Chronic Procrastinator', sourceFamily: 'Self-Regulation', sourceAnimal: 'Sloth', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 92, rawName: 'The Saboteur', sourceFamily: 'Self-Regulation', sourceAnimal: 'Moth', sourceStatus: 'written-redo', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 93, rawName: 'The Self-Saboteur', sourceFamily: 'Self-Regulation', sourceAnimal: 'Lemming', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern', notes: 'redone variant of row 92; merge-candidate review pending' },

  // §16 Family 8 — IDENTITY (94–100)
  { sourceOrdinal: 94, rawName: 'The Self-Abandoner', sourceFamily: 'Identity', sourceAnimal: 'Hector the hermit crab', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 95, rawName: 'The Invisible One', sourceFamily: 'Identity', sourceAnimal: 'Claude the chameleon', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 96, rawName: 'The Approval Seeker', sourceFamily: 'Identity', sourceAnimal: 'Biscuit the golden retriever', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 97, rawName: 'The Chronic Comparer', sourceFamily: 'Identity', sourceAnimal: 'Percy the peacock', sourceStatus: 'written-thin', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 98, rawName: 'The Handbook Collector', sourceFamily: 'Identity', sourceAnimal: 'The hamster', sourceStatus: 'written', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 99, rawName: 'The Naive One', sourceFamily: 'Identity', sourceAnimal: 'Fawn', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },
  { sourceOrdinal: 100, rawName: 'The Fantasy-Prone One', sourceFamily: 'Identity', sourceAnimal: 'Unicorn', sourceStatus: 'unwritten', sourceKind: 'behavioral-pattern' },

  // §17 Family 9 — META (101–103)
  { sourceOrdinal: 101, rawName: 'The Handbook Collector', sourceFamily: 'Meta', sourceAnimal: 'The hamster', sourceStatus: 'written', sourceKind: 'meta-pattern' },
  { sourceOrdinal: 102, rawName: 'The Handbook Writer', sourceFamily: 'Meta', sourceAnimal: 'The cat on the keyboard', sourceStatus: 'written', sourceKind: 'meta-pattern' },
  { sourceOrdinal: 103, rawName: 'The Intellectualizer', sourceFamily: 'Meta', sourceAnimal: 'Ophelia the octopus', sourceStatus: 'written-thin', sourceKind: 'meta-pattern' },

  // §18 Family 10 — RELATIONSHIP DYNAMICS (104–107)
  { sourceOrdinal: 104, rawName: 'The Enabler/Martyr Combo', sourceFamily: 'Relationship Dynamics', sourceAnimal: 'Henrietta the hen', sourceStatus: 'written', sourceKind: 'relationship-dynamic' },
  { sourceOrdinal: 105, rawName: 'The Persecutor/Victim/Rescuer Triangle', sourceFamily: 'Relationship Dynamics', sourceAnimal: 'Multiple', sourceStatus: 'unwritten', sourceKind: 'relationship-dynamic' },
  { sourceOrdinal: 106, rawName: 'The Demand-Withdraw Pattern', sourceFamily: 'Relationship Dynamics', sourceAnimal: 'Multiple', sourceStatus: 'unwritten', sourceKind: 'relationship-dynamic' },
  { sourceOrdinal: 107, rawName: 'The Pursuer-Distancer Pattern', sourceFamily: 'Relationship Dynamics', sourceAnimal: 'Multiple', sourceStatus: 'unwritten', sourceKind: 'relationship-dynamic' },

  // §19 Family 11 — TRAUMA RESPONSES (108–110)
  { sourceOrdinal: 108, rawName: 'The Fawn Response', sourceFamily: 'Trauma Responses', sourceAnimal: 'Deer', sourceStatus: 'unwritten', sourceKind: 'response-concept' },
  { sourceOrdinal: 109, rawName: 'The Flop Response', sourceFamily: 'Trauma Responses', sourceAnimal: 'Possum', sourceStatus: 'unwritten', sourceKind: 'response-concept' },
  { sourceOrdinal: 110, rawName: 'The Trauma-Bonder', sourceFamily: 'Trauma Responses', sourceAnimal: 'Ember the moth', sourceStatus: 'written-redo', sourceKind: 'response-concept', notes: 'SOURCE-derived framing: bond dynamics between people — never an individual personality diagnosis' },

  // §20 Family 12 — HIDDEN / UNNAMED PATTERNS (111–120)
  { sourceOrdinal: 111, rawName: 'The Chronic Rescuer', sourceFamily: 'Hidden/Unnamed Patterns', sourceStatus: 'unwritten', sourceKind: 'hidden-pattern', notes: 'source framing: rescuing people (not animals); distinguish from row 72' },
  { sourceOrdinal: 112, rawName: 'The Serial Fixer', sourceFamily: 'Hidden/Unnamed Patterns', sourceStatus: 'unwritten', sourceKind: 'hidden-pattern' },
  { sourceOrdinal: 113, rawName: 'The Emotional Manipulator', sourceFamily: 'Hidden/Unnamed Patterns', sourceStatus: 'unwritten', sourceKind: 'hidden-pattern' },
  { sourceOrdinal: 114, rawName: 'The Energy Vampire', sourceFamily: 'Hidden/Unnamed Patterns', sourceStatus: 'unwritten', sourceKind: 'hidden-pattern' },
  { sourceOrdinal: 115, rawName: 'The Soul Eater', sourceFamily: 'Hidden/Unnamed Patterns', sourceStatus: 'unwritten', sourceKind: 'hidden-pattern' },
  { sourceOrdinal: 116, rawName: 'The User', sourceFamily: 'Hidden/Unnamed Patterns', sourceStatus: 'unwritten', sourceKind: 'hidden-pattern' },
  { sourceOrdinal: 117, rawName: 'The Predator', sourceFamily: 'Hidden/Unnamed Patterns', sourceStatus: 'unwritten', sourceKind: 'hidden-pattern' },
  { sourceOrdinal: 118, rawName: 'The Hollow One', sourceFamily: 'Hidden/Unnamed Patterns', sourceStatus: 'unwritten', sourceKind: 'hidden-pattern' },
  { sourceOrdinal: 119, rawName: 'The Mask', sourceFamily: 'Hidden/Unnamed Patterns', sourceStatus: 'unwritten', sourceKind: 'hidden-pattern' },
  { sourceOrdinal: 120, rawName: 'The Performer', sourceFamily: 'Hidden/Unnamed Patterns', sourceStatus: 'unwritten', sourceKind: 'hidden-pattern' },
];

// ---------------------------------------------------------------------------
// §28 — deterministic disposition assignment + clustering
// ---------------------------------------------------------------------------

const RESPONSE_CONCEPT_KEYS = new Set(
  RAW_SOURCE_ROWS.filter((row) => row.sourceKind === 'response-concept').map((row) => normalizeRawPatternName(row.rawName)),
);

const RELATIONSHIP_DYNAMIC_KEYS = new Set(
  RAW_SOURCE_ROWS.filter((row) => row.sourceKind === 'relationship-dynamic').map((row) => normalizeRawPatternName(row.rawName)),
);

const CORE_STRATEGY_ORDINALS = new Set((function* () { for (let i = 1; i <= 5; i++) yield i; })());
const ATTACHMENT_LABEL_ORDINALS = new Set((function* () { for (let i = 6; i <= 9; i++) yield i; })());

/**
 * §28 rule order:
 *   1. core strategies (1–5)         → exclude (already reflection dimensions/lenses)
 *   2. attachment labels (6–9)       → exclude (dedicated Attachment Dynamics system)
 *   3. relationship-dynamic rows     → relationship-dynamic
 *   4. response-concept rows         → behavior-or-cue
 *   5. rename-required flagged names → rename-required
 *   6. existing exact canonical match in a cluster → canonical (+ possibleCanonicalId)
 *   7. multi-family exact duplicate  → merge-candidate
 *   8. everything else               → pending-review
 * Nothing subjective is added on top.
 */
export function deriveRawDisposition(
  row: RawRowSpec,
  clusterSize: number,
  match: ExactMatch | null,
  flags: string[],
): EditorialDisposition {
  if (CORE_STRATEGY_ORDINALS.has(row.sourceOrdinal)) return 'exclude';
  if (ATTACHMENT_LABEL_ORDINALS.has(row.sourceOrdinal)) return 'exclude';
  const key = normalizeRawPatternName(row.rawName);
  if (RELATIONSHIP_DYNAMIC_KEYS.has(key)) return 'relationship-dynamic';
  if (RESPONSE_CONCEPT_KEYS.has(key)) return 'behavior-or-cue';
  if (flags.includes('rename-required')) return 'rename-required';
  if (match) return 'canonical';
  if (clusterSize > 1) return 'merge-candidate';
  return 'pending-review';
}

/** Non-mutating: extends the transcribed rows into the full registry shape. */
export function buildRawPatternInventory(): RawPatternInventoryEntry[] {
  // Group rows by normalized key (exact-duplicate clusters, §21).
  const keyRows = new Map<string, RawRowSpec[]>();
  for (const row of RAW_SOURCE_ROWS) {
    const key = normalizeRawPatternName(row.rawName);
    const list = keyRows.get(key) ?? [];
    list.push(row);
    keyRows.set(key, list);
  }

  const entries: RawPatternInventoryEntry[] = [];
  for (const row of RAW_SOURCE_ROWS) {
    const key = normalizeRawPatternName(row.rawName);
    const cluster = keyRows.get(key) ?? [row];
    const match = findExistingCanonicalMatch(row.rawName);
    const flags = [...SENSITIVE_NAME_FLAGS.find((f) => f.key === key)?.flags ?? [], ...(row.editorialFlags ?? [])];
    entries.push({
      sourceOrdinal: row.sourceOrdinal,
      rawName: row.rawName,
      sourceFamily: row.sourceFamily,
      sourceAnimal: row.sourceAnimal,
      sourceStatus: row.sourceStatus,
      sourceKind: row.sourceKind,
      normalizedKey: key,
      clusterOrdinal: cluster[0].sourceOrdinal,
      possibleCanonicalId: match?.possibleCanonicalId,
      editorialDisposition: deriveRawDisposition(row, cluster.length, match, flags),
      editorialFlags: flags,
      notes: row.notes,
    });
  }
  return entries;
}

export interface RawPatternCluster {
  /** representative normalizedKey */
  clusterKey: string;
  /** representative raw name (first occurrence, verbatim) */
  rawName: string;
  editorialDisposition: EditorialDisposition;
  possibleCanonicalId?: string;
  /** every source occurrence; preserves multi-family provenance (§22) */
  sourceOccurrences: { sourceOrdinal: number; sourceFamily: string; sourceStatus: RawSourceStatus; sourceAnimal?: string }[];
  editorialFlags: string[];
  sourceKinds: RawSourceKind[];
  notes?: string;
}

export function buildRawPatternClusters(entries: RawPatternInventoryEntry[]): RawPatternCluster[] {
  const byKey = new Map<string, RawPatternInventoryEntry[]>();
  for (const entry of entries) {
    const list = byKey.get(entry.normalizedKey) ?? [];
    list.push(entry);
    byKey.set(entry.normalizedKey, list);
  }
  return Array.from(byKey.entries()).map(([clusterKey, rows]) => {
    const first = rows[0];
    const canonicalRow = rows.find((r) => r.editorialDisposition === 'canonical') ?? first;
    return {
      clusterKey,
      rawName: canonicalRow.rawName,
      editorialDisposition: canonicalRow.editorialDisposition,
      possibleCanonicalId: canonicalRow.possibleCanonicalId,
      sourceOccurrences: rows.map((row) => ({
        sourceOrdinal: row.sourceOrdinal,
        sourceFamily: row.sourceFamily,
        sourceStatus: row.sourceStatus,
        sourceAnimal: row.sourceAnimal,
      })),
      editorialFlags: Array.from(new Set(rows.flatMap((r) => r.editorialFlags))),
      sourceKinds: Array.from(new Set(rows.map((r) => r.sourceKind))),
      notes: first.notes,
    };
  });
}
