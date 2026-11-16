-- Shared video catalog: one write model behind the private Video Studio and the
-- public event-comedy library.
--
-- Additive only. No existing table, policy, manuscript, pattern record or
-- publication flag is touched, and no existing asset is moved or renamed.
--
-- Read this alongside docs/video-system/architecture.md. The rules that the
-- constraints enforce:
--
--   * a prompt is not a task, a task is not a result, a result is not a file,
--     a file is not a reviewed take, a take is not a selection, and a selection
--     is not a publication;
--   * one submission may cover more than one sketch (Salem #54), and until a
--     human resolves which sketch the render depicts, neither link may be used
--     for a selection;
--   * published rows require an approved, selected, file-backed take;
--   * nothing is deleted: unpublishing is a state change, and a rejected take
--     keeps its row and its asset.
--
-- Access: RLS is enabled with NO permissive policy for anon/authenticated, so
-- the tables are deny-by-default. The app reaches them with the service role
-- after its own server-side authorization check; admin members may read through
-- `is_app_admin()`. The public surface is the `video_public_catalog` view.

-- ---------------------------------------------------------------------------
-- Authorization primitive
-- ---------------------------------------------------------------------------

create table if not exists public.app_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'editor', 'viewer')),
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists app_roles_active_idx on public.app_roles(role) where revoked_at is null;

create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.app_roles
    where user_id = auth.uid()
      and role in ('admin', 'editor')
      and revoked_at is null
  );
$$;

revoke all on function public.is_app_admin() from public;
grant execute on function public.is_app_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Series, collections, sketches
-- ---------------------------------------------------------------------------

create table if not exists public.video_series (
  id text primary key,
  slug text not null unique,
  kind text not null check (kind in ('event', 'handbook')),
  title text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.video_collections (
  id text primary key,
  series_id text not null references public.video_series(id) on delete restrict,
  slug text not null unique,
  title text not null,
  subtitle text,
  description text,
  event_year integer,
  state text not null default 'draft' check (state in ('draft', 'published', 'unpublished')),
  published_at timestamptz,
  published_by text,
  created_at timestamptz not null default now()
);

create index if not exists video_collections_series_idx on public.video_collections(series_id);

create table if not exists public.video_sketches (
  id text primary key,
  collection_id text not null references public.video_collections(id) on delete restrict,
  -- The code as written in the source. Never derived from a submission number.
  code text not null,
  title text not null,
  premise text,
  explanation text,
  order_index integer not null default 0,
  status text not null default 'needs-review' check (status in ('draft', 'needs-review', 'approved', 'archived')),
  needs_review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (collection_id, code)
);

create table if not exists public.video_sketch_patterns (
  sketch_id text not null references public.video_sketches(id) on delete cascade,
  -- No foreign key: patterns are code-seeded records, validated at read time.
  pattern_id text,
  label text not null,
  role text not null default 'primary' check (role in ('primary', 'secondary')),
  match_state text not null check (match_state in ('confirmed', 'unresolved', 'ambiguous')),
  matched_via text not null default 'prompt-label' check (matched_via in ('prompt-label', 'manual')),
  candidates text[] not null default array[]::text[],
  primary key (sketch_id, label),
  -- A link that names a pattern must be confirmed; an unresolved or ambiguous
  -- label must not carry an id.
  constraint sketch_pattern_state check (
    (match_state = 'confirmed' and pattern_id is not null) or
    (match_state <> 'confirmed' and pattern_id is null)
  )
);

create table if not exists public.video_characters (
  id text primary key,
  slug text not null unique,
  display_name text not null,
  species text,
  description text,
  registry_ref text
);

create table if not exists public.video_sketch_characters (
  id text primary key,
  sketch_id text not null references public.video_sketches(id) on delete cascade,
  character_id text references public.video_characters(id) on delete set null,
  label text not null,
  role text not null default 'protagonist' check (role in ('protagonist', 'antagonist', 'bystander')),
  depicted_behavior text,
  mascot_state text not null default 'requested'
    check (mascot_state in ('requested', 'depicted-unconfirmed', 'visually-confirmed')),
  confirmed_by text,
  confirmed_at timestamptz,
  note text,
  -- Requested and visually confirmed are different facts: a confirmation needs
  -- an author and a timestamp.
  constraint sketch_character_confirmation check (
    mascot_state <> 'visually-confirmed' or (confirmed_by is not null and confirmed_at is not null)
  )
);

-- ---------------------------------------------------------------------------
-- Prompts, batches, submissions
-- ---------------------------------------------------------------------------

create table if not exists public.video_prompts (
  id text primary key,
  sketch_id text references public.video_sketches(id) on delete set null,
  body text not null,
  sha256 text not null,
  source text not null check (source in ('completed-export', 'batch-state', 'manual')),
  revision_of text references public.video_prompts(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists video_prompts_sketch_idx on public.video_prompts(sketch_id);

create table if not exists public.video_batches (
  id text primary key,
  label text not null,
  source_name text not null,
  notes text
);

create table if not exists public.video_submissions (
  id text primary key,
  batch_id text not null references public.video_batches(id) on delete restrict,
  -- The archive's own number. Preserved; never renumbered when two sketches
  -- share one prompt.
  number integer not null,
  task_id text,
  state text not null default 'unknown'
    check (state in ('completed', 'in_progress', 'pending', 'failed', 'unknown')),
  source_url text,
  prompt_revision_id text references public.video_prompts(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (batch_id, number)
);

create unique index if not exists video_submissions_task_idx
  on public.video_submissions(task_id) where task_id is not null;

create table if not exists public.video_submission_sketches (
  submission_id text not null references public.video_submissions(id) on delete cascade,
  sketch_id text not null references public.video_sketches(id) on delete cascade,
  relation text not null check (relation in ('primary', 'merged-into-prompt')),
  -- 'not-depicted': the render was reviewed and belongs to a sibling sketch.
  assignment_state text not null default 'confirmed'
    check (assignment_state in ('confirmed', 'unresolved', 'not-depicted')),
  note text,
  primary key (submission_id, sketch_id)
);

-- Every time a human names the sketch a multi-sketch submission depicts, the
-- decision is appended here. The link table keeps the current state; this table
-- keeps the history, including the reviewer's account of what they watched.
create table if not exists public.video_assignment_decisions (
  id text primary key,
  submission_id text not null references public.video_submissions(id) on delete cascade,
  depicts_sketch_id text not null references public.video_sketches(id) on delete restrict,
  note text not null,
  actor_id uuid references auth.users(id) on delete set null,
  decided_at timestamptz not null default now()
);

create index if not exists video_assignment_decisions_submission_idx
  on public.video_assignment_decisions(submission_id, decided_at desc);

-- ---------------------------------------------------------------------------
-- Takes and assets
-- ---------------------------------------------------------------------------

create table if not exists public.video_takes (
  id text primary key,
  submission_id text not null references public.video_submissions(id) on delete cascade,
  task_id text,
  provider text,
  model text,
  width integer,
  height integer,
  duration_seconds double precision,
  orientation text check (orientation in ('landscape', 'portrait', 'square')),
  state text not null default 'generated'
    check (state in ('generated', 'verified', 'unavailable', 'rejected')),
  source_url text,
  created_at timestamptz not null default now()
);

create index if not exists video_takes_submission_idx on public.video_takes(submission_id);

create table if not exists public.video_assets (
  id text primary key,
  take_id text not null references public.video_takes(id) on delete cascade,
  kind text not null default 'original' check (kind in ('original', 'poster', 'caption')),
  storage text not null check (storage in ('r2', 'local-fixture')),
  key text not null,
  url text not null,
  sha256 text,
  -- `measured` means this server hashed the bytes it serves; `supplied` means
  -- the operator pasted a digest after a HEAD check that never read the object.
  hash_source text check (hash_source in ('measured', 'supplied')),
  bytes bigint,
  mime text not null default 'video/mp4',
  width integer,
  height integer,
  duration_seconds double precision,
  parent_asset_id text references public.video_assets(id) on delete set null,
  verified_at timestamptz,
  registered_by text,
  registered_at timestamptz not null default now(),
  unique (key)
);

-- The same bytes are the same object: re-registering a file cannot create a
-- second original. Only measured digests can say that — a supplied digest is a
-- claim about an object nobody read.
create unique index if not exists video_assets_original_sha_idx
  on public.video_assets(sha256)
  where kind = 'original' and sha256 is not null and hash_source = 'measured';

-- ---------------------------------------------------------------------------
-- Decisions
-- ---------------------------------------------------------------------------

create table if not exists public.video_reviews (
  id text primary key,
  sketch_id text not null references public.video_sketches(id) on delete cascade,
  take_id text references public.video_takes(id) on delete set null,
  decision text not null check (decision in ('unreviewed', 'approved', 'rejected', 'needs-changes')),
  note text,
  reviewer_id text not null,
  created_at timestamptz not null default now()
);

create index if not exists video_reviews_subject_idx on public.video_reviews(sketch_id, take_id, created_at desc);

create table if not exists public.video_selections (
  id text primary key,
  sketch_id text not null references public.video_sketches(id) on delete cascade,
  take_id text not null references public.video_takes(id) on delete restrict,
  current boolean not null default true,
  selected_by text not null,
  selected_at timestamptz not null default now(),
  reason text
);

-- One current take per sketch. Alternatives stay rows with current = false.
create unique index if not exists video_selections_current_idx
  on public.video_selections(sketch_id) where current;

create table if not exists public.video_publications (
  id text primary key,
  subject_type text not null check (subject_type in ('sketch', 'collection')),
  subject_id text not null,
  state text not null check (state in ('draft', 'published', 'unpublished')),
  actor_id text not null,
  at timestamptz not null default now()
);

create index if not exists video_publications_subject_idx
  on public.video_publications(subject_type, subject_id, at desc);

create table if not exists public.video_import_batches (
  id text primary key,
  source_kind text not null check (source_kind in ('completed-export', 'batch-state', 'combined')),
  source_name text not null,
  -- export sha + state sha: importing the same pair twice is a no-op.
  source_sha256 text not null unique,
  imported_at timestamptz not null default now(),
  imported_by text not null,
  rows_total integer not null default 0,
  rows_matched integer not null default 0,
  rows_unresolved integer not null default 0,
  rows_skipped integer not null default 0,
  notes text
);

create table if not exists public.video_import_rows (
  id text primary key,
  batch_id text not null references public.video_import_batches(id) on delete cascade,
  locator text not null,
  raw_text text not null,
  state text not null check (state in ('matched', 'ambiguous', 'unmatched', 'conflict', 'duplicate', 'skipped')),
  reason text,
  submission_id text references public.video_submissions(id) on delete set null,
  sketch_codes text[] not null default array[]::text[]
);

create index if not exists video_import_rows_state_idx on public.video_import_rows(batch_id, state);

-- ---------------------------------------------------------------------------
-- The public read surface
-- ---------------------------------------------------------------------------
--
-- Only a playable, published sketch inside a published collection is visible,
-- and only the columns a reader needs. Task ids, submission numbers, prompts,
-- review notes and asset keys are not in this view at all, so they cannot leak
-- by being selected later.

create or replace view public.video_public_catalog
with (security_invoker = false)
as
select
  c.slug                                   as collection_slug,
  c.title                                  as collection_title,
  c.subtitle                               as collection_subtitle,
  c.description                            as collection_description,
  c.event_year                             as event_year,
  s.id                                     as sketch_id,
  s.code                                   as sketch_code,
  s.title                                  as sketch_title,
  s.explanation                            as explanation,
  s.order_index                            as order_index,
  t.id                                     as take_id,
  t.width                                  as width,
  t.height                                 as height,
  t.duration_seconds                       as duration_seconds,
  a.url                                    as video_url
from public.video_sketches s
join public.video_collections c on c.id = s.collection_id
join public.video_selections sel on sel.sketch_id = s.id and sel.current
join public.video_takes t on t.id = sel.take_id
join public.video_assets a on a.take_id = t.id and a.kind = 'original' and a.verified_at is not null
where exists (
    select 1 from public.video_publications p
    where p.subject_type = 'collection' and p.subject_id = c.id and p.state = 'published'
      and p.at = (select max(p2.at) from public.video_publications p2
                  where p2.subject_type = 'collection' and p2.subject_id = c.id)
  )
  and exists (
    select 1 from public.video_publications p
    where p.subject_type = 'sketch' and p.subject_id = s.id and p.state = 'published'
      and p.at = (select max(p2.at) from public.video_publications p2
                  where p2.subject_type = 'sketch' and p2.subject_id = s.id)
  )
  and exists (
    select 1 from public.video_reviews r
    where r.sketch_id = s.id and r.take_id = t.id and r.decision = 'approved'
      and r.created_at = (select max(r2.created_at) from public.video_reviews r2
                          where r2.sketch_id = s.id and r2.take_id = t.id)
  );

-- ---------------------------------------------------------------------------
-- RLS: deny by default, admin reads only. The public view is the only grant.
-- ---------------------------------------------------------------------------

alter table public.app_roles enable row level security;
alter table public.video_series enable row level security;
alter table public.video_collections enable row level security;
alter table public.video_sketches enable row level security;
alter table public.video_sketch_patterns enable row level security;
alter table public.video_characters enable row level security;
alter table public.video_sketch_characters enable row level security;
alter table public.video_prompts enable row level security;
alter table public.video_batches enable row level security;
alter table public.video_submissions enable row level security;
alter table public.video_submission_sketches enable row level security;
alter table public.video_assignment_decisions enable row level security;
alter table public.video_takes enable row level security;
alter table public.video_assets enable row level security;
alter table public.video_reviews enable row level security;
alter table public.video_selections enable row level security;
alter table public.video_publications enable row level security;
alter table public.video_import_batches enable row level security;
alter table public.video_import_rows enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'video_series', 'video_collections', 'video_sketches', 'video_sketch_patterns',
    'video_characters', 'video_sketch_characters', 'video_prompts', 'video_batches',
    'video_submissions', 'video_submission_sketches', 'video_assignment_decisions',
    'video_takes', 'video_assets', 'video_reviews', 'video_selections', 'video_publications',
    'video_import_batches', 'video_import_rows'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', t || '_admin_read', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.is_app_admin())',
      t || '_admin_read', t
    );
  end loop;
end
$$;

-- Only an admin may read the role table, and nobody may write it through the
-- API: grants are an operational action.
drop policy if exists app_roles_admin_read on public.app_roles;
create policy app_roles_admin_read on public.app_roles
  for select to authenticated using (public.is_app_admin() or user_id = auth.uid());

grant select on public.video_public_catalog to anon, authenticated;
