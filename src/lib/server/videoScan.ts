// Non-destructive folder scanning for the Video Studio.
//
// The operator names one folder. This module walks that folder only, up to a
// bounded depth, and reports what is there: batch state files, completed-video
// exports, and MP4s. It never writes, moves, renames or uploads anything, and it
// never reads a generation tool's state file for anything except its contents.
//
// Two refusals matter:
//   - the path must sit inside an allowed scan root (`VIDEO_SCAN_ROOTS`, default
//     `~/Downloads`), so a typo cannot walk the whole home directory;
//   - symlinks are not followed, so a link inside the chosen folder cannot pull
//     an unrelated tree into the scan.
//
// A filename is a hint, not an assignment. Parsing lives here; deciding what a
// file belongs to lives in `buildFolderPlan`, which also checks the prompt text.

import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readdir, readFile, realpath, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { delimiter, isAbsolute, join, resolve, sep } from 'node:path';
import type { FolderScan, FolderScanFile, FolderScanInput } from '../video/catalog';

export class ScanError extends Error {
  status = 400;
}

const SKIP_DIRECTORIES = new Set(['node_modules', '.git', '.local', '.cache', 'dist', 'build']);

/** Absolute folders the Studio is allowed to scan. Never the whole home by default. */
export function scanRoots(): string[] {
  const configured = process.env.VIDEO_SCAN_ROOTS;
  const roots = (configured ? configured.split(delimiter) : [join(homedir(), 'Downloads')])
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .map((entry) => resolve(entry.replace(/^~(?=$|\/)/, homedir())));
  return [...new Set(roots)];
}

export interface ScanOptions {
  path: string;
  depth?: number;
  maxFiles?: number;
  /** Files larger than this are listed but not hashed. */
  maxHashBytes?: number;
}

/** Resolves a requested path and proves it sits inside an allowed root. */
export async function resolveScanTarget(requested: string): Promise<{ root: string; absolute: string }> {
  if (typeof requested !== 'string' || requested.trim().length === 0) throw new ScanError('a folder path is required');
  if (requested.includes('\0')) throw new ScanError('the folder path contains a null byte');
  const expanded = requested.trim().replace(/^~(?=$|\/)/, homedir());
  if (!isAbsolute(expanded)) throw new ScanError('the folder path must be absolute');
  const absolute = resolve(expanded);
  let real: string;
  try {
    real = await realpath(absolute);
  } catch {
    throw new ScanError('that folder does not exist');
  }
  const info = await stat(real);
  if (!info.isDirectory()) throw new ScanError('that path is a file, not a folder');

  for (const root of scanRoots()) {
    let realRoot: string;
    try {
      realRoot = await realpath(root);
    } catch {
      continue;
    }
    if (real === realRoot || real.startsWith(realRoot.endsWith(sep) ? realRoot : `${realRoot}${sep}`)) {
      return { root: real, absolute: real };
    }
  }
  throw new ScanError(
    `that folder is outside the allowed scan roots (${scanRoots().join(', ')}). Set VIDEO_SCAN_ROOTS to add one.`,
  );
}

const STRUCTURED_NAME = /^(?:batch(\d+)__)?prompt-(\d+)__([A-Za-z0-9][A-Za-z0-9 _-]*?)(?:-(?:b|r|rs)\d+-v\d+)?\.mp4$/i;
const TASK_ID = /task_[A-Za-z0-9]{8,}/;

/** `batch4__prompt-125__hypervigilant-one-b05-v03.mp4` → its parts. */
export function parseVideoFilename(name: string): Pick<FolderScanFile, 'taskId' | 'promptNumber' | 'batchNumber' | 'slugToken'> {
  const taskId = TASK_ID.exec(name)?.[0] ?? null;
  const structured = STRUCTURED_NAME.exec(name);
  if (!structured) return { taskId, promptNumber: null, batchNumber: null, slugToken: null };
  return {
    taskId,
    promptNumber: Number(structured[2]),
    batchNumber: structured[1] === undefined ? null : Number(structured[1]),
    slugToken: structured[3].trim() || null,
  };
}

async function hashFile(path: string): Promise<string> {
  return new Promise((resolvePromise, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(path);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolvePromise(hash.digest('hex')));
  });
}

async function readDirectory(path: string): Promise<{ files: string[]; dirs: string[] }> {
  const entries = await readdir(path, { withFileTypes: true });
  const files: string[] = [];
  const dirs: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    // A symlinked directory could point anywhere; it is not part of the chosen
    // folder's own contents, so it is skipped rather than followed.
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      if (SKIP_DIRECTORIES.has(entry.name)) continue;
      dirs.push(entry.name);
    } else if (entry.isFile()) {
      files.push(entry.name);
    }
  }
  return { files: files.sort(), dirs: dirs.sort() };
}

async function readInputs(dir: string, root: string, files: string[]): Promise<FolderScanInput | null> {
  const problems: string[] = [];
  let stateRaw: unknown | null = null;
  let stateFile: string | null = null;
  const stateName = files.find((name) => name.toLowerCase() === 'batch_state.json');
  if (stateName) {
    stateFile = stateName;
    try {
      stateRaw = JSON.parse(await readFile(join(dir, stateName), 'utf8'));
    } catch {
      problems.push(`${stateName} could not be parsed as JSON`);
    }
  }

  let exportFile: string | null = null;
  let exportText = '';
  const namedExport = files.find((name) => /^completed_videos.*\.txt$/i.test(name));
  const candidates = namedExport ? [namedExport] : files.filter((name) => name.toLowerCase().endsWith('.txt') && name.toLowerCase() !== 'prompts.txt');
  for (const candidate of candidates) {
    const text = await readFile(join(dir, candidate), 'utf8');
    if (!/Task ID:/i.test(text)) continue;
    exportFile = candidate;
    exportText = text;
    break;
  }

  if (!stateRaw && !exportText) return null;
  const label = relative(dir, root);
  return {
    dir,
    label: labelLabel(label, dir, root),
    sourceName: label.length > 0 ? label : rootName(root),
    stateFile,
    exportFile,
    stateRaw,
    exportText,
    problems,
  };
}

function rootName(root: string): string {
  const parts = root.split(sep).filter(Boolean);
  return parts[parts.length - 1] ?? root;
}

function relative(dir: string, root: string): string {
  return dir === root ? '' : dir.startsWith(`${root}${sep}`) ? dir.slice(root.length + 1) : dir;
}

function labelLabel(relativeDir: string, dir: string, root: string): string {
  const slug =
    relativeDir
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'root';
  // The hash keeps two same-named folders in different archives apart, so a
  // later scan of another folder cannot collide with this batch's ids.
  return `${slug}-${createHash('sha256').update(`${root}:${dir}`).digest('hex').slice(0, 8)}`;
}

/**
 * Walks the chosen folder. Depth counts folder levels below the root, so
 * `root/New Folder 12/downloaded_videos/pattern/file.mp4` is depth 3.
 */
export async function scanFolder(options: ScanOptions): Promise<FolderScan> {
  const depth = Math.min(Math.max(options.depth ?? 3, 1), 5);
  const maxFiles = Math.min(Math.max(options.maxFiles ?? 4000, 1), 20_000);
  const maxHashBytes = Math.min(Math.max(options.maxHashBytes ?? 64 * 1024 * 1024, 1), 512 * 1024 * 1024);
  const { root } = await resolveScanTarget(options.path);
  const scannedAt = new Date().toISOString();

  const inputs: FolderScanInput[] = [];
  const files: FolderScanFile[] = [];
  let dirsVisited = 0;
  let truncated = false;

  const visit = async (dir: string, level: number): Promise<void> => {
    if (truncated) return;
    dirsVisited += 1;
    const { files: names, dirs } = await readDirectory(dir);
    const input = await readInputs(dir, root, names);
    if (input) inputs.push(input);

    for (const name of names) {
      if (!/\.mp4$/i.test(name)) continue;
      if (files.length >= maxFiles) {
        truncated = true;
        return;
      }
      const absolute = join(dir, name);
      let info;
      try {
        info = await lstat(absolute);
      } catch {
        continue;
      }
      if (!info.isFile()) continue;
      let sha256: string | null = null;
      if (info.size <= maxHashBytes) {
        try {
          sha256 = await hashFile(absolute);
        } catch {
          sha256 = null;
        }
      }
      files.push({
        relPath: relative(absolute, root),
        name,
        bytes: info.size,
        sha256,
        modifiedAt: info.mtime.toISOString(),
        ...parseVideoFilename(name),
      });
    }

    if (level >= depth) {
      // There is more to see below this folder, but the walk stops here. The
      // result says so rather than implying the folder was read completely.
      if (dirs.length > 0) truncated = true;
      return;
    }
    for (const name of dirs) {
      if (truncated) return;
      await visit(join(dir, name), level + 1);
    }
  };

  await visit(root, 0);

  return {
    root,
    rootName: rootName(root),
    depth,
    scannedAt,
    dirsVisited,
    truncated,
    inputs: inputs.sort((a, b) => a.dir.localeCompare(b.dir)),
    files: files.sort((a, b) => a.relPath.localeCompare(b.relPath)),
  };
}
