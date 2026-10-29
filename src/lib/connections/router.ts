// AI connection router (Connected Exploration Parts XI–XV).
//
// The router is the single place that turns provider output into a
// VALIDATED, versioned JournalConnectionSnapshot. Providers may return
// nothing — an empty candidate list is a first-class result (Part XIV).
//
// Live AI status: the app's existing AI abstraction is the server-side
// Gemini client behind `POST /api/analyze-symptom` (somatic decode). There is
// NO live connection-suggestion endpoint yet, so production returns null and
// the UI renders no connections at all. When a live provider is added it
// plugs in here behind the same shape — its output still goes through
// validateConnectionSnapshot before anything can render, and every snapshot
// records model + schemaVersion + timestamp (Part XXXVI).

import type { JournalConnectionSnapshot, JournalSource } from '../../types/journal';
import { JOURNAL_CONNECTION_SCHEMA_VERSION } from '../../types/journal';
import { isDevRuntime } from '../env';
import { DEV_FIXTURE_MODEL, getDevConnectionCandidates } from './devFixture';
import { validateConnectionSnapshot } from './registry';

export interface ConnectionRequest {
  text?: string;
  questions?: { id: string; answer: unknown }[];
  bodyLabels?: string[];
  source?: JournalSource;
  /** DEV/preview only: force the fixture even where providers differ. */
  allowDevFixture?: boolean;
}

/**
 * Ask for connection candidates. Returns a snapshot with ONLY resolvable,
 * copy-checked candidates, or null when no provider is available (never a
 * guess, never manufactured pathology).
 */
export function requestConnections(input: ConnectionRequest): JournalConnectionSnapshot | null {
  if (isDevRuntime() && input.allowDevFixture !== false) {
    const candidates = getDevConnectionCandidates({
      text: input.text,
      questions: input.questions,
      bodyLabels: input.bodyLabels,
      source: input.source ? { type: input.source.type, id: input.source.id } : undefined,
    });
    const snapshot: JournalConnectionSnapshot = {
      schemaVersion: JOURNAL_CONNECTION_SCHEMA_VERSION,
      model: DEV_FIXTURE_MODEL,
      generatedAt: new Date().toISOString(),
      candidates,
    };
    const validation = validateConnectionSnapshot(snapshot);
    if (!validation.valid) return null;
    // Only validated candidates survive; unknown ids were discarded above.
    return { ...snapshot, candidates: validation.resolved };
  }
  // Production: no live provider wired yet (see header).
  return null;
}
