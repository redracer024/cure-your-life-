# Cross-device sync — review and verification

**Scope:** the local-first sync layer (`src/lib/sync/`), its Supabase schema, and
the claim in `docs/BodySignal-cross-device-state.md` that three concerns sync.

**Verdict:** the conflict policy is sound and now covers all three documented
concerns, and the transport is **mounted** for signed-in users. Six defects have
been found across the two review passes; all are fixed. **This is still not a
live-server verification** — see
[BodySignal-live-sync-verification.md](./BodySignal-live-sync-verification.md).

## Update after the account-continuity pass (pass 3)

The rough edge recorded in pass 2 — a second device showing a personalized Home
while still offering first-run setup — is now fixed without syncing the profile.
A small account-level setup fact (`completed` / `skipped`) rides on the existing
`user_preferences` row (`src/lib/profile/setupState.ts`), and
`resolveOnboardingOffer` suppresses the offer when it is settled. Preferred name,
goals and focus stay device-local.

The lifecycle was also extracted into `src/lib/sync/accountSyncSession.ts` so the
generation invariant is testable: a delayed A response (success or failure), a
retry timer for A, or an unmount can never mutate B's state or status. New
coverage: `tests/account-sync-session.ts` (30 assertions), plus setup-continuity
sections in `tests/account-sync.ts` (§11–§19, 119 total), setup conflict policy in
`tests/cross-device-state.ts` §7 (67 total), and 3 new Chromium flows
(`tests/account-sync-ui.spec.ts`, 7 total). The live-server status is unchanged:
**BLOCKED**.

## Update after mounting (pass 2)

Mounted in `src/hooks/useAccountSync.tsx`, with the engine in
`src/lib/sync/accountSync.ts`. Four further defects were found by actually
wiring it up and driving two browser contexts:

### 4. First-ever preferences and media progress were never uploaded (fixed)

The same class of bug as recent content, in two more places. `syncHomePreferences`
returns `no-remote` when the account has no row and pushes nothing, and
`reconcileMediaProgressSet` only pushed local records that already had a remote
counterpart. So a brand-new account's setup and its first listen stayed on the
device. The engine now uses `pushHomePreferencesIfMissing`, and the media set
reconciliation pushes local-only records. Regression-locked in
`tests/account-sync.ts` §1 and §4.

### 5. Local writes never triggered an upload (fixed)

With only "reconcile on auth resolve" wired, editing Home preferences, opening
content, or pausing a player did nothing until the tab was refocused. Added
`requestAccountSync()` (`src/lib/sync/syncSignal.ts`), called from the four real
write paths (personalization save, onboarding finish, deliberate content open,
persisted media write), debounced by 1.2 s in the provider so a burst of saves is
one reconcile.

### 6. Policies were not role-scoped, and the migration relied on implicit grants (fixed)

Every policy now carries `TO authenticated` (the skill's guidance: `auth.role()`
is deprecated and breaks under anonymous sign-ins), and the migration grants
`select/insert/update/delete` to `authenticated` and revokes `anon`. Without the
explicit grant, a hand-created table can fail with a permission error that looks
nothing like an RLS problem.

### Deliberate non-change: the profile is not synced

The browser flow exposed a rough edge rather than a bug: a second device shows
the synced Home order *and* the first-run setup offer, because the offer keys off
the local profile. Left as-is and documented, because syncing the profile is a
product decision this task did not take.

**Resolved in pass 3:** only the setup completion fact crosses devices; the
profile itself still does not. See the pass-3 note above.

## What was reviewed

| File | Role |
| --- | --- |
| `src/lib/sync/crossDeviceState.ts` | conflict policy, reconciliation, orchestration |
| `src/lib/recent/recentContent.ts` | local recent-content store (identity, cap) |
| `src/lib/media/mediaProgress.ts` | local media-progress store (`newerProgressRecord`) |
| `src/lib/profile/homeLayout.ts` | preferences normalisation |
| `supabase/migrations/20261016000000_add_cross_device_state.sql` | tables + RLS |
| `tests/cross-device-state.ts` | policy tests (injected transport, no network) |

## Defects found

### 1. A device's first recent item was never uploaded (fixed)

`reconcileRecentContentSet` computed `shouldPush` by walking remote rows and
asking "is local newer?". An item that existed **only** locally — i.e. the first
thing a device ever opened — had no remote row to compare against, so it was
silently dropped. The account never learned about it, and the brand-new case
that sync exists for was the one case that did not work.

Fixed: a local record with no remote counterpart is now pushable. The new
two-device simulation (section 6 of `tests/cross-device-state.ts`) fails against
the old implementation and passes now.

### 2. `recent_content` had no remote uniqueness (fixed)

The local store keys an item by `(kind, refId)` and re-opening the same item
moves it rather than duplicating it. The remote table had **no** unique
constraint at all and a random `uuid` primary key, so every replay of an upload
appended a new row: a retry after a timeout would show the same symptom twice on
the other device, then three times, and so on.

Fixed in the migration:

* a `delete` that collapses any pre-existing duplicates (oldest `ctid` wins),
* `unique index recent_content_user_kind_ref_idx on (user_id, kind, ref_id)`,
* the transport upserts with `onConflict: 'user_id,kind,ref_id'`.

`media_progress` was already safe (`primary key (user_id, media_id)`), and
`user_preferences` is keyed by `user_id`. Those two were left alone.

### 3. Recent content had no sync path in the domain layer, and there was no production transport (fixed)

Both the migration and the doc described three synced concerns
(`user_preferences`, `recent_content`, `media_progress`), but
`CrossDeviceTransport` only had methods for preferences and media progress, and
the doc referred to a `createSupabaseStateTransport` that **did not exist** — so
nothing in the product could actually talk to the three tables.

Added:

* `RemoteRecentContentRow`, `fetchRecentContent`, `upsertRecentContent` on the
  transport contract;
* `reconcileRecentContentSet` + `toRemoteRecentContent` / `fromRemoteRecentContent`
  (identity is `(kind, refId)`, because one item opened on two devices produces
  two different local ids — comparing ids would treat them as different items);
* `syncRecentContent` orchestration, capped at `RECENT_CONTENT_LIMIT`;
* `src/lib/sync/supabaseStateTransport.ts` — the real implementation, guarded by
  `isSupabaseConfigured`, every query filtered by `user_id`, writes as upserts on
  the documented conflict targets, and failures logged without row contents.

## The policy, restated as implemented

1. **Render from local first.** No read path waits on the network.
2. **Reconcile after auth**, not on a timer (no background polling).
3. **Latest meaningful timestamp wins; ties keep local.** This matters for
   recent content when a device is actively updating a subtitle and for media
   progress mid-playback: an identical timestamp from another device must not
   move the local bar.
4. **Push only what this device is ahead on** — including rows the account has
   never seen (defect 1).
5. **Fail soft.** Every transport failure becomes an outcome
   (`error` / `no-remote`); nothing throws into render.

## Verification actually performed

`npx tsx tests/cross-device-state.ts` — **49 assertions, 0 failures**:

* sections 1–4: preferences baseline, conflict policy, media-progress set merge,
  orchestration (including transport failure and unconfigured transport);
* section 5: recent-content policy — dedupe of the same item across devices,
  stale row rejection, adoption of account-only items, newest-first order,
  newness of ties, malformed-row tolerance, cap enforcement;
* section 6: **two devices over one shared fake account** — device A uploads,
  replaying the upload does not duplicate, device B adopts and re-owns the
  record under its own namespace, device B pushes only its own new item, a stale
  reconnect cannot overwrite a newer row and repairs itself instead, write count
  stays bounded, media progress written by one device reads back on the other.

`npx tsx tests/account-sync.ts` — **63 assertions, 0 failures**, covering the
mounted engine: first-ever sync of all three concerns, remote-newer adoption,
idempotency, the two-device exchange, the privacy switch, owner/staleness guards,
clear-synced-activity (including "journal survives"), the retried clear, and the
bounded retry policy.

`npx playwright test tests/account-sync-ui.spec.ts --project=chromium` —
**4 tests passing**: two devices over a shared fake account, account switch +
logout isolation, the privacy switch, and clear-synced-activity through the real
My BodySignal surface.

`npx tsc --noEmit` — clean. `npm run build` — succeeds.

`--project=chromium` only: the browser spec is Chromium-scoped on purpose
(decorative devices add nothing to a sync-policy assertion), and that is what the
task asked for.

## What is still unverified

Stated plainly, because the previous doc's "complete and tested" overstated it:

| Claim | Status |
| --- | --- |
| Conflict policy is correct | **Verified** (49 assertions, no network) |
| Local stores are owner-scoped and capped | **Verified** (existing suites) |
| The SQL parses and applies to a real project | **Not verified** — no Supabase project was reachable, and no local Postgres could be started (this machine has client-only Postgres binaries — `psql`, no `initdb`/`postgres` — and the Docker daemon is not running, so a throwaway container was not an option). The statement is reviewed by eye only. |
| RLS blocks cross-account reads/writes | **Not verified against a live database** — policies are written owner-only and never trust a client id, but they were not executed |
| The duplicate-collapsing `delete` behaves on real data | **Not verified** — only reasoned about |
| Both devices actually converge in a browser | **Verified** with a fake transport — `tests/account-sync-ui.spec.ts` (4 tests). Still unverified against a real server. |## The mount (now open, and how it is contained)

The transport is created only for a signed-in id (`createAccountTransport`,
gated on `isSupabaseConfigured`, with a DEV-only injected fake for tests). The
order is preferences → recent content → media progress, each failing
independently, with every local mutation guarded by a generation check so a
response for a departed account is dropped. Logout and account switch dispose of
the transport; the browser suite asserts neither leaks the previous account.

Recent-activity sync is controllable (My BodySignal → *Across your devices*,
default on) and "Clear synced activity" removes continuity state only. Both are
covered by the browser suite.

## Privacy boundary (unchanged)

Synced: home personalization (focus areas, preferred entry, version), recent
content (kind, ref id, title, subtitle, tab, progress ref, opened-at), media
progress (position, duration, completed, rate).

Not synced, still device- or owner-scoped only: journal entries, Message Lab
text, relationship timeline records, assessment answers, field notes, saved
patterns, and the master personalization switch (local-only by decision — a
remote row can never turn it back on).

## Recommended next steps

1. Run the migration and the RLS checks against a live project, with two real
   accounts, asserting account A cannot read account B's rows for all three
   tables (and that an insert with a spoofed `user_id` is rejected).
2. Mount the sync behind a single auth-resolution effect, and add an e2e test
   that plays the two-device scenario in two browser contexts.
3. Add a "delete synced state" path on account deletion that actually removes
   these three tables' rows (currently only local cleanup exists).

---

## Pass 4 — the read-failure fix (2026-10-19)

Later passes in this file are historical; the counts above are from the pass
that wrote them.

The defect this pass exists for: the production transport converted every read
error into `null` / `[]`, while the fake transport used by the tests *threw*.
Same interface, opposite failure semantics — so `pushHomePreferencesIfMissing`,
`reconcileSetupState` and both set-reconcilers read a failed pull as "the account
has nothing" and answered it with an upload. A transient 500 could replace a
newer account state with this device's older copy, and no test could see it.

Fixed:

* Reads return `RemoteRead<T>` (`{ ok: true, data } | { ok: false }`). The
  Supabase transport returns `{ ok: false }` on error and never fabricates an
  empty value; every orchestrator refuses to reconcile or push on failure.
* Upsert results are checked. A rejected preferences or recent write is `error`
  (pending work), not `pushed-local`.
* `runAttempt` catches a throwing transport, so the session can no longer sit on
  `reconciling` with no retry scheduled.
* `pushHomePreferencesIfMissing` registers the account row even with no local
  choices, stamped `1970-01-01`. A setup-only insert from an empty device could
  otherwise carry `updated_at = now()` and outrank the real device's choices.
* The master personalization switch is read from the local profile instead of a
  hardcoded `true`, so the documented "a remote row cannot turn it back on" guard
  is reachable.
* Migration `20261020000000_cross_device_state_integrity.sql`: four `before
  update` triggers drop a write that moves an ordering timestamp backwards, so
  latest-wins is a database fact rather than only a client convention; the
  unused `section_order` / `quick_actions` / `home_personalization_enabled`
  columns are dropped.

Corrections to earlier text in this file: synced Home personalization is **focus
areas, preferred entry and version** only — the client model has no section order
or quick actions, and the master switch is never uploaded. Account deletion needs
no extra step for these tables: all three are `on delete cascade` from
`auth.users`.

Tests: `npm run test:sync` (77 + 135 + 36 assertions, three suites) plus
`tests/account-sync-ui.spec.ts`, now including a production-shaped `{ ok: false }`
transport and a transport that throws.
