-- Cross-device state: Home personalization preferences, recent content, and
-- media progress.
--
-- Same rules as the rest of the schema: owner-only rows, RLS enabled, and no
-- trusting a client-supplied owner id without an auth policy. Every table is
-- keyed by auth.uid() and every policy compares against auth.uid().
--
-- Conflict policy is deliberately NOT enforced by the database beyond
-- "owner-only": the client reconciles with latest-meaningful-updated_at-wins
-- (see src/lib/media/mediaProgress.ts and src/lib/profile/homePreferencesSync.ts).
-- `updated_at` is therefore the ordering column and is indexed.

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  focus_areas text[] not null default array[]::text[],
  preferred_entry text not null default 'explore',
  section_order text[] not null default array[]::text[],
  quick_actions text[] not null default array[]::text[],
  home_personalization_enabled boolean not null default true,
  preferences_version integer not null default 1,
  updated_at timestamptz not null default now(),
  -- Account-level setup completion. One terminal fact per person so a second
  -- device recognises an account that already finished (or deliberately
  -- skipped) setup instead of offering first-run onboarding again. Setup has
  -- its own timestamp: editing Home preferences must not make setup look newer.
  -- `not-started` rows carry no timestamp and are read as "nothing known".
  setup_status text not null default 'not-started'
    check (setup_status in ('not-started', 'completed', 'skipped')),
  setup_completed_at timestamptz,
  setup_skipped_at timestamptz,
  setup_version integer not null default 1,
  setup_updated_at timestamptz
);

create table if not exists public.recent_content (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  ref_id text not null,
  title text not null,
  subtitle text,
  tab text not null,
  progress_ref text,
  opened_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- media_progress is already keyed by (user_id, media_id), which is the
-- conflict target for its upsert; no extra uniqueness is needed.
create table if not exists public.media_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id text not null,
  media_type text not null,
  content_ref_type text,
  content_ref_id text,
  position_seconds double precision not null default 0,
  duration_seconds double precision,
  completed boolean not null default false,
  playback_rate double precision,
  updated_at timestamptz not null default now(),
  primary key (user_id, media_id)
);

-- One row per person per item. The client keys recent content by
-- (kind, ref_id) locally, so the remote table must agree: this unique index is
-- the conflict target the transport upserts on, and it is what makes a retried
-- or replayed upload idempotent instead of appending a duplicate.
delete from public.recent_content a
  using public.recent_content b
  where a.ctid < b.ctid
    and a.user_id = b.user_id
    and a.kind = b.kind
    and a.ref_id = b.ref_id;

create unique index if not exists recent_content_user_kind_ref_idx
  on public.recent_content(user_id, kind, ref_id);

create index if not exists recent_content_user_opened_idx on public.recent_content(user_id, opened_at desc);
create index if not exists media_progress_user_updated_idx on public.media_progress(user_id, updated_at desc);

alter table public.user_preferences enable row level security;
alter table public.recent_content enable row level security;
alter table public.media_progress enable row level security;

-- user_preferences: read + write only your own row.
drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own"
  on public.user_preferences
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own"
  on public.user_preferences
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own"
  on public.user_preferences
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- recent_content: full owner-only management (bounded client-side).
drop policy if exists "recent_content_select_own" on public.recent_content;
create policy "recent_content_select_own"
  on public.recent_content
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "recent_content_insert_own" on public.recent_content;
create policy "recent_content_insert_own"
  on public.recent_content
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "recent_content_update_own" on public.recent_content;
create policy "recent_content_update_own"
  on public.recent_content
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "recent_content_delete_own" on public.recent_content;
create policy "recent_content_delete_own"
  on public.recent_content
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- media_progress: upsert your own rows; reads are owner-only.
drop policy if exists "media_progress_select_own" on public.media_progress;
create policy "media_progress_select_own"
  on public.media_progress
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "media_progress_insert_own" on public.media_progress;
create policy "media_progress_insert_own"
  on public.media_progress
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "media_progress_update_own" on public.media_progress;
create policy "media_progress_update_own"
  on public.media_progress
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "media_progress_delete_own" on public.media_progress;
create policy "media_progress_delete_own"
  on public.media_progress
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Data API access. RLS decides which ROWS are visible; these grants decide
-- whether the roles may touch the tables at all. Supabase's default privileges
-- normally cover tables created in `public`, but a hand-written migration must
-- not depend on that: without the grant the client fails with a permission
-- error that looks nothing like an RLS problem. `anon` gets nothing here —
-- signed-out visitors keep their state locally and never upload.
grant select, insert, update, delete on public.user_preferences to authenticated;
grant select, insert, update, delete on public.recent_content to authenticated;
grant select, insert, update, delete on public.media_progress to authenticated;
revoke all on public.user_preferences from anon;
revoke all on public.recent_content from anon;
revoke all on public.media_progress from anon;
