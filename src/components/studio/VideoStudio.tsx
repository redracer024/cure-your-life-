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
  applyImport,
  assignSubmissionRender,
  confirmCharacter,
  getStudioCatalog,
  getStudioCollection,
  getStudioSession,
  getStudioSketch,
  getDevStudioToken,
  previewImport,
  registerAsset,
  reviewTake,
  saveSketch,
  selectTake,
  setCollectionPublication,
  setDevStudioToken,
  setPatternLink,
  setSketchPublication,
  type ImportPreview,
  type StudioCollection,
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

type View = { kind: 'import' } | { kind: 'collections' } | { kind: 'collection'; slug: string } | { kind: 'sketch'; slug: string; sketchId: string };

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
// Sketch detail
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
    <section className="studio-pane" aria-label={`${sketch.code} ${sketch.title}`} data-testid="studio-sketch">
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
                  <td>{submission.relation}</td>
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
              disabled={busy !== null || (sketch.publication !== 'published' && !sketch.canPublish)}
              onClick={() => act('publish', () => setSketchPublication(sketch.id, 'published'))}
              data-testid="studio-publish"
            >
              <Eye size={14} /> Publish in the app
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
                ) : (
                  <div className="studio-take__placeholder">
                    <Film size={20} />
                    <span>No file registered</span>
                  </div>
                )}
              </div>
              <div className="studio-take__body">
                <div className="studio-badges">
                  <Badge tone={take.selected ? 'good' : 'quiet'}>{take.selected ? 'selected' : 'alternative'}</Badge>
                  <Badge tone={take.review === 'approved' ? 'good' : take.review === 'unreviewed' ? 'quiet' : 'warn'}>{take.review}</Badge>
                  {take.asset && <Badge tone="quiet">{take.asset.storage}</Badge>}
                </div>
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
                    <p className="studio-note">
                      Register an object the CLI already uploaded. The server verifies that it exists and measures
                      the bytes itself; dimensions and duration come from the operator’s ffprobe reading.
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

export const VideoStudio: React.FC = () => {
  const [session, setSession] = useState<StudioSession | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [devToken, setDevToken] = useState('');
  const [view, setView] = useState<View>({ kind: 'import' });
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
        <button type="button" className={view.kind === 'import' ? 'is-active' : undefined} onClick={() => setView({ kind: 'import' })}>
          Import
        </button>
        <button
          type="button"
          className={view.kind !== 'import' ? 'is-active' : undefined}
          onClick={() => setView({ kind: 'collections' })}
          data-testid="studio-tab-collections"
        >
          Collections
        </button>
        {collections && (
          <span className="studio-note" data-testid="studio-counts">
            {collections.counts.sketches} sketches · {collections.counts.takes} takes ·{' '}
            {collections.counts.unresolvedAssignments} unresolved assignment(s) · {collections.counts.unresolvedLabels} unresolved label(s)
          </span>
        )}
      </nav>

      {view.kind === 'import' && <ImportPane onApplied={reloadCatalog} />}

      {view.kind === 'collections' && collections && (
        <section className="studio-pane" aria-label="Collections">
          <h2>Collections</h2>
          <ul className="studio-collections">
            {collections.collections.map((entry) => (
              <li key={entry.id}>
                <button type="button" className="studio-collection" onClick={() => setView({ kind: 'collection', slug: entry.slug })} data-testid="studio-collection">
                  <span className="studio-kicker">
                    {entry.eventYear ?? '—'} · {entry.state}
                  </span>
                  <span className="studio-collection__title">{entry.title}</span>
                  <span className="studio-note">
                    {entry.sketchCount} sketches · {entry.playableCount} playable · {entry.publishedCount} published
                  </span>
                </button>
              </li>
            ))}
          </ul>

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
        </section>
      )}

      {view.kind === 'collection' && collection && (
        <section className="studio-pane" aria-label={collection.collection.title}>
          <div className="studio-collection-head">
            <button type="button" className="studio-back" onClick={() => setView({ kind: 'collections' })}>
              <ArrowLeft size={13} /> Collections
            </button>
            <h2>{collection.collection.title}</h2>
            <p className="studio-note">{collection.collection.subtitle}</p>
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

          <ul className="studio-sketch-list" data-testid="studio-sketch-list">
            {collection.sketches.map((sketch) => (
              <li key={sketch.id}>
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
