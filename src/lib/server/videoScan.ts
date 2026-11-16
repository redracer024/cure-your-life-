// Non-destructive folder scanning for the Video Studio.
//
// The operator names one folder. This module walks that folder only, up to a
// bounded depth, and reports what is there: batch state files, completed-video
// exports, prompt lists and MP4s. It never writes, moves, renames or uploads
// anything, and it never reads a generation tool's state file for anything
// except its contents.
//
// Two refusals matter:
//   - the path must sit inside an allowed scan root (`VIDEO_SCAN_ROOTS`, default
//     `~/Downloads`), so a typo cannot walk the whole home directory;
//   - symlinks are not followed, so a link inside the chosen folder cannot pull
//     an unrelated tree into the scan.
//
// A filename is a hint, not an assignment. Parsing lives here; deciding what a
// file belongs to lives in `buildFolderPlan`, which also checks the prompt text.
//
// Two corrections this version makes, both learned from a real archive:
//
//   1. **Depth.** A batch folder routinely nests as
//      `root/<batch>/downloaded_videos/<pattern>/file.mp4`. Walking three
//      levels from the batch root silently missed every such file, and the
//      summary then read as "1,045 files, zero matches" when the names were in
//      fact structured. The default is now six, the cap eight, and the folders
//      a limit kept out are reported by name.
//   2. **Split evidence.** The state file sits in the batch folder and the
//      export in `downloaded_videos/`. Reading each folder in isolation meant
//      neither half had both, so every prompt number was "unmatched". Inputs
//      are now merged across the parent/child boundary — and the merged pair is
//      de-duplicated, so one batch never plans twice.

import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readdir, readFile, realpath, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { delimiter, dirname, isAbsolute, join, resolve, sep } from 'node:path';
import type { FolderScan, FolderScanFile, FolderScanInput } from '../video/catalog';
import { parseEventCode, parseHandbookTag } from '../video/series';

export class ScanError extends Error {
  status = 400;
}

const SKIP_DIRECTORIES = new Set(['node_modules', '.git', '.local', '.cache', 'dist', 'build', '__pycache__']);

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

const TASK_ID = /task_[A-Za-z0-9]{8,}/;
// `batch4__prompt-125__rest`, `prompt-069__rest`, `Prompt 001 - rest`.
const BATCH_PREFIX = /^batch\s*(\d+)\s*__\s*prompt\s*[-_]?\s*(\d+)\s*__\s*/i;
const PROMPT_PREFIX = /^prompt\s*[-_]?\s*(\d+)\s*__\s*/i;
const PROMPT_DASH_PREFIX = /^prompt\s+(\d+)\s*-\s*/i;
// A downloader that appends the character: `Prompt 009 - slug-b01-v01 - Huxley`.
const TRAILING_CHARACTER = /\s+-\s+[A-Za-z][A-Za-z0-9-]{1,24}$/;
// A bare chapter file: `controller-b01`, `mar-b01`, `withdrawn-one-b03`.
const CHAPTER_FILE = /^([A-Za-z][A-Za-z0-9 _-]*?)-([BR])(\d{2,3})$/i;

export interface ParsedVideoFilename {
  taskId: string | null;
  promptNumber: number | null;
  batchNumber: number | null;
  slugToken: string | null;
  /** The filename's own tag, verbatim (`hypervigilant-one-b05-v03`). */
  tag: string | null;
  tagKind: 'event' | 'handbook' | null;
  /** The sketch code the tag implies, before any evidence is consulted. */
  sketchCode: string | null;
  /** `B01` for a bare `<slug>-b01` chapter file, else null. */
  chapterKey: string | null;
}

/** `batch4__prompt-125__hypervigilant-one-b05-v03.mp4` → its parts. */
export function parseVideoFilename(name: string): ParsedVideoFilename {
  const base = name.replace(/\.mp4$/i, '');
  const result: ParsedVideoFilename = {
    taskId: TASK_ID.exec(base)?.[0] ?? null,
    promptNumber: null,
    batchNumber: null,
    slugToken: null,
    tag: null,
    tagKind: null,
    sketchCode: null,
    chapterKey: null,
  };

  let rest = base;
  const batch = BATCH_PREFIX.exec(rest);
  if (batch) {
    result.batchNumber = Number(batch[1]);
    result.promptNumber = Number(batch[2]);
    rest = rest.slice(batch[0].length);
  } else {
    const prompt = PROMPT_PREFIX.exec(rest) ?? PROMPT_DASH_PREFIX.exec(rest);
    if (prompt) {
      result.promptNumber = Number(prompt[1]);
      rest = rest.slice(prompt[0].length);
    }
  }
  rest = rest.replace(TRAILING_CHARACTER, '').trim();

  const handbook = parseHandbookTag(rest);
  // Every handbook prompt tag carries a version (`-v01`). A bare `avo-b01` is a
  // chapter file from `download_videos.py`, not a tag: claiming it as one would
  // put it in a handbook collection it was never generated from.
  if (handbook?.version) {
    result.tag = handbook.tag;
    result.tagKind = 'handbook';
    result.slugToken = handbook.slug;
    result.sketchCode = handbook.code;
    return result;
  }

  const event = parseEventCode(rest);
  // A bare `mar-b01` looks like an event code but may also be a chapter file.
  // Both readings are kept: `sketchCode` for the event index and `chapterKey`
  // for the chapter-series evidence (a prompt header like
  // `Controller / Satire chapter 01`).
  const chapter = CHAPTER_FILE.exec(rest);
  if (chapter) {
    const slug = chapter[1].trim().replace(/\s+/g, '-').toLowerCase();
    result.slugToken = slug;
    result.chapterKey = `${chapter[2].toUpperCase()}${chapter[3]}`;
    result.sketchCode = `${slug.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}-${result.chapterKey}`;
    return result;
  }
  if (event) {
    result.tag = event.code;
    result.tagKind = 'event';
    result.slugToken = event.label ? event.label.toLowerCase().replace(/[^a-z0-9]+/g, '-') : event.prefix.toLowerCase();
    result.sketchCode = event.code;
    return result;
  }

  result.slugToken = rest.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || null;
  return result;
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
  const stateName = files.find((name) => /^batch_state.*\.json$/i.test(name));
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
  const candidates = namedExport ? [namedExport] : files.filter((name) => name.toLowerCase().endsWith('.txt') && !/^prompts/.test(name.toLowerCase()));
  for (const candidate of candidates) {
    const text = await readFile(join(dir, candidate), 'utf8');
    if (!/Task ID:/i.test(text)) continue;
    exportFile = candidate;
    exportText = text;
    break;
  }

  let promptsFile: string | null = null;
  let promptsText = '';
  const promptsName = files.find((name) => /^prompts.*\.txt$/i.test(name) && !/copy/i.test(name));
  if (promptsName) {
    promptsFile = promptsName;
    try {
      promptsText = await readFile(join(dir, promptsName), 'utf8');
    } catch {
      problems.push(`${promptsName} could not be read`);
    }
  }

  // A state file that exists but could not be parsed is still evidence that a
  // batch is here: keep the input so its problem is visible instead of the
  // folder reading as empty.
  if (!stateRaw && !exportText && !promptsText && !stateFile) return null;
  const label = relative(dir, root);
  return {
    dir,
    label: labelLabel(label, dir, root),
    sourceName: label.length > 0 ? label : rootName(root),
    stateFile,
    exportFile,
    promptsFile,
    stateRaw,
    exportText,
    promptsText,
    stateFrom: null,
    exportFrom: null,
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
 * A batch is routinely split: `batch_state.json` in the batch folder, the
 * results export in `downloaded_videos/`, and the prompts in either. Re-pair
 * them here, without ever guessing across an ambiguous branch: a state file is
 * adopted only from the nearest ancestor, and an export only from a folder with
 * exactly one descendant export.
 */
function mergeEvidence(inputs: FolderScanInput[]): FolderScanInput[] {
  const byDir = new Map(inputs.map((entry) => [entry.dir, entry]));

  for (const input of inputs) {
    // A prompt list in this folder is its own evidence. Borrowing the parent's
    // state file instead would give five sibling folders the same 101 slots.
    if (!input.stateRaw && !input.promptsText) {
      let cursor = dirname(input.dir);
      while (cursor.length > 0 && byDir.has(cursor) === false) {
        const parent = dirname(cursor);
        if (parent === cursor) break;
        cursor = parent;
      }
      const ancestor = byDir.get(cursor);
      if (ancestor?.stateRaw) {
        input.stateRaw = ancestor.stateRaw;
        input.stateFile = ancestor.stateFile;
        input.stateFrom = relative(input.dir, ancestor.dir) || '.';
      }
    }
    if (!input.exportText) {
      const descendants = inputs.filter(
        (entry) => entry.exportText && entry.dir.startsWith(`${input.dir}${sep}`),
      );
      if (descendants.length === 1) {
        input.exportText = descendants[0].exportText;
        input.exportFile = descendants[0].exportFile;
        input.exportFrom = relative(input.dir, descendants[0].dir) || '.';
      }
    }
    if (!input.promptsText) {
      const descendants = inputs.filter(
        (entry) => entry.promptsText && entry.dir.startsWith(`${input.dir}${sep}`),
      );
      if (descendants.length === 1) {
        input.promptsText = descendants[0].promptsText;
        input.promptsFile = descendants[0].promptsFile;
      }
    }
  }

  // A parent that only borrowed its child's export is the same batch: the
  // child row already carries the files and the evidence, so the parent is
  // dropped rather than planned a second time. Keeping both made every file in
  // `downloaded_videos/` ambiguous, because two identical batches claimed its
  // tag.
  //
  // Remaining same-batch duplicates (a state + prompts pair in one folder) are
  // then collapsed by content.
  const seen = new Map<string, FolderScanInput>();
  for (const input of [...inputs].sort((a, b) => b.dir.length - a.dir.length)) {
    if (input.exportFrom) continue;
    const key = `${input.exportText.length}:${input.promptsText.length}:${input.exportText.slice(0, 200)}:${input.stateFile ?? ''}`;
    const existing = seen.get(key);
    if (existing) continue;
    seen.set(key, input);
  }
  return [...seen.values()].sort((a, b) => a.dir.localeCompare(b.dir));
}

/**
 * Walks the chosen folder. Depth counts folder levels below the root, so
 * `root/New Folder 12/downloaded_videos/pattern/file.mp4` is depth 3.
 */
export async function scanFolder(options: ScanOptions): Promise<FolderScan> {
  const depth = Math.min(Math.max(options.depth ?? 6, 1), 8);
  const maxFiles = Math.min(Math.max(options.maxFiles ?? 4000, 1), 20_000);
  const maxHashBytes = Math.min(Math.max(options.maxHashBytes ?? 64 * 1024 * 1024, 1), 512 * 1024 * 1024);
  const { root } = await resolveScanTarget(options.path);
  const scannedAt = new Date().toISOString();

  const inputs: FolderScanInput[] = [];
  const files: FolderScanFile[] = [];
  const skippedDirs: string[] = [];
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
      // A downloader that is still writing leaves `.part` files, and a
      // half-written MP4 is worse than no file: it plays as a black frame.
      if (/\.part$/i.test(name)) continue;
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
      const parsed = parseVideoFilename(name);
      files.push({
        relPath: relative(absolute, root),
        name,
        bytes: info.size,
        sha256,
        modifiedAt: info.mtime.toISOString(),
        ...parsed,
      });
    }

    if (level >= depth) {
      // There is more to see below this folder, but the walk stops here. The
      // result names the folders it did not enter rather than implying the
      // folder was read completely.
      for (const name of dirs.slice(0, 25)) skippedDirs.push(relative(join(dir, name), root));
      if (dirs.length > 0) truncated = true;
      return;
    }
    for (const name of dirs) {
      if (truncated) return;
      await visit(join(dir, name), level + 1);
    }
  };

  await visit(root, 0);

  const merged = mergeEvidence(inputs);

  return {
    root,
    rootName: rootName(root),
    depth,
    scannedAt,
    dirsVisited,
    truncated,
    skippedDirs,
    inputs: merged,
    files: files.sort((a, b) => a.relPath.localeCompare(b.relPath)),
  };
}
