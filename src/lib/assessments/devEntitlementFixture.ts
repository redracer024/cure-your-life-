// DEV-only entitlement fixture (§63).
//
// Lets Playwright (and editorial preview) exercise both a free and a premium
// entitlement without touching billing. Everything here is inert in
// production: the fixture is only read when the Vite development runtime is
// active, there is no UI control, and no production surface depends on it.

import { isDevRuntime } from '../env';

export type EntitlementFixture = 'free' | 'premium' | null;

const STORAGE_KEY = 'bodysignal.dev.assessment-entitlement';
const URL_PARAM = 'entitlement';

/** Reads the current fixture, or null when no fixture is set (or in production). */
export function readDevEntitlementFixture(): EntitlementFixture {
  if (!isDevRuntime()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === 'free' || raw === 'premium' ? raw : null;
  } catch {
    return null;
  }
}

export function writeDevEntitlementFixture(value: EntitlementFixture): void {
  if (!isDevRuntime()) return;
  try {
    if (value === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Fixture is best-effort; the real entitlement still applies.
  }
}

/**
 * Applies `?entitlement=free|premium` once per load (DEV only), so a test can
 * open the app in the entitlement it needs. Unknown values are ignored.
 */
export function consumeEntitlementUrlFixture(): EntitlementFixture {
  if (!isDevRuntime() || typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get(URL_PARAM);
    if (raw !== 'free' && raw !== 'premium') return null;
    writeDevEntitlementFixture(raw);
    params.delete(URL_PARAM);
    const url = new URL(window.location.href);
    url.search = params.toString();
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    return raw;
  } catch {
    return null;
  }
}

/** Fixture wins over the real subscription state while one is set (DEV only). */
export function resolveEntitlement(isPremium: boolean): boolean {
  const fixture = readDevEntitlementFixture();
  if (fixture !== null) return fixture === 'premium';
  return isPremium;
}
