import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CircleSlash,
  Eye,
  EyeOff,
  Film,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import {
  addCharacter,
  applyFolder,
  attachLocalFile,
  confirmCollection,
  decideCollection,
  undoCollectionDecision,
  getEditorialQueue,
  applyImport,
  assignSubmissionRender,
  confirmCharacter,
  getStudioCatalog,
  getStudioCollection,
  getStudioSession,
  getStudioSketch,
  getDevStudioToken,
  previewFolder,
  previewImport,
  registerAsset,
  reviewTake,
  saveSketch,
  selectTake,
  setCollectionPublication,
  setDevStudioToken,
  setPatternLink,
  setSketchPublication,
  type EditorialQueueResponse,
  type FolderScanPreview,
  type ImportPreview,
  type StudioCollection,
  type StudioCollectionDecision,
  type StudioCollectionRow,
  type StudioConfidence,
  type StudioSession,
  type StudioSketch,
  type StudioSketchDetail,
} from '../../lib/video/client';
import './studio.css';

// The private Video Studio.
//
// Reachable only by URL (`?studio=1`); it is not in the public navigation and it
// is not a tab. That is convenience only: every request it makes is authorized
// on the server, so opening this page without a Studio role shows a refusal
// rather than a screen.
//
// The screens follow the real work order: import (preview then apply), the
// unresolved queue, one collection, one sketch. Nothing is deleted and nothing
// publishes itself.

type View =
  | { kind: 'folder' }
  | { kind: 'import' }
  | { kind: 'collections' }
  | { kind: 'queue' }
  | { kind: 'collection'; slug: string }
  | { kind: 'sketch'; slug: string; sketchId: string };

const AVAILABILITY_LABEL: Record<string, string> = {
  playable: 'Playable',
  'no-take': 'No take yet',
  'take-without-file': 'Take has no file',
  'selected-missing-asset': 'Selected file missing',
  unreviewed: 'Selected, unreviewed',
  'not-selected': 'No take selected',
};

const STATE_LABEL: Record<string, string> = {
  completed: 'completed',
  in_progress: 'in progress',
  pending: 'pending',
  failed: 'failed',
  unknown: 'unknown',
};

// What the prompt's own text did with this sketch. `repeat` is a second prompt
// for the same chapter inside one batch — the archive regenerated plenty — so
// it reads as a re-render rather than as a second original.
const RELATION_LABEL: Record<string, string> = {
  primary: 'prompted it',
  repeat: 're-prompted it',
  'merged-into-prompt': 'shared one prompt',
};

function Badge({ tone, children }: { tone: 'good' | 'warn' | 'bad' | 'quiet'; children: React.ReactNode }) {
  return <span className={`studio-badge studio-badge--${tone}`}>{children}</span>;
}

async function readFileText(file: File): Promise<string> {
  return file.text();
}

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------

const ImportPane: React.FC<{ onApplied: () => void }> = ({ onApplied }) => {
  const [label, setLabel] = useState('salem-titanic');
  const [exportText, setExportText] = useState('');
  const [stateText, setStateText] = useState('');
  const [exportName, setExportName] = useState('');
  const [stateName, setStateName] = useState('');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'preview' | 'apply' | null>(null);
  const [applied, setApplied] = useState<{ reused: boolean; created: Record<string, number>; conflicts: number } | null>(null);

  const payload = useCallback(() => {
    if (!exportText) throw new Error('Choose the completed_videos.txt export first.');
    if (!stateText) throw new Error('Choose the batch_state.json file first.');
    let stateRaw: unknown;
    try {
      stateRaw = JSON.parse(stateText);
    } catch {
      throw new Error('batch_state.json is not valid JSON.');
    }
    return { label, sourceName: label, exportText, stateRaw };
  }, [exportText, stateText, label]);

  const runPreview = async () => {
    setError(null);
    setApplied(null);
    setBusy('preview');
    try {
      setPreview(await previewImport(payload()));
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const runApply = async () => {
    setError(null);
    setBusy('apply');
    try {
      const result = await applyImport(payload());
      setApplied(result);
      onApplied();
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="studio-pane" aria-label="Import">
      <header className="studio-pane__head">
        <h2>Import a partial prompt / results batch</h2>
        <p>
          The export and the state file are read as two separate pieces of evidence. Nothing is written until you
          apply the plan, and applying the same pair twice writes nothing at all.
        </p>
      </header>

      <div className="studio-form">
        <label className="studio-field">
          <span>Batch label</span>
          <input value={label} onChange={(event) => setLabel(event.target.value)} />
        </label>

        <label className="studio-field studio-field--file">
          <span>Completed results export (.txt)</span>
          <input
            type="file"
            accept=".txt,text/plain"
            data-testid="studio-import-export"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setExportName(file.name);
              setExportText(await readFileText(file));
              setPreview(null);
            }}
          />
          <em>{exportName || 'completed_videos.txt'}</em>
        </label>

        <label className="studio-field studio-field--file">
          <span>Batch state (.json)</span>
          <input
            type="file"
            accept=".json,application/json"
            data-testid="studio-import-state"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setStateName(file.name);
              setStateText(await readFileText(file));
              setPreview(null);
            }}
          />
          <em>{stateName || 'batch_state.json'}</em>
        </label>
      </div>

      <div className="studio-actions">
        <button type="button" className="studio-button" onClick={runPreview} disabled={busy !== null} data-testid="studio-import-preview">
          {busy === 'preview' ? <Loader2 size={14} className="studio-spin" /> : <Eye size={14} />} Preview plan
        </button>
        <button
          type="button"
          className="studio-button studio-button--primary"
          onClick={runApply}
          disabled={busy !== null || !preview}
          data-testid="studio-import-apply"
        >
          {busy === 'apply' ? <Loader2 size={14} className="studio-spin" /> : <Upload size={14} />} Apply import
        </button>
      </div>

      {error && (
        <p className="studio-alert studio-alert--bad" role="alert" data-testid="studio-import-error">
          <AlertTriangle size={14} /> {error}
        </p>
      )}

      {applied && (
        <div className="studio-alert studio-alert--good" role="status" data-testid="studio-import-applied">
          <Check size={14} />
          {applied.reused
            ? 'This exact pair was already imported — 0 new records.'
            : `Applied. New records: ${Object.entries(applied.created)
                .filter(([, count]) => Number(count) > 0)
                .map(([key, count]) => `${count} ${key}`)
                .join(', ') || 'none'}. ${applied.conflicts} conflict(s) kept for review.`}
        </div>
      )}

      {preview && (
        <div className="studio-preview" data-testid="studio-import-plan">
          <h3>Proposed plan</h3>
          <dl className="studio-stats">
            <div>
              <dt>Export blocks</dt>
              <dd>{preview.plan.summary.exportBlocks}</dd>
            </div>
            <div>
              <dt>State slots</dt>
              <dd>{preview.plan.summary.stateSlots}</dd>
            </div>
            <div>
              <dt>Sketches</dt>
              <dd>
                {preview.plan.summary.sketches} ({preview.plan.summary.sketchesToCreate} new)
              </dd>
            </div>
            <div>
              <dt>Submissions</dt>
              <dd>
                {preview.plan.summary.modelledSubmissions} ({preview.plan.summary.submissionsToCreate} new)
              </dd>
            </div>
            <div>
              <dt>Pattern labels</dt>
              <dd>
                {preview.plan.summary.labelPartsConfirmed}/{preview.plan.summary.labelParts} resolved
              </dd>
            </div>
            <div>
              <dt>Already imported</dt>
              <dd>{preview.plan.summary.alreadyImportedSource ? 'yes' : 'no'}</dd>
            </div>
          </dl>

          {preview.plan.conflicts.length > 0 && (
            <>
              <h4>Conflicts kept for review ({preview.plan.conflicts.length})</h4>
              <ul className="studio-conflicts" data-testid="studio-import-conflicts">
                {preview.plan.conflicts.map((conflict, index) => (
                  <li key={`${conflict.kind}-${conflict.submissionNumber}-${index}`}>
                    <Badge tone={conflict.kind === 'merged-prompt' ? 'bad' : 'warn'}>
                      {conflict.kind === 'merged-prompt' ? 'merged prompt' : conflict.kind.replace(/-/g, ' ')}
                    </Badge>
                    <span>
                      {conflict.submissionNumber ? `#${conflict.submissionNumber} · ` : ''}
                      {conflict.message}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h4>Submissions</h4>
          <table className="studio-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Sketches</th>
                <th>State</th>
                <th>Task</th>
              </tr>
            </thead>
            <tbody>
              {preview.plan.submissions.map((submission) => (
                <tr key={submission.number} className={submission.conflict ? 'is-flagged' : undefined}>
                  <td>{submission.number}</td>
                  <td>
                    {submission.sketches.map((sketch) => sketch.code).join(' + ')}
                    {submission.conflictNote && <em className="studio-note"> · {submission.conflictNote}</em>}
                  </td>
                  <td>{STATE_LABEL[submission.state] ?? submission.state}</td>
                  <td className="studio-mono">{submission.taskId ? 'present' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {preview.plan.rows.length > 0 && (
            <>
              <h4>Unresolved rows</h4>
              <ul className="studio-rows">
                {preview.plan.rows.slice(0, 40).map((row) => (
                  <li key={row.locator}>
                    <code>{row.locator}</code>
                    <Badge tone={row.state === 'conflict' ? 'bad' : 'warn'}>{row.state}</Badge>
                    <span>{row.reason}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="studio-note">{preview.plan.skipped} block(s) in this file belong to a series this slice does not model yet; they are preserved as skipped rows, not dropped.</p>
        </div>
      )}
    </section>
  );
};

// ---------------------------------------------------------------------------
// Folder scan
// ---------------------------------------------------------------------------

const MATCH_LABEL: Record<string, string> = {
  'task-id': 'task id',
  'filename-proposed': 'proposal',
  manual: 'attached by hand',
  ambiguous: 'ambiguous',
  unmatched: 'unresolved',
  unmodelled: 'no sketch yet',
};

const FolderPane: React.FC<{ onApplied: () => void; lastRoot?: string }> = ({ onApplied, lastRoot }) => {
  const [path, setPath] = useState(lastRoot ?? '');
  const [depth, setDepth] = useState(6);
  const [scan, setScan] = useState<FolderScanPreview | null>(null);
  const [applied, setApplied] = useState<{ created: Record<string, number>; reusedInputs: number; newFiles: number; seenFiles: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'scan' | 'apply' | null>(null);
  const [fileFilter, setFileFilter] = useState<'all' | 'task-id' | 'filename-proposed' | 'manual' | 'unmatched' | 'ambiguous' | 'duplicates'>('all');
  const [openFile, setOpenFile] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { title: string; kind: 'event' | 'handbook' }>>({});

  const runScan = async () => {
    setBusy('scan');
    setError(null);
    setApplied(null);
    try {
      setScan((await previewFolder(path.trim(), depth)).scan);
    } catch (caught) {
      setScan(null);
      setError((caught as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const runApply = async () => {
    setBusy('apply');
    setError(null);
    try {
      const result = await applyFolder(path.trim(), depth);
      setScan(result.scan);
      setApplied({ created: result.created, reusedInputs: result.reusedInputs, newFiles: result.newFiles, seenFiles: result.seenFiles });
      onApplied();
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const confirm = async (id: string, fallbackTitle: string, fallbackKind: 'event' | 'handbook') => {
    const draft = drafts[id] ?? { title: fallbackTitle, kind: fallbackKind };
    setBusy('scan');
    setError(null);
    try {
      await confirmCollection(id, draft);
      onApplied();
      if (path.trim()) setScan((await previewFolder(path.trim(), depth)).scan);
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const attach = async (fileId: string, submissionId: string) => {
    setBusy('scan');
    setError(null);
    try {
      await attachLocalFile(fileId, submissionId);
      onApplied();
      if (path.trim()) setScan((await previewFolder(path.trim(), depth)).scan);
      setOpenFile(null);
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const files = (scan?.files ?? []).filter((file) => {
    if (fileFilter === 'all') return true;
    if (fileFilter === 'duplicates') return file.duplicateOf !== null;
    return file.matchState === fileFilter;
  });

  return (
    <section className="studio-pane" aria-label="Folder scan">
      <header className="studio-pane__head">
        <h2>Scan a folder of downloaded videos</h2>
        <p>
          Point the Studio at the folder that holds your batch files. It reads <code>batch_state.json</code>, the
          results export and <code>prompts.txt</code>, discovers the event series and handbook chapters those prompts
          name, inventories every MP4, and matches files by task id, by their own tag, or by the chapter code the
          downloader wrote. Nothing is moved, renamed or uploaded.
        </p>
        <p className="studio-note">
          Only folders inside the configured scan roots are accepted (default <code>~/Downloads</code>). The walk is
          bounded by depth; when the limit stops it, the folders it did not enter are listed rather than silently
          dropped.
        </p>
      </header>

      <div className="studio-inline">
        <label className="studio-field studio-field--wide">
          <span>Folder path</span>
          <input
            value={path}
            onChange={(event) => setPath(event.target.value)}
            placeholder="~/Downloads/your-batch-folder"
            data-testid="studio-folder-path"
          />
        </label>
        <label className="studio-field">
          <span>Depth</span>
          <select value={depth} onChange={(event) => setDepth(Number(event.target.value))} aria-label="Scan depth">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="studio-actions">
        <button
          type="button"
          className="studio-button"
          onClick={runScan}
          disabled={busy !== null || !path.trim()}
          data-testid="studio-folder-scan"
        >
          {busy === 'scan' ? <Loader2 size={14} className="studio-spin" /> : <Eye size={14} />} Scan folder
        </button>
        <button
          type="button"
          className="studio-button studio-button--primary"
          onClick={runApply}
          disabled={busy !== null || !scan}
          data-testid="studio-folder-apply"
        >
          {busy === 'apply' ? <Loader2 size={14} className="studio-spin" /> : <Upload size={14} />} Import what was found
        </button>
      </div>

      {error && (
        <p className="studio-alert studio-alert--bad" role="alert" data-testid="studio-folder-error">
          <AlertTriangle size={14} /> {error}
        </p>
      )}

      {applied && (
        <div className="studio-alert studio-alert--good" role="status" data-testid="studio-folder-applied">
          <Check size={14} />
          {`Imported. ${Object.entries(applied.created)
            .filter(([, count]) => Number(count) > 0)
            .map(([key, count]) => `${count} ${key}`)
            .join(', ') || '0 new records'}; ${applied.newFiles} new file(s), ${applied.seenFiles} already inventoried, ${applied.reusedInputs} unchanged input(s).`}
        </div>
      )}

      {scan && (
        <div className="studio-preview" data-testid="studio-folder-summary">
          <h3>{scan.root}</h3>
          <p className="studio-note">
            {scan.dirsVisited} folder(s), depth {scan.depth}. {scan.summary.inputs} evidence set(s),{' '}
            {scan.summary.files} video file(s), {scan.summary.filesHashed} hashed.
            {scan.summary.truncated && ' The walk stopped at its limit, so this is a partial view.'}
          </p>
          {scan.skippedDirs.length > 0 && (
            <p className="studio-note">
              Folders the depth limit kept out: <span className="studio-mono">{scan.skippedDirs.slice(0, 8).join(' · ')}</span>
              {scan.skippedDirs.length > 8 ? ` · … ${scan.skippedDirs.length - 8} more` : ''}
            </p>
          )}

          <dl className="studio-stats">
            <div><dt>Proposed matches</dt><dd>{scan.summary.filenameProposals}</dd></div>
            <div><dt>Task-id matches</dt><dd>{scan.summary.taskIdMatches}</dd></div>
            <div><dt>Attached by hand</dt><dd>{scan.summary.manualMatches}</dd></div>
            <div><dt>Unresolved files</dt><dd>{scan.summary.unmatchedFiles}</dd></div>
            <div><dt>Ambiguous files</dt><dd>{scan.summary.ambiguousFiles}</dd></div>
            <div><dt>Duplicate files</dt><dd>{scan.summary.duplicateFiles}</dd></div>
            <div><dt>Handbook-tagged files</dt><dd>{scan.summary.handbookFiles}</dd></div>
            <div><dt>Event-tagged files</dt><dd>{scan.summary.eventFiles}</dd></div>
            <div><dt>Blocks without a reference</dt><dd>{scan.summary.skippedBlocks}</dd></div>
            <div><dt>New sketches</dt><dd>{scan.summary.newSketches}</dd></div>
            <div><dt>New submissions</dt><dd>{scan.summary.newSubmissions}</dd></div>
            <div><dt>Collections</dt><dd>{scan.summary.collections}</dd></div>
          </dl>

          <h4>Collections discovered ({scan.collections.length})</h4>
          <p className="studio-note">
            A discovered collection is a proposal: it is imported as a private draft, and its title stays as the parser
            read it until you confirm it here. Confirming changes the title and the event/handbook split only — it never
            publishes anything.
          </p>
          <table className="studio-table" data-testid="studio-folder-collections">
            <thead>
              <tr>
                <th>Kind</th>
                <th>Title</th>
                <th>Files</th>
                <th>Matched</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {scan.collections.map((collection) => {
                const draft = drafts[collection.slug] ?? { title: collection.title, kind: collection.kind };
                return (
                  <tr key={collection.slug} data-testid="studio-folder-collection">
                    <td>
                      <select
                        aria-label={`Kind of ${collection.title}`}
                        value={draft.kind}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [collection.slug]: { ...draft, kind: event.target.value as 'event' | 'handbook' },
                          }))
                        }
                      >
                        <option value="event">event</option>
                        <option value="handbook">handbook</option>
                      </select>
                    </td>
                    <td>
                      <input
                        aria-label={`Title of ${collection.title}`}
                        value={draft.title}
                        onChange={(event) =>
                          setDrafts((current) => ({ ...current, [collection.slug]: { ...draft, title: event.target.value } }))
                        }
                      />
                    </td>
                    <td>{collection.files}</td>
                    <td>{collection.matchedFiles}</td>
                    <td>
                      {collection.confirmed ? (
                        <Badge tone="good">confirmed</Badge>
                      ) : (
                        <button
                          type="button"
                          className="studio-button"
                          disabled={busy !== null}
                          data-testid="studio-confirm-collection"
                          onClick={() => confirm(collection.slug, collection.title, collection.kind)}
                        >
                          <Check size={13} /> Confirm
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {scan.collections.length === 0 && (
                <tr>
                  <td colSpan={5}>No collection was discovered in this scan.</td>
                </tr>
              )}
            </tbody>
          </table>

          <h4>Evidence found</h4>
          <table className="studio-table">
            <thead>
              <tr>
                <th>Folder</th>
                <th>State</th>
                <th>Export</th>
                <th>Prompts</th>
                <th>Blocks</th>
                <th>Unreferenced</th>
              </tr>
            </thead>
            <tbody>
              {scan.inputs.map((input) => (
                <tr key={input.label}>
                  <td>{input.dir}</td>
                  <td>{input.stateFile ?? '—'}{input.stateFrom ? <em className="studio-note"> (from {input.stateFrom})</em> : null}</td>
                  <td>{input.exportFile ?? '—'}{input.exportFrom ? <em className="studio-note"> (from {input.exportFrom})</em> : null}</td>
                  <td>{input.promptsFile ?? '—'}</td>
                  <td>
                    {input.exportBlocks} export · {input.eventBlocks} event · {input.handbookBlocks} handbook ·{' '}
                    {input.chapterBlocks} chapter
                    {input.problems.length > 0 && <div className="studio-alert studio-alert--warn">{input.problems.join(' · ')}</div>}
                  </td>
                  <td>{input.skippedBlocks}</td>
                </tr>
              ))}
              {scan.inputs.length === 0 && (
                <tr>
                  <td colSpan={6}>No batch_state.json, results export or prompts.txt in this folder.</td>
                </tr>
              )}
            </tbody>
          </table>

          <h4>Files</h4>
          <div className="studio-actions">
            <select value={fileFilter} onChange={(event) => setFileFilter(event.target.value as typeof fileFilter)} aria-label="Filter files" data-testid="studio-folder-file-filter">
              <option value="all">All files</option>
              <option value="filename-proposed">Proposed matches</option>
              <option value="manual">Attached by hand</option>
              <option value="unmatched">Unresolved</option>
              <option value="ambiguous">Ambiguous</option>
              <option value="task-id">Matched by task id</option>
              <option value="duplicates">Duplicate bytes</option>
            </select>
          </div>
          <table className="studio-table" data-testid="studio-folder-files">
            <thead>
              <tr>
                <th>File</th>
                <th>Match</th>
                <th>Bytes</th>
                <th>Why</th>
              </tr>
            </thead>
            <tbody>
              {files.slice(0, 200).map((file) => (
                <React.Fragment key={file.id}>
                  <tr data-testid="studio-folder-file">
                    <td className="studio-mono">
                      {file.relPath}
                      {(file.matchState === 'unmatched' || file.matchState === 'ambiguous') && (
                        <button
                          type="button"
                          className="studio-button"
                          style={{ marginLeft: 8 }}
                          onClick={() => setOpenFile(openFile === file.id ? null : file.id)}
                          disabled={!file.mediaUrl}
                          data-testid="studio-review-file"
                        >
                          {openFile === file.id ? 'Hide' : 'Review'}
                        </button>
                      )}
                    </td>
                    <td>
                      <Badge tone={file.matchState === 'filename-proposed' || file.matchState === 'task-id' ? 'warn' : file.matchState === 'manual' ? 'good' : 'quiet'}>
                        {MATCH_LABEL[file.matchState] ?? file.matchState}
                      </Badge>
                      {file.sketchCodes.length > 0 && <div className="studio-mono studio-note">{file.sketchCodes.join(', ')}</div>}
                    </td>
                    <td>{file.bytes.toLocaleString()}</td>
                    <td className="studio-note">{file.note}</td>
                  </tr>
                  {openFile === file.id && (
                    <tr data-testid="studio-unresolved-review">
                      <td colSpan={4}>
                        <div className="studio-inline" style={{ alignItems: 'flex-start' }}>
                          {file.mediaUrl ? (
                            <video
                              controls
                              preload="metadata"
                              src={file.mediaUrl}
                              style={{ width: 'min(420px, 100%)', aspectRatio: '16 / 9', background: '#000' }}
                              data-testid="studio-unresolved-video"
                            />
                          ) : (
                            <p className="studio-note">This file is not inside a recorded scan root, so it cannot be played.</p>
                          )}
                          <div style={{ flex: 1, minWidth: 260 }}>
                            <p className="studio-note">
                              Watch the clip, then attach it to the prompt it depicts. Candidates are not matches: they are
                              the prompts whose code or text is closest to the filename.
                            </p>
                            {file.candidates.length === 0 && (
                              <p className="studio-note">
                                No prompt in this folder resembles the filename, so there is nothing honest to attach it
                                to yet.
                              </p>
                            )}
                            {file.candidates.map((candidate) => (
                              <div key={candidate.submissionId} className="studio-candidate" data-testid="studio-candidate">
                                <div>
                                  <strong>#{candidate.number}</strong> <span className="studio-mono">{candidate.code}</span>
                                </div>
                                <p className="studio-note">{candidate.promptExcerpt}</p>
                                <p className="studio-note">{candidate.reason}</p>
                                <button
                                  type="button"
                                  className="studio-button studio-button--primary"
                                  disabled={busy !== null}
                                  onClick={() => attach(file.id, candidate.submissionId)}
                                  data-testid="studio-attach-file"
                                >
                                  <Check size={13} /> Attach to #{candidate.number}
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
              {files.length === 0 && (
                <tr>
                  <td colSpan={4}>No file with this state in the scan.</td>
                </tr>
              )}
            </tbody>
          </table>
          {(files.length > 200 || scan.filesTruncated) && (
            <p className="studio-note">Showing the first {Math.min(files.length, 200)} of {files.length} matching files; the scan itself covers all of them.</p>
          )}
          <p className="studio-note">
            A matching filename is a proposal, not an assignment: a SHA-256 proves two files are the same bytes, not which
            sketch the bytes depict. Playing and reviewing a file does not upload it.
          </p>
        </div>
      )}
    </section>
  );
};
// ---------------------------------------------------------------------------

const SketchPane: React.FC<{ sketchId: string; onBack: () => void; onReload: () => void }> = ({ sketchId, onBack, onReload }) => {
  const [detail, setDetail] = useState<StudioSketchDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [explanation, setExplanation] = useState('');
  // The field belongs to the operator while they are typing. A reload after an
  // approve/select must not overwrite an unsaved explanation with the stored
  // one — that race silently emptied the box and saved null.
  const explanationDirty = useRef(false);
  const [characterLabel, setCharacterLabel] = useState('');
  const [characterBehavior, setCharacterBehavior] = useState('');
  const [characterState, setCharacterState] = useState('requested');
  const [assetKey, setAssetKey] = useState('');
  // Dimensions measured by the browser while the operator watched the file.
  const [measured, setMeasured] = useState<Record<string, { width: number; height: number; duration: number }>>({});
  const [assetWidth, setAssetWidth] = useState('');
  const [assetHeight, setAssetHeight] = useState('');
  const [assetDuration, setAssetDuration] = useState('');
  const [patternId, setPatternId] = useState('');
  const [patternLabel, setPatternLabel] = useState('');
  // Assignment decisions are per submission: the note is what the reviewer saw,
  // and it is required before a render can be given to one sketch.
  const [assignmentNotes, setAssignmentNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const next = await getStudioSketch(sketchId);
      setDetail(next);
      if (!explanationDirty.current) setExplanation(next.sketch.explanation ?? '');
      setError(null);
    } catch (caught) {
      setError((caught as Error).message);
    }
  }, [sketchId]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (name: string, run: () => Promise<void>) => {
    setBusy(name);
    setError(null);
    try {
      await run();
      await load();
      onReload();
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (error && !detail) {
    return (
      <section className="studio-pane">
        <button type="button" className="studio-back" onClick={onBack}>
          <ArrowLeft size={13} /> Back
        </button>
        <p className="studio-alert studio-alert--bad" role="alert">
          <AlertTriangle size={14} /> {error}
        </p>
      </section>
    );
  }

  if (!detail) {
    return (
      <section className="studio-pane" role="status">
        <Loader2 size={16} className="studio-spin" /> Loading the sketch…
      </section>
    );
  }

  const { sketch, submissions } = detail;
  const assignmentUnresolved = !sketch.assignmentResolved;

  return (
    <section className="studio-pane" aria-label={`${sketch.code} ${sketch.title}`} data-testid="studio-sketch" data-sketch-id={sketch.id}>
      <button type="button" className="studio-back" onClick={onBack}>
        <ArrowLeft size={13} /> Back to the collection
      </button>

      <header className="studio-sketch__head">
        <div>
          <p className="studio-kicker">{sketch.code}</p>
          <h2>{sketch.title}</h2>
        </div>
        <div className="studio-badges">
          <Badge tone={sketch.availability === 'playable' ? 'good' : 'warn'}>{AVAILABILITY_LABEL[sketch.availability]}</Badge>
          <Badge tone={sketch.publication === 'published' ? 'good' : 'quiet'}>{sketch.publication}</Badge>
          {assignmentUnresolved && <Badge tone="bad">assignment unresolved</Badge>}
        </div>
      </header>

      {sketch.needsReviewNote && (
        <p className="studio-alert studio-alert--warn" data-testid="studio-sketch-note">
          <AlertTriangle size={14} /> {sketch.needsReviewNote}
        </p>
      )}

      {error && (
        <p className="studio-alert studio-alert--bad" role="alert">
          <AlertTriangle size={14} /> {error}
        </p>
      )}

      <div className="studio-grid">
        <div className="studio-card">
          <h3>Evidence</h3>
          <table className="studio-table" data-testid="studio-submissions">
            <thead>
              <tr>
                <th>Submission</th>
                <th>State</th>
                <th>Relation</th>
                <th>Assignment</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((submission) => (
                <tr key={`${submission.number}-${submission.relation}`}>
                  <td>#{submission.number ?? '—'}</td>
                  <td>{STATE_LABEL[submission.state] ?? submission.state}</td>
                  <td>{RELATION_LABEL[submission.relation] ?? submission.relation}</td>
                  <td>
                    {submission.assignmentState === 'confirmed' ? (
                      <Badge tone="good">confirmed</Badge>
                    ) : submission.assignmentState === 'not-depicted' ? (
                      <Badge tone="quiet">not this sketch</Badge>
                    ) : (
                      <Badge tone="bad">unresolved</Badge>
                    )}
                  </td>
                </tr>
              ))}
              {submissions.length === 0 && (
                <tr>
                  <td colSpan={4}>No submission is linked to this sketch.</td>
                </tr>
              )}
            </tbody>
          </table>
          {submissions
            .filter((submission) => submission.assignmentState === 'unresolved' && submission.id)
            .map((submission) => {
              const note = assignmentNotes[submission.id!] ?? '';
              return (
                <div key={`assign-${submission.id}`} className="studio-assignment" data-testid="studio-assignment">
                  <h4>Submission #{submission.number}: which sketch does this render depict?</h4>
                  <p className="studio-note">
                    Its prompt covered {submission.linkedSketches.map((link) => link.code).join(' and ')} with one task id. Watch the
                    render, describe what you actually see, then name the sketch it belongs to. Nothing is selected or published by
                    this decision.
                  </p>
                  <label className="studio-field">
                    <span>What the render shows (required)</span>
                    <input
                      type="text"
                      value={note}
                      onChange={(event) => setAssignmentNotes((current) => ({ ...current, [submission.id!]: event.target.value }))}
                      placeholder="e.g. a badger leaves the courthouse with a pardon scroll"
                      data-testid="studio-assignment-note"
                    />
                  </label>
                  <div className="studio-actions">
                    {submission.linkedSketches.map((link) => (
                      <button
                        key={link.id}
                        type="button"
                        className="studio-button"
                        disabled={busy !== null || note.trim().length === 0}
                        onClick={() => act('assign', () => assignSubmissionRender(submission.id!, link.id, note))}
                        data-testid={`studio-assign-${link.code}`}
                      >
                        <Check size={13} /> This render is {link.code}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          {submissions
            .filter((submission) => submission.assignmentHistory.length > 0)
            .map((submission) => (
              <details key={`history-${submission.id}`} className="studio-prompt" data-testid="studio-assignment-history">
                <summary>Assignment history, submission #{submission.number}</summary>
                <ul className="studio-rows">
                  {submission.assignmentHistory.map((entry) => (
                    <li key={`${entry.decidedAt}-${entry.depictsCode}`}>
                      <code>{entry.depictsCode}</code>
                      <span>{entry.note}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          {submissions.map((submission) =>
            submission.promptBody ? (
              <details key={`prompt-${submission.number}`} className="studio-prompt">
                <summary>Original prompt, submission #{submission.number}</summary>
                <p>{submission.promptBody}</p>
                {submission.note && <p className="studio-note">{submission.note}</p>}
              </details>
            ) : null,
          )}
        </div>

        <div className="studio-card">
          <h3>Publication</h3>
          <p className="studio-note">App publication is its own switch. It never publishes to a social platform.</p>
          {sketch.publishBlockers.length > 0 ? (
            <ul className="studio-blockers" data-testid="studio-publish-blockers">
              {sketch.publishBlockers.map((blocker) => (
                <li key={blocker}>
                  <CircleSlash size={12} /> {blocker}
                </li>
              ))}
            </ul>
          ) : (
            <p className="studio-ok" data-testid="studio-publish-ready">
              <Check size={13} /> Ready to publish.
            </p>
          )}
          <div className="studio-actions">
            <button
              type="button"
              className="studio-button studio-button--primary"
              // Published is a state, not a repeatable action: once the sketch is
              // live the switch only has one direction left (unpublish).
              disabled={busy !== null || sketch.publication === 'published' || !sketch.canPublish}
              onClick={() => act('publish', () => setSketchPublication(sketch.id, 'published'))}
              data-testid="studio-publish"
            >
              <Eye size={14} /> {sketch.publication === 'published' ? 'Published in the app' : 'Publish in the app'}
            </button>
            <button
              type="button"
              className="studio-button"
              disabled={busy !== null || sketch.publication !== 'published'}
              onClick={() => act('unpublish', () => setSketchPublication(sketch.id, 'unpublished'))}
              data-testid="studio-unpublish"
            >
              <EyeOff size={14} /> Unpublish
            </button>
          </div>
        </div>
      </div>

      <div className="studio-card">
        <h3>Takes ({sketch.takes.length})</h3>
        <p className="studio-note">
          Selecting a take is not publishing it. Alternatives stay playable and listed.
        </p>
        <ul className="studio-takes" data-testid="studio-takes">
          {sketch.takes.map((take) => (
            <li key={take.id} className={`studio-take${take.selected ? ' is-selected' : ''}`}>
              <div className="studio-take__media">
                {take.asset ? (
                  <video controls preload="metadata" src={take.asset.url} data-testid="studio-take-video" />
                ) : take.localFile ? (
                  <video
                    controls
                    preload="metadata"
                    src={
                      take.localFile.mediaUrl ??
                      `/api/studio/local-files/${encodeURIComponent(take.localFile.id)}/media`
                    }
                    data-testid="studio-take-video"
                    onLoadedMetadata={(event) => {
                      const video = event.currentTarget;
                      const next = { width: video.videoWidth, height: video.videoHeight, duration: Number.isFinite(video.duration) ? video.duration : 0 };
                      setMeasured((current) => ({ ...current, [take.id]: next }));
                      setAssetWidth((current) => current || String(next.width));
                      setAssetHeight((current) => current || String(next.height));
                      setAssetDuration((current) => current || next.duration.toFixed(3));
                    }}
                  />
                ) : (
                  <div className="studio-take__placeholder">
                    <Film size={20} />
                    <span>No file on disk or in hosting for this take</span>
                  </div>
                )}
              </div>
              <div className="studio-take__body">
                <div className="studio-badges">
                  <Badge tone={take.selected ? 'good' : 'quiet'}>{take.selected ? 'selected' : 'alternative'}</Badge>
                  <Badge tone={take.review === 'approved' ? 'good' : take.review === 'unreviewed' ? 'quiet' : 'warn'}>{take.review}</Badge>
                  {take.asset && <Badge tone={take.hosted ? 'good' : 'warn'}>{take.hosted ? 'hosted' : 'local only'}</Badge>}
                  {!take.asset && take.localFile && <Badge tone="warn">local file · not registered</Badge>}
                </div>
                {take.localFile && !take.asset && (
                  <p className="studio-note">
                    Playing <span className="studio-mono">{take.localFile.name}</span> straight from disk. It stays
                    outside the app until you register it, and it is never uploaded by registering.
                  </p>
                )}
                {take.asset && (
                  <p className="studio-note">
                    {take.hosted
                      ? 'Hosted object: reachable by public viewers once the sketch is published.'
                      : 'Local-only file: visible in this development preview, never served to a public production reader.'}
                  </p>
                )}
                <dl className="studio-take__meta">
                  <div>
                    <dt>Dimensions</dt>
                    <dd>{take.width && take.height ? `${take.width}×${take.height}` : 'not measured'}</dd>
                  </div>
                  <div>
                    <dt>Duration</dt>
                    <dd>{take.durationSeconds ? `${take.durationSeconds.toFixed(2)}s` : 'not measured'}</dd>
                  </div>
                  <div>
                    <dt>Task</dt>
                    <dd className="studio-mono">{take.taskId.slice(0, 10)}…</dd>
                  </div>
                  {take.asset && (
                    <div>
                      <dt>SHA-256</dt>
                      <dd className="studio-mono">
                        {take.asset.sha256
                          ? `${take.asset.sha256.slice(0, 10)}… ${take.asset.verified ? '· measured on this server' : '· supplied, not verified'}`
                          : 'not recorded'}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="studio-actions">
                  <button
                    type="button"
                    className="studio-button"
                    disabled={busy !== null || !sketch.canSelect || take.selected}
                    title={sketch.canSelect ? undefined : 'The sketch assignment is unresolved'}
                    onClick={() => act('select', () => selectTake(sketch.id, take.id, 'preferred take'))}
                    data-testid="studio-select-take"
                  >
                    <Check size={13} /> Select this take
                  </button>
                  <button
                    type="button"
                    className="studio-button"
                    disabled={busy !== null}
                    onClick={() => act('review', () => reviewTake(sketch.id, take.id, 'approved', null))}
                    data-testid="studio-approve-take"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="studio-button"
                    disabled={busy !== null}
                    onClick={() => act('review', () => reviewTake(sketch.id, take.id, 'needs-changes', 're-shoot'))}
                  >
                    Needs changes
                  </button>
                </div>

                {!take.asset && (
                  <div className="studio-asset-form">
                    {take.localFile && (
                      <div className="studio-actions">
                        <button
                          type="button"
                          className="studio-button studio-button--primary"
                          disabled={busy !== null || !(Number(assetWidth) > 0) || !(Number(assetHeight) > 0)}
                          onClick={() =>
                            act('asset', () =>
                              registerAsset(take.id, {
                                storage: 'local-fixture',
                                localFileId: take.localFile!.id,
                                probe: {
                                  width: Number(assetWidth) || measured[take.id]?.width || null,
                                  height: Number(assetHeight) || measured[take.id]?.height || null,
                                  duration: Number(assetDuration) || measured[take.id]?.duration || null,
                                },
                              }).then(() => undefined),
                            )
                          }
                          data-testid="studio-register-scanned-file"
                        >
                          <Check size={13} /> Register this scanned file
                        </button>
                        <span className="studio-note">
                          Measured {assetWidth || '—'}×{assetHeight || '—'}
                          {assetDuration ? ` · ${assetDuration}s` : ''}. The file stays where it is.
                        </span>
                      </div>
                    )}
                    <p className="studio-note">
                      Or register a hosted object the CLI already uploaded. A HEAD request proves the URL answers
                      and gives its size and type — it does <strong>not</strong> verify a SHA-256, so any digest is
                      recorded as supplied, not as checked. Dimensions and duration come from the operator’s ffprobe
                      reading or the browser’s own measurement.
                    </p>
                    <div className="studio-inline">
                      <input
                        value={assetKey}
                        onChange={(event) => setAssetKey(event.target.value)}
                        placeholder="uploaded object key / local fixture filename"
                        aria-label="Asset key"
                        data-testid="studio-asset-key"
                      />
                      <input
                        value={assetWidth}
                        onChange={(event) => setAssetWidth(event.target.value)}
                        placeholder="width"
                        aria-label="Measured width"
                        inputMode="numeric"
                        className="studio-input--short"
                      />
                      <input
                        value={assetHeight}
                        onChange={(event) => setAssetHeight(event.target.value)}
                        placeholder="height"
                        aria-label="Measured height"
                        inputMode="numeric"
                        className="studio-input--short"
                      />
                      <input
                        value={assetDuration}
                        onChange={(event) => setAssetDuration(event.target.value)}
                        placeholder="seconds"
                        aria-label="Measured duration"
                        inputMode="decimal"
                        className="studio-input--short"
                      />
                      <button
                        type="button"
                        className="studio-button"
                        disabled={
                          busy !== null ||
                          assetKey.trim().length === 0 ||
                          !(Number(assetWidth) > 0) ||
                          !(Number(assetHeight) > 0) ||
                          !(Number(assetDuration) > 0)
                        }
                        onClick={() =>
                          act('asset', () =>
                            registerAsset(take.id, {
                              storage: 'local-fixture',
                              key: assetKey.trim(),
                              probe: { width: Number(assetWidth), height: Number(assetHeight), duration: Number(assetDuration) },
                            }).then(() => undefined),
                          )
                        }
                        data-testid="studio-register-asset"
                      >
                        Register file
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </li>
          ))}
          {sketch.takes.length === 0 && <li className="studio-empty">No take exists yet — the task has no result.</li>}
        </ul>
      </div>

      <div className="studio-grid">
        <div className="studio-card">
          <h3>What the viewer reads</h3>
          <label className="studio-field">
            <span>Public explanation</span>
            <textarea
              rows={5}
              value={explanation}
              onChange={(event) => {
                explanationDirty.current = true;
                setExplanation(event.target.value);
              }}
              data-testid="studio-explanation"
            />
          </label>
          <button
            type="button"
            className="studio-button"
            disabled={busy !== null}
            onClick={() =>
              act('explanation', async () => {
                await saveSketch(sketch.id, { explanation: explanation.trim() || null });
                explanationDirty.current = false;
              })
            }
            data-testid="studio-save-explanation"
          >
            Save explanation
          </button>
        </div>

        <div className="studio-card">
          <h3>Patterns &amp; characters</h3>
          <ul className="studio-links">
            {sketch.patterns.map((pattern) => (
              <li key={pattern.label}>
                <span>{pattern.label}</span>
                {pattern.state === 'confirmed' ? (
                  <Badge tone="good">{pattern.patternId}</Badge>
                ) : (
                  <Badge tone="warn">
                    {pattern.state}
                    {pattern.candidates.length > 0 ? `: ${pattern.candidates.join(' / ')}` : ''}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
          <div className="studio-inline">
            <input value={patternLabel} onChange={(event) => setPatternLabel(event.target.value)} placeholder="label" aria-label="Pattern label" />
            <input value={patternId} onChange={(event) => setPatternId(event.target.value)} placeholder="canonical pattern id" aria-label="Canonical pattern id" />
            <button
              type="button"
              className="studio-button"
              disabled={busy !== null || !patternLabel.trim() || !patternId.trim()}
              onClick={() => act('pattern', () => setPatternLink(sketch.id, patternLabel.trim(), patternId.trim()))}
            >
              Confirm link
            </button>
          </div>

          <ul className="studio-links">
            {sketch.characters.map((character) => (
              <li key={character.id}>
                <span>
                  {character.label} <em className="studio-note">({character.role})</em>
                </span>
                {character.mascotState === 'visually-confirmed' ? (
                  <Badge tone="good">visually confirmed</Badge>
                ) : (
                  <>
                    <Badge tone="warn">{character.mascotState.replace('-', ' ')}</Badge>
                    <button type="button" className="studio-link" onClick={() => act('character', () => confirmCharacter(character.id))}>
                      Confirm in the render
                    </button>
                  </>
                )}
              </li>
            ))}
            {sketch.characters.length === 0 && <li className="studio-note">No character recorded. Nothing is inferred from the prompt.</li>}
          </ul>
          <div className="studio-inline">
            <input value={characterLabel} onChange={(event) => setCharacterLabel(event.target.value)} placeholder="who appears (as written)" aria-label="Character label" />
            <input value={characterBehavior} onChange={(event) => setCharacterBehavior(event.target.value)} placeholder="what they do" aria-label="Depicted behavior" />
            <select value={characterState} onChange={(event) => setCharacterState(event.target.value)} aria-label="Character state">
              <option value="requested">requested by the prompt</option>
              <option value="depicted-unconfirmed">depicted, unconfirmed</option>
              <option value="visually-confirmed">visually confirmed</option>
            </select>
            <button
              type="button"
              className="studio-button"
              disabled={busy !== null || !characterLabel.trim()}
              onClick={() =>
                act('character', () =>
                  addCharacter(sketch.id, {
                    label: characterLabel.trim(),
                    role: 'protagonist',
                    depictedBehavior: characterBehavior.trim() || null,
                    mascotState: characterState,
                    note: null,
                  }),
                )
              }
            >
              Add character
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

// ---------------------------------------------------------------------------
// Shell
// ---------------------------------------------------------------------------

/** Mirrors `DEV_TOKENS.owner` in lib/server/videoAuth; the server decides. */
const DEV_OWNER_TOKEN = 'dev-owner';

// ---------------------------------------------------------------------------
// Collection review
// ---------------------------------------------------------------------------

const CONFIDENCE_TONE: Record<StudioConfidence, 'good' | 'warn' | 'bad' | 'quiet'> = {
  confirmed: 'good',
  strong: 'good',
  probable: 'warn',
  weak: 'bad',
};

const CONFIDENCE_LABEL: Record<StudioConfidence, string> = {
  confirmed: 'confirmed',
  strong: 'strong evidence',
  probable: 'probable',
  weak: 'weak evidence',
};

const REVIEW_LABEL: Record<string, string> = {
  proposed: 'proposed',
  confirmed: 'confirmed',
  rejected: 'rejected',
  merged: 'merged away',
};

/**
 * The review queue for the collections an import discovered.
 *
 * Selection is what makes a 64-row review practical: confirm the batch that is
 * obviously right, then drop back to the handful that need words. Every action
 * appends to the decision history, and each row offers undo for its own last
 * decision. Nothing on this screen publishes.
 */
const CollectionsPane: React.FC<{
  rows: StudioCollectionRow[];
  decisions: StudioCollectionDecision[];
  onReload: () => Promise<void>;
  onOpen: (slug: string) => void;
}> = ({ rows, decisions, onReload, onOpen }) => {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showReviewed, setShowReviewed] = useState(false);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [mergeTarget, setMergeTarget] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const active = rows.filter((row) => row.reviewState !== 'merged' && row.reviewState !== 'rejected');
  const visible = showReviewed ? rows : active;
  const selectedRows = rows.filter((row) => selected.has(row.id));

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
      await onReload();
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const confirmSelected = () =>
    run(async () => {
      for (const row of selectedRows) {
        if (row.reviewState === 'merged') continue;
        await decideCollection(row.id, { action: 'confirm' });
      }
      setSelected(new Set());
    });

  const rejectSelected = () =>
    run(async () => {
      for (const row of selectedRows) {
        if (row.reviewState === 'merged') continue;
        await decideCollection(row.id, { action: 'reject' });
      }
      setSelected(new Set());
    });

  const lastOpenDecision = (collectionId: string) =>
    decisions.find((decision) => decision.collectionId === collectionId && !decision.undoneAt) ?? null;

  // Counted over every row, including the hidden rejected and merged ones —
  // a queue that reports zero rejections because it hid them is lying.
  const statusCounts: Record<string, number> = {};
  for (const row of rows) {
    const key = row.reviewState ?? 'proposed';
    statusCounts[key] = (statusCounts[key] ?? 0) + 1;
  }

  return (
    <section className="studio-pane" aria-label="Collections">
      <div className="studio-pane__head">
        <h2>Collection review</h2>
        <p>
          {rows.length} discovered collections: {statusCounts.proposed ?? 0} proposed, {statusCounts.confirmed ?? 0} confirmed,{' '}
          {statusCounts.rejected ?? 0} rejected, {statusCounts.merged ?? 0} merged away. Confidence is derived from the
          evidence the import kept — the archive's own words, how many labels resolve, how many sketches have prompts —
          not from a guess about what a file shows.
        </p>
      </div>

      {error && (
        <p className="studio-alert studio-alert--bad" role="alert" data-testid="studio-review-error">
          <AlertTriangle size={14} /> {error}
        </p>
      )}

      <div className="studio-review-bar" data-testid="studio-review-bar">
        <button
          type="button"
          className="studio-button"
          onClick={() => setSelected(new Set(active.filter((row) => row.confidence === 'strong').map((row) => row.id)))}
          data-testid="studio-review-select-strong"
        >
          Select strong evidence ({active.filter((row) => row.confidence === 'strong').length})
        </button>
        <button
          type="button"
          className="studio-button"
          onClick={() => setSelected(new Set(active.filter((row) => row.reviewState === 'proposed').map((row) => row.id)))}
          data-testid="studio-review-select-proposed"
        >
          Select all proposed ({active.filter((row) => row.reviewState === 'proposed').length})
        </button>
        <button type="button" className="studio-button" onClick={() => setSelected(new Set())} disabled={selected.size === 0}>
          Clear
        </button>
        <button
          type="button"
          className="studio-button"
          onClick={() => setShowReviewed((value) => !value)}
          data-testid="studio-review-show-inactive"
        >
          {showReviewed ? 'Hide' : 'Show'} rejected and merged
        </button>

        <span className="studio-review-bar__spacer" />

        <button
          type="button"
          className="studio-button studio-button--primary"
          disabled={busy || selected.size === 0}
          onClick={confirmSelected}
          data-testid="studio-review-bulk-confirm"
        >
          <Check size={13} /> Confirm selected ({selected.size})
        </button>
        <button
          type="button"
          className="studio-button"
          disabled={busy || selected.size === 0}
          onClick={rejectSelected}
          data-testid="studio-review-bulk-reject"
        >
          <CircleSlash size={13} /> Reject selected
        </button>
        <select
          value={mergeTarget}
          onChange={(event) => setMergeTarget(event.target.value)}
          aria-label="Merge into collection"
          data-testid="studio-review-merge-target"
        >
          <option value="">Merge into…</option>
          {active
            .filter((row) => !selected.has(row.id))
            .map((row) => (
              <option key={row.id} value={row.id}>
                {row.title}
              </option>
            ))}
        </select>
        <button
          type="button"
          className="studio-button"
          disabled={busy || selected.size === 0 || !mergeTarget}
          onClick={() =>
            run(async () => {
              for (const row of selectedRows) {
                if (row.id === mergeTarget) continue;
                await decideCollection(row.id, { action: 'merge', targetCollectionId: mergeTarget });
              }
              setSelected(new Set());
              setMergeTarget('');
            })
          }
          data-testid="studio-review-merge"
        >
          Merge selected
        </button>
      </div>

      <table className="studio-table studio-review-table" data-testid="studio-review-collections">
        <thead>
          <tr>
            <th aria-label="Select" />
            <th>Collection</th>
            <th>Kind</th>
            <th>Evidence</th>
            <th>Review</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => {
            const last = lastOpenDecision(row.id);
            return (
              <tr key={row.id} data-testid="studio-review-row" data-confidence={row.confidence} data-collection-slug={row.slug}>
                <td>
                  <input
                    type="checkbox"
                    checked={selected.has(row.id)}
                    disabled={row.reviewState === 'merged'}
                    onChange={() => toggle(row.id)}
                    aria-label={`Select ${row.title}`}
                    data-testid="studio-review-select"
                  />
                </td>
                <td>
                  {renameId === row.id ? (
                    <span className="studio-inline">
                      <input
                        value={renameValue}
                        onChange={(event) => setRenameValue(event.target.value)}
                        aria-label={`New title for ${row.title}`}
                        data-testid="studio-review-rename-input"
                      />
                      <button
                        type="button"
                        className="studio-button studio-button--primary"
                        disabled={busy || renameValue.trim().length === 0}
                        onClick={() =>
                          run(async () => {
                            await decideCollection(row.id, { action: 'rename', title: renameValue.trim() });
                            setRenameId(null);
                          })
                        }
                        data-testid="studio-review-save-rename"
                      >
                        Save
                      </button>
                      <button type="button" className="studio-button" onClick={() => setRenameId(null)}>
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="studio-collection"
                        onClick={() => onOpen(row.slug)}
                        data-testid="studio-review-open"
                      >
                        <span className="studio-collection__title">{row.title}</span>
                      </button>
                      {row.proposedTitle && row.proposedTitle !== row.title && (
                        <span className="studio-note" data-testid="studio-review-proposed">
                          archive said “{row.proposedTitle}”{row.proposedKind && row.proposedKind !== row.kind ? ` · ${row.proposedKind}` : ''}
                        </span>
                      )}
                      {row.evidence.prefixes.length > 1 && (
                        <span className="studio-note">codes: {row.evidence.prefixes.join(' · ')}</span>
                      )}
                    </>
                  )}
                </td>
                <td>
                  <select
                    value={row.kind ?? 'event'}
                    onChange={(event) =>
                      run(() => decideCollection(row.id, { action: 'reclassify', kind: event.target.value as 'event' | 'handbook' }))
                    }
                    aria-label={`Kind for ${row.title}`}
                    data-testid="studio-review-kind"
                  >
                    <option value="event">event</option>
                    <option value="handbook">handbook</option>
                  </select>
                </td>
                <td>
                  <Badge tone={CONFIDENCE_TONE[row.confidence]}>{CONFIDENCE_LABEL[row.confidence]}</Badge>
                  <div className="studio-note" data-testid="studio-review-counts">
                    {row.sketchCount} sketches · {row.evidence.fileCount} files · {row.evidence.takeCount} takes ·{' '}
                    {row.evidence.labelsConfirmed}/{row.evidence.labelsTotal} labels
                  </div>
                  <details className="studio-reasons" data-testid="studio-review-reasons">
                    <summary>Why</summary>
                    <ul>
                      {row.confidenceReasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </details>
                  {row.confidenceReasons.length > 0 && (
                    <p className="studio-note studio-reasons__lead" data-testid="studio-review-reason-lead">
                      {row.confidenceReasons[0]}
                    </p>
                  )}
                </td>
                <td>
                  <span data-testid="studio-review-state">
                    <Badge tone={row.reviewState === 'confirmed' ? 'good' : row.reviewState === 'proposed' ? 'warn' : 'bad'}>
                      {REVIEW_LABEL[row.reviewState ?? 'proposed']}
                    </Badge>
                  </span>
                  <div className="studio-note">{row.decisions} decision(s)</div>
                </td>
                <td>
                  <div className="studio-review-actions">
                    {row.reviewState !== 'confirmed' && row.reviewState !== 'merged' && (
                      <button
                        type="button"
                        className="studio-button"
                        disabled={busy}
                        onClick={() => run(() => decideCollection(row.id, { action: 'confirm' }))}
                        data-testid="studio-review-confirm"
                      >
                        Confirm
                      </button>
                    )}
                    <button
                      type="button"
                      className="studio-button"
                      disabled={busy || row.reviewState === 'merged'}
                      onClick={() => {
                        setRenameId(row.id);
                        setRenameValue(row.title);
                      }}
                      data-testid="studio-review-rename"
                    >
                      Rename
                    </button>
                    {row.reviewState === 'rejected' ? (
                      <button
                        type="button"
                        className="studio-button"
                        disabled={busy}
                        onClick={() => run(() => decideCollection(row.id, { action: 'reopen' }))}
                        data-testid="studio-review-reopen"
                      >
                        Reopen
                      </button>
                    ) : (
                      row.reviewState !== 'merged' && (
                        <button
                          type="button"
                          className="studio-button"
                          disabled={busy}
                          onClick={() => run(() => decideCollection(row.id, { action: 'reject' }))}
                          data-testid="studio-review-reject"
                        >
                          Reject
                        </button>
                      )
                    )}
                    {row.reviewState === 'confirmed' && (
                      <button
                        type="button"
                        className="studio-button"
                        disabled={busy}
                        onClick={() => run(() => decideCollection(row.id, { action: 'reopen' }))}
                      >
                        Reopen
                      </button>
                    )}
                    {last && (
                      <button
                        type="button"
                        className="studio-button"
                        disabled={busy}
                        onClick={() => run(() => undoCollectionDecision(last.id))}
                        data-testid="studio-review-undo"
                        title={`Undo ${last.action} from ${last.decidedAt.slice(0, 16).replace('T', ' ')}`}
                      >
                        Undo {last.action}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="studio-card" data-testid="studio-review-history">
        <h3>Decision history</h3>
        <p className="studio-note">
          Every confirm, rename, reclassify, merge, split and rejection is kept with the state it replaced. Undo is a
          stack: the newest open decision for a collection is the one that can be reversed.
        </p>
        {decisions.length === 0 ? (
          <p className="studio-empty">No editorial decisions yet. The import's proposals are untouched.</p>
        ) : (
          <ul className="studio-rows">
            {decisions.slice(0, 24).map((decision) => (
              <li key={decision.id} data-testid="studio-review-decision">
                <code>{decision.action}</code>
                <span>
                  {decision.collectionTitle}
                  {decision.counterpartTitle ? ` → ${decision.counterpartTitle}` : ''}
                  {decision.movedSketches > 0 ? ` (${decision.movedSketches} sketches moved)` : ''}
                </span>
                <span className="studio-note">{decision.decidedAt.slice(0, 16).replace('T', ' ')}</span>
                {decision.undoneAt ? (
                  <Badge tone="quiet">undone</Badge>
                ) : (
                  <button
                    type="button"
                    className="studio-button"
                    disabled={busy}
                    onClick={() => run(() => undoCollectionDecision(decision.id))}
                    data-testid="studio-review-history-undo"
                  >
                    Undo
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

/** Exactly what is publishable now, grouped by collection. */
const PublishQueuePane: React.FC<{ onOpen: (slug: string) => void }> = ({ onOpen }) => {
  const [queue, setQueue] = useState<EditorialQueueResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getEditorialQueue()
      .then((next) => {
        if (!cancelled) setQueue(next);
      })
      .catch((caught: Error) => {
        if (!cancelled) setError(caught.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="studio-alert studio-alert--bad" role="alert">{error}</p>;
  if (!queue) return <p className="studio-empty" role="status"><Loader2 size={16} className="studio-spin" /> Building the queue…</p>;

  const ready = queue.collections.filter((entry) => entry.readyCount > 0);
  const waiting = queue.collections.filter((entry) => entry.readyCount === 0 && entry.blockedCount > 0);

  return (
    <section className="studio-pane" aria-label="Publish-ready queue" data-testid="studio-publish-queue">
      <div className="studio-pane__head">
        <h2>Publish-ready queue</h2>
        <p>
          {queue.readySketchCount} sketch(es) in {ready.length} collection(s) pass every publish check right now;{' '}
          {queue.publishedSketchCount} are already published and {queue.blockedSketchCount} are blocked. This list is
          computed by the same predicate the publish route enforces, so it is what the server will accept.
        </p>
      </div>

      <table className="studio-table">
        <thead>
          <tr>
            <th>Blocker</th>
            <th>Sketches</th>
          </tr>
        </thead>
        <tbody>
          {queue.byBlocker.map((entry) => (
            <tr key={entry.blocker} data-testid="studio-queue-blocker">
              <td>{entry.blocker}</td>
              <td>{entry.count}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Ready now</h3>
      {ready.length === 0 ? (
        <p className="studio-empty" data-testid="studio-queue-empty">
          No sketch is publishable yet. The blockers above are the whole distance; nothing has been published.
        </p>
      ) : (
        <ul className="studio-rows">
          {ready.map((entry) => (
            <li key={entry.id} data-testid="studio-queue-collection">
              <button type="button" className="studio-button" onClick={() => onOpen(entry.slug)}>
                {entry.title}
              </button>
              <Badge tone="good">{entry.readyCount} ready</Badge>
              <Badge tone="warn">{entry.confidence}</Badge>
              <span className="studio-note">{entry.sketches.filter((sketch) => sketch.readiness === 'ready').map((sketch) => sketch.code).join(', ')}</span>
            </li>
          ))}
        </ul>
      )}

      <h3>Waiting</h3>
      <ul className="studio-rows">
        {waiting.map((entry) => (
          <li key={entry.id} data-testid="studio-queue-waiting">
            <span>{entry.title}</span>
            <span className="studio-note">
              {entry.blockers.map((blocker) => `${blocker.blocker} (${blocker.count})`).join(' · ')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export const VideoStudio: React.FC = () => {
  const [session, setSession] = useState<StudioSession | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [devToken, setDevToken] = useState('');
  const [view, setView] = useState<View>({ kind: 'folder' });
  const [collections, setCollections] = useState<Awaited<ReturnType<typeof getStudioCatalog>> | null>(null);
  const [collection, setCollection] = useState<{ collection: StudioCollection; sketches: StudioSketch[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reloadCatalog = useCallback(async () => {
    try {
      setCollections(await getStudioCatalog());
      setError(null);
    } catch (caught) {
      setError((caught as Error).message);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const resolved = await getStudioSession();
        if (cancelled) return;
        setSession(resolved);
        setSessionError(null);
        await reloadCatalog();
      } catch (caught) {
        if (cancelled) return;
        setSessionError((caught as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadCatalog]);

  useEffect(() => {
    if (view.kind !== 'collection') return;
    let cancelled = false;
    getStudioCollection(view.slug)
      .then((next) => {
        if (!cancelled) setCollection(next);
      })
      .catch((caught: Error) => {
        if (!cancelled) setError(caught.message);
      });
    return () => {
      cancelled = true;
    };
  }, [view]);

  const knownDevToken = useMemo(() => getDevStudioToken(), []);
  const [sketchFilter, setSketchFilter] = useState<'all' | 'file' | 'no-file' | 'unresolved' | 'unreviewed' | 'selected' | 'approved'>('all');
  const [sketchQuery, setSketchQuery] = useState('');
  const [splitIds, setSplitIds] = useState<Set<string>>(new Set());
  const [splitTitle, setSplitTitle] = useState('');

  // A selection belongs to one collection; moving to another clears it so a
  // split can never carry a sketch id across collections.
  useEffect(() => {
    setSplitIds(new Set());
    setSplitTitle('');
  }, [view.kind === 'collection' ? view.slug : null]);

  const collectionMeta = collection
    ? (collections?.collections.find((row) => row.slug === collection.collection.slug) ?? null)
    : null;

  const filteredSketches = useMemo(() => {
    const sketches = collection?.sketches ?? [];
    const hasFile = (sketch: StudioSketch) => sketch.takes.some((take) => take.asset !== null || take.localFile !== null);
    const query = sketchQuery.trim().toLowerCase();
    return sketches.filter((sketch) => {
      if (query && !`${sketch.code} ${sketch.title}`.toLowerCase().includes(query)) return false;
      switch (sketchFilter) {
        case 'file':
          return hasFile(sketch);
        case 'no-file':
          return !hasFile(sketch);
        case 'unresolved':
          return !sketch.assignmentResolved || sketch.patterns.some((pattern) => pattern.state !== 'confirmed');
        case 'unreviewed':
          return sketch.takes.some((take) => take.review === 'unreviewed');
        case 'selected':
          return sketch.selectedTakeId !== null;
        case 'approved':
          return sketch.takes.some((take) => take.review === 'approved');
        default:
          return true;
      }
    });
  }, [collection, sketchFilter, sketchQuery]);

  if (loading) {
    return (
      <div className="studio-shell">
        <p className="studio-empty" role="status">
          <Loader2 size={16} className="studio-spin" /> Checking your Studio role…
        </p>
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="studio-shell">
        <div className="studio-denied" data-testid="studio-denied" role="alert">
          <ShieldAlert size={22} />
          <h1>Video Studio</h1>
          <p>{sessionError}</p>
          <p className="studio-note">
            Administration is a server-side role. Signing in is not enough, and this page being reachable is not
            permission.
          </p>
          {knownDevToken === null && (
            <div className="studio-dev">
              <label className="studio-field">
                <span>Development owner token (development builds only)</span>
                <input value={devToken} onChange={(event) => setDevToken(event.target.value)} data-testid="studio-dev-token" />
              </label>
              <button
                type="button"
                className="studio-button"
                onClick={() => {
                  setDevStudioToken(devToken.trim());
                  window.location.reload();
                }}
              >
                Use this session
              </button>
              {/* One click for the local reviewer. `import.meta.env.DEV` is
                  false in every built bundle, so this control — like the
                  server's acceptance of the token — exists only in `npm run
                  dev`. */}
              {import.meta.env.DEV && (
                <button
                  type="button"
                  className="studio-button studio-button--primary"
                  onClick={() => {
                    setDevStudioToken(DEV_OWNER_TOKEN);
                    window.location.reload();
                  }}
                  data-testid="studio-dev-owner"
                >
                  Enter as the development owner
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="studio-shell">
      <header className="studio-topbar">
        <div>
          <p className="studio-kicker">Private · Video Studio</p>
          <h1>Shared video catalog</h1>
          <p className="studio-note">
            {session?.actor.role} · {session?.actor.source === 'development' ? 'development session' : 'signed-in account'}
          </p>
        </div>
        <div className="studio-actions">
          <button type="button" className="studio-button" onClick={() => reloadCatalog()}>
            <RefreshCw size={13} /> Refresh
          </button>
          <a className="studio-button" href="/#/home">
            <X size={13} /> Close Studio
          </a>
        </div>
      </header>

      {error && (
        <p className="studio-alert studio-alert--bad" role="alert">
          <AlertTriangle size={14} /> {error}
        </p>
      )}

      <nav className="studio-tabs" aria-label="Studio sections">
        <button
          type="button"
          className={view.kind === 'folder' ? 'is-active' : undefined}
          onClick={() => setView({ kind: 'folder' })}
          data-testid="studio-tab-folder"
        >
          Folder scan
        </button>
        <button type="button" className={view.kind === 'import' ? 'is-active' : undefined} onClick={() => setView({ kind: 'import' })} data-testid="studio-tab-import">
          Two files
        </button>
        <button
          type="button"
          className={view.kind !== 'import' && view.kind !== 'folder' && view.kind !== 'queue' ? 'is-active' : undefined}
          onClick={() => setView({ kind: 'collections' })}
          data-testid="studio-tab-collections"
        >
          Collections
        </button>
        <button
          type="button"
          className={view.kind === 'queue' ? 'is-active' : undefined}
          onClick={() => setView({ kind: 'queue' })}
          data-testid="studio-tab-queue"
        >
          Publish-ready
        </button>
        {collections && (
          <span className="studio-note" data-testid="studio-counts">
            {collections.counts.sketches} sketches · {collections.counts.takes} takes · {collections.counts.localFiles ?? 0} local files ·{' '}
            {collections.counts.unresolvedAssignments} unresolved assignment(s) · {collections.counts.unresolvedLabels} unresolved label(s)
          </span>
        )}
      </nav>

      {view.kind === 'folder' && <FolderPane onApplied={reloadCatalog} lastRoot={collections?.scans[0]?.root} />}

      {view.kind === 'import' && <ImportPane onApplied={reloadCatalog} />}

      {view.kind === 'queue' && (
        <PublishQueuePane onOpen={(slug) => setView({ kind: 'collection', slug })} />
      )}

      {view.kind === 'collections' && collections && (
        <>
          <CollectionsPane
            rows={collections.collections}
            decisions={collections.decisions}
            onReload={reloadCatalog}
            onOpen={(slug) => setView({ kind: 'collection', slug })}
          />

          {collections.rows.length > 0 && (
            <div className="studio-card">
              <h3>Unresolved queue</h3>
              <ul className="studio-rows" data-testid="studio-unresolved">
                {collections.rows.map((row) => (
                  <li key={row.id}>
                    <code>{row.locator}</code>
                    <Badge tone={row.state === 'conflict' ? 'bad' : 'warn'}>{row.state}</Badge>
                    <span>{row.reason ?? row.sketchCodes.join(', ')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {view.kind === 'collection' && collection && (
        <section className="studio-pane" aria-label={collection.collection.title}>
          <div className="studio-collection-head">
            <button type="button" className="studio-back" onClick={() => setView({ kind: 'collections' })} data-testid="studio-back">
              <ArrowLeft size={13} /> Collections
            </button>
            <h2>{collection.collection.title}</h2>
            <p className="studio-note">{collection.collection.subtitle}</p>
            {collectionMeta && (
              <p className="studio-note" data-testid="studio-collection-meta">
                {collectionMeta.kind} · {REVIEW_LABEL[collectionMeta.reviewState ?? 'proposed']} ·{' '}
                {CONFIDENCE_LABEL[collectionMeta.confidence]} · {collectionMeta.evidence.fileCount} file(s) ·{' '}
                {collectionMeta.evidence.labelsConfirmed}/{collectionMeta.evidence.labelsTotal} labels resolve
                {collectionMeta.proposedTitle !== collectionMeta.title
                  ? ` · archive said “${collectionMeta.proposedTitle}”`
                  : ''}
              </p>
            )}
            <div className="studio-actions">
              <button
                type="button"
                className="studio-button"
                data-testid="studio-publish-collection"
                onClick={async () => {
                  await setCollectionPublication(collection.collection.id, 'published').catch((caught: Error) => setError(caught.message));
                  await reloadCatalog();
                }}
              >
                <Eye size={13} /> Publish collection page
              </button>
              <button
                type="button"
                className="studio-button"
                onClick={async () => {
                  await setCollectionPublication(collection.collection.id, 'unpublished').catch((caught: Error) => setError(caught.message));
                  await reloadCatalog();
                }}
              >
                <EyeOff size={13} /> Unpublish collection
              </button>
            </div>
          </div>

          <div className="studio-inline">
            <input
              value={sketchQuery}
              onChange={(event) => setSketchQuery(event.target.value)}
              placeholder="Find a sketch by code or title"
              aria-label="Find a sketch"
              data-testid="studio-sketch-search"
            />
            <select
              value={sketchFilter}
              onChange={(event) => setSketchFilter(event.target.value as typeof sketchFilter)}
              aria-label="Filter sketches"
              data-testid="studio-sketch-filter"
            >
              <option value="all">All sketches</option>
              <option value="file">Has a playable file</option>
              <option value="no-file">No file yet</option>
              <option value="unresolved">Unresolved mapping</option>
              <option value="unreviewed">Unreviewed take</option>
              <option value="selected">Has a selected take</option>
              <option value="approved">Has an approved take</option>
            </select>
            <span className="studio-note" data-testid="studio-sketch-filter-count">
              {filteredSketches.length} of {collection.sketches.length}
            </span>
          </div>

          {splitIds.size > 0 && (
            <div className="studio-card studio-split" data-testid="studio-split-panel">
              <h3>Split {splitIds.size} sketch(es) into a new collection</h3>
              <p className="studio-note">
                The moved sketches keep their codes, prompts, takes and files. The new collection starts as a private
                draft and is recorded as confirmed, because a split is a person's decision rather than an import
                proposal.
              </p>
              <div className="studio-inline">
                <input
                  value={splitTitle}
                  onChange={(event) => setSplitTitle(event.target.value)}
                  placeholder="Title for the new collection"
                  aria-label="Title for the new collection"
                  data-testid="studio-split-title"
                />
                <button
                  type="button"
                  className="studio-button studio-button--primary"
                  disabled={splitTitle.trim().length === 0}
                  onClick={async () => {
                    await decideCollection(collection.collection.id, {
                      action: 'split',
                      sketchIds: [...splitIds],
                      newTitle: splitTitle.trim(),
                    }).catch((caught: Error) => setError(caught.message));
                    setSplitIds(new Set());
                    setSplitTitle('');
                    await reloadCatalog();
                    const refreshed = await getStudioCollection(collection.collection.slug).catch(() => null);
                    if (refreshed) setCollection(refreshed);
                  }}
                  data-testid="studio-split-apply"
                >
                  Split selected
                </button>
                <button type="button" className="studio-button" onClick={() => setSplitIds(new Set())}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          <ul className="studio-sketch-list" data-testid="studio-sketch-list">
            {filteredSketches.map((sketch) => (
              <li key={sketch.id} className="studio-sketch-item">
                <input
                  type="checkbox"
                  checked={splitIds.has(sketch.id)}
                  onChange={() =>
                    setSplitIds((current) => {
                      const next = new Set(current);
                      if (next.has(sketch.id)) next.delete(sketch.id);
                      else next.add(sketch.id);
                      return next;
                    })
                  }
                  aria-label={`Select ${sketch.code} for a split`}
                  data-testid="studio-split-select"
                />
                <button type="button" className="studio-sketch-row" onClick={() => setView({ kind: 'sketch', slug: collection.collection.slug, sketchId: sketch.id })} data-testid="studio-sketch-row">
                  <span className="studio-kicker">{sketch.code}</span>
                  <span className="studio-sketch-row__title">{sketch.title}</span>
                  <span className="studio-badges">
                    <Badge tone={sketch.availability === 'playable' ? 'good' : 'warn'}>{AVAILABILITY_LABEL[sketch.availability]}</Badge>
                    {!sketch.assignmentResolved && <Badge tone="bad">unresolved</Badge>}
                    {sketch.publication === 'published' && <Badge tone="good">published</Badge>}
                    {sketch.patterns.filter((pattern) => pattern.state !== 'confirmed').length > 0 && <Badge tone="warn">label to resolve</Badge>}
                  </span>
                </button>
              </li>
            ))}
            {filteredSketches.length === 0 && (
              <li className="studio-empty">No sketch matches this filter. The records are still here — clear the filter to see them.</li>
            )}
          </ul>
        </section>
      )}

      {view.kind === 'sketch' && (
        <SketchPane
          sketchId={view.sketchId}
          onBack={() => setView({ kind: 'collection', slug: view.slug })}
          onReload={reloadCatalog}
        />
      )}
    </div>
  );
};
