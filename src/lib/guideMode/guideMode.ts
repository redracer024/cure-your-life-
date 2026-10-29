// Global Brutal / Recovery guide mode (Guide Experience Foundation Part I).
//
// The two guide modes are two views of the SAME pattern:
//   BRUTAL   — "What the fuck am I doing?"
//   RECOVERY — "What the fuck do I do instead?"
//
// This module is deliberately tiny: one module-level value, a subscriber set,
// and an optional localStorage preference. No global-state library and no
// giant shared store — this is the whole dependency.
//
// Rules held here (§1–§2):
//  - default is brutal (first-time Pattern Dynamics entry)
//  - the mode survives navigation between patterns, adjacent-pattern
//    navigation, and previous/next navigation because it lives above the view
//    tree, not inside any one page
//  - the mode only becomes sticky once the user EXPLICITLY switches; nobody is
//    repeatedly reset to brutal, and nobody is silently persisted to recovery
//    just by reading a page

export type GuideMode = 'brutal' | 'recovery';

export const GUIDE_MODES: readonly GuideMode[] = ['brutal', 'recovery'];

export const DEFAULT_GUIDE_MODE: GuideMode = 'brutal';

const STORAGE_KEY = 'bodysignal.guide-mode.v1';

export interface GuideModeState {
  mode: GuideMode;
  /** True once the user has explicitly chosen a mode in this browser. */
  explicit: boolean;
}

type Listener = (state: GuideModeState) => void;

const listeners = new Set<Listener>();

let state: GuideModeState = { mode: DEFAULT_GUIDE_MODE, explicit: false };

function storage(): Storage | null {
  try {
    const candidate = (globalThis as { localStorage?: Storage }).localStorage;
    if (!candidate) return null;
    // Probe: private-mode / blocked storage throws on access in some browsers.
    const probe = '__bodysignal_guide_mode_probe__';
    candidate.setItem(probe, '1');
    candidate.removeItem(probe);
    return candidate;
  } catch {
    return null;
  }
}

function readPersisted(): GuideModeState {
  const store = storage();
  if (!store) return { mode: DEFAULT_GUIDE_MODE, explicit: false };
  const raw = store.getItem(STORAGE_KEY);
  if (raw !== 'brutal' && raw !== 'recovery') return { mode: DEFAULT_GUIDE_MODE, explicit: false };
  return { mode: raw, explicit: true };
}

function persist(next: GuideModeState): void {
  const store = storage();
  if (!store) return;
  try {
    if (next.explicit) store.setItem(STORAGE_KEY, next.mode);
    else store.removeItem(STORAGE_KEY);
  } catch {
    // Preference persistence is best-effort; the in-memory mode still works.
  }
}

// Hydrate once at module load (browser) — safe no-op in Node/tsx tests.
state = readPersisted();

function emit(): void {
  for (const listener of [...listeners]) listener(state);
}

export function getGuideModeState(): GuideModeState {
  return state;
}

export function getGuideMode(): GuideMode {
  return state.mode;
}

/** True once the user has explicitly chosen a mode (drives "sticky" behavior). */
export function isGuideModeExplicit(): boolean {
  return state.explicit;
}

/**
 * Switches the guide mode. `explicit` defaults to true: calling this means the
 * user (or a deep link) actively chose this mode, so it is remembered.
 */
export function setGuideMode(mode: GuideMode, explicit = true): void {
  if (!GUIDE_MODES.includes(mode)) return;
  if (state.mode === mode && state.explicit === explicit) return;
  state = { mode, explicit: explicit || state.explicit };
  persist(state);
  emit();
}

export function subscribeGuideMode(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Test hook: restores the default, unpersisted state. */
export function resetGuideModeForTests(): void {
  state = { mode: DEFAULT_GUIDE_MODE, explicit: false };
  const store = storage();
  try {
    store?.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  emit();
}
