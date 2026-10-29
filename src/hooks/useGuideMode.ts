import { useCallback, useSyncExternalStore } from 'react';
import {
  getGuideModeState,
  setGuideMode,
  subscribeGuideMode,
  type GuideMode,
  type GuideModeState,
} from '../lib/guideMode/guideMode';

/**
 * Subscribes a component to the global guide mode. Keeps the toggle in sync
 * across every mounted surface without prop-drilling through the view tree.
 */
export function useGuideMode(): GuideModeState & { switchMode: (mode: GuideMode) => void } {
  const snapshot = useSyncExternalStore(subscribeGuideMode, getGuideModeState, getGuideModeState);
  const switchMode = useCallback((mode: GuideMode) => setGuideMode(mode, true), []);
  return { ...snapshot, switchMode };
}
