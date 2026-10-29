/**
 * Focused Chromium flow: the MOUNTED account sync lifecycle (§17–§21).
 *
 * Deterministic by construction, with no live Supabase project:
 *
 *  1. **A pre-installed identity.** `__bodysignalDevAuthUser` makes the app
 *     resolve a signed-in session without Supabase. The bridge is inert unless a
 *     Vite development runtime AND that global both exist.
 *  2. **An injected transport.** `__bodysignalSyncTransport` is the same contract
 *     the Supabase implementation satisfies, backed by a per-origin JSON "cloud"
 *     in localStorage so two browser contexts can share one account.
 *
 * Nothing here mocks React or the stores: personalization goes through the real
 * Personalize Home surface, recent activity through the real open events, and the
 * Continue surface renders from the real reconciled stores.
 */
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { buildUserToken } from '../src/lib/storage/ownerScopedStorage';
import { openSectionDestination, sectionDestination } from './helpers/nav';

const CLOUD_KEY = '__bs_sync_cloud';
const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';
const MEDIA_ID = 'pain-reflects-emotions';
const RECENT_TITLE = 'Pain Reflects Emotions';

interface Prefs { focusAreas: string[]; preferredEntry: string; preferencesVersion: number; updatedAt: string }
interface SetupRow { status: 'completed' | 'skipped'; completedAt?: string; skippedAt?: string; setupVersion: number; updatedAt: string }
interface RecentRow { kind: string; refId: string; title: string; tab: string; progressRef?: string; openedAt: string }
interface MediaRow { id: string; mediaId: string; mediaType: string; positionSeconds: number; durationSeconds: number; completed: boolean; updatedAt: string; ownerId: string }
interface Bucket { prefs: Prefs | null; setup?: SetupRow | null; recent: RecentRow[]; media: MediaRow[] }
interface Cloud { users: Record<string, Bucket> }

const emptyCloud = (): Cloud => ({ users: {} });

function ownerKey(base: string, userId: string): string {
  return `${base}:v1:user:${buildUserToken(userId)}`;
}

function recentKey(userId: string): string { return ownerKey('bodysignal-recent-content', userId); }
function progressKey(userId: string): string { return ownerKey('bodysignal-media-progress', userId); }
function preferencesKey(userId: string): string { return ownerKey('bodysignal-home-preferences', userId); }
function setupKey(userId: string): string { return ownerKey('bodysignal-setup-state', userId); }

function setupRow(updatedAt: string, status: 'completed' | 'skipped' = 'completed'): SetupRow {
  return { status, ...(status === 'completed' ? { completedAt: updatedAt } : { skippedAt: updatedAt }), setupVersion: 1, updatedAt };
}

function prefs(updatedAt: string, focusAreas: string[] = ['relationships'], preferredEntry = 'explore'): Prefs {
  return { focusAreas, preferredEntry, preferencesVersion: 1, updatedAt };
}

function recentRow(userId: string, openedAt: string, title = RECENT_TITLE): RecentRow & { ownerId: string; id: string } {
  return {
    id: 'rc_fixture01', kind: 'media', refId: MEDIA_ID, title, tab: 'dictionary',
    progressRef: MEDIA_ID, openedAt, ownerId: recentKey(userId),
  };
}

function mediaRow(positionSeconds: number, updatedAt: string, ownerId: string): MediaRow {
  return {
    id: 'mp_fixture01', mediaId: MEDIA_ID, mediaType: 'audio',
    positionSeconds, durationSeconds: 1200, completed: false, updatedAt, ownerId,
  };
}

/**
 * Installs the dev identity + fake transport before any app script runs.
 *
 * `holdPrefsFor` makes that account's preferences read hang until the test
 * releases it, which is how the real provider's stale-response guard is forced
 * without sleeping.
 */
async function installHarness(
  context: BrowserContext,
  userId: string | null,
  cloud: Cloud,
  options: { holdPrefsFor?: string; failPrefsFor?: string } = {},
): Promise<void> {
  await context.addInitScript(({ userId, cloud, cloudKey, holdPrefsFor, failPrefsFor }) => {
    const w = window as unknown as Record<string, unknown>;
    w.__bodysignalDevAuthUser = userId;
    w.__bsSyncWrites = 0;
    w.__bsHeldFetches = 0;
    w.__bsFailedReads = 0;
    w.__bsHoldPrefsFor = holdPrefsFor ?? null;
    w.__bsFailPrefsFor = failPrefsFor ?? null;
    if (window.localStorage.getItem(cloudKey) === null) {
      window.localStorage.setItem(cloudKey, JSON.stringify(cloud));
    }
    type CloudUser = { prefs: unknown; setup?: unknown; recent: unknown[]; media: unknown[] };
    const readCloud = (): { users: Record<string, CloudUser> } => {
      try { return JSON.parse(window.localStorage.getItem(cloudKey) || '{"users":{}}'); }
      catch { return { users: {} }; }
    };
    const writeCloud = (next: unknown) => window.localStorage.setItem(cloudKey, JSON.stringify(next));
    const bucket = (c: { users: Record<string, CloudUser> }, uid: string) => {
      c.users[uid] = c.users[uid] ?? { prefs: null, setup: null, recent: [], media: [] };
      return c.users[uid];
    };
    const bump = () => { w.__bsSyncWrites = Number(w.__bsSyncWrites ?? 0) + 1; };

    let releaseHeldPrefs: ((value: unknown) => void) | null = null;
    w.__bsResolvePrefs = (value: unknown) => {
      const release = releaseHeldPrefs;
      releaseHeldPrefs = null;
      if (release) release(value);
    };

    w.__bodysignalSyncTransport = () => ({
      isAvailable: () => true,
      fetchHomePreferences: async (uid: string) => {
        // A failed read RESOLVES `{ ok: false }`, exactly like the Supabase
        // transport. It must never be mistaken for "this account has nothing".
        if (w.__bsFailPrefsFor && uid === w.__bsFailPrefsFor) {
          w.__bsFailedReads = Number(w.__bsFailedReads ?? 0) + 1;
          return { ok: false };
        }
        if (w.__bsHoldPrefsFor && uid === w.__bsHoldPrefsFor) {
          w.__bsHeldFetches = Number(w.__bsHeldFetches ?? 0) + 1;
          return new Promise((resolve) => { releaseHeldPrefs = resolve; });
        }
        return { ok: true, data: readCloud().users[uid]?.prefs ?? null };
      },
      upsertHomePreferences: async (uid: string, value: unknown) => { const c = readCloud(); bucket(c, uid).prefs = value; writeCloud(c); bump(); return true; },
      fetchSetupState: async (uid: string) => ({ ok: true, data: readCloud().users[uid]?.setup ?? null }),
      upsertSetupState: async (uid: string, value: unknown) => { const c = readCloud(); bucket(c, uid).setup = value; writeCloud(c); bump(); return true; },
      fetchMediaProgress: async (uid: string) => ({ ok: true, data: readCloud().users[uid]?.media ?? [] }),
      upsertMediaProgress: async (uid: string, row: { mediaId: string }) => {
        const c = readCloud(); const b = bucket(c, uid);
        b.media = b.media.filter((entry) => (entry as { mediaId: string }).mediaId !== row.mediaId).concat(row);
        writeCloud(c); bump(); return true;
      },
      fetchRecentContent: async (uid: string) => ({ ok: true, data: readCloud().users[uid]?.recent ?? [] }),
      upsertRecentContent: async (uid: string, row: { kind: string; refId: string }) => {
        const c = readCloud(); const b = bucket(c, uid);
        b.recent = b.recent.filter((entry) => {
          const candidate = entry as { kind: string; refId: string };
          return !(candidate.kind === row.kind && candidate.refId === row.refId);
        }).concat(row);
        writeCloud(c); bump(); return true;
      },
      deleteRecentContent: async (uid: string) => { const c = readCloud(); if (c.users[uid]) c.users[uid].recent = []; writeCloud(c); bump(); return true; },
      deleteMediaProgress: async (uid: string) => { const c = readCloud(); if (c.users[uid]) c.users[uid].media = []; writeCloud(c); bump(); return true; },
    });
  }, {
    userId,
    cloud,
    cloudKey: CLOUD_KEY,
    holdPrefsFor: options.holdPrefsFor ?? null,
    failPrefsFor: options.failPrefsFor ?? null,
  });
}

async function ackMedicalNotice(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Medical & Health Disclaimer' });
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'I understand and acknowledge' }).click();
    await expect(dialog).toBeHidden();
  }
}

async function boot(page: Page): Promise<void> {
  await page.goto('/');
  await ackMedicalNotice(page);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
}

async function goToProfile(page: Page): Promise<void> {
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'profile' })));
}

async function goHome(page: Page): Promise<void> {
  await (await sectionDestination(page, 'Home')).click();
}

async function goToMySpace(page: Page): Promise<void> {
  await openSectionDestination(page, 'My Space');
}

/** Fills and finishes the real two-screen setup once the flow is on screen. */
async function fillSetup(page: Page, focus: 'relationships' | 'patterns', name: string): Promise<void> {
  await page.getByLabel('Preferred name').fill(name);
  if (focus === 'relationships') await page.getByRole('checkbox', { name: 'Relationships' }).check();
  else await page.getByRole('checkbox', { name: 'My own patterns' }).check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Where should BodySignal start for you?' })).toBeVisible();
  await page.getByRole('radio', { name: 'Explore' }).check();
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await goHome(page);
}

/**
 * Completes setup the first time, from Home's own offer. `focus` picks which
 * buckets are ticked, which is what Home actually reorders from.
 */
async function completeOnboarding(page: Page, focus: 'relationships' | 'patterns', name = 'Nick'): Promise<void> {
  await page.getByRole('button', { name: 'Start setup' }).click();
  await expect(page.getByRole('heading', { name: 'What feels most important to you?' })).toBeVisible();
  await fillSetup(page, focus, name);
}

/**
 * Edits Home later. On an account that already finished setup there is no
 * first-run offer — by design — so the flow is opened deliberately, the same
 * way "Personalize BodySignal" does from My BodySignal.
 */
async function redoSetup(page: Page, focus: 'relationships' | 'patterns', name = 'Nick'): Promise<void> {
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('bodysignal:navigate', { detail: 'onboarding' })));
  await expect(page.getByRole('heading', { name: 'What feels most important to you?' })).toBeVisible();
  await fillSetup(page, focus, name);
}

async function readCloud(page: Page): Promise<Cloud> {
  return (await page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) || '{"users":{}}'), CLOUD_KEY)) as Cloud;
}

async function waitForCloud(page: Page, predicate: (cloud: Cloud) => boolean): Promise<void> {
  await expect.poll(async () => predicate(await readCloud(page)), { timeout: 20_000 }).toBe(true);
}

/** Seeds continuity state through the same stores the app writes. */
async function seedContinuity(page: Page, userId: string, options: { position?: number; openedAt?: string; mediaUpdatedAt?: string } = {}): Promise<void> {
  const position = options.position ?? 600;
  const openedAt = options.openedAt ?? '2026-10-17T10:00:00.000Z';
  const updatedAt = options.mediaUpdatedAt ?? '2026-10-17T10:01:00.000Z';
  await page.evaluate(([rKey, pKey, row, progress]) => {
    window.localStorage.setItem(rKey, JSON.stringify({ schemaVersion: 1, records: [row] }));
    window.localStorage.setItem(pKey, JSON.stringify({ schemaVersion: 1, records: [progress] }));
  }, [recentKey(userId), progressKey(userId), recentRow(userId, openedAt), mediaRow(position, updatedAt, progressKey(userId))] as const);
  // Ask for a reconcile the same way a real local write does.
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('bodysignal:sync-requested')));
}

const homeSections = (page: Page) => page.getByRole('main').locator('h2');

/**
 * Home section headings in render order. Excludes the pinned Continue block and
 * the first-run setup offer, neither of which is a Home section (the offer is
 * profile state, and the profile is deliberately device-local).
 */
async function sectionHeadings(page: Page): Promise<string[]> {
  const headings = await homeSections(page).allInnerTexts();
  return headings
    .map((text) => text.trim())
    .filter((text) => text !== 'You were exploring')
    .filter((text) => !/^Set up BodySignal/.test(text));
}

test.describe('account sync (fake transport, two devices)', () => {
  // Two real setup flows, two reloads and several 1.2 s-debounced reconciles.
  test.describe.configure({ timeout: 120_000 });

  test('device B receives preferences, Continue item, and listening position; newest wins on reconnect', async ({ browser }) => {
    const cloud = emptyCloud();
    const contextA = await browser.newContext();
    await installHarness(contextA, USER_A, cloud);
    const pageA = await contextA.newPage();
    await boot(pageA);

    // --- Device A: personalize through the real setup flow ------------------
    await completeOnboarding(pageA, 'relationships');
    await expect(pageA.getByText(/Ordered around relationships/)).toBeVisible();
    await waitForCloud(pageA, (state) => (state.users[USER_A]?.prefs?.focusAreas ?? []).includes('relationships'));

    // --- Device A: meaningful open + listening position ---------------------
    await seedContinuity(pageA, USER_A, { position: 600 });
    await pageA.reload();
    await ackMedicalNotice(pageA);
    await expect(pageA.locator('section[aria-labelledby="continue-heading"]')).toBeVisible({ timeout: 20_000 });
    await waitForCloud(pageA, (state) => (state.users[USER_A]?.recent ?? []).length > 0
      && (state.users[USER_A]?.media ?? []).some((row) => row.positionSeconds === 600));
    const cloudAfterA = await readCloud(pageA);

    // --- Device B: starts empty, same account -------------------------------
    const contextB = await browser.newContext();
    await installHarness(contextB, USER_A, cloudAfterA);
    const pageB = await contextB.newPage();
    await boot(pageB);

    // Preferences reorder Home: relationships puts the Relationship Lab first.
    await expect(pageB.getByText(/Ordered around relationships/)).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => (await sectionHeadings(pageB))[0]).toBe('Communication and patterns');

    // Continue carries the item AND an honest listening position. Part G prefers
    // a natural line ("Resume from 10:00") over a percentage or bare clock.
    const continueSection = pageB.locator('section[aria-labelledby="continue-heading"]');
    await expect(continueSection).toBeVisible({ timeout: 20_000 });
    await expect(continueSection.getByRole('button', { name: new RegExp(RECENT_TITLE) })).toBeVisible();
    await expect(continueSection.getByText('Resume from 10:00')).toBeVisible();

    // --- Device B moves on --------------------------------------------------
    // B already finished setup on A, so Home offers nothing: editing is the
    // deliberate route, not a first-run prompt.
    await redoSetup(pageB, 'patterns');
    await expect(pageB.getByText(/Ordered around patterns you keep repeating/)).toBeVisible();
    await waitForCloud(pageB, (state) => (state.users[USER_A]?.prefs?.focusAreas ?? []).includes('patterns'));
    const mediaUpdatedAt = '2026-10-17T12:00:00.000Z';
    await seedContinuity(pageB, USER_A, { position: 900, openedAt: '2026-10-17T12:01:00.000Z', mediaUpdatedAt });
    await pageB.reload();
    await ackMedicalNotice(pageB);
    await waitForCloud(pageB, (state) => (state.users[USER_A]?.media ?? []).some((row) => row.positionSeconds === 900));

    // --- Device A reconnects: newest state wins -----------------------------
    // The fake account lives in each context's localStorage, so "the server" is
    // whatever device B last wrote: publish it to A before A reconnects.
    const cloudAfterB = await readCloud(pageB);
    await pageA.evaluate(([key, value]) => window.localStorage.setItem(key, value), [CLOUD_KEY, JSON.stringify(cloudAfterB)] as const);
    await pageA.reload();
    await ackMedicalNotice(pageA);
    await expect.poll(async () => (await readCloud(pageA)).users[USER_A]?.prefs?.focusAreas?.includes('patterns') ?? false).toBe(true);
    await expect(pageA.getByText(/Ordered around patterns you keep repeating/)).toBeVisible({ timeout: 20_000 });
    // Part E removed the duplicated "Go deeper when you're ready" footer section,
    // so the strongest remaining door for a patterns focus now leads.
    await expect.poll(async () => (await sectionHeadings(pageA))[0]).toBe('Communication and patterns');
    const continueA = pageA.locator('section[aria-labelledby="continue-heading"]');
    await expect(continueA).toBeVisible({ timeout: 20_000 });
    // Adopting B's newer position of 900s on a 1200s item.
    await expect(continueA.getByText('Resume from 15:00')).toBeVisible();
    // A's local cache was updated in place — not uploaded back over B.
    await expect.poll(async () => {
      const prefsJson = await pageA.evaluate((key) => window.localStorage.getItem(key), preferencesKey(USER_A));
      return prefsJson ? JSON.parse(prefsJson).preferences.focusAreas.includes('patterns') : false;
    }).toBe(true);

    await contextA.close();
    await contextB.close();
  });

  test('account switch and logout never expose the previous account', async ({ browser }) => {
    const cloud = emptyCloud();
    cloud.users[USER_A] = { prefs: prefs('2026-10-17T10:00:00.000Z'), recent: [recentRow(USER_A, '2026-10-17T10:00:00.000Z')], media: [mediaRow(600, '2026-10-17T10:01:00.000Z', progressKey(USER_A))] };

    const context = await browser.newContext();
    await installHarness(context, USER_A, cloud);
    const page = await context.newPage();
    await boot(page);

    const continueForA = page.locator('section[aria-labelledby="continue-heading"]');
    await expect(continueForA).toBeVisible({ timeout: 20_000 });
    await expect(continueForA.getByRole('button', { name: new RegExp(RECENT_TITLE) })).toBeVisible();

    // Switch to a different account in the same browser.
    await page.evaluate((nextUser) => (window as unknown as { __bodysignalDevSetUser: (id: string | null) => void }).__bodysignalDevSetUser(nextUser), USER_B);
    await expect(page.locator('section[aria-labelledby="continue-heading"]')).toHaveCount(0);
    // B has no preferences of its own, so Home is the documented default order.
    await expect(page.getByRole('heading', { name: 'What would help?' })).toBeVisible();
    await expect(page.getByText(/Ordered around relationships/)).toHaveCount(0);
    // A's local data is preserved under A's namespace, not deleted and not shown.
    const aRecent = await page.evaluate((key) => window.localStorage.getItem(key), recentKey(USER_A));
    expect(aRecent).not.toBeNull();
    // And nothing was written into B's account.
    const afterSwitch = await readCloud(page);
    expect(afterSwitch.users[USER_B]?.recent ?? []).toHaveLength(0);

    // Log out entirely.
    await page.evaluate(() => (window as unknown as { __bodysignalDevSetUser: (id: string | null) => void }).__bodysignalDevSetUser(null));
    await expect(page.locator('section[aria-labelledby="continue-heading"]')).toHaveCount(0);
    await goToMySpace(page);
    const continuityAfterLogout = page.getByTestId('continuity-section');
    await expect(continuityAfterLogout).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('continuity-status')).toHaveText('Local only');
    await expect(continuityAfterLogout.getByRole('checkbox', { name: /Sync recent activity across devices/ })).toBeDisabled();
    await expect.poll(async () => {
      const raw = await page.evaluate((key) => window.localStorage.getItem(key), recentKey(USER_A));
      return raw === null ? 'missing' : 'present';
    }).toBe('present');

    await context.close();
  });

  test('recent-activity privacy switch stops syncing without deleting local history', async ({ browser }) => {
    const cloud = emptyCloud();
    cloud.users[USER_A] = { prefs: prefs('2026-10-17T10:00:00.000Z'), recent: [], media: [] };

    const context = await browser.newContext();
    await installHarness(context, USER_A, cloud);
    const page = await context.newPage();
    await boot(page);

    // Local history exists (Continue shows it) while the account has none.
    await seedContinuity(page, USER_A, { position: 600 });
    await page.reload();
    await ackMedicalNotice(page);
    await expect(page.locator('section[aria-labelledby="continue-heading"]')).toBeVisible({ timeout: 20_000 });
    await waitForCloud(page, (state) => (state.users[USER_A]?.recent ?? []).length > 0);

    await goToMySpace(page);
    const continuity = page.getByTestId('continuity-section');
    await expect(continuity).toBeVisible({ timeout: 20_000 });
    const toggle = continuity.getByRole('checkbox', { name: /Sync recent activity across devices/ });
    await expect(toggle).toBeChecked();
    await toggle.uncheck();
    await expect(toggle).not.toBeChecked();
    await expect(continuity.getByText(/stay on this device from now on/i)).toBeVisible();

    // Account copy removed, local Continue still present.
    await waitForCloud(page, (state) => (state.users[USER_A]?.recent ?? []).length === 0);
    await goHome(page);
    await expect(page.locator('section[aria-labelledby="continue-heading"]')).toBeVisible();

    // Reload: still local, still not re-uploaded.
    await page.reload();
    await ackMedicalNotice(page);
    await expect(page.locator('section[aria-labelledby="continue-heading"]')).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(2_000);
    expect((await readCloud(page)).users[USER_A]?.recent ?? []).toHaveLength(0);

    await context.close();
  });

  test('Home carries the Continue-across-devices switch and the choice stays device-local', async ({ browser }) => {
    const cloud = emptyCloud();
    const context = await browser.newContext();
    await installHarness(context, USER_A, cloud);
    const page = await context.newPage();
    await boot(page);

    // The switch lives where the Continue list lives, not only in My BodySignal.
    const control = page.getByRole('checkbox', { name: 'Continue on my other devices' });
    await expect(control).toBeVisible({ timeout: 20_000 });
    await expect(control).toBeChecked();
    await control.uncheck();
    await expect(page.getByText('Off. Your Continue list stays on this device.', { exact: false })).toBeVisible();

    // The choice is ON-device by design (a remote row must never turn sensitive
    // recent-activity syncing back on), so it is stored locally and not uploaded.
    const settingsKey = `bodysignal-sync-settings:v1:user:${buildUserToken(USER_A)}`;
    await expect.poll(async () => page.evaluate((key) => {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw).recentActivitySyncEnabled : null;
    }, settingsKey)).toBe(false);
    // The first reconcile registers the account's empty placeholder row; the
    // switch itself is still device-local and never uploaded.
    const stored = (await readCloud(page)).users[USER_A]?.prefs;
    expect(stored?.focusAreas ?? []).toEqual([]);
    expect(stored?.updatedAt).toBe('1970-01-01T00:00:00.000Z');

    await page.reload();
    await ackMedicalNotice(page);
    await expect(page.getByRole('checkbox', { name: 'Continue on my other devices' })).not.toBeChecked({ timeout: 20_000 });

    await context.close();
  });

  test('clear synced activity removes continuity only and does not touch journal', async ({ browser }) => {
    const cloud = emptyCloud();
    cloud.users[USER_A] = {
      prefs: prefs('2026-10-17T10:00:00.000Z'),
      recent: [recentRow(USER_A, '2026-10-17T10:00:00.000Z')],
      media: [mediaRow(600, '2026-10-17T10:01:00.000Z', progressKey(USER_A))],
    };

    const context = await browser.newContext();
    await installHarness(context, USER_A, cloud);
    const page = await context.newPage();
    await boot(page);
    await expect(page.locator('section[aria-labelledby="continue-heading"]')).toBeVisible({ timeout: 20_000 });

    // A journal entry the clear must not touch.
    const journalKey = `somatic_journal_logs:v2:user:${buildUserToken(USER_A)}`;
    await page.evaluate((key) => window.localStorage.setItem(key, JSON.stringify([{ id: 'journal-keep' }])), journalKey);

    await goToMySpace(page);
    const continuity = page.getByTestId('continuity-section');
    await continuity.getByRole('button', { name: 'Clear synced activity' }).click();
    await expect(continuity.getByText(/Journal entries, assessments, saved patterns/i)).toBeVisible();
    await continuity.getByRole('button', { name: 'Yes, clear synced activity' }).click();
    await expect(continuity.getByText('Synced activity cleared.')).toBeVisible({ timeout: 20_000 });

    await waitForCloud(page, (state) => (state.users[USER_A]?.recent ?? []).length === 0 && (state.users[USER_A]?.media ?? []).length === 0);

    await goHome(page);
    await expect(page.locator('section[aria-labelledby="continue-heading"]')).toHaveCount(0);

    const journal = await page.evaluate((key) => window.localStorage.getItem(key), journalKey);
    expect(journal).toContain('journal-keep');
    const preferences = await readCloud(page);
    expect(preferences.users[USER_A]?.prefs).not.toBeNull();

    await context.close();
  });

  test('device B recognises an account that already finished setup and never offers it again', async ({ browser }) => {
    const cloud = emptyCloud();
    // What Device A uploaded after choosing Relationships + Patterns.
    cloud.users[USER_A] = {
      prefs: prefs('2026-10-17T10:00:00.000Z', ['relationships', 'patterns'], 'explore'),
      setup: setupRow('2026-10-17T10:00:00.000Z'),
      recent: [],
      media: [],
    };

    const context = await browser.newContext();
    await installHarness(context, USER_A, cloud);
    const page = await context.newPage();
    await boot(page);

    // Home hydrates both focus areas the account selected …
    await expect(page.getByText(/Ordered around relationships and patterns you keep repeating/)).toBeVisible({ timeout: 20_000 });
    // … and the account's setup completion suppresses first-run setup entirely.
    await expect(page.getByRole('button', { name: 'Start setup' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: /Set up BodySignal/ })).toHaveCount(0);

    // The local record was adopted, so this is not a one-render trick.
    await expect.poll(async () => page.evaluate((key) => {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw).status : null;
    }, setupKey(USER_A))).toBe('completed');

    await page.reload();
    await ackMedicalNotice(page);
    await expect(page.getByText(/Ordered around relationships and patterns you keep repeating/)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Start setup' })).toHaveCount(0);

    await context.close();
  });

  test('a skipped setup also stays skipped on the second device', async ({ browser }) => {
    const cloud = emptyCloud();
    cloud.users[USER_A] = {
      prefs: prefs('2026-10-17T10:00:00.000Z', ['patterns'], 'home'),
      setup: setupRow('2026-10-17T10:00:00.000Z', 'skipped'),
      recent: [],
      media: [],
    };

    const context = await browser.newContext();
    await installHarness(context, USER_A, cloud);
    const page = await context.newPage();
    await boot(page);

    await expect(page.getByRole('button', { name: 'Start setup' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: /Set up BodySignal/ })).toHaveCount(0);
    await expect.poll(async () => page.evaluate((key) => {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw).status : null;
    }, setupKey(USER_A))).toBe('skipped');

    await context.close();
  });

  test('a delayed response from the previous account never reaches the new account', async ({ browser }) => {
    const cloud = emptyCloud();
    const context = await browser.newContext();
    await installHarness(context, USER_A, cloud, { holdPrefsFor: USER_A });
    const page = await context.newPage();
    await boot(page);

    // Account A's first reconcile is genuinely stuck on its preferences read.
    await expect.poll(async () => page.evaluate(() => Number((window as unknown as { __bsHeldFetches?: number }).__bsHeldFetches ?? 0))).toBeGreaterThan(0);

    // Switch to B before A's response resolves.
    await page.evaluate((nextUser) => (window as unknown as { __bodysignalDevSetUser: (id: string | null) => void }).__bodysignalDevSetUser(nextUser), USER_B);
    await goToMySpace(page);
    await expect(page.getByTestId('continuity-status')).toHaveText('Up to date', { timeout: 20_000 });
    await goHome(page);

    // Now release A's stale payload — a personalized layout for the OLD account.
    await page.evaluate((value) => (window as unknown as { __bsResolvePrefs: (payload: unknown) => void }).__bsResolvePrefs(value), prefs('2026-10-17T12:00:00.000Z', ['relationships'], 'explore'));
    await page.waitForTimeout(1_000);

    // B never sees A's layout, and the stale response never even cached itself.
    await expect(page.getByText(/Ordered around relationships/)).toHaveCount(0);
    expect(await page.evaluate((key) => window.localStorage.getItem(key), preferencesKey(USER_A))).toBeNull();
    const after = await readCloud(page);
    expect(after.users[USER_A]?.prefs ?? null).toBeNull();
    // B registers its own empty placeholder row; it must never carry A's choices.
    expect(after.users[USER_B]?.prefs?.focusAreas ?? []).toEqual([]);

    await goToMySpace(page);
    await expect(page.getByTestId('continuity-status')).toHaveText('Up to date');

    await context.close();
  });

  test('a failed preferences read never overwrites the account with this device copy', async ({ browser }) => {
    const cloud = emptyCloud();
    cloud.users[USER_A] = {
      prefs: prefs('2026-10-17T12:00:00.000Z', ['patterns']),
      setup: setupRow('2026-10-17T12:00:00.000Z'),
      recent: [],
      media: [],
    };

    const context = await browser.newContext();
    await installHarness(context, USER_A, cloud, { failPrefsFor: USER_A });
    // This device carries older, different choices of its own.
    await context.addInitScript(([key, value]) => {
      window.localStorage.setItem(key, value);
    }, [preferencesKey(USER_A), JSON.stringify({
      schemaVersion: 1,
      preferences: { version: 1, focusAreas: ['relationships'], preferredEntry: 'home', updatedAt: '2026-10-17T09:00:00.000Z' },
    })] as const);

    const page = await context.newPage();
    await boot(page);

    // The reconcile ran, and its preferences read genuinely failed.
    await expect.poll(async () => page.evaluate(
      () => Number((window as unknown as { __bsFailedReads?: number }).__bsFailedReads ?? 0),
    ), { timeout: 20_000 }).toBeGreaterThan(0);

    // Home still renders from local state...
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();

    // ...and the account's newer row is exactly as it was. Before the fix this
    // path reported `no-remote` and uploaded the device's older copy over it.
    const after = await readCloud(page);
    expect(after.users[USER_A].prefs?.focusAreas).toEqual(['patterns']);
    expect(after.users[USER_A].prefs?.updatedAt).toBe('2026-10-17T12:00:00.000Z');

    await context.close();
  });
});
