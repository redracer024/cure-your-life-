/**
 * Pattern Library reconciliation — Phase 1 intake tests.
 *
 * Proves the editorial intake registry for the 100+ Pattern Library migration
 * (content-import/pattern-library/raw-pattern-inventory.ts) upholds the task
 * rules, and that the runtime catalog is untouched by this phase.
 *
 * Editorial data only — this suite runs in the repo, never in dist.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import {
  buildRawPatternClusters,
  buildRawPatternInventory,
  findExistingCanonicalMatch,
  normalizeRawPatternName,
  type RawPatternInventoryEntry,
} from '../content-import/pattern-library/raw-pattern-inventory';
import { PATTERN_DYNAMICS_CATALOG, listPublishedPatterns } from '../src/lib/patterns/catalog';
import { EXPANDED_DRAFT_PATTERN_DEFINITIONS, GENRE11_DRAFT_PATTERN_DEFINITIONS } from '../src/lib/patterns/seed/expansion';

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(condition: unknown, message: string, detail?: string) {
  if (condition) {
    passed++;
    console.log('  ok  -', message);
  } else {
    failed++;
    const line = message + (detail ? ` — ${detail}` : '');
    errors.push(line);
    console.error('  FAIL -', line);
  }
}

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

console.log('--- Pattern Library Phase 1: raw intake reconciliation ---\n');

const entries = buildRawPatternInventory();
const clusters = buildRawPatternClusters(entries);

// 1–3: ordinals complete, 120 rows, no strays
{
  assert(entries.length === 120, `raw inventory has exactly 120 rows (got ${entries.length})`);
  const ordinals = new Set(entries.map((e) => e.sourceOrdinal));
  const missing: number[] = [];
  for (let i = 1; i <= 120; i++) if (!ordinals.has(i)) missing.push(i);
  assert(missing.length === 0, `source ordinals 1–120 represented with no missing ordinals${missing.length ? ` (missing ${missing.join(',')})` : ''}`);
  assert(ordinals.size === entries.length, 'no duplicate source ordinals');
}

// 4: raw name preserved + normalization deterministic
{
  assert(normalizeRawPatternName('The Hypochondriac') === 'hypochondriac', 'normalization strips "The", case, punctuation deterministically');
  assert(normalizeRawPatternName('the  Hypochondriac ') === 'hypochondriac', 'normalization collapses whitespace');
  assert(normalizeRawPatternName('The Hypochondriac') === normalizeRawPatternName('The Hypochondriac'), 'normalize is pure/deterministic');
  const entry = entries.find((e) => e.rawName === 'The Hypochondriac');
  assert(entry !== undefined, 'raw name preserved verbatim: "The Hypochondriac" kept as source provenance');
  assert(entry?.sourceFamily === 'Freeze', 'source family preserved for the rename-required example row');
}

// 5: source status normalized correctly
{
  const statusVocab = new Set(['written', 'written-thin', 'written-redo', 'written-rewrite', 'unwritten', 'unknown']);
  assert(entries.every((e) => statusVocab.has(e.sourceStatus)), 'every sourceStatus uses the normalized vocabulary');
  assert(entries.some((e) => e.sourceStatus === 'written-thin'), 'written-thin rows exist');
  assert(entries.some((e) => e.sourceStatus === 'written-redo'), 'written-redo rows exist');
  assert(entries.some((e) => e.sourceStatus === 'unwritten'), 'unwritten rows exist');
  const rewrites = entries.filter((e) => e.rawName === 'The Narcissist');
  assert(rewrites.length === 1 && rewrites[0].sourceStatus === 'written-rewrite', 'Narcissist row correctly normalized as written-rewrite');
}

// 6: duplicate normalization deterministic + clusters identified
{
  assert(clusters.length === 101, `unique normalized concept count is 101 (got ${clusters.length})`);
  const dup = clusters.filter((c) => c.sourceOccurrences.length > 1);
  assert(dup.length === 17, `17 exact duplicate clusters identified (got ${dup.length})`);
  const fawn = clusters.find((c) => c.clusterKey === 'fawn-response');
  assert(!!fawn && fawn.sourceOccurrences.length === 3, 'Fawn Response cluster has 3 source rows (56, 73, 108)');
  assert(!!fawn && fawn.sourceOccurrences.map((o) => o.sourceFamily).join(', ') === 'Freeze, Fawn, Trauma Responses', 'Fawn Response preserves all three family memberships');
}

// 7: multi-family memberships preserved
{
  const multiFamily = clusters.filter((c) => new Set(c.sourceOccurrences.map((o) => o.sourceFamily)).size > 1);
  assert(multiFamily.length === 17, `17 multi-family clusters preserved (got ${multiFamily.length})`);
  const invisible = clusters.find((c) => c.clusterKey === 'invisible-one');
  assert(!!invisible && Array.from(new Set(invisible.sourceOccurrences.map((o) => o.sourceFamily))).join(',') === 'Freeze,Identity', 'Invisible One = Freeze + Identity (multi-family provenance kept)');
  const handbook = clusters.find((c) => c.clusterKey === 'handbook-collector');
  assert(!!handbook && handbook.sourceOccurrences.length === 2, 'Handbook Collector single canonical candidate, two family occurrences');
}

// 8: existing canonical IDs matched conservatively (exact only)
{
  const canonicalRows = entries.filter((e) => e.possibleCanonicalId);
  // includes allowlisted approval-seeker alias rows; excludes alias collisions like Self-Silencer
  // Expansion batches grow the catalog, so the conservative-match count grows
  // with it. The audit moment was 23 rows against 15 canonicals; assert the
  // DETERMINISTIC INVARIANT instead of a stale count: every match row still
  // resolves to an id that actually exists in the runtime catalog.
  assert(canonicalRows.length >= 23, `conservative-match rows >= the audit-moment 23 (got ${canonicalRows.length})`);
  assert(canonicalRows.every((e) => e.possibleCanonicalId && PATTERN_DYNAMICS_CATALOG.patterns.some((p) => p.id === e.possibleCanonicalId)), 'every conservative match resolves to a real runtime canonical id (no semantic auto-merge drift)');
  const noSemantic = entries.filter((e) => e.rawName === 'The Self-Silencer');
  // Evolution note: since the audit, the expansion batch added its own draft
  // 'the-self-silencer' record, so the raw name now resolves to a DRAFT
  // canonical (status draft, published false, review required) — a real
  // record, not a semantic auto-merge into people-pleaser. The invariant is
  // that the match NEVER points at people-pleaser for this row.
  assert(noSemantic.length === 1 && noSemantic[0].possibleCanonicalId !== 'people-pleaser', 'alias-collision drift check: The Self-Silencer never auto-merges into people-pleaser');
  // Scheduled-guard shift: 'The Serial Fixer' stopped being uncatalogued at
  // the Genre 2 closeout — a dedicated canonical (serial-fixer, promoted from
  // the approved package; draft/needs-review) now matches the raw name.
  assert(findExistingCanonicalMatch('The Serial Fixer')?.possibleCanonicalId === 'serial-fixer', 'once-uncatalogued Serial Fixer now matches its promoted canonical (no semantic auto-merge)');
  // Genre 2 FINAL closeout: 'The Chronic Rescuer' (hidden raw #111, "rescuing
  // people" framing) now matches its promoted canonical. It stays DISTINGUISHED
  // from raw #72 'The Chronic Rescuer of Strays' ("rescuing animals" framing),
  // whose separate canonical is unchanged. No semantic auto-merge either way.
  assert(findExistingCanonicalMatch('The Chronic Rescuer')?.possibleCanonicalId === 'chronic-rescuer', 'once-uncatalogued generic Chronic Rescuer now matches its promoted canonical (raw #111, no semantic auto-merge)');
  const rescuerRows = entries.filter((e) => e.rawName === 'The Chronic Rescuer');
  assert(rescuerRows.length === 1 && rescuerRows[0].sourceOrdinal === 111 && rescuerRows[0].notes?.includes('distinguish from row 72'), 'raw #111 stays a DISTINCT single row (not merged with raw #72)');
  const martyr = entries.find((e) => e.rawName === 'The Martyr');
  assert(martyr?.possibleCanonicalId === 'martyr', 'The Martyr maps to canonical martyr (exact title)');
  const avoider = entries.find((e) => e.rawName === 'The Avoider');
  assert(avoider?.possibleCanonicalId === 'avoider', 'The Avoider maps to canonical avoider (exact)');
  const seeker = entries.find((e) => e.rawName === 'The Approval Seeker');
  // Evolution note: the repository-asserted alias mapped this raw row to
  // people-pleaser until the Genre 2 closeout promoted approval-seeker to its
  // own canonical (distinct approval center). The alias link survives as an
  // overlap relationship, not as the mapping target.
  assert(seeker?.possibleCanonicalId === 'approval-seeker', 'The Approval Seeker maps to its promoted canonical (alias to people-pleaser superseded)');
}

// 9: sensitive-title flags (flagged, never renamed silently)
{
  const flagsFor = (name: string) => entries.filter((e) => e.rawName === name).flatMap((e) => e.editorialFlags);
  assert(flagsFor('The Narcissist').includes('diagnostic-sounding') && flagsFor('The Narcissist').includes('rename-required') && flagsFor('The Narcissist').includes('identity-essentializing'), 'The Narcissist flagged');
  assert(flagsFor('The Gaslighter').includes('rename-required'), 'The Gaslighter flagged');
  assert(flagsFor('The Hypochondriac').includes('medical-term') && flagsFor('The Hypochondriac').includes('rename-required'), 'The Hypochondriac flagged');
  assert(flagsFor('The Trauma-Bonder').includes('trauma-term'), 'The Trauma-Bonder flagged');
  assert(flagsFor('The Love Addict').includes('substance-or-compulsion-term'), 'The Love Addict flagged');
  assert(flagsFor('The Energy Vampire').includes('behavior-not-identity'), 'The Energy Vampire flagged');
  assert(flagsFor('The Soul Eater').includes('behavior-not-identity'), 'The Soul Eater flagged');
  assert(flagsFor('The Predator').includes('behavior-not-identity'), 'The Predator flagged');
  assert(flagsFor('The Emotional Manipulator').includes('behavior-not-identity'), 'The Emotional Manipulator flagged');
  const narcotics = entries.find((e) => e.rawName === 'The Narcissist');
  assert(narcotics?.rawName === 'The Narcissist', 'The Narcissist raw name NOT renamed (flag-only)');
  const hypo = entries.find((e) => e.rawName === 'The Hypochondriac');
  assert(hypo?.rawName === 'The Hypochondriac' && hypo.editorialDisposition === 'rename-required', 'The Hypochondriac disposition is rename-required, not auto-renamed; raw name preserved');
}

// 10: core strategies not converted to behavioral patterns
{
  const strategies = entries.filter((e) => e.sourceKind === 'core-strategy');
  assert(strategies.length === 5, '5 core-strategy rows (Fight/Flight/Freeze/Fawn/Flock)');
  assert(strategies.every((e) => e.editorialDisposition === 'exclude'), 'core strategies excluded from behavioral canonical import');
  assert(entries.every((e) => !(e.sourceKind === 'core-strategy' && e.editorialDisposition !== 'exclude')), 'no core strategy becomes a behavioral pattern row');
}

// 11: attachment labels not converted to Pattern Dynamics records
{
  const labels = entries.filter((e) => e.sourceKind === 'attachment-label');
  assert(labels.length === 4, '4 attachment-label rows (Anxious/Avoidant/Disorganized/Secure)');
  assert(labels.every((e) => e.editorialDisposition === 'exclude'), 'attachment labels excluded from behavioral canonical import');
  assert(!entries.some((e) => e.rawName === 'Disorganized' && e.editorialDisposition === 'canonical'), 'Disorganized NOT converted to a Pattern Dynamics record');
  const disorganized = entries.find((e) => e.rawName === 'Anxious');
  assert(disorganized?.notes?.includes('NOT conflated') ?? false, "attachment notes keep the high-anxiety+high-avoidance ≠ adult disorganized-attachment separation");
}

// 12: relationship dynamics classified separately
{
  const dynRows = entries.filter((e) => e.sourceKind === 'relationship-dynamic');
  assert(dynRows.length === 4, '4 relationship-dynamic rows (104–107)');
  assert(dynRows.every((e) => e.editorialDisposition === 'relationship-dynamic'), 'all relationship-dynamic rows dispositioned relationship-dynamic');
  assert(!dynRows.some((e) => e.editorialDisposition === 'canonical'), 'dyadic rows are not individual identity labels');
}

// 13: response concepts classified separately (behavior-or-cue)
{
  const respRows = entries.filter((e) => e.sourceKind === 'response-concept');
  assert(respRows.length === 8, '8 response-concept rows (Fawn ×3, Flop ×2, Trauma-Bonder ×3)');
  assert(respRows.every((e) => e.editorialDisposition === 'behavior-or-cue'), 'fawn/flop/trauma-bond rows are behavior-or-cue, NOT identities');
  const traumaBonder = entries.find((e) => e.sourceOrdinal === 110);
  assert(traumaBonder?.sourceKind === 'response-concept', 'Trauma-Bonder (row 110) treated as response-concept');
  assert(traumaBonder?.notes?.includes('never an individual personality diagnosis') ?? false, 'Trauma-bonding notes explicitly refuse individual personality diagnosis');
}

// 14: meta patterns
{
  const metaRows = entries.filter((e) => e.sourceKind === 'meta-pattern');
  assert(metaRows.length === 3, '3 meta-pattern rows (101–103)');
}

// 15–18: publication/clinical/bundle-safety
{
  // Evolution note: the pre-expansion audit froze 15 canonicals. The expansion
  // phase intentionally grew the runtime catalog with draft records, so the
  // audited invariant is now: published count unchanged (11) + every expansion
  // record unpublished (asserted above). Total-count assertion updated to the
  // post-expansion baseline 54, then 56 after the Phase-3 second safe
  // expansion batch (Controller + Hypervigilant One, both draft/unpublished),
  // then 57 after the authorized Genre 1 closeout promoted the planned raw
  // #28 Commitment-Phobe concept into a real draft/unpublished canonical.
  // Phase baseline: 57 canonicals after the Distance/Withdrawal batch; the
  // authorized Genre 2 closeout promoted 4 planned concepts to canonicals
  // (over-responsible-one, overloaded-one, approval-seeker, serial-fixer) → 61,
  // and the Genre 2 FINAL closeout promoted the generic Chronic Rescuer
  // (raw #111, definitive package) → 62. The authorized Genre 4 closeout
  // promoted 6 further planned concepts (I'm Not Angry One, Guilt-Tripper,
  // Persecutor, Self-Righteous One, Negative Nelly, Cynic, all from their
  // definitive editorial packages) → 68. The authorized Genre 6 (Escape /
  // Regulation) closeout promoted 2 further planned concepts (Chronic
  // Binger from raw #32, Self-Saboteur from raw #93, both from their
  // definitive editorial packages; the recorded merge-candidate review
  // between the two saboteur records stays open for a human ruling) → 70.
  // The authorized Genre 9 (Dating / Commitment) closeout promoted 3 further
  // planned concepts (Chronic Dater raw #29, Serial Monogamist raw #30,
  // Chaotic One raw #39+#83, all from their definitive editorial packages)
  // → 73. The authorized Genre 11 retained-title batch promoted 4 more from
  // their definitive packages (hypochondriac, emotional-manipulator,
  // energy-vampire, the-user — titles retained per the corrected taxonomy) → 77.
  assert(PATTERN_DYNAMICS_CATALOG.patterns.length === 77, `runtime canonical count at post-Genre-11-retained-title baseline 77 (got ${PATTERN_DYNAMICS_CATALOG.patterns.length})`);
  assert(PATTERN_DYNAMICS_CATALOG.patterns.every((p) => !('clinical-mapping' in p)), 'no clinical mapping created by intake');
  const publishedTrue = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.published === true).length;
  const publishedFalse = PATTERN_DYNAMICS_CATALOG.patterns.filter((p) => p.published === false).length;
  // Publication-safety invariant (not a frozen count): every PUBLISHED record
  // pre-dates the expansion (11 true, unchanged); the expansion only ever
  // adds draft/unpublished records, so publishedTrue must stay 11 and every
  // expansion record must be false.
  assert(publishedTrue === 11, `published true count unchanged at 11 (got ${publishedTrue})`);
  assert(EXPANDED_DRAFT_PATTERN_DEFINITIONS.every((p) => p.published === false), 'expansion adds zero published records');
  assert(!entries.some((e) => e.editorialDisposition === 'canonical' && e.possibleCanonicalId === undefined), 'every canonical disposition carries a verified possibleCanonicalId (no invented identities)');
}

// 19: overall disposition breakdown matches §28 rules
{
  const byDisposition = entries.reduce<Record<string, number>>((acc, e) => { acc[e.editorialDisposition] = (acc[e.editorialDisposition] ?? 0) + 1; return acc; }, {});
  assert(byDisposition['exclude'] === 9, `9 excluded rows (5 core-strategy + 4 attachment-label) — got ${byDisposition['exclude']}`);
  assert(byDisposition['relationship-dynamic'] === 4, `4 relationship-dynamic — got ${byDisposition['relationship-dynamic']}`);
  assert(byDisposition['behavior-or-cue'] === 8, `8 behavior-or-cue (6 response rows + 2 behavioral Trauma-Bonder rows) — got ${byDisposition['behavior-or-cue']}`);
  assert(byDisposition['rename-required'] === 5, `5 rename-required (Narcissist, Gaslighter, Hypochondriac, Love Addict, Avoidant Addict) — got ${byDisposition['rename-required']}`);
  assert((byDisposition['canonical'] ?? 0) >= 23, `canonical matches >= audit-moment 23 — got ${byDisposition['canonical']}`);
  assert((byDisposition['pending-review'] ?? 0) > 0, 'pending-review present');
}

// 20: report exists & reflects registry
{
  const report = read('docs/pattern-library-reconciliation.md');
  assert(existsSync(join(process.cwd(), 'docs/pattern-library-reconciliation.md')), 'docs/pattern-library-reconciliation.md exists');
  assert(report.includes('120 raw rows'), 'report records 120 raw rows');
  assert(report.includes('101 unique normalized raw concepts'), 'report records 101 unique concepts');
  assert(report.includes('17 unique...') === false, 'report does not claim a final canonical count');
  assert(report.toLowerCase().includes('final canonical count not'), 'report explicitly refuses to claim a final canonical count');
  assert(report.includes('The Persecutor/Victim/Rescuer Triangle'), 'report contains the raw-only hidden-pattern name (editorial doc, not runtime)');
}

// 21: production bundle carries the readable drafts — and nothing private
//
// SUPERSEDES the old "editorial inventory must not exist in the production
// build" rule. Readability is the requested behavior: draft prose and its
// stage labels ship in production because the normal library, the pattern
// pages, and search open them there. What must never ship is editorial
// private material (reviewer identity, review notes, promotion history,
// fingerprints) and credentials.
{
  assert(execSync('ls dist/assets 2>/dev/null | wc -l', { encoding: 'utf8' }).trim() !== '0', 'dist build present for bundle scan');
  const bundleFiles = readdirSync(join(process.cwd(), 'dist/assets')).filter((f) => f.endsWith('.js'));
  assert(bundleFiles.length > 0, `dist asset JS files present for scan (${bundleFiles.length})`);
  const bundleText = bundleFiles.map((f) => readFileSync(join(process.cwd(), 'dist/assets', f), 'utf8')).join('\n');

  // 21.1 a real unpublished manuscript's prose is IN the production bundle.
  const probe = 'It produces fewer conversations and more unresolved infrastructure.';
  assert(read('content-import/pattern-handbooks/the-house-with-no-door.md').includes(probe), 'the probe sentence really lives in the Stonewaller manuscript');
  assert(bundleText.includes(probe), 'unpublished draft prose SHIPS to production (readability is not an approval gate)');

  // 21.2 the stage labels ship with it, so every surface can state its status.
  assert(bundleText.includes('Needs review') && bundleText.includes('Draft'), 'Draft / Needs review labels ship with the bundle');

  // 21.3 private editorial material does NOT ship: reviewer identity, review
  // notes, promotion history, fingerprints, and the ledger's raw fields.
  const ledger = JSON.parse(read('content-import/pattern-handbooks/editorial-status.json')) as {
    entries: Array<{ review?: { note?: string }; history?: Array<{ note?: string }> }>;
  };
  const firstReviewNote = ledger.entries[0]?.review?.note ?? '';
  assert(firstReviewNote.length > 40, 'the source ledger really carries private review notes');
  const privateMarkers = ['reviewedBy', 'reviewedAt', 'promotedAt', firstReviewNote.slice(0, 60)];
  const privateLeaks = privateMarkers.filter((marker) => bundleText.includes(marker));
  assert(privateLeaks.length === 0, 'no reviewer identity, note, timestamp, or history ships in production', privateLeaks.join(', '));

  // 21.4 no credential material rides along with the drafts.
  // Key NAMES are not credentials (the client ships a redaction regex that
  // literally contains `SUPABASE_SERVICE_ROLE_KEY`), and the public Supabase
  // ANON key is meant to ship. What must never ship is a secret: no private
  // key blocks, no secret-key literals, and no JWT whose payload claims
  // `service_role`.
  const secretLiterals = ['sk_live_', 'sk_test_51', 'sb_secret_', '-----BEGIN PRIVATE KEY-----'];
  const literalLeaks = secretLiterals.filter((marker) => bundleText.includes(marker));
  const privilegedJwts: string[] = [];
  for (const token of bundleText.match(/eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) ?? []) {
    const payload = token.split('.')[1];
    if (!payload) continue;
    try {
      const claims = JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) as { role?: string };
      if (claims.role === 'service_role' || claims.role === 'supabase_admin') privilegedJwts.push(claims.role);
    } catch {
      /* not a decodable JWT: it is a pattern string, not a credential */
    }
  }
  assert(literalLeaks.length === 0, 'no secret-key literal in the production bundle', literalLeaks.join(', '));
  assert(privilegedJwts.length === 0, 'no service-role token in the production bundle', privilegedJwts.join(', '));

  // 21.5 raw-only inventory names are still absent: they were never authored,
  // so nothing may fabricate them into a bundle (this is not a visibility gate
  // on written content — the prose above proves written content ships).
  const markers = ['Soul Eater', 'Persecutor/Victim/Rescuer'];
  const invented = markers.filter((marker) => bundleText.includes(marker));
  assert(invented.length === 0, 'unauthored inventory names never appear in a production bundle', invented.join(', '));
  // The promoted Genre 11 name may bundle only as unpublished draft metadata:
  // the published-only accessor must not surface it.
  const energyVampireDraft = GENRE11_DRAFT_PATTERN_DEFINITIONS.find((p) => p.id === 'energy-vampire');
  assert(Boolean(energyVampireDraft) && energyVampireDraft!.published === false, 'Energy Vampire exists only as a published:false draft record (sanctioned Genre 11 promotion)');
  assert(!listPublishedPatterns().some((p) => p.id === 'energy-vampire' || p.title === 'Energy Vampire'), 'published-only pattern accessor never returns Energy Vampire');
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  errors.forEach((e) => console.error('  -', e));
  process.exit(1);
}
process.exit(0);
