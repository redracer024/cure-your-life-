# BodySignal master checklist

> **Note on provenance:** this file did not exist in the repository when the
> Home/personalization/cross-device task began. The task brief named it as the
> canonical checklist, so it is created here as the single running checklist and
> seeded with the items that task was allowed to address. Items from earlier
> workstreams were **not** back-filled — an unchecked box below means "not
> verified in this pass", not "not built".

Last reconciled: 2026-10-18.

## Home shell

- [x] Desktop header reduced to five top-level groups (Home · Explore ·
      Relationships · Tools · My BodySignal) with disclosure menus.
      Evidence: `src/lib/nav/destinations.ts`, `src/components/Navigation.tsx`;
      destination accessible names unchanged.
- [x] Oversized Home hero replaced by a compact `What do you want to explore?`
      header with global search.
      Evidence: `src/components/dashboard/BodySignalDashboard.tsx`.
- [x] "Help me right now" reduced from eight near-synonyms to four broad
      situations, with the decoder entry beneath them.
      Evidence: `HELP_NOW_GROUPS` in the same file.
- [x] Mobile reach preserved: the compact strip still exposes every destination
      (scrollable, ungrouped) rather than hiding them behind a menu.
- [ ] Symptom dictionary hero (vertical position / footprint) reduced.
      REMAINS — not attempted this pass.
- [ ] "All" symptom category card reduced in size.
      REMAINS — not attempted this pass.

## Setup / onboarding

- [x] Consolidated from five screens to two (what matters most → where to start).
      Evidence: `OnboardingFlow.tsx`, `TOTAL_STEPS = 2`.
- [x] Primary question uses plain language with concept-teaching supporting copy
      (no attachment / psychosomatic vocabulary assumed).
      Evidence: `HOME_FOCUS_AREAS` in `src/lib/profile/homeLayout.ts`.
- [x] No repeated categorisation across screens.
- [x] Skip, resume-a-draft and start-over all preserved.
- [x] Existing v1 drafts resume with the correct bucket selections.
      Evidence: reverse mapping in `OnboardingFlow.tsx`; `tests/onboarding-profile-ui.spec.ts`.

## Personalization

- [x] Setup visibly changes Home (section order, emphasis, preferred entry).
      Evidence: `resolveHomeLayout`, `tests/home-layout.ts`.
- [x] Personalization reorders and never hides; every section survives every
      bucket combination. Evidence: `tests/home-layout.ts` §3.
- [x] Home layout is modular and relevance-driven (sections carry rationale).
- [x] `Continue` pinned first only when it has items; omitted otherwise.
- [x] Default Home for skipped users is the documented default order.
- [x] "Personalize Home" edit surface (two questions, no repeated onboarding).
      Evidence: `PersonalizeHomeCard` in `AboutMe.tsx`.

## Cross-device state

- [x] Local-first read path; nothing on Home waits on the network.
- [x] Conflict policy documented and tested: latest meaningful `updatedAt` wins,
      ties keep local, newer local never clobbered by stale remote.
      Evidence: `tests/cross-device-state.ts`.
- [x] Anonymous → account migration claims anonymous setup completion and Home
      preferences for the account that signs in, then removes the anonymous
      copies so a second new account cannot inherit them. Evidence:
      `migrateAnonymousContinuity` in `src/lib/sync/accountSync.ts`;
      `tests/account-sync.ts` §17.
- [x] Supabase tables + owner-only RLS for preferences, recent content, media
      progress. Evidence: `supabase/migrations/20261016000000_add_cross_device_state.sql`.
- [x] Cross-device sync active: the transport mounts for authenticated users
      after auth resolves (never at module import), reconciles preferences →
      setup → recent → media, disposes on logout/switch, and drops stale
      responses via a per-owner sync session. Evidence:
      `src/hooks/useAccountSync.tsx`, `src/lib/sync/accountSyncSession.ts`,
      `src/lib/sync/accountSync.ts`; `tests/account-sync.ts` (119 assertions).
- [x] First-ever sync uploads local state instead of discarding it (preferences,
      recent content, media progress). Evidence: `tests/account-sync.ts` §1, §4.
- [x] Repeat sync is idempotent: no duplicate recent/media rows, one preferences
      row per account. Evidence: `tests/account-sync.ts` §3, §4.10.
- [x] Two devices converge in a real browser over a fake transport, newest state
      wins on reconnect. Evidence: `tests/account-sync-ui.spec.ts` (7 passing).
- [x] Setup continuity across devices: finishing or skipping setup is stored on
      the account's `user_preferences` row and adopted by a second device, which
      then never offers first-run setup again. Editing Home / resetting
      personalization / "Start over" never clears it. The preferred name stays
      device-local by decision. Evidence: `src/lib/profile/setupState.ts`,
      `resolveLocalSetupState` in `src/lib/profile/onboarding.ts`,
      `syncSetupState` in `src/lib/sync/crossDeviceState.ts`;
      `tests/account-sync.ts` §11–18, `tests/cross-device-state.ts` §7,
      `tests/account-sync-ui.spec.ts` "device B recognises…" / "a skipped setup…".
- [x] Provider stale-response races forced deterministically: delayed success
      after logout/switch, delayed failure after switch, attempt 1 delayed while
      attempt 2 completes, unmount while pending, and retry-timer invalidation.
      A stale response cannot mutate the active account's preferences, recents,
      media, storage or sync status. Evidence: `src/lib/sync/accountSyncSession.ts`;
      `tests/account-sync-session.ts` (30 assertions), Chromium held-transport
      test in `tests/account-sync-ui.spec.ts`.
- [x] Logout and account switch never expose the previous account and never
      write into the new one. Evidence: `tests/account-sync-ui.spec.ts`
      "account switch and logout"; `tests/account-sync.ts` §6.
- [x] Retries are bounded (4 s, 20 s, then wait for a meaningful event); users
      never see raw database errors. Evidence: `nextRetryDelay`,
      `tests/account-sync.ts` §9.
- [x] Recent-activity privacy control (default on, device-local, stops future
      sync, keeps local history, removes the account copy). Evidence: My
      BodySignal "Across your devices" + `tests/account-sync-ui.spec.ts`
      "privacy switch".
- [x] "Clear synced activity" removes recent content + media progress (remote and
      local) and leaves journal/assessments/profile untouched; an offline clear
      is remembered and retried before any pull. Evidence:
      `tests/account-sync-ui.spec.ts` "clear synced activity",
      `tests/account-sync.ts` §7–8.
- [x] Migration reviewed: unique `(user_id, kind, ref_id)`, duplicate cleanup
      before the index, RLS on all three tables, owner-only `TO authenticated`
      policies with `USING` + `WITH CHECK`, explicit grants.
- [ ] Live cross-device round trip against a real Supabase project.
      BLOCKED — the configured Supabase host does not resolve from this
      environment (`curl: (6) Could not resolve host`), there is no local
      Supabase stack, and no two confirmed test accounts exist. The migration
      is unapplied here and was not pushed, per the no-unsafe-target rule. Steps
      recorded in `docs/BodySignal-live-sync-verification.md`.

## Continue / recent

- [x] Recent-content model records deliberate opens only (no hovers/tab flips).
- [x] Capped at 12 records; Home surfaces at most 3.
- [x] `Continue listening` label derives from real media progress.
      Evidence: `BodySignalDashboard.tsx` + `formatRemaining`.
- [x] Owner isolation. Evidence: `tests/recent-content.ts`.

## Media progress

- [x] Model, storage, throttle, completion and resume semantics.
      Evidence: `src/lib/media/mediaProgress.ts`, `tests/media-progress.ts`.
- [x] The real long-form players persist and resume progress (not just the
      domain layer): `MediaResourceViewer` → `MediaCard` → `VideoPlayer` /
      `AudioPlayer` → the headless controller `src/lib/media/playerProgress.ts`.
      Decorative resource-level media is excluded by the players themselves.
- [x] Two bugs found while wiring it, fixed and locked by tests: a visit used to
      write a 0-second progress row (lifecycle flush now no-ops until playback is
      reported); every scrub used to be dropped because the seek's own timeupdate
      clobbered the origin (the player now passes the pre-seek position).
      Evidence: `tests/media-player-integration.ts` §2.9b, §7.
- [x] Throttled writes: pause / completion / significant seek / interval only.
      Evidence: `shouldFlush` + the simulated 20-minute playback test.
- [x] Completion threshold documented (15 s tail or ≥ 97 %), not 100.000 %.
- [x] Owner isolation for progress. Evidence: `tests/media-progress.ts` §4.
- [x] Typed media manifest with canonical ids and an integrity audit.
      Evidence: `src/data/mediaManifest.ts`, `tests/media-manifest.ts`.
- [x] Reduced motion respected: micro-videos never autoplay.
      Evidence: `SubjectMedia.tsx`.
- [x] Aspect-ratio comparison rendered at 320 / 390 / tablet / laptop / wide,
      for both subjects, with the same-width A/B forced for crop judgement.
      Evidence: `tests/pattern-media-ui.spec.ts` (4 passing) — measured frames
      recorded in `docs/BodySignal-media-progress.md` (320 → 288×162 at 16:9 vs
      288×123 at 21:9; 1280 → 688×387 at 16:9 vs 688×295 at 21:9). Strategy A
      confirmed; bulk conversion still deliberately not done.
- [x] Long-form media resume verified end-to-end in a browser (fixture progress,
      local minutes-long asset, no R2 dependency): resume applied, pause persists,
      scrub persists, completion clears unfinished state, reload resumes, and a
      new pass un-completes. Evidence: `tests/media-progress-ui.spec.ts` (6) +
      `tests/media-player-integration.ts` (59).
- [x] Media progress participates in account sync, with `restart`/`resume`
      semantics preserved and decorative `none` media excluded at the store
      boundary.
      Evidence: `src/lib/sync/accountSync.ts` (`syncMediaSet`),
      `tests/account-sync.ts` §1.4, §4.3, §4.8.
- [ ] A genuine two-device round trip against a live Supabase project.
      BLOCKED — same reason as the preference round trip above (host unreachable
      from this environment; see `docs/BodySignal-live-sync-verification.md`).

## Not done / not attempted

- [ ] Bulk conversion of the pattern video library. (Deliberately out of scope.)
- [ ] Live presence of `Continue` populated by real usage data (the surface is
      wired and tested; it needs real opens to appear).
