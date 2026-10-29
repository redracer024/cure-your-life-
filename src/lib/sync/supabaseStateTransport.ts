// The only module that knows about supabase-js for cross-device state.
//
// Everything about *conflict policy* lives in `crossDeviceState.ts`, which takes
// this interface as a parameter. This file is deliberately thin: read a row,
// write a row, report whether the write landed. It never decides a winner.
//
// Safety notes:
//  * Every read is filtered by `user_id` and every write sets `user_id` from the
//    authenticated session's own id. The RLS policies in
//    `supabase/migrations/20261016000000_add_cross_device_state.sql` enforce the
//    same thing server-side, so a spoofed id would be rejected rather than
//    trusted.
//  * Writes are upserts on the table's real conflict target
//    (`user_preferences` → user_id, `media_progress` → (user_id, media_id),
//    `recent_content` → (user_id, kind, ref_id)), which makes a retried upload
//    idempotent instead of duplicating a row.
//  * A failed READ is reported as `{ ok: false }`, never as `null` / `[]`.
//    "The account has no row" and "the request failed" are different facts, and
//    the reconcile policy answers the first one by uploading local state.
//  * When Supabase is not configured the transport reports `isAvailable()`
//    false and the callers degrade to local-only. Nothing throws at import time,
//    so the app still boots with no env file.

import { isDevRuntime } from '../env';
import { isSupabaseConfigured, supabase } from '../supabaseClient';
import type {
  CrossDeviceTransport,
  RemoteHomePreferences,
  RemoteMediaProgressRow,
  RemoteRead,
  RemoteRecentContentRow,
  RemoteSetupState,
} from './crossDeviceState';

const USER_PREFERENCES_TABLE = 'user_preferences';
const RECENT_CONTENT_TABLE = 'recent_content';
const MEDIA_PROGRESS_TABLE = 'media_progress';

/** Number of recent rows a device will read back; mirrors the local cap. */
const RECENT_READ_LIMIT = 12;

function failedRead(operation: string, error: unknown): { ok: false } {
  fail(operation, error);
  return { ok: false };
}

function fail(operation: string, error: unknown): false {
  // Development diagnostics only. Callers already turn a failure into a visible
  // "will retry" state, so production stays silent instead of writing warnings
  // on every offline moment. Never log row contents: these rows are private.
  if (isDevRuntime()) {
    console.warn(`[cross-device-sync] ${operation} failed`, error instanceof Error ? error.message : 'unknown error');
  }
  return false;
}

export function createSupabaseStateTransport(): CrossDeviceTransport {
  return {
    isAvailable: () => isSupabaseConfigured && supabase !== null,

    async fetchHomePreferences(userId: string): Promise<RemoteRead<RemoteHomePreferences | null>> {
      if (!supabase) return { ok: false };
      const { data, error } = await supabase
        .from(USER_PREFERENCES_TABLE)
        .select('focus_areas, preferred_entry, preferences_version, updated_at')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) return failedRead('read home preferences', error);
      if (!data) return { ok: true, data: null };
      return {
        ok: true,
        data: {
          focusAreas: data.focus_areas ?? [],
          preferredEntry: data.preferred_entry,
          preferencesVersion: data.preferences_version,
          updatedAt: data.updated_at,
        },
      };
    },

    async upsertHomePreferences(userId: string, value: RemoteHomePreferences): Promise<boolean> {
      if (!supabase) return false;
      const { error } = await supabase
        .from(USER_PREFERENCES_TABLE)
        .upsert({
          user_id: userId,
          focus_areas: value.focusAreas,
          preferred_entry: value.preferredEntry,
          preferences_version: value.preferencesVersion,
          updated_at: value.updatedAt,
        }, { onConflict: 'user_id' });
      if (error) return fail('write home preferences', error);
      return true;
    },

    async fetchSetupState(userId: string): Promise<RemoteRead<RemoteSetupState | null>> {
      if (!supabase) return { ok: false };
      const { data, error } = await supabase
        .from(USER_PREFERENCES_TABLE)
        .select('setup_status, setup_completed_at, setup_skipped_at, setup_version, setup_updated_at')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) return failedRead('read setup status', error);
      // No row, or a row that never recorded setup: the account knows nothing.
      // That is a fact, not a failure, so it is reported as empty data.
      if (!data) return { ok: true, data: null };
      const status = data.setup_status;
      if (status !== 'completed' && status !== 'skipped') return { ok: true, data: null };
      // `setup_updated_at` is the ordering column for this concern. A row whose
      // setup was never written has no timestamp and is treated as "nothing
      // known", never as "setup incomplete".
      if (typeof data.setup_updated_at !== 'string') return { ok: true, data: null };
      return {
        ok: true,
        data: {
          status,
          ...(data.setup_completed_at ? { completedAt: data.setup_completed_at } : {}),
          ...(data.setup_skipped_at ? { skippedAt: data.setup_skipped_at } : {}),
          setupVersion: typeof data.setup_version === 'number' ? data.setup_version : 1,
          updatedAt: data.setup_updated_at,
        },
      };
    },

    async upsertSetupState(userId: string, value: RemoteSetupState): Promise<boolean> {
      if (!supabase) return false;
      // The caller only reaches this write after Home preferences are known to
      // be in the account (see `syncAccountState`), so this normally UPDATES an
      // existing row rather than inserting one with default preferences.
      const { error } = await supabase
        .from(USER_PREFERENCES_TABLE)
        .upsert({
          user_id: userId,
          setup_status: value.status,
          setup_completed_at: value.completedAt ?? null,
          setup_skipped_at: value.skippedAt ?? null,
          setup_version: value.setupVersion,
          setup_updated_at: value.updatedAt,
        }, { onConflict: 'user_id' });
      if (error) return fail('write setup status', error);
      return true;
    },

    async fetchMediaProgress(userId: string): Promise<RemoteRead<RemoteMediaProgressRow[]>> {
      if (!supabase) return { ok: false };
      const { data, error } = await supabase
        .from(MEDIA_PROGRESS_TABLE)
        .select('media_id, media_type, content_ref_type, content_ref_id, position_seconds, duration_seconds, completed, playback_rate, updated_at')
        .eq('user_id', userId);
      if (error) return failedRead('read media progress', error);
      const rows = (data ?? []).map((row) => ({
        id: `mp_${String(row.media_id).replace(/[^a-zA-Z0-9_-]/g, '-')}`,
        mediaId: row.media_id,
        mediaType: row.media_type,
        ...(row.content_ref_type && row.content_ref_id
          ? { contentRef: { type: row.content_ref_type, id: row.content_ref_id } }
          : {}),
        positionSeconds: row.position_seconds,
        ...(row.duration_seconds === null ? {} : { durationSeconds: row.duration_seconds }),
        completed: row.completed,
        ...(row.playback_rate === null ? {} : { playbackRate: row.playback_rate }),
        updatedAt: row.updated_at,
        ownerId: userId,
      })) as RemoteMediaProgressRow[];
      return { ok: true, data: rows };
    },

    async upsertMediaProgress(userId: string, row: RemoteMediaProgressRow): Promise<boolean> {
      if (!supabase) return false;
      const { error } = await supabase
        .from(MEDIA_PROGRESS_TABLE)
        .upsert({
          user_id: userId,
          media_id: row.mediaId,
          media_type: row.mediaType,
          content_ref_type: row.contentRef?.type ?? null,
          content_ref_id: row.contentRef?.id ?? null,
          position_seconds: row.positionSeconds,
          duration_seconds: row.durationSeconds ?? null,
          completed: row.completed,
          playback_rate: row.playbackRate ?? null,
          updated_at: row.updatedAt,
        }, { onConflict: 'user_id,media_id' });
      if (error) return fail('write media progress', error);
      return true;
    },

    async fetchRecentContent(userId: string): Promise<RemoteRead<RemoteRecentContentRow[]>> {
      if (!supabase) return { ok: false };
      const { data, error } = await supabase
        .from(RECENT_CONTENT_TABLE)
        .select('kind, ref_id, title, subtitle, tab, progress_ref, opened_at')
        .eq('user_id', userId)
        .order('opened_at', { ascending: false })
        .limit(RECENT_READ_LIMIT);
      if (error) return failedRead('read recent content', error);
      const rows = (data ?? []).map((row) => ({
        kind: row.kind,
        refId: row.ref_id,
        title: row.title,
        ...(row.subtitle ? { subtitle: row.subtitle } : {}),
        tab: row.tab,
        ...(row.progress_ref ? { progressRef: row.progress_ref } : {}),
        openedAt: row.opened_at,
      })) as RemoteRecentContentRow[];
      return { ok: true, data: rows };
    },

    async deleteRecentContent(userId: string): Promise<boolean> {
      if (!supabase) return false;
      // `eq('user_id')` is belt-and-braces: RLS already restricts the delete to
      // the caller's own rows, and deleting across owners must never be possible
      // even if a caller passes the wrong id.
      const { error } = await supabase.from(RECENT_CONTENT_TABLE).delete().eq('user_id', userId);
      if (error) return fail('clear recent content', error);
      return true;
    },

    async deleteMediaProgress(userId: string): Promise<boolean> {
      if (!supabase) return false;
      const { error } = await supabase.from(MEDIA_PROGRESS_TABLE).delete().eq('user_id', userId);
      if (error) return fail('clear media progress', error);
      return true;
    },

    async upsertRecentContent(userId: string, row: RemoteRecentContentRow): Promise<boolean> {
      if (!supabase) return false;
      const { error } = await supabase
        .from(RECENT_CONTENT_TABLE)
        .upsert({
          user_id: userId,
          kind: row.kind,
          ref_id: row.refId,
          title: row.title,
          subtitle: row.subtitle ?? null,
          tab: row.tab,
          progress_ref: row.progressRef ?? null,
          // `opened_at` is the ordering column for this table; `updated_at` is
          // bookkeeping and stays whatever the database already holds.
          opened_at: row.openedAt,
        }, { onConflict: 'user_id,kind,ref_id' });
      if (error) return fail('write recent content', error);
      return true;
    },
  };
}
