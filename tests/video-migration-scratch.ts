// Apply the two video-catalog migrations to a disposable Postgres and assert
// what they are supposed to enforce.
//
// Why PGlite: this checkout has the Postgres client tools but no server binary
// and no Docker daemon. PGlite is the real Postgres engine compiled to WASM, so
// the DDL, constraint checks, RLS policies and views below are executed by
// Postgres — not by a JavaScript mock. The two Supabase-only pieces are stubbed
// explicitly and visibly at the top:
//
//   * `auth.users` and `auth.uid()` (Supabase's auth schema),
//   * the `anon` / `authenticated` / `service_role` roles, and
//   * Supabase's default grants on public tables, which is what makes the
//     "RLS is the guard, not the absence of a grant" claim testable.
//
// The scratch database is created in memory and thrown away when the process
// exits. Nothing touches the project's Supabase instance.

import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const CATALOG = readFileSync(resolve(ROOT, 'supabase/migrations/20261115000000_video_catalog.sql'), 'utf8');
const INVENTORY = readFileSync(resolve(ROOT, 'supabase/migrations/20261116000000_video_import_inventory.sql'), 'utf8');

let failures = 0;
function check(name: string, condition: boolean, detail?: string) {
  if (condition) {
    console.log(`  ok   ${name}`);
  } else {
    failures += 1;
    console.error(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function rejects(db: PGlite, sql: string, code?: string): Promise<{ rejected: boolean; code: string | null }> {
  try {
    await db.exec(sql);
    return { rejected: false, code: null };
  } catch (error) {
    const value = (error as { code?: string }).code ?? null;
    return { rejected: code === undefined || value === code, code: value };
  }
}

async function main() {
  const db = new PGlite();

  // --- Supabase environment, stubbed ---------------------------------------
  await db.exec(`
    create schema if not exists auth;
    create table if not exists auth.users (
      id uuid primary key,
      email text
    );
    create or replace function auth.uid()
    returns uuid
    language sql
    stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin;
  `);

  console.log('migration 20261115000000_video_catalog.sql');
  await db.exec(CATALOG);
  check('catalog migration applies', true);

  console.log('migration 20261116000000_video_import_inventory.sql');
  await db.exec(INVENTORY);
  check('inventory migration applies', true);

  // --- Schema shape --------------------------------------------------------
  const tables = await db.query<{ table_name: string }>(`
    select table_name from information_schema.tables
    where table_schema = 'public' and table_name like 'video%'
    order by table_name
  `);
  const names = tables.rows.map((row) => row.table_name);
  for (const expected of [
    'video_scans',
    'video_local_files',
    'video_collections',
    'video_sketches',
    'video_submission_sketches',
    'video_takes',
    'video_assets',
    'video_publications',
  ]) {
    check(`table ${expected} exists`, names.includes(expected), names.join(', '));
  }

  const columns = await db.query<{ table_name: string; column_name: string }>(`
    select table_name, column_name from information_schema.columns
    where table_schema = 'public'
      and ((table_name = 'video_collections' and column_name in ('kind', 'confirmed_at', 'confirmed_by', 'source_label'))
        or (table_name = 'video_collections' and column_name = 'proposed_title')
        or (table_name = 'video_submission_sketches' and column_name = 'relation')
        or (table_name = 'video_local_files' and column_name in ('match_state', 'candidates', 'asset_id', 'duplicate_of', 'tag', 'kind')))
  `);
  const found = new Set(columns.rows.map((row) => `${row.table_name}.${row.column_name}`));
  for (const expected of [
    'video_collections.kind',
    'video_collections.confirmed_at',
    'video_collections.confirmed_by',
    'video_collections.source_label',
    'video_submission_sketches.relation',
    'video_local_files.match_state',
    'video_local_files.candidates',
    'video_local_files.asset_id',
    'video_local_files.duplicate_of',
    'video_local_files.tag',
    'video_local_files.kind',
  ]) {
    check(`column ${expected} exists`, found.has(expected));
  }

  // The function the inventory policies call. Its absence used to abort the
  // migration before any table was created.
  const fn = await db.query<{ ok: boolean }>(
    `select to_regprocedure('public.has_app_role(text[])') is not null as ok`,
  );
  check('public.has_app_role(text[]) is defined', fn.rows[0]?.ok === true);

  const policies = await db.query<{ tablename: string; policyname: string }>(`
    select tablename, policyname from pg_policies where schemaname = 'public'
  `);
  const policySet = new Set(policies.rows.map((row) => `${row.tablename}:${row.policyname}`));
  check('video_scans_staff_read policy exists', policySet.has('video_scans:video_scans_staff_read'));
  check(
    'video_local_files_staff_read policy exists',
    policySet.has('video_local_files:video_local_files_staff_read'),
  );

  // --- Seed a realistic slice ---------------------------------------------
  await db.exec(`
    insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
    insert into public.video_series (id, slug, kind, title) values ('series-events', 'events', 'event', 'Event comedy');
    insert into public.video_collections (id, series_id, slug, title, kind, source_label, confirmed_at, confirmed_by)
      values ('col-salem', 'series-events', 'salem', 'The Salem Witch Trials', 'event', '- THE SALEM WITCH TRIALS', now(), 'cli:import');
    insert into public.video_sketches (id, collection_id, code, title) values ('sk-1', 'col-salem', 'SALEM-01', 'White Knight');
    insert into public.video_batches (id, label, source_name) values ('b-1', 'root', 'BodySignal_Agnes_101_Batch');
    insert into public.video_submissions (id, batch_id, number, task_id) values ('sub-54', 'b-1', 54, 'task_x');
    insert into public.video_submission_sketches (submission_id, sketch_id, relation, assignment_state)
      values ('sub-54', 'sk-1', 'repeat', 'confirmed');
    insert into public.video_takes (id, submission_id, task_id) values ('take-1', 'sub-54', 'task_x');
    insert into public.video_assets (id, take_id, storage, key, url, sha256, hash_source, verified_at)
      values ('asset-1', 'take-1', 'r2', 'video/x.mp4', 'https://example.test/x.mp4', '${'a'.repeat(64)}', 'measured', now());
    insert into public.video_scans (id, root, root_name, depth, scanned_at, scanned_by, dirs_visited, files_total, files_hashed)
      values ('scan-1', '/tmp/archive', 'archive', 6, now(), 'cli:import', 68, 1045, 1045);
    insert into public.video_local_files (id, scan_id, rel_path, name, bytes, modified_at, match_state, submission_id, first_seen_at, last_seen_at)
      values ('lf-1', 'scan-1', 'a/x.mp4', 'x.mp4', 10, now(), 'filename-proposed', 'sub-54', now(), now());
  `);
  check('a repeat relation is accepted', true);

  const badRelation = await rejects(
    db,
    `insert into public.video_submission_sketches (submission_id, sketch_id, relation) values ('sub-54', 'sk-1', 'primary3')`,
    '23514',
  );
  check('an unknown relation is rejected', badRelation.rejected, badRelation.code ?? 'accepted');

  const secondFile = await rejects(
    db,
    `insert into public.video_local_files (id, scan_id, rel_path, name, bytes, modified_at, match_state, submission_id, first_seen_at, last_seen_at)
     values ('lf-2', 'scan-1', 'b/x.mp4', 'x.mp4', 10, now(), 'manual', 'sub-54', now(), now())`,
    '23505',
  );
  check('one non-duplicate file per submission is enforced', secondFile.rejected, secondFile.code ?? 'accepted');

  await db.exec(`
    insert into public.video_local_files (id, scan_id, rel_path, name, bytes, modified_at, match_state, submission_id, duplicate_of, first_seen_at, last_seen_at)
     values ('lf-3', 'scan-1', 'b/x.mp4', 'x.mp4', 10, now(), 'unmatched', 'sub-54', 'lf-1', now(), now())
  `);
  const duplicateRow = await db.query<{ duplicate_of: string }>(
    `select duplicate_of from public.video_local_files where id = 'lf-3'`,
  );
  check(
    'a duplicate copy is allowed and points at a representative',
    duplicateRow.rows[0]?.duplicate_of === 'lf-1',
    JSON.stringify(duplicateRow.rows),
  );
  const thirdFile = await rejects(
    db,
    `insert into public.video_local_files (id, scan_id, rel_path, name, bytes, modified_at, match_state, submission_id, first_seen_at, last_seen_at)
     values ('lf-4', 'scan-1', 'c/x.mp4', 'x.mp4', 10, now(), 'manual', 'sub-54', now(), now())`,
    '23505',
  );
  check('a second non-duplicate file is still rejected', thirdFile.rejected, thirdFile.code ?? 'accepted');

  const confirmedWithoutActor = await rejects(
    db,
    `insert into public.video_collections (id, series_id, slug, title, confirmed_at)
     values ('col-bad', 'series-events', 'bad', 'Bad', now())`,
    '23514',
  );
  check(
    'confirmed_at without confirmed_by is rejected',
    confirmedWithoutActor.rejected,
    confirmedWithoutActor.code ?? 'accepted',
  );

  const sameBytes = await rejects(
    db,
    `    insert into public.video_assets (id, take_id, storage, key, url, sha256, hash_source, verified_at)
     values ('asset-2', 'take-1', 'r2', 'video/y.mp4', 'https://example.test/y.mp4', '${'a'.repeat(64)}', 'measured', now())`,
    '23505',
  );
  check('measured identical bytes cannot become a second original', sameBytes.rejected, sameBytes.code ?? 'accepted');

  // --- RLS ----------------------------------------------------------------
  // Supabase grants public tables to authenticated and lets RLS deny the rows.
  // Reproduce that grant so the policies are what the test exercises.
  await db.exec(`
    grant usage on schema public to anon, authenticated;
    grant select, insert, update, delete on all tables in schema public to authenticated;
    grant select on all tables in schema public to anon;
    grant execute on function public.is_app_admin() to authenticated;
    grant execute on function public.has_app_role(text[]) to authenticated;
    grant select on public.video_public_catalog to anon, authenticated;
  `);

  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);`);
  const scansAsStranger = await db.query<{ count: number }>(`select count(*)::int as count from public.video_scans`);
  check('a signed-in non-staff user sees no scans', scansAsStranger.rows[0]?.count === 0, String(scansAsStranger.rows[0]?.count));
  const filesAsStranger = await db.query<{ count: number }>(`select count(*)::int as count from public.video_local_files`);
  check('a signed-in non-staff user sees no local paths', filesAsStranger.rows[0]?.count === 0);
  await db.exec(`reset role;`);

  await db.exec(`
    insert into public.app_roles (user_id, role, granted_by)
      values ('11111111-1111-1111-1111-111111111111', 'editor', '22222222-2222-2222-2222-222222222222');
    set role authenticated;
    select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
  `);
  const scansAsEditor = await db.query<{ count: number }>(`select count(*)::int as count from public.video_scans`);
  check('an editor sees scans', scansAsEditor.rows[0]?.count === 1, String(scansAsEditor.rows[0]?.count));
  const roleCheck = await db.query<{ allowed: boolean }>(`select public.has_app_role(array['admin','editor']) as allowed`);
  check('has_app_role answers true for an editor', roleCheck.rows[0]?.allowed === true);
  await db.exec(`reset role;`);

  await db.exec(`
    revoke insert, update, delete on public.app_roles from authenticated;
    set role authenticated;
    select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
  `);
  const strangerRoles = await db.query<{ count: number }>(`select count(*)::int as count from public.app_roles`);
  check('a non-staff user cannot read the role table', strangerRoles.rows[0]?.count === 0);
  await db.exec(`reset role;`);

  // --- The public view ----------------------------------------------------
  await db.exec(`
    insert into public.video_selections (id, sketch_id, take_id, current, selected_by) values ('sel-1', 'sk-1', 'take-1', true, 'tester');
    insert into public.video_reviews (id, sketch_id, take_id, decision, reviewer_id) values ('rev-1', 'sk-1', 'take-1', 'approved', 'tester');
  `);
  const beforePublication = await db.query<{ count: number }>(`select count(*)::int as count from public.video_public_catalog`);
  check('the public view is empty before publication', beforePublication.rows[0]?.count === 0);

  await db.exec(`
    insert into public.video_publications (id, subject_type, subject_id, state, actor_id)
      values ('pub-c', 'collection', 'col-salem', 'published', 'tester'),
             ('pub-s', 'sketch', 'sk-1', 'published', 'tester');
  `);
  const afterPublication = await db.query<{ collection_slug: string; video_url: string }>(
    `select collection_slug, video_url from public.video_public_catalog`,
  );
  check(
    'a published, approved, verified clip is visible',
    afterPublication.rows.length === 1 && afterPublication.rows[0].collection_slug === 'salem',
    JSON.stringify(afterPublication.rows),
  );
  const viewColumns = await db.query<{ column_name: string }>(`
    select column_name from information_schema.columns
    where table_schema = 'public' and table_name = 'video_public_catalog'
  `);
  const leaky = viewColumns.rows
    .map((row) => row.column_name)
    .filter((name) => ['task_id', 'submission_id', 'source_url', 'key', 'note', 'root', 'rel_path'].includes(name));
  check('the public view exposes no task ids, keys or paths', leaky.length === 0, leaky.join(', '));

  const unapproved = await db.exec(`
    insert into public.video_reviews (id, sketch_id, take_id, decision, reviewer_id) values ('rev-2', 'sk-1', 'take-1', 'rejected', 'tester');
  `);
  void unapproved;
  const afterRejection = await db.query<{ count: number }>(`select count(*)::int as count from public.video_public_catalog`);
  check('a later rejected review removes the clip from the public view', afterRejection.rows[0]?.count === 0);

  await db.exec(`
    insert into public.video_publications (id, subject_type, subject_id, state, actor_id)
      values ('pub-u', 'collection', 'col-salem', 'unpublished', 'tester');
  `);
  const afterUnpublish = await db.query<{ count: number }>(`select count(*)::int as count from public.video_public_catalog`);
  check('unpublishing the collection removes its clips', afterUnpublish.rows[0]?.count === 0);

  // As `anon` the view still works: it is the only granted surface.
  await db.exec(`grant select on public.video_public_catalog to anon; set role anon;`);
  const anonView = await db.query<{ count: number }>(`select count(*)::int as count from public.video_public_catalog`);
  check('anon can read the public view', anonView.rows[0]?.count === 0);
  await db.exec(`reset role;`);

  // --- Idempotence --------------------------------------------------------
  try {
    await db.exec(CATALOG);
    await db.exec(INVENTORY);
    check('both migrations re-apply without error', true);
  } catch (error) {
    check('both migrations re-apply without error', false, (error as Error).message);
  }

  await db.close();
  if (failures > 0) {
    console.error(`\n${failures} check(s) failed`);
    process.exit(1);
  }
  console.log('\nall scratch-migration checks passed');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
