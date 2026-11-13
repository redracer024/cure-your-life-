import { useCallback, useSyncExternalStore } from 'react';
import {
  acknowledgeSatire,
  hasSatireAcknowledgement,
  subscribeSatireAcknowledgement,
} from '../satire/satireAcknowledgement';

/**
 * The satire notice's state for one manuscript, shared by every reader of it.
 * Both presentations and both entry points read the same answer, so a reader
 * who has already accepted the notice in Book view is not asked again in
 * Continuous view (or from the other door).
 */
export function useSatireAcknowledgement(guideId: string | null): {
  acknowledged: boolean;
  acknowledge: () => void;
} {
  const acknowledged = useSyncExternalStore(
    subscribeSatireAcknowledgement,
    () => hasSatireAcknowledgement(guideId),
    () => false,
  );
  const acknowledge = useCallback(() => acknowledgeSatire(guideId), [guideId]);
  return { acknowledged, acknowledge };
}
