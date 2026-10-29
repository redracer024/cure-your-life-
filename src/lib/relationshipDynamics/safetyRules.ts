// SAFETY ARCHITECTURE for Relationship Dynamics (Genre 10 model, Part VII).
//
// Safety override is DATA + UI law, not editorial vibe:
//   1. Every dynamic carries the pinned coercionCheck context note, verbatim.
//   2. Loop framing never redistributes responsibility for abusive conduct
//      onto the person harmed — whenever coercive conduct is present, the
//      loop description is secondary.
//   3. The Drama Triangle actual-victimization guardrail is mandatory,
//      test-pinned copy (role-loop class).
//   4. safety-construct content opens with safety, never repair framing
//      toward the harmed person, and never renders satire.
//
// The constants below are the exact pinned strings from the model ruling and
// the approved packages. tests/relationship-dynamics-safety.ts pins them
// verbatim against every imported module body.

import type { DynamicModuleKind, RelationshipDynamicDefinition } from './types';

/** The pinned coercion check (Part VII §1). Every dynamic carries this. */
export const COERCION_CHECK_NOTE =
  'If coercion, violence, sexual coercion, stalking, threats, intimidation, financial control, forced isolation, retaliation, or credible danger are present, this loop description is secondary. Interaction analysis never redistributes responsibility for abusive conduct onto the person harmed. Safety and support come first.';

/** The exact prefixed contextNote form the approved packages use. */
export const COERCION_CHECK_CONTEXT_PREFIX = 'coercionCheck: ';

/**
 * Actual-victimization guardrail (Part VIII.3) — mandatory, test-pinned copy
 * for the Triangle (role-loop class). "Victim" names a position in a conflict
 * drama, never a person who is actually being harmed.
 */
export const ACTUAL_VICTIMIZATION_GUARDRAIL =
  "In this model, 'Victim' names a position in a conflict drama — not a person who is actually being harmed. If you are being abused, coerced, assaulted, stalked, threatened, exploited, harassed, discriminated against, or controlled, you are not 'occupying a position.' You are dealing with harmful conduct, and that conduct is the responsibility of the person choosing it. Safety and support come before any interaction analysis.";

/**
 * Asymmetry statement the data model must be capable of saying (handoff §19):
 * both positions participate in the loop, but responsibility is not
 * necessarily equal. Rendered by the UI alongside each loop's positions.
 */
export const ASYMMETRY_STATEMENT =
  'Both positions participate in the loop, but responsibility is not necessarily equal.';

/** UI affordance copy for the safety banner surfaced on every dynamic page. */
export const SAFETY_BANNER_LABEL = 'Safety override';

/** True when the record carries the pinned coercion check as a context note. */
export function hasCoercionCheck(record: Pick<RelationshipDynamicDefinition, 'contextNotes'>): boolean {
  return record.contextNotes.some((note) => note.trim() === `${COERCION_CHECK_CONTEXT_PREFIX}${COERCION_CHECK_NOTE}`);
}

/** True when the record carries the pinned coercion check in safetyNotes. */
export function hasSafetyOverrideNote(record: Pick<RelationshipDynamicDefinition, 'safetyNotes'>): boolean {
  return (record.safetyNotes ?? []).some((note) => note.trim() === COERCION_CHECK_NOTE);
}

/** True when the record reproduces the actual-victimization guardrail verbatim. */
export function hasActualVictimizationGuardrail(record: Pick<RelationshipDynamicDefinition, 'safetyNotes'>): boolean {
  return (record.safetyNotes ?? []).some((note) => note.trim() === ACTUAL_VICTIMIZATION_GUARDRAIL);
}

/**
 * Safety validation (Part VII + brief §52). A record lacking the safety
 * override FAILS validation — it is not a soft warning.
 *
 * Rules:
 *  - coercionCheck context note present, verbatim (all classes)
 *  - safetyNotes present and containing the pinned override (all classes)
 *  - a `safety` reader module present (all classes)
 *  - role-loop: the actual-victimization guardrail present verbatim
 *  - safety-construct: no satire module (already class-gated), safety module
 *    must be the record's first module (safety opens the detail page)
 */
export function validateDynamicSafety(record: RelationshipDynamicDefinition): string[] {
  const issues: string[] = [];

  if (!hasCoercionCheck(record)) {
    issues.push(`${record.id}: missing the pinned coercionCheck context note (Part VII)`);
  }
  if (!hasSafetyOverrideNote(record)) {
    issues.push(`${record.id}: safetyNotes must reproduce the pinned safety override verbatim`);
  }
  const kinds: DynamicModuleKind[] = record.modules.map((module) => module.kind);
  if (!kinds.includes('safety')) {
    issues.push(`${record.id}: a 'safety' reader module is required`);
  }
  if (record.contentClass === 'role-loop' && !hasActualVictimizationGuardrail(record)) {
    issues.push(`${record.id}: role-loop records must reproduce the actual-victimization guardrail verbatim`);
  }
  if (record.contentClass === 'safety-construct') {
    if (kinds.includes('satirical-dynamic')) issues.push(`${record.id}: satire is forbidden for safety-construct content`);
    if (kinds[0] !== 'safety') issues.push(`${record.id}: safety-construct pages open on safety (the safety module must come first)`);
  }
  if (record.published && issues.length > 0) {
    issues.push(`${record.id}: a record with safety issues may never be published`);
  }
  return issues;
}

/**
 * Phrases that would reframe harm as shared symmetric responsibility. Used by
 * validation and tests to prove no dynamic record or module body encodes
 * "it takes two"-style equal-responsibility epistemics.
 */
export const FORBIDDEN_SYMMETRY_PHRASES: readonly string[] = [
  'it takes two',
  'equally responsible',
  'equal responsibility for',
  'both sides are to blame',
  'both parties are equally',
  '50/50 responsibility',
  'mutually responsible for the abuse',
];

/** Plain-substring symmetry scan over one prose blob (case-insensitive). */
export function scanForSymmetryPhrases(text: string): string[] {
  const haystack = text.toLowerCase();
  return FORBIDDEN_SYMMETRY_PHRASES.filter((phrase) => haystack.includes(phrase));
}
