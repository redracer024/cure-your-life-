// "The jump is finished" — a completion signal for chapter landings.
//
// A guide reader suppresses its active-section reports while a smooth
// scrollIntoView is travelling: the observer would otherwise report every
// chapter the animation passes through. A fixed timer is only a guess. Where
// the browser provides it, `scrollend` is the actual completion signal; the
// timer remains the fallback for browsers that do not fire it, and it also
// covers the case where no scroll was needed at all.
//
// The callback runs at most once. The returned cleanup removes the listener
// and timer without completing, so an unmount cannot report a chapter the
// reader has already left.

export const SCROLL_SETTLE_FALLBACK_MS = 1200;

export function settleAfterScroll(onSettled: () => void, fallbackMs = SCROLL_SETTLE_FALLBACK_MS): () => void {
  if (typeof window === 'undefined') {
    onSettled();
    return () => undefined;
  }
  let done = false;
  let timer = 0;
  const finish = () => {
    if (done) return;
    done = true;
    window.clearTimeout(timer);
    window.removeEventListener('scrollend', finish);
    onSettled();
  };
  timer = window.setTimeout(finish, fallbackMs);
  window.addEventListener('scrollend', finish, { once: true });
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('scrollend', finish);
  };
}
