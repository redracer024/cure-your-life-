// Personalization context resolution — the DOMAIN FOUNDATION for future AI
// context assembly. Nothing here calls a model, and nothing here writes.
//
// Core guarantees (tested):
//  1. Feature separation: each feature id receives only its allow-listed
//     context. The symptom analyzer never receives Message Lab history,
//     relationship/timeline content, or attachment history.
//  2. Permission gating: personalization permissions and the master
//     personalization switch are honored; anything omitted is reported with a
//     reason instead of being silently dropped.
//  3. Provenance: every entry records where it came from (explicit onboarding
//     selection, profile fact, assessment snapshot, or stored preference).
//  4. Read-only: resolving context never persists anything, and AI output can
//     never become a profile fact through this module.

import { latestAssessmentSnapshot, type BodySignalAssessmentSnapshot } from './assessmentSnapshots';
import { loadProfile } from './profileStorage';
import { ownerKeyFor, type BodySignalProfile } from './userProfile';
import type { StorageLike, StorageOwner } from '../storage/ownerScopedStorage';

export const PERSONALIZATION_CONTEXT_VERSION = 1;

export type PersonalizationFeatureId =
  | 'message-lab'
  | 'symptom-analyzer'
  | 'future-longitudinal-analysis'
  | 'general-ai';

export const PERSONALIZATION_FEATURE_IDS: PersonalizationFeatureId[] = [
  'message-lab',
  'symptom-analyzer',
  'future-longitudinal-analysis',
  'general-ai',
];

export type ContextEntryKind =
  | 'preferred-name'
  | 'onboarding-goal'
  | 'onboarding-focus'
  | 'assessment-snapshot'
  | 'communication-style'
  | 'practice-length-preference';

export type ContextSource =
  | 'profile'          // explicit user-entered fact (e.g. preferred name)
  | 'onboarding'       // explicit onboarding selection
  | 'assessment'       // completed assessment snapshot (reference data)
  | 'preference';      // stored preference

export interface ContextProvenance {
  source: ContextSource;
  field: string;
}

export interface PersonalizationContextEntry {
  kind: ContextEntryKind;
  provenance: ContextProvenance;
  /** Provenance-rich value payload. Kept minimal per feature. */
  value: unknown;
  /** For assessment-snapshot entries: immutable reference to the source. */
  assessmentRef?: { assessmentId: string; assessmentVersion: string; scoringVersion?: string; completedAt: string };
}

export interface OmittedContext {
  reason: 'feature-not-eligible' | 'permission-off' | 'personalization-disabled' | 'no-data';
  detail: string;
}

export interface PersonalizationContextResult {
  contextVersion: typeof PERSONALIZATION_CONTEXT_VERSION;
  feature: PersonalizationFeatureId;
  /** Opaque hashed owner namespace; never a raw user id, never rendered. */
  ownerNamespace: string;
  entries: PersonalizationContextEntry[];
  omitted: OmittedContext[];
}

export interface ResolvePersonalizationContextInput {
  owner: StorageOwner | null;
  feature: PersonalizationFeatureId;
  /** Overrides the stored permissions for testing / explicit calls. */
  permissions?: Partial<BodySignalProfile['personalization']>;
  storage?: StorageLike;
}

// What each feature may receive. Minimum necessary context only.
const FEATURE_ALLOWLIST: Record<PersonalizationFeatureId, ContextEntryKind[]> = {
  // Message Lab may eventually use name, explicit goals/focus, the latest
  // Attachment snapshot, and communication style — each still permission-gated.
  'message-lab': ['preferred-name', 'onboarding-goal', 'onboarding-focus', 'assessment-snapshot', 'communication-style'],
  // The symptom analyzer gets the bare minimum: the name only. It must never
  // receive Message Lab history, timeline history, or attachment history.
  'symptom-analyzer': ['preferred-name'],
  // Future longitudinal analysis (not built yet) is defined to require the
  // timeline permission; it gets aggregate snapshot references only.
  'future-longitudinal-analysis': ['assessment-snapshot'],
  // General AI surfaces get the lightest profile context.
  'general-ai': ['preferred-name', 'onboarding-goal', 'onboarding-focus'],
};

export function resolvePersonalizationContext(input: ResolvePersonalizationContextInput): PersonalizationContextResult {
  const { owner, feature } = input;
  const allowlist = FEATURE_ALLOWLIST[feature];
  const entries: PersonalizationContextEntry[] = [];
  const omitted: OmittedContext[] = [];

  if (!owner) {
    return {
      contextVersion: PERSONALIZATION_CONTEXT_VERSION,
      feature,
      ownerNamespace: '',
      entries: [],
      omitted: [{ reason: 'no-data', detail: 'Owner is not resolved yet; no personalization context is returned.' }],
    };
  }

  const ownerNamespace = ownerKeyFor(owner);
  const loaded = loadProfile(owner, input.storage);
  const profile = loaded.status === 'ok' ? loaded.profile : null;

  if (!profile) {
    return {
      contextVersion: PERSONALIZATION_CONTEXT_VERSION,
      feature,
      ownerNamespace,
      entries: [],
      omitted: [{ reason: 'no-data', detail: 'No profile exists yet; nothing is inferred.' }],
    };
  }

  const permissions = { ...profile.personalization, ...(input.permissions ?? {}) };

  if (!profile.preferences.personalizationEnabled) {
    return {
      contextVersion: PERSONALIZATION_CONTEXT_VERSION,
      feature,
      ownerNamespace,
      entries: [],
      omitted: [{ reason: 'personalization-disabled', detail: 'Personalization is switched off in profile preferences.' }],
    };
  }

  const wants = (kind: ContextEntryKind) => allowlist.includes(kind);

  if (wants('preferred-name')) {
    if (profile.preferredName) {
      entries.push({
        kind: 'preferred-name',
        provenance: { source: 'profile', field: 'preferredName' },
        value: profile.preferredName,
      });
    } else {
      omitted.push({ reason: 'no-data', detail: 'No preferred name saved.' });
    }
  } else {
    omitted.push({ reason: 'feature-not-eligible', detail: `${feature} does not receive preferred name context.` });
  }

  if (wants('onboarding-goal')) {
    if (profile.onboarding.primaryGoals.length > 0) {
      for (const goal of profile.onboarding.primaryGoals) {
        entries.push({
          kind: 'onboarding-goal',
          provenance: { source: 'onboarding', field: 'primaryGoal' },
          value: goal,
        });
      }
    } else {
      omitted.push({ reason: 'no-data', detail: 'No explicit goals saved.' });
    }
  } else {
    omitted.push({ reason: 'feature-not-eligible', detail: `${feature} does not receive onboarding goals.` });
  }

  if (wants('onboarding-focus')) {
    if (profile.onboarding.currentFocus.length > 0) {
      for (const focus of profile.onboarding.currentFocus) {
        entries.push({
          kind: 'onboarding-focus',
          provenance: { source: 'onboarding', field: 'currentFocus' },
          value: focus,
        });
      }
    } else {
      omitted.push({ reason: 'no-data', detail: 'No explicit current focus saved.' });
    }
  } else {
    omitted.push({ reason: 'feature-not-eligible', detail: `${feature} does not receive current focus.` });
  }

  if (wants('communication-style')) {
    if (profile.preferences.communicationStyle && profile.preferences.communicationStyle !== 'no-preference') {
      entries.push({
        kind: 'communication-style',
        provenance: { source: 'preference', field: 'communicationStyle' },
        value: profile.preferences.communicationStyle,
      });
    } else {
      omitted.push({ reason: 'no-data', detail: 'No communication style preference saved.' });
    }
  } else {
    omitted.push({ reason: 'feature-not-eligible', detail: `${feature} does not receive communication style.` });
  }

  if (wants('practice-length-preference')) {
    if (profile.preferences.preferredPracticeLength && profile.preferences.preferredPracticeLength !== 'no-preference') {
      entries.push({
        kind: 'practice-length-preference',
        provenance: { source: 'preference', field: 'preferredPracticeLength' },
        value: profile.preferences.preferredPracticeLength,
      });
    } else {
      omitted.push({ reason: 'no-data', detail: 'No practice length preference saved.' });
    }
  }

  if (wants('assessment-snapshot')) {
    if (permissions.useAssessmentResults) {
      const latest: BodySignalAssessmentSnapshot | null = latestAssessmentSnapshot(owner, {}, input.storage);
      if (latest) {
        entries.push({
          kind: 'assessment-snapshot',
          provenance: { source: 'assessment', field: 'attachment-snapshot' },
          value: {
            assessmentType: latest.assessmentType,
            scope: latest.scope ?? null,
            summary: latest.summary,
            structuredResults: latest.structuredResults,
          },
          assessmentRef: {
            assessmentId: latest.id,
            assessmentVersion: latest.assessmentVersion,
            ...(latest.scoringVersion ? { scoringVersion: latest.scoringVersion } : {}),
            completedAt: latest.completedAt,
          },
        });
      } else {
        omitted.push({ reason: 'no-data', detail: 'No completed assessment snapshots yet.' });
      }
    } else {
      omitted.push({ reason: 'permission-off', detail: 'useAssessmentResults permission is off; assessment context omitted.' });
    }
  } else {
    omitted.push({ reason: 'feature-not-eligible', detail: `${feature} does not receive assessment snapshots.` });
  }

  // Explicit note when a feature would want Message Lab or timeline history but
  // those kinds are not even representable here. They are intentionally absent
  // from the model: Message Lab text, timeline records, journal entries, and
  // assessment ANSWERS never enter this resolver at all.
  if (feature === 'message-lab' && !permissions.useMessageLabHistory) {
    omitted.push({ reason: 'permission-off', detail: 'useMessageLabHistory permission is off; Message Lab history is never used without it.' });
  }
  if (feature === 'future-longitudinal-analysis' && !permissions.useTimelineHistory) {
    omitted.push({ reason: 'permission-off', detail: 'useTimelineHistory permission is off; longitudinal analysis context omitted.' });
  }

  return {
    contextVersion: PERSONALIZATION_CONTEXT_VERSION,
    feature,
    ownerNamespace,
    entries,
    omitted,
  };
}
