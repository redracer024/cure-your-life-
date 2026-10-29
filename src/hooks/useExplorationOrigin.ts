// React binding for the exploration origin trail (Parts XXX–XXXII).
//
// `useSyncExternalStore` keeps every mounted page in sync with the shallow
// trail without prop-drilling, so a page can render "Back to IBS" the moment
// the reader arrives from the IBS page.

import { useSyncExternalStore } from 'react';
import {
  getCurrentDoor,
  getReturnDoor,
  subscribeExplorationOrigin,
  type ExplorationDoor,
} from '../lib/navigation/explorationOrigin';

export function useExplorationOrigin(): {
  currentDoor: ExplorationDoor | null;
  returnDoor: ExplorationDoor | null;
} {
  const currentDoor = useSyncExternalStore(subscribeExplorationOrigin, getCurrentDoor, getCurrentDoor);
  const returnDoor = useSyncExternalStore(subscribeExplorationOrigin, getReturnDoor, getReturnDoor);
  return { currentDoor, returnDoor };
}
