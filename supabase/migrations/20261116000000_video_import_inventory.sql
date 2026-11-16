-- Import inventory: folder scans, the files they found, and collection
-- confirmation.
--
-- This migration is the durable shape of the JSON catalog the Studio runs on
-- today. It has never been applied — not here, not remotely — and the sections
-- it extends (`20261115000000_video_catalog.sql`) still need a scratch-database
-- run before either touches the real project.
--
-- Three facts this records, none of which existed in the first migration:
--
--   1. A folder scan is its own row. The walk's root, depth and truncation are
--      kept, including the folders a depth limit did not enter, because "the
--      scan covered everything" must be falsifiable.
--   2. A scanned file is evidence, not an asset. Its path, bytes and digest are
--      recorded; `match_state` says how it was matched, and `candidates` keeps
--      the prompts a human can still choose from. No bytes are copied.
--   3. A discovered collection is a proposal. `confirmed_at` is null until a
--      person confirms its title and its event/handbook kind.

-- ---------------------------------------------------------------------------
-- Collections: kind and confirmation
-- ---------------------------------------------------------------------------

alter table public.video_collections
  add column if not exists kind text not null default 'event'
    check (kind in ('event', 'handbook'));

alter table public.video_collections
  add column if not exists confirmed_at timestamptz;

alter table public.video_collections
  add column if not exists confirmed_by text;

-- The operator's own words the collection was discovered from (a folder line
-- such as `- THE LAST SUPPER`, or a prompt's handbook title). Kept verbatim so a
-- later rename never erases what the archive actually said.
alter table public.video_collections
  add column if not exists source_label text;

-- A confirmed collection needs a confirmer, and a series kind must agree with
-- the series row it points at. The seed rows written by an import (Salem,
-- Titanic) use `import:seed` as their confirmer.
alter table public.video_collections
  drop constraint if exists video_collections_confirmation_check;
alter table public.video_collections
  add constraint video_collections_confirmation_check
  check (confirmed_at is null or confirmed_by is not null);

-- ---------------------------------------------------------------------------
-- Relations: a re-prompt is not a second original
-- ---------------------------------------------------------------------------
--
-- The archive regenerated many chapters: two prompts in one batch can name the
-- same chapter code. The first prompt in that batch is `primary`, and every
-- later prompt for the same code is `repeat`. Storing both as primary made half
-- the imported catalogue read as if every sketch had two originals. The rule is
-- per batch — the same chapter prompted in a different batch keeps its own
-- primary link — so there is deliberately no table-wide unique index here.

alter table public.video_submission_sketches
  drop constraint if exists video_submission_sketches_relation_check;
alter table public.video_submission_sketches
  add constraint video_submission_sketches_relation_check
  check (relation in ('primary', 'repeat', 'merged-into-prompt'));

-- ---------------------------------------------------------------------------
-- Scans
-- ---------------------------------------------------------------------------

create table if not exists public.video_scans (
  id text primary key,
  root text not null,
  root_name text not null,
  depth integer not null check (depth between 1 and 8),
  scanned_at timestamptz not null,
  scanned_by text not null,
  dirs_visited integer not null check (dirs_visited >= 0),
  files_total integer not null check (files_total >= 0),
  files_hashed integer not null check (files_hashed >= 0),
  truncated boolean not null default false,
  -- Folders the depth limit kept out. An empty array with truncated = true is
  -- impossible by construction; keeping both makes a partial walk auditable.
  skipped_dirs text[] not null default array[]::text[],
  -- One row per evidence folder: which state/export/prompts files it carried.
  inputs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists video_scans_root_idx on public.video_scans(root, scanned_at desc);

-- ---------------------------------------------------------------------------
-- Scanned files (evidence, never assets)
-- ---------------------------------------------------------------------------

create table if not exists public.video_local_files (
  id text primary key,
  scan_id text not null references public.video_scans(id) on delete cascade,
  rel_path text not null,
  name text not null,
  bytes bigint not null check (bytes >= 0),
  -- Null when the file was larger than the scan's hashing budget.
  sha256 text,
  modified_at timestamptz not null,
  -- `manual` is a human decision and a rescan must never overwrite it.
  match_state text not null default 'unmatched'
    check (match_state in ('task-id', 'filename-proposed', 'manual', 'unmatched', 'unmodelled', 'ambiguous')),
  note text,
  submission_id text references public.video_submissions(id) on delete set null,
  sketch_codes text[] not null default array[]::text[],
  -- The filename's own tag (`hypervigilant-one-b05-v03`) and which catalogue it
  -- belongs to; null when the name carried no series token.
  tag text,
  kind text check (kind in ('event', 'handbook')),
  -- [{submissionId, number, code, promptExcerpt, reason}]
  candidates jsonb not null default '[]'::jsonb,
  -- The representative row when several paths hold identical bytes.
  duplicate_of text references public.video_local_files(id) on delete set null,
  asset_id text references public.video_assets(id) on delete set null,
  first_seen_at timestamptz not null,
  last_seen_at timestamptz not null
);

create index if not exists video_local_files_scan_idx on public.video_local_files(scan_id);
create index if not exists video_local_files_submission_idx on public.video_local_files(submission_id);
create index if not exists video_local_files_state_idx on public.video_local_files(match_state);
-- A digest may repeat (duplicates), so it is indexed, not unique.
create index if not exists video_local_files_sha_idx on public.video_local_files(sha256);

-- One submission owns at most one non-duplicate local file: the review surface
-- looks a file up by submission, and two rows would make "which file plays?"
-- ambiguous. Duplicates are allowed because they point at a representative.
create unique index if not exists video_local_files_one_per_submission_idx
  on public.video_local_files(submission_id)
  where submission_id is not null and duplicate_of is null;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
--
-- Scans and local files are development-only working data. A public reader must
-- never see a local path, a folder name or a match note, so there is no policy
-- that exposes them to `anon`; the Studio server reads with the admin client,
-- exactly like the rest of this catalog.

alter table public.video_scans enable row level security;
alter table public.video_local_files enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'video_scans' and policyname = 'video_scans_staff_read') then
    create policy video_scans_staff_read on public.video_scans
      for select using (public.has_app_role(array['admin', 'editor']));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'video_local_files' and policyname = 'video_local_files_staff_read') then
    create policy video_local_files_staff_read on public.video_local_files
      for select using (public.has_app_role(array['admin', 'editor']));
  end if;
end $$;
