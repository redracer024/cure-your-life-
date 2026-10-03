import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { resolveListOwner } from '../lib/storage/ownerScopedStorage';
import { loadProfile, type ProfileLoadResult } from '../lib/profile/profileStorage';
import { loadOnboardingState, type OnboardingStorageResult, type OnboardingState } from '../lib/profile/onboarding';

export const PROFILE_UPDATED_EVENT = 'bodysignal:profile-updated';

/** Fire after any profile/onboarding write so open views can reload. */
export function notifyProfileUpdated(): void {
  try {
    window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT));
  } catch {
    // non-browser context; nothing to notify
  }
}

export interface UseProfileResult {
  owner: ReturnType<typeof resolveListOwner>;
  profileResult: ProfileLoadResult | null;
  onboardingResult: OnboardingStorageResult<OnboardingState> | null;
  /** Bumps on every reload; useful as a render dependency. */
  version: number;
  reload: () => void;
}

/**
 * Loads the owner-scoped profile and onboarding state for the signed-in or
 * anonymous owner. While auth is unresolved, owner is null and nothing is
 * read. Reloads when the profile-updated event fires.
 */
export function useProfile(): UseProfileResult {
  const auth = useAuth();
  const owner = useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);
  const [version, setVersion] = useState(0);
  const [profileResult, setProfileResult] = useState<ProfileLoadResult | null>(null);
  const [onboardingResult, setOnboardingResult] = useState<OnboardingStorageResult<OnboardingState> | null>(null);

  const reload = useCallback(() => {
    if (!owner) {
      setProfileResult(null);
      setOnboardingResult(null);
      setVersion((v) => v + 1);
      return;
    }
    setProfileResult(loadProfile(owner));
    setOnboardingResult(loadOnboardingState(owner));
    setVersion((v) => v + 1);
  }, [owner]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    const handler = () => reload();
    window.addEventListener(PROFILE_UPDATED_EVENT, handler);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, handler);
  }, [reload]);

  return { owner, profileResult, onboardingResult, version, reload };
}
