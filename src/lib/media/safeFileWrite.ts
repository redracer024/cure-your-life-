// ALL-OR-NOTHING FILE WRITES — for artifacts that only make sense together.
//
// The manifest importer writes two files: the curated overrides it merged into,
// and the append-only history entry describing that merge. Writing them one
// after the other means a crash, a full disk, or a permission error between the
// two leaves the repository in a state that never existed: overrides changed
// with no history row, or a history row for a change that was not written.
// Neither can be reconciled later, because nothing records what the first write
// would have been.
//
// So both are staged as temporary siblings and renamed into place. POSIX rename
// within a directory is atomic, so each file is either the old bytes or the new
// ones. If any step fails, every file is restored to the bytes it held when the
// call began, and the error is rethrown — the caller reports the failure rather
// than a half-applied import.
//
// NODE-ONLY (node:fs). Never imported by browser code.

import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';

export interface FileWrite {
  path: string;
  content: string;
}

export interface WriteHooks {
  write?: (path: string, content: string) => void;
  rename?: (from: string, to: string) => void;
  remove?: (path: string) => void;
  read?: (path: string) => string;
  exists?: (path: string) => boolean;
}

const DEFAULT_HOOKS: Required<WriteHooks> = {
  write: (path, content) => writeFileSync(path, content),
  rename: (from, to) => renameSync(from, to),
  remove: (path) => unlinkSync(path),
  read: (path) => readFileSync(path, 'utf8'),
  exists: (path) => existsSync(path),
};

/**
 * Write every file, or write none.
 *
 * Returns the paths written, in order, so a caller can log exactly what changed.
 * Throws the original error after rolling back; a rollback that itself fails is
 * attached as `rollbackErrors` rather than masking the cause.
 */
export function writeAllOrNothing(files: readonly FileWrite[], hooks: WriteHooks = {}): string[] {
  const { write, rename, remove, read, exists } = { ...DEFAULT_HOOKS, ...hooks };
  const temps = files.map((file) => `${file.path}.${process.pid}.tmp`);
  const previous = files.map((file) => (exists(file.path) ? read(file.path) : null));
  const rollbackErrors: string[] = [];

  try {
    files.forEach((file, index) => write(temps[index]!, file.content));
    files.forEach((file, index) => rename(temps[index]!, file.path));
    return files.map((file) => file.path);
  } catch (error) {
    files.forEach((file, index) => {
      try {
        if (previous[index] === null) {
          if (exists(file.path)) remove(file.path);
        } else {
          write(file.path, previous[index]!);
        }
      } catch (rollbackError) {
        rollbackErrors.push(`${file.path}: ${rollbackError instanceof Error ? rollbackError.message : String(rollbackError)}`);
      }
      try {
        remove(temps[index]!);
      } catch {
        // Renamed already, or never staged.
      }
    });
    if (rollbackErrors.length > 0 && error instanceof Error) {
      (error as Error & { rollbackErrors?: string[] }).rollbackErrors = rollbackErrors;
    }
    throw error;
  }
}
