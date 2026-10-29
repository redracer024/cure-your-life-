// Connection registry — AI candidates resolve against REAL ids only
// (Connected Exploration Parts XII, XV, XVI).
//
// The AI is not allowed to invent page names. Every candidate returned by any
// provider (live or dev fixture) is validated here: unknown ids are
// discarded and reported, never rendered, and no content is ever created on
// the fly. Copy is constrained: UI wording offers, never asserts
// ("Worth exploring alongside this", never "Recommended for you" / "This
// proves…").

import type {
  ConnectionCandidate,
  ConnectionTargetType,
  JournalConnectionSnapshot,
} from '../../types/journal';
import { JOURNAL_CONNECTION_SCHEMA_VERSION } from '../../types/journal';
import AILMENT_CORE from '../../data/ailments-core.json';
import { PATTERN_DYNAMICS_CATALOG } from '../patterns/catalog';
import { getLibraryPracticeById } from '../practices/library';
import { SAFE_SCRIPTS } from '../relationships/safeScripts';
import { ATTACHMENT_SECTIONS } from '../../data/attachment/sections';
import { ATTACHMENT_CONSTRUCTS } from '../../data/attachment/constructs';
import { SAFETY_CONSTRUCTS } from '../safetyConstructs/registry';
import { RELATIONSHIP_DYNAMICS } from '../relationshipDynamics/registry';
import type { UnifiedSearchResult } from '../search/unifiedSearch';

export type ConnectionResolution =
  | { ok: true; title: string }
  | { ok: false; reason: 'unknown-type' | 'unknown-id' };

/** App-surface tools with stable ids (destination tabs). */
export const KNOWN_TOOL_DESTINATIONS: Record<string, string> = {
  'message-lab': 'messageLab',
  'speak-to-void': 'speakToVoid',
  regulation: 'regulation',
  journal: 'journal',
  'event-reflection': 'eventReflection',
  dictionary: 'dictionary',
};

const CONNECTION_TARGET_TYPES: readonly ConnectionTargetType[] = [
  'symptom',
  'pattern',
  'attachment',
  'relationship-dynamic',
  'safety-context',
  'practice',
  'script',
  'recovery-section',
  'tool',
];

/**
 * Resolve a candidate target against the real content registries.
 * Only published/production registries resolve; unpublished content classes
 * (relationship dynamics, safety constructs) resolve nothing while their
 * published registries are empty — an AI suggestion can never surface
 * unpublished content.
 */
export function resolveConnectionTarget(
  targetType: ConnectionTargetType,
  targetId: string,
): ConnectionResolution {
  switch (targetType) {
    case 'symptom': {
      const match = (AILMENT_CORE as { id: string; name: string }[]).find((a) => a.id === targetId);
      return match ? { ok: true, title: match.name } : { ok: false, reason: 'unknown-id' };
    }
    case 'pattern': {
      const match = PATTERN_DYNAMICS_CATALOG.patterns.find((p) => p.id === targetId);
      return match ? { ok: true, title: match.title } : { ok: false, reason: 'unknown-id' };
    }
    case 'attachment': {
      const section = ATTACHMENT_SECTIONS.find((s) => s.id === targetId);
      if (section) return { ok: true, title: section.label };
      const construct = ATTACHMENT_CONSTRUCTS.find((c) => c.id === targetId);
      return construct ? { ok: true, title: construct.name } : { ok: false, reason: 'unknown-id' };
    }
    case 'relationship-dynamic': {
      const match = RELATIONSHIP_DYNAMICS.find((d) => d.id === targetId || d.slug === targetId);
      return match ? { ok: true, title: match.title } : { ok: false, reason: 'unknown-id' };
    }
    case 'safety-context': {
      const match = SAFETY_CONSTRUCTS.find((s) => s.id === targetId || s.slug === targetId);
      return match ? { ok: true, title: match.displayTitle } : { ok: false, reason: 'unknown-id' };
    }
    case 'practice': {
      const practice = getLibraryPracticeById(targetId);
      return practice ? { ok: true, title: practice.title } : { ok: false, reason: 'unknown-id' };
    }
    case 'script': {
      const script = SAFE_SCRIPTS.find((s) => s.id === targetId);
      return script ? { ok: true, title: script.label } : { ok: false, reason: 'unknown-id' };
    }
    case 'tool': {
      return targetId in KNOWN_TOOL_DESTINATIONS
        ? { ok: true, title: targetId }
        : { ok: false, reason: 'unknown-id' };
    }
    case 'recovery-section': {
      // Format: "<guideId>#<sectionId>" — section ids repeat across guides
      // ("doctrine" exists in many), so the composite is required.
      const [guideId, sectionId] = targetId.split('#');
      const guide = PATTERN_DYNAMICS_CATALOG.recoveryGuides.find((g) => g.id === guideId);
      const section = guide?.sections.find((s) => s.id === sectionId);
      return section ? { ok: true, title: section.heading } : { ok: false, reason: 'unknown-id' };
    }
    default:
      return { ok: false, reason: 'unknown-type' };
  }
}

// ── Copy rules (Parts XIII, XV) ─────────────────────────────────────────────

export const CONNECTION_PANEL_TITLE = 'Worth exploring alongside this';

export const CONNECTION_CERTAINTY_LABELS: Record<ConnectionCandidate['certainty'], string> = {
  'explicitly-mentioned': 'You mentioned this',
  'worth-comparing': 'Worth comparing',
  possible: 'Maybe alongside',
};

/** Wording that would turn an offer into a verdict — never allowed (XIII). */
export const PROHIBITED_CONNECTION_PHRASES = [
  'caused by',
  'proves',
  'this proves',
  'you are a',
  'you are in a trauma bond',
  'diagnosis',
  'diagnosed',
  'is because of your',
  'your trauma caused',
];

export function containsProhibitedClaim(text: string): boolean {
  const lower = text.toLowerCase();
  return PROHIBITED_CONNECTION_PHRASES.some((phrase) => lower.includes(phrase));
}

// ── Snapshot validation (Parts XII, XIV, XXXVI) ────────────────────────────

export interface DiscardedCandidate {
  candidate: ConnectionCandidate;
  reason: 'unknown-id' | 'unknown-type' | 'invalid-shape' | 'prohibited-copy';
}

export interface SnapshotValidation {
  /** True when the snapshot is structurally sound (discards are allowed). */
  valid: boolean;
  issues: string[];
  resolved: ConnectionCandidate[];
  discarded: DiscardedCandidate[];
}

const CERTAINTIES = new Set(['possible', 'worth-comparing', 'explicitly-mentioned']);

/**
 * Validate an AI-returned connection snapshot. Unknown ids and prohibited
 * copy are DISCARDED and reported — never rendered, never content-created.
 * An empty candidate list is a VALID result (Part XIV: AI may return
 * nothing; we never force recommendations).
 */
export function validateConnectionSnapshot(snapshot: JournalConnectionSnapshot): SnapshotValidation {
  const issues: string[] = [];
  const resolved: ConnectionCandidate[] = [];
  const discarded: DiscardedCandidate[] = [];

  if (snapshot.schemaVersion !== JOURNAL_CONNECTION_SCHEMA_VERSION) {
    issues.push(`schemaVersion ${snapshot.schemaVersion} is not supported (expected ${JOURNAL_CONNECTION_SCHEMA_VERSION})`);
  }
  if (!snapshot.model || typeof snapshot.model !== 'string') issues.push('model identifier missing');
  if (!Number.isFinite(Date.parse(snapshot.generatedAt))) issues.push('generatedAt is not a valid timestamp');
  if (!Array.isArray(snapshot.candidates)) {
    issues.push('candidates must be an array');
    return { valid: false, issues, resolved, discarded };
  }

  for (const candidate of snapshot.candidates) {
    const shapeOk =
      candidate &&
      (CONNECTION_TARGET_TYPES as string[]).includes(candidate.targetType) &&
      typeof candidate.targetId === 'string' &&
      candidate.targetId.trim().length > 0 &&
      CERTAINTIES.has(candidate.certainty);
    if (!shapeOk) {
      discarded.push({ candidate, reason: 'invalid-shape' });
      continue;
    }
    const copy = [candidate.reason ?? '', candidate.evidenceSnippet ?? ''].join(' ');
    if (containsProhibitedClaim(copy)) {
      discarded.push({ candidate, reason: 'prohibited-copy' });
      continue;
    }
    const resolution = resolveConnectionTarget(candidate.targetType, candidate.targetId);
    if (resolution.ok) {
      resolved.push(candidate);
      continue;
    }
    discarded.push({
      candidate,
      reason: 'reason' in resolution ? resolution.reason : 'unknown-id',
    });
  }

  return { valid: issues.length === 0, issues, resolved, discarded };
}

// ── Navigation mapping (Parts XII, XXX) ────────────────────────────────────

/**
 * Map a resolved candidate to the app's unified-search routing shape so
 * connection chips navigate exactly like a search result (same origin-aware
 * plumbing, no second navigation system). Returns null for targets without a
 * routable destination (e.g. recovery sections).
 */
export function connectionSearchResult(
  candidate: ConnectionCandidate,
  title: string,
): UnifiedSearchResult | null {
  const { targetType, targetId } = candidate;
  switch (targetType) {
    case 'symptom':
      return { type: 'medical', title, subtitle: '', keywords: [], destination: { tab: 'dictionary', id: targetId }, priority: 5 } as UnifiedSearchResult;
    case 'pattern':
      return { type: 'pattern-dynamics', title, subtitle: '', keywords: [], destination: { tab: 'patternDynamics', id: targetId }, priority: 5 } as UnifiedSearchResult;
    case 'attachment':
      return { type: 'attachment', title, subtitle: '', keywords: [], destination: { tab: 'attachment', id: targetId }, priority: 5 } as UnifiedSearchResult;
    case 'relationship-dynamic':
      return { type: 'relationship-dynamic', title, subtitle: '', keywords: [], destination: { tab: 'relationshipDynamics', id: targetId }, priority: 5 } as UnifiedSearchResult;
    case 'safety-context':
      return { type: 'safety-construct', title, subtitle: '', keywords: [], destination: { tab: 'safetyConstructs', id: targetId }, priority: 5 } as UnifiedSearchResult;
    case 'practice':
      return { type: 'practice', title, subtitle: '', keywords: [], destination: { tab: 'guidedPractices', id: targetId }, priority: 5 } as UnifiedSearchResult;
    case 'script':
      return { type: 'practice', title, subtitle: '', keywords: [], destination: { tab: 'safeScripts' }, priority: 5 } as UnifiedSearchResult;
    case 'tool': {
      const tab = KNOWN_TOOL_DESTINATIONS[targetId];
      return tab
        ? ({
            type: 'practice',
            title,
            subtitle: '',
            keywords: [],
            destination: { tab },
            priority: 5,
          } as unknown as UnifiedSearchResult)
        : null;
    }
    default:
      return null;
  }
}
