# Cross-device state

**Status:** the transport is **mounted** for signed-in users and the reconcile
lifecycle is verified in a browser against a fake transport. The Supabase schema
is applied to the live project, and the write guard is verified there with a
rolled-back probe. The real two-account round trip is still **UNRUN** — see
[BodySignal-live-sync-verification.md](./BodySignal-live-sync-verification.md)
for exactly what is and is not proven.

## Shape

```
local cache  +  Supabase-synced state, reconciled deterministically
```

Four concerns are synced, and only these:

| Concern | Store | Supabase table | Remote identity |
| --- | --- | --- | --- |
| Home personalization | `homePreferencesStorage` | `user_preferences` | `user_id` |
| Setup completion | `setupState` | `user_preferences` (same row) | `user_id` |
| Recent content | `recentContent` | `recent_content` | `(user_id, kind, ref_id)` |
| Media progress | `mediaProgress` | `media_progress` | `(user_id, media_id)` |

The "remote identity" column is load-bearing: it is the conflict target each
upload upserts on, and it is what makes a retried upload idempotent instead of
appending a duplicate. Recent content keys on `(kind, ref_id)` rather than the
local record id, because the same item opened on two devices gets two different
local ids and comparing ids would treat it as two items.

## Lifecycle (where and when)

`AccountSyncProvider` ([src/hooks/useAccountSync.tsx](../src/hooks/useAccountSync.tsx))
wraps the app inside `AuthProvider`. It renders children immediately; nothing
waits for the network.

```
app starts
  → local stores hydrate synchronously (Home, Continue, player position)
  → auth resolves
     → no signed-in id      → status "signed-out", transport discarded
     → signed-in id         → transport created for THAT id
                            → reconcile: preferences → setup → recent (if enabled) → media
                            → adopted values written to local storage
                            → newer local values uploaded
                            → notifyProfileUpdated() so Home re-renders from storage
  → local write worth syncing → debounced (1.2 s) reconcile
  → logout / account switch → old session disposed, transport dropped, state reset
```

`createAccountTransport()` returns the Supabase implementation only when
`isSupabaseConfigured`; otherwise the provider reports "local only" and the app
behaves exactly as it did before this feature.

## The rules

1. **Render fast from local.** Every read path returns local storage
   immediately. Nothing on Home waits on the network; a slow or failed request
   never delays first paint.
2. **Reconcile after auth**, not on a timer. No background polling.
3. **Latest meaningful `updatedAt` wins.** A local record never overwrites a
   strictly newer remote record during initialisation. **Ties keep local**, so a
   device that is mid-playback does not lose its place to a stale-but-equal row.
4. **Push after reconcile.** Only records strictly newer than the reconciled
   remote row are pushed — plus any record the account has never seen at all,
   which is the ordinary "first item from this device" case. A device that is
   behind cannot clobber one that is ahead.
5. **Fail soft.** A transport error is reported as an outcome
   (`error` / `no-remote`), never thrown. Local state is kept, Home renders.
6. **A settled setup fact beats an empty device.** For setup completion an
   unsettled local record is *absence of knowledge*, not a competing value: a
   remote `completed`/`skipped` is adopted regardless of timestamps. Otherwise
   every new device would claim the account is brand new.
7. **A failed read is not an empty account.** Reads return `RemoteRead`
   (`{ ok: true, data } | { ok: false }`). Only `data: null` means "the account
   has no row". A failure is reported as `error`, writes nothing, and keeps
   local state. Treating a 500 or a DNS blip as "nothing there" is what made
   rule 4 upload an older copy over a newer one.
8. **A reported write failure is pending work.** The boolean returned by every
   upsert is checked. A rejected write never reports success, so the retry
   policy sees it and the person sees "hasn't synced yet" rather than a silent
   lie.

Rules 1–2, 5, 7 and 8 are asserted in `tests/cross-device-state.ts` and
`tests/account-sync.ts`; rules 3–4 and 6 are asserted there **and** in the
database (see Schema). Rule 8's lifecycle side (a transport that throws) is
forced in `tests/account-sync-session.ts` §G.

## Setup continuity (the second-device fix)

**The problem this replaced.** Home personalization synced, but the v1 onboarding
record did not. Device B could hydrate a personalized Home *and* still offer
"Set up BodySignal".

**The fix is one small fact, not a profile sync.** `setupState`
([src/lib/profile/setupState.ts](../src/lib/profile/setupState.ts)) stores
`{ version, status: not-started | completed | skipped, completedAt?,
skippedAt?, updatedAt }` per owner. It lives on the existing `user_preferences`
row as `setup_status`, `setup_completed_at`, `setup_skipped_at`,
`setup_version`, `setup_updated_at` — no second table, and setup has its own
timestamp so editing Home preferences cannot make setup look newer.

**What writes it.**

* Finishing the two-screen setup → `completed`.
* "Skip for now" in setup → `skipped`.
* "Not now" on Home's gentle offer → `skipped` (the person declined; that
  decision follows the account like a skip).
* A v1 owner with no setup record and onboarding `completed`/`skipped`/
  `deferred` → derived as settled on read, uploaded on the first sync. No
  migration step is required.

**What consumes it.** `resolveOnboardingOffer` returns `none` when the stored
setup record is settled. That is the only place the first-run offer is decided.

**Editing is not starting over.** "Personalize Home", completing setup again,
"Start over" in the flow, and "Reset personalization" all leave `setupState`
untouched, so none of them can make a person look brand new. The setup state and
the profile are separate stores by design.

**Preferred name stays device-local.** It is a profile convenience
("Nick"), not a setup fact, and syncing it would mean syncing profile fields —
explicitly out of scope for this change. Device B therefore recognises that
setup is done without inventing a name it was never given. Documented here so the
asymmetry is a decision rather than an oversight.

**Anonymous → account.** If setup was completed while signed out, the next
account that signs in on that browser claims the anonymous setup record and
anonymous Home preferences, then the anonymous copies are removed. Copying
without removing would let a second new account inherit the first person's
setup; the account's own state is never overwritten.

**Upload ordering.** Setup is written only after Home preferences are known to
be in the account. A setup-only insert on an empty `user_preferences` row would
create default preferences whose timestamp then looks newer than this device's
real choices. Two measures now make that impossible: the setup write is deferred
while preferences are unsynced, and `pushHomePreferencesIfMissing` registers the
row even for a device with no choices, stamped `1970-01-01`, so the placeholder
can never outrank a real device's choices.

## Retry policy (no hammering, no infinite loop)

* Failure → retry once after **4 s**, then once after **20 s**, then stop.
* After that the lifecycle waits for a meaningful event: the browser going
  online, the tab regaining focus, the next local change, or a sign-in.
* `nextRetryDelay()` and `SYNC_MAX_ATTEMPTS` are pure and tested.

Users never see a database error. At most, My BodySignal shows "Some recent
activity hasn't synced yet. BodySignal retries on its own."

## Ownership, logout, account switch

* The engine refuses to run when `owner` is not the same user id the transport
  writes with (`syncAccountState` guard, tested).
* Every request is scoped by `user_id` in the client and by RLS on the server.
* Each authenticated owner gets one **sync session**
  ([src/lib/sync/accountSyncSession.ts](../src/lib/sync/accountSyncSession.ts)).
  Logout, account switch, a new reconcile, or provider unmount disposes it;
  disposal invalidates every in-flight response and clears its retry timer.
  Every continuation — persisting an adopted value, uploading a newer local
  value, changing sync status, scheduling a retry — checks `isCurrent()` first,
  so a response for A can never be applied inside B's session. The race variants
  (delayed success, delayed failure, retry invalidation, unmount) are forced with
  deferred promises in `tests/account-sync-session.ts`, and the account-switch
  variant is also exercised in Chromium with a held transport response.
* Owner-scoped storage keys mean B literally cannot read A's Continue items;
  the browser test asserts they disappear on switch and that A's data is
  preserved (not deleted) under A's namespace.

## Privacy: recent activity is controllable

Recent/continue items can reveal sensitive subjects, so My BodySignal carries a
switch: **"Sync recent activity across devices"**.

* **Default: on.** Signed-in continuity is the product promise — BodySignal is
  meant to feel like the same app on every device — and the control is visible,
  plain-language, and immediate.
* Turning it **off** persists locally for this account **on this device**, stops
  future pulls and pushes, and deletes the account's already-uploaded recent
  rows so other devices stop receiving them. **Local history is kept.**
* The switch is deliberately **device-local and never uploaded**: a remote row
  must not be able to turn recent-activity sync back on for someone who turned it
  off (same reasoning as the master personalization switch).
* Home preferences and meaningful media progress remain ordinary account sync.

## "Clear synced activity"

In My BodySignal → *Across your devices*: **Clear synced activity**, with an
inline confirmation that spells out what is removed.

* Removes: `recent_content` and `media_progress` rows for **this account only**,
  and the matching local Continue/listening state.
* Does not touch: journal entries, assessments and snapshots, saved patterns,
  Message Lab, timeline, field notes, or the profile.
* Local is cleared first so the control is immediate and works offline. If the
  remote delete cannot land, `pendingRemoteClearAt` is recorded and the next sync
  retries the delete **before any pull**, so cleared rows cannot resurrect.
* Home preferences are *not* part of this control; resetting personalization is a
  separate, existing action in the profile.

## Schema

`supabase/migrations/20261016000000_add_cross_device_state.sql` and
`supabase/migrations/20261020000000_cross_device_state_integrity.sql`:

* `user_preferences` — one row per user, keyed by `auth.uid()`; focus areas,
  preferred entry, version, `updated_at`, plus the setup columns
  (`setup_status`, `setup_completed_at`, `setup_skipped_at`, `setup_version`,
  `setup_updated_at`). `setup_status` is constrained to
  `not-started | completed | skipped`. `section_order`, `quick_actions` and
  `home_personalization_enabled` were dropped: the client always wrote empty
  arrays / `true` and never read them, while the switch that actually drives
  rendering is the local profile's.
* `recent_content` — bounded client-side; unique `(user_id, kind, ref_id)` so a
  replay cannot duplicate; `(user_id, opened_at desc)` for reads.
* `media_progress` — `primary key (user_id, media_id)`; `(user_id, updated_at desc)`.

**Latest-wins is enforced in the database too.** Four `before update` triggers
(`20261020000000_cross_device_state_integrity.sql`) compare the ordering column
the client reconciles on — `user_preferences.updated_at`,
`user_preferences.setup_updated_at`, `recent_content.opened_at`,
`media_progress.updated_at` — and drop an update that would move it backwards.
That closes the window the client cannot: two devices that both read, both decide
they are ahead, and both write can otherwise land out of order. The drop is
silent by design, so a routine race does not become a permanent "hasn't synced"
badge; the next pull adopts the stored row.

RLS is enabled on all three. Policies are `TO authenticated` with owner-only
`select`/`insert`/`update` (`delete` on the two list tables) comparing
`(select auth.uid()) = user_id`; `UPDATE` carries both `USING` and `WITH CHECK`
so a row's `user_id` cannot be reassigned. Explicit grants to `authenticated`
(and `revoke` from `anon`) are included so the migration does not depend on
project default privileges: without the grant the client fails with a permission
error that looks nothing like an RLS problem.

## What is NOT synced

The profile (including the preferred name, goals, focus, permissions and
assessment snapshots), journal entries, Message Lab text, timeline records,
assessment answers, field notes, and saved patterns keep their local/
owner-scoped behaviour. The client-side recent-activity switch is also
local-only. Decorative
`progressPolicy: 'none'` media is refused at the media-store write boundary, so
it can never reach the account. Transient tab selections, hover state and form
drafts are never recorded as recent activity.

## Known limits

* **Ordering trusts the client clock.** A device with a badly wrong clock still
distorts which row looks newest. The alternative — server-assigned timestamps —
was rejected: it would let a device that reconnects days later overwrite newer
state with its stale copy, which is the failure this design exists to prevent.
* **Stale writes are dropped silently.** The device is told the write succeeded,
and repairs itself by pulling. If it never syncs again, the account keeps the
newer row and that device keeps its stale local copy until it does.
* **A bundle older than the schema fails its writes.** The dropped columns are
gone, so an already-open tab's upsert is rejected; it degrades to "hasn't synced
yet" and recovers on reload.

## Documented decisions

* **No per-second writes.** See `docs/BodySignal-media-progress.md`.
* **No background polling.** Reconcile runs on auth resolution, a debounced local
  change, reconnect, or refocus.
* **The profile is device-local; setup completion is not.** Only the
  `completed`/`skipped` fact crosses devices. A second device therefore never
  offers first-run setup again while still not pretending to know the person's
  name or goals. See "Setup continuity" above.
* **Setup completion is terminal for the offer, not for editing.** Editing Home
  or resetting personalization leaves the offer suppressed.
* **A skip is not an error and not a nag.** Skipped/deferred setup is stored and
  synced exactly like completion; both suppress the intrusive offer.
