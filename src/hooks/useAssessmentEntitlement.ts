import { useCallback, useEffect, useState } from 'react';
import { usePremium } from '../context/PremiumContext';
import {
  decideTierAccess,
  type TierAccessDecision,
} from '../lib/assessments/entitlement';
import {
  consumeEntitlementUrlFixture,
  readDevEntitlementFixture,
  resolveEntitlement,
  writeDevEntitlementFixture,
  type EntitlementFixture,
} from '../lib/assessments/devEntitlementFixture';
import type { AssessmentDefinition, AssessmentTierId } from '../lib/assessments/types';

export interface AssessmentEntitlement {
  /** Effective entitlement: real premium state, overridden by a DEV fixture. */
  isPremium: boolean;
  loading: boolean;
  /** null when no DEV fixture is set (always null in production). */
  fixture: EntitlementFixture;
  setFixture: (value: EntitlementFixture) => void;
  decideTier: (definition: AssessmentDefinition, tier: AssessmentTierId) => TierAccessDecision;
  /** Routes a locked Deep card through the app's existing paywall (§62). */
  requestDeepAccess: () => void;
}

/**
 * Single entitlement source for assessment surfaces: existing premium state
 * plus a DEV-only fixture for tests. No checkout, no price, no debug UI in
 * production — the fixture path is inert unless the Vite dev runtime is active.
 */
export function useAssessmentEntitlement(): AssessmentEntitlement {
  const premium = usePremium();
  const [fixture, setFixtureState] = useState<EntitlementFixture>(null);

  useEffect(() => {
    const applied = consumeEntitlementUrlFixture();
    setFixtureState(applied ?? readDevEntitlementFixture());
  }, []);

  const setFixture = useCallback((value: EntitlementFixture) => {
    writeDevEntitlementFixture(value);
    setFixtureState(readDevEntitlementFixture());
  }, []);

  const isPremium = resolveEntitlement(premium.isPremium);

  const decideTier = useCallback(
    (definition: AssessmentDefinition, tier: AssessmentTierId) =>
      decideTierAccess(definition, tier, isPremium),
    [isPremium],
  );

  const requestDeepAccess = useCallback(() => {
    premium.setBillingMessage(
      'Deep assessments are part of Premium. Quick stays free and is still a real starting point.',
    );
    premium.setShowPaywall(true);
  }, [premium.setBillingMessage, premium.setShowPaywall]);

  return {
    isPremium,
    loading: premium.isPremiumLoading,
    fixture,
    setFixture,
    decideTier,
    requestDeepAccess,
  };
}
