// "Something worth syncing just changed locally."
//
// The account sync lifecycle does not poll the stores. Local writes that matter
// (an edited Home preference, a deliberate content open, a paused player) call
// this, the provider debounces it, and one reconcile follows. A hover, a tab
// switch or a decorative clip never calls it, so UI noise never becomes a
// network write.

export const ACCOUNT_SYNC_REQUESTED_EVENT = 'bodysignal:sync-requested';

export function requestAccountSync(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(ACCOUNT_SYNC_REQUESTED_EVENT));
  } catch {
    // A missing signal is not worth breaking a save for; the next auth/online
    // event reconciles anyway.
  }
}
