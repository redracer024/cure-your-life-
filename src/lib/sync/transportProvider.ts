// Chooses the transport the sync lifecycle talks to.
//
// Production: the Supabase implementation, and nothing at all when Supabase is
// not configured (the app then runs local-only, exactly as before).
//
// Development/test: a transport may be injected on `window` BEFORE the app
// boots. This exists so the two-device browser flow can be verified
// deterministically without a live Supabase project. The injection is inert
// outside a Vite development runtime, and it never reads credentials.

import { isDevRuntime } from '../env';
import { isSupabaseConfigured } from '../supabaseClient';
import type { CrossDeviceTransport } from './crossDeviceState';
import { createSupabaseStateTransport } from './supabaseStateTransport';

/** `window.__bodysignalSyncTransport = () => ({ ...four methods... })` */
export const DEV_TRANSPORT_GLOBAL = '__bodysignalSyncTransport';

function devInjectedTransport(): CrossDeviceTransport | null {
  if (!isDevRuntime()) return null;
  if (typeof window === 'undefined') return null;
  const factory = (window as unknown as Record<string, unknown>)[DEV_TRANSPORT_GLOBAL];
  if (typeof factory !== 'function') return null;
  try {
    const created = (factory as () => unknown)();
    if (!created || typeof created !== 'object') return null;
    const candidate = created as Partial<CrossDeviceTransport>;
    const complete = typeof candidate.isAvailable === 'function'
      && typeof candidate.fetchHomePreferences === 'function'
      && typeof candidate.upsertHomePreferences === 'function'
      && typeof candidate.fetchMediaProgress === 'function'
      && typeof candidate.upsertMediaProgress === 'function'
      && typeof candidate.fetchRecentContent === 'function'
      && typeof candidate.upsertRecentContent === 'function'
      && typeof candidate.fetchSetupState === 'function'
      && typeof candidate.upsertSetupState === 'function'
      && typeof candidate.deleteRecentContent === 'function'
      && typeof candidate.deleteMediaProgress === 'function';
    return complete ? candidate as CrossDeviceTransport : null;
  } catch {
    return null;
  }
}

/**
 * Returns the active transport, or null when sync must stay local.
 * Called after auth resolves — never at module import time.
 */
export function createAccountTransport(): CrossDeviceTransport | null {
  const injected = devInjectedTransport();
  if (injected) return injected;
  if (!isSupabaseConfigured) return null;
  return createSupabaseStateTransport();
}
