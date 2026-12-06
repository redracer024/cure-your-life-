// Server-side catalog store.
//
// The durable target is `supabase/migrations/20261115000000_video_catalog.sql`.
// This slice ships a single-process JSON store instead, because the work has to
// run and be reviewed before anyone applies a migration to a live database. The
// interface is deliberately narrow (`read` + a serialized `update`) so the
// Postgres adapter can replace it without touching a route:
//
//   read()            -> the whole catalog document
//   update(fn)        -> fn sees the current document and returns the next one;
//                        writes are serialized and atomic (tmp file + rename)
//
// It is fail-closed about its location: with no `VIDEO_CATALOG_FILE` there is no
// store, and every Studio route answers 503 rather than inventing an in-memory
// catalog that would look like persistence and lose data on restart.

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { emptyCatalog, upgradeCatalog, type CatalogMutation } from '../video/catalog';
import type { VideoCatalogState } from '../video/types';

export interface VideoStore {
  readonly kind: 'file';
  read(): Promise<VideoCatalogState>;
  /** Serialized read-modify-write. `fn` must be pure; its result is persisted. */
  update<T>(fn: (state: VideoCatalogState) => { state: VideoCatalogState; value: T }): Promise<T>;
}

class FileVideoStore implements VideoStore {
  readonly kind = 'file' as const;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly file: string) {}

  /**
   * Always reads the file. The catalog is small, and a stale in-memory copy
   * would mean the operator's CLI import (or a second Studio tab) is invisible
   * to the running server — the "it imported but nothing changed" confusion
   * this feature must not create.
   */
  async read(): Promise<VideoCatalogState> {
    try {
      const raw = await readFile(this.file, 'utf8');
      // Older documents predate the collection-review fields. Upgrading on read
      // keeps the routes on one shape without rewriting the file behind a
      // running import.
      return upgradeCatalog(JSON.parse(raw) as VideoCatalogState);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return emptyCatalog();
      throw error;
    }
  }

  async update<T>(fn: (state: VideoCatalogState) => { state: VideoCatalogState; value: T }): Promise<T> {
    const run = this.queue.then(async () => {
      const current = await this.read();
      const { state, value } = fn(current);
      await mkdir(dirname(this.file), { recursive: true });
      const temporary = `${this.file}.${process.pid}.tmp`;
      await writeFile(temporary, `${JSON.stringify(state, null, 1)}\n`, 'utf8');
      await rename(temporary, this.file);
      return value;
    });
    // Keep the chain alive after a rejected update.
    this.queue = run.catch(() => undefined);
    return run;
  }
}

let store: VideoStore | null | undefined;

export function getVideoStore(): VideoStore | null {
  if (store !== undefined) return store;
  const file = process.env.VIDEO_CATALOG_FILE || '';
  store = file ? new FileVideoStore(resolve(file)) : null;
  return store;
}

/** Test seam, mirroring `setSupabaseAdminClient`. Never used by request code. */
export function setVideoStore(next: VideoStore | null | undefined) {
  store = next;
}

export type { CatalogMutation };
