import {
  clearAssessmentOwnerData,
  type AssessmentStorageOwner,
  type AssessmentSessionClearResult,
} from '../quiz/assessmentOwnerCleanup';
import { clearJournalEntries, clearJournalEntryDraft } from '../storage/journalStorage';
import { clearReflectionLogs } from '../storage/reflectionStorage';
import { clearAilmentReflectionData } from '../storage/ailmentReflectionStorage';
import { clearAttachmentEvents } from '../storage/attachmentEventStorage';
import { clearAttachmentSnapshots } from '../storage/attachmentJourneyStorage';
import { clearAttachmentResult } from '../storage/attachmentAssessmentStorage';
import { clearCurrentSignal } from '../storage/currentSignalStorage';
import { clearPersonContexts } from '../relationships/personContext';
import { clearMessageLabRecords } from '../relationships/messageLabStorage';
import { clearPauseRecords } from '../relationships/pauseStorage';
import { clearTimelineEvents } from '../relationships/timelineStorage';
import { clearPracticeData } from '../practices/practiceStorage';
import { clearProfileData } from '../profile/profileStorage';
import { clearOnboardingData } from '../profile/onboarding';
import { clearSetupState } from '../profile/setupState';
import { clearFeedbackData } from '../profile/feedbackStorage';
import { clearSavedPatternData } from '../patterns/savedPatternStorage';
import type { AttachmentEventClearStatus } from '../storage/attachmentEventStorage';
import type { AttachmentSnapshotClearStatus } from '../storage/attachmentJourneyStorage';
import type { AttachmentResultClearStatus } from '../storage/attachmentAssessmentStorage';
import type { OwnerListClearStatus, StorageOwner } from '../storage/ownerScopedStorage';

export const ATTACHMENT_ACCOUNT_DELETION_CLEANUP_REQUIRED = true; // Browser-local records cannot be cleared server-side; the browser attempts cleanup before sign-out.

export type DeleteAccountResult =
  | {
      status: 'deleted';
      cleanupWarning: boolean;
      signedOut: boolean;
    }
  | {
      status: 'network-error' | 'server-error';
      cleanupWarning: false;
      signedOut: false;
      httpStatus?: number;
    };

export interface DeleteAccountDependencies {
  requestDelete: () => Promise<Response>;
  clearAssessment: (owner: AssessmentStorageOwner) => AssessmentSessionClearResult;
  clearJournal: (owner: StorageOwner) => OwnerListClearStatus;
  clearJournalDraft: (owner: StorageOwner) => OwnerListClearStatus;
  clearReflection: (owner: StorageOwner) => OwnerListClearStatus;
  clearAilmentReflections: (owner: StorageOwner) => OwnerListClearStatus;
  clearAttachmentEvents: (owner: StorageOwner) => AttachmentEventClearStatus;
  clearAttachmentSnapshots: (owner: StorageOwner) => AttachmentSnapshotClearStatus;
  clearAttachmentResult: (owner: StorageOwner) => AttachmentResultClearStatus;
  clearCurrentSignal: (owner: StorageOwner) => 'cleared' | 'unavailable' | 'invalid-owner' | 'remove-failed';
  clearPeople: (owner: StorageOwner) => 'cleared' | 'unavailable' | 'remove-failed';
  clearMessageLab: (owner: StorageOwner) => 'cleared' | 'unavailable' | 'remove-failed';
  clearPauses: (owner: StorageOwner) => 'cleared' | 'unavailable' | 'remove-failed';
  clearTimeline: (owner: StorageOwner) => 'cleared' | 'unavailable' | 'remove-failed';
  clearPractices: (owner: StorageOwner) => 'cleared' | 'unavailable' | 'remove-failed';
  clearProfile: (owner: StorageOwner) => 'cleared' | 'unavailable' | 'remove-failed';
  clearOnboarding: (owner: StorageOwner) => 'cleared' | 'unavailable' | 'remove-failed';
  clearSetup: (owner: StorageOwner) => 'cleared' | 'unavailable' | 'remove-failed';
  clearFeedback: (owner: StorageOwner) => 'cleared' | 'unavailable' | 'remove-failed';
  clearSavedPatterns: (owner: StorageOwner) => 'cleared' | 'unavailable' | 'remove-failed';
  signOut: () => Promise<void>;
  getCurrentUserId: () => string | null;
};

const defaultDependencies: DeleteAccountDependencies = {
  requestDelete: async () => {
    throw new Error('requestDelete dependency is required');
  },
  clearAssessment: clearAssessmentOwnerData,
  clearJournal: clearJournalEntries,
  clearJournalDraft: clearJournalEntryDraft,
  clearReflection: clearReflectionLogs,
  clearAilmentReflections: clearAilmentReflectionData,
  clearAttachmentEvents,
  clearAttachmentSnapshots,
  clearAttachmentResult,
  clearCurrentSignal,
  clearPeople: clearPersonContexts,
  clearMessageLab: clearMessageLabRecords,
  clearPauses: clearPauseRecords,
  clearTimeline: clearTimelineEvents,
  clearPractices: clearPracticeData,
  clearProfile: clearProfileData,
  clearOnboarding: clearOnboardingData,
  clearSetup: clearSetupState,
  clearFeedback: clearFeedbackData,
  clearSavedPatterns: clearSavedPatternData,
  signOut: async () => {},
  getCurrentUserId: () => null,
};

export async function deleteCurrentAccount(
  userId: string,
  depsOverride: Partial<DeleteAccountDependencies> = {},
): Promise<DeleteAccountResult> {
  const verifiedUserId = userId.trim();
  if (!verifiedUserId) {
    return {
      status: 'server-error',
      cleanupWarning: false,
      signedOut: false,
    };
  }

  const deps = {
    ...defaultDependencies,
    ...depsOverride,
  };

  const deletedStorageOwner: StorageOwner = {
    kind: 'user',
    userId: verifiedUserId,
  };
  const deletedAssessmentOwner: AssessmentStorageOwner = {
    kind: 'user',
    userId: verifiedUserId,
  };

  let response: Response;
  try {
    response = await deps.requestDelete();
  } catch {
    return {
      status: 'network-error',
      cleanupWarning: false,
      signedOut: false,
    };
  }

  if (!response.ok) {
    return {
      status: 'server-error',
      cleanupWarning: false,
      signedOut: false,
      httpStatus: response.status,
    };
  }

  let cleanupWarning = false;

  try {
    const assessmentStatus = deps.clearAssessment(deletedAssessmentOwner).status;
    if (assessmentStatus !== 'cleared') {
      cleanupWarning = true;
    }
  } catch {
    cleanupWarning = true;
  }

  try {
    const journalStatus = deps.clearJournal(deletedStorageOwner);
    const journalDraftStatus = deps.clearJournalDraft(deletedStorageOwner);
    if (journalStatus !== 'cleared' || journalDraftStatus !== 'cleared') {
      cleanupWarning = true;
    }
  } catch {
    cleanupWarning = true;
  }

  for (const clearReflectionData of [deps.clearReflection, deps.clearAilmentReflections]) {
    try {
      const status = clearReflectionData(deletedStorageOwner);
      if (status !== 'cleared') cleanupWarning = true;
    } catch {
      cleanupWarning = true;
    }
  }

  for (const clearOwnerData of [
    deps.clearAttachmentEvents,
    deps.clearAttachmentSnapshots,
    deps.clearAttachmentResult,
    deps.clearCurrentSignal,
    deps.clearPeople,
    deps.clearMessageLab,
    deps.clearPauses,
    deps.clearTimeline,
    deps.clearPractices,
    deps.clearProfile,
    deps.clearOnboarding,
    deps.clearSetup,
    deps.clearFeedback,
    deps.clearSavedPatterns,
  ]) {
    try {
      const status = clearOwnerData(deletedStorageOwner);
      if (status !== 'cleared') cleanupWarning = true;
    } catch {
      cleanupWarning = true;
    }
  }

  let signedOut = false;
  const activeUserId = deps.getCurrentUserId();
  if (!activeUserId || activeUserId === verifiedUserId) {
    try {
      await deps.signOut();
      signedOut = true;
    } catch {
      cleanupWarning = true;
    }
  }

  return {
    status: 'deleted',
    cleanupWarning,
    signedOut,
  };
}
