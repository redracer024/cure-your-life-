# Live sync verification

**Status today: the transport is mounted and every policy/lifecycle behaviour is
verified against a fake transport. The live Supabase round trip is UNRUN.** The
project (`psurstxfufkqqtpuaxel`) is reachable again and the migration is applied,
but no two-account round trip has been executed against it yet. This page records
exactly which is which, and the steps for the live test so the next person does
not have to reconstruct them.

## What is actually verified

| Claim | Evidence | Status |
| --- | --- | --- |
| Transport mounts only after auth resolves to a signed-in id | `src/hooks/useAccountSync.tsx` effect keyed on `authResolved`/`userId` | Verified in browser |
| Unmount on logout / account switch, no stale responses applied | per-owner sync session + `isCurrent()`; `tests/account-sync-session.ts` A–D, `tests/account-sync.ts` §6, `tests/account-sync-ui.spec.ts` "delayed response from the previous account" | Verified |
| A delayed A response (success or failure) cannot mutate B's state, storage or status | deferred-promise races: `tests/account-sync-session.ts` B, C, F; held transport response in Chromium (`tests/account-sync-ui.spec.ts`) | Verified |
| A retry scheduled for A is cancelled on switch; unmount applies nothing | `tests/account-sync-session.ts` D, E | Verified |
| A delayed clear result cannot mutate B's local state; remote delete stays scoped to A | `tests/account-sync.ts` §7 (B's rows untouched), session guard E | Verified |
| First-ever sync uploads preferences, setup completion, recent content and media progress | `tests/account-sync.ts` §1, §4, §11 | Verified |
| Setup completion and skip travel; a second device never offers first-run setup again | `tests/account-sync.ts` §11–14, `tests/account-sync-ui.spec.ts` "device B recognises…" / "a skipped setup…" | Verified |
| An empty device never overwrites a settled account; reset/restart never makes a person new | `tests/cross-device-state.ts` §7, `tests/account-sync.ts` §14–15 | Verified |
| Anonymous setup is claimed by the next signed-in account and not left for the following one | `tests/account-sync.ts` §17 | Verified |
| Latest-meaningful-timestamp wins; ties keep local; stale local never clobbers | `tests/cross-device-state.ts` §2–3, `tests/account-sync.ts` §2, §4 | Verified |
| Two devices converge in a real browser with a fake transport | `tests/account-sync-ui.spec.ts` (7 tests) | Verified |
| Repeat sync does not duplicate recent/media rows | `tests/account-sync.ts` §3, §4.10 | Verified |
| A failed read (500, DNS blip) never writes to the account | `tests/cross-device-state.ts` §8, `tests/account-sync.ts` §20, `tests/account-sync-ui.spec.ts` "a failed preferences read…" | Verified |
| A write the server reports as failed stays pending, never reports success | `tests/account-sync.ts` §18, §22; `tests/cross-device-state.ts` §8.7 | Verified |
| A transport that throws cannot strand the lifecycle | `tests/account-sync-session.ts` §G | Verified |
| A device with no choices cannot outrank a real device's Home choices | `tests/account-sync.ts` §21, `tests/cross-device-state.ts` §4.9 | Verified |
| A stale write cannot move a stored row backwards | four `before update` triggers; live probe: backwards update ignored, forward update applied, probe row removed | Verified against the live project, 2026-10-19 |
| `user_preferences` carries only what the client stores | `information_schema.columns` after the drop | Verified against the live project |
| Recent-activity sync can be turned off; local history kept; account copy cleared | `tests/account-sync-ui.spec.ts` "privacy switch", `tests/account-sync.ts` §5 | Verified |
| "Clear synced activity" removes continuity only | `tests/account-sync-ui.spec.ts` "clear synced activity", `tests/account-sync.ts` §7 | Verified |
| A clear that cannot reach the account is retried before any pull | `tests/account-sync.ts` §8 | Verified |
| Migration shape: unique `(user_id, kind, ref_id)`, dedupe before index, RLS on all three, owner-only policies, `TO authenticated`, explicit grants | `supabase/migrations/20261016000000_add_cross_device_state.sql` | Applied 2026-10-19 as version `20261019021427` |
| Write guard + unused-column drop | `supabase/migrations/20261020000000_cross_device_state_integrity.sql` | Applied 2026-10-19 (new version assigned by the connector) |
| The three tables exist, hold RLS, and answer the Data API | `user_preferences`, `recent_content`, `media_progress` → `200` as service role; `401 / 42501` as `anon` | Verified against the live project |
| Policies are owner-scoped in practice, not just in text | simulated `authenticated` claims: owner saw 1 row, a stranger saw 0 | Verified against the live project |
| Real two-account round trip against Supabase | — | **Unrun** (needs two confirmed accounts) |

> The migration could not have been applied as first written: every policy put
> `TO authenticated` before `FOR SELECT` (etc.), which Postgres rejects with
> `42601 syntax error at or near "for"`. PostgreSQL's `CREATE POLICY` grammar
> fixes the order as `FOR … TO …`. All eleven policies were reordered on
> 2026-10-19; the file now applies cleanly, and the live database reports all 11
> policies present with owner-only behaviour confirmed by simulated claims
> (`pg_policies` counts them; it cannot vouch for the SQL text, so the ordering
> was checked against the file separately).

## The live test (run this when a reachable project exists)

Preconditions:
1. A Supabase project reachable from the machine running the app.
2. Two confirmed accounts (A and B) you are willing to use for a test.
3. `supabase/migrations/20261016000000_add_cross_device_state.sql` applied.

Steps:
1. `supabase db push` (or apply the SQL in the SQL editor) on a **staging**
   project, never production first. The same migration adds the setup columns to
   `user_preferences`; confirm they exist before testing step 4.

   Version note: the live project recorded the migration under the timestamp the
   MCP server assigned (`20261019021427`), not the file's `20261016000000`. A
   later `db push` will therefore list the local file as unapplied. Re-running it
   is safe — every statement is `if not exists` / `drop policy if exists` — but
   do not "fix" the discrepancy by editing history that already has the tables.
2. Sign in as A in one browser profile. Personalize Home, open one pattern, play
   a `resume`-policy audio for at least 30 seconds, pause.
3. Reload. Confirm Home keeps the personalized order and Continue shows the item
   with a remaining-time subtitle.
4. Sign in as B in a second, separate browser profile. Confirm B does **not** see
   A's Continue item, media position, or Home order.
4a. On a third profile, sign in as A again and confirm the first-run setup offer
    does **not** reappear (setup completion arrived from the account), while the
    preferred name is still absent because the profile stays device-local.
4b. In B, "Skip for now" / "Not now" and confirm a reload and a second device do
    not offer first-run setup again. Then edit Home and confirm the offer still
    does not return.
5. Sign back in as A in a third profile (or clear the second). Confirm A's state
   comes back, with the newest timestamp winning.
6. In B, run "Clear synced activity" in My BodySignal. Confirm A (after reload)
   no longer shows the cleared Continue item or listening position, while A's
   journal entries and assessments are untouched.
7. In B, turn off "Sync recent activity across devices". Confirm A stops
   receiving recent items and that B's local Continue items survive.
8. Verify in the database that `user_preferences` has one row for A, and that
   `recent_content` / `media_progress` contain only the rows A/B still expect
   (no duplicates after several syncs).

Record the results here, with the date and project environment.

## What still blocks the live round trip (2026-10-19)

* **Two confirmed accounts.** No two-account session is available, so the
  cross-account scenario cannot be driven end to end.
* **No live browser run.** The browser suite deliberately injects a transport;
  the live variant would need real credentials inside a browser context.

Everything checkable without those is checked and recorded above: schema,
policies, the write guard, and the whole client policy. The steps in "The live
test" are unchanged. Nothing above was simulated and reported as a pass — the
live two-account rows are simply unverified.

## What "mounted" does and does not mean

Mounted means the app now creates the transport for a signed-in user and
reconciles preferences → setup → recent → media, with bounded retries. It does **not**
mean the data reached a server in this environment: with no reachable project,
`isAvailable()` is true but every request fails, the lifecycle reports "will
retry", and the app stays fully usable in local-only mode.
