// One answerable reflection prompt: visible "Write a reflection" action,
// inline answer field, save through the owner-scoped journal system carrying
// the prompt, the answer, the source topic, and the date. Returning readers
// can reopen and revise their saved answer.
import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, NotebookPen, PencilLine } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import type { StorageOwner } from '../../lib/storage/ownerScopedStorage';
import {
  attachmentReflectionPromptKey,
  attachmentReflectionRecordId,
  loadAttachmentReflections,
  saveAttachmentReflections,
  type AttachmentReflectionRecord,
} from '../../lib/storage/attachmentReflectionStorage';

interface AttachmentReflectionPromptProps {
  sectionId: string;
  sectionTitle: string;
  moduleId: string;
  moduleTitle: string;
  promptIndex: number;
  prompt: string;
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

function formatDate(now: number): string {
  return new Date(now).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const AttachmentReflectionPrompt: React.FC<AttachmentReflectionPromptProps> = ({
  sectionId,
  sectionTitle,
  moduleId,
  moduleTitle,
  promptIndex,
  prompt,
}) => {
  const auth = useAuth();
  const [owner, setOwner] = useState<StorageOwner | null>(null);
  useEffect(() => {
    setOwner(auth.authResolved ? resolveListOwner(auth.authResolved, auth.authUser) : null);
  }, [auth.authResolved, auth.authUser]);

  const promptKey = attachmentReflectionPromptKey(moduleId, promptIndex);
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState('');
  const [savedAnswer, setSavedAnswer] = useState<string | null>(null);
  const [savedDate, setSavedDate] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');

  // Load any previously saved answer for this prompt whenever the owner,
  // module, or prompt changes.
  useEffect(() => {
    setOpen(false);
    setAnswer('');
    setSavedAnswer(null);
    setSavedDate(null);
    setSaveState('idle');
    if (!owner) return;
    const loaded = loadAttachmentReflections(owner);
    if (loaded.status !== 'loaded') return;
    const record = (loaded.items as AttachmentReflectionRecord[]).find(
      (item) => item.type === 'attachment-reflection' && item.id === attachmentReflectionRecordId(sectionId, moduleId),
    );
    const text = record?.answers[promptKey]?.trim();
    if (text) {
      setSavedAnswer(text);
      setSavedDate(typeof record?.date === 'string' ? record.date : null);
    }
  }, [owner, sectionId, moduleId, promptKey]);

  const handleSave = useCallback(() => {
    const text = answer.trim();
    if (!owner || text.length === 0) return;
    setSaveState('saving');
    const loaded = loadAttachmentReflections(owner);
    const items: AttachmentReflectionRecord[] =
      loaded.status === 'loaded' ? (loaded.items as AttachmentReflectionRecord[]) : [];
    const recordId = attachmentReflectionRecordId(sectionId, moduleId);
    const existing = items.find((item) => item.type === 'attachment-reflection' && item.id === recordId);
    const now = Date.now();
    const record: AttachmentReflectionRecord = {
      schemaVersion: 1,
      id: recordId,
      type: 'attachment-reflection',
      sectionId,
      sectionTitle,
      moduleId,
      moduleTitle,
      answers: { ...(existing?.answers ?? {}), [promptKey]: text },
      prompts: { ...(existing?.prompts ?? {}), [promptKey]: prompt },
      updatedAt: now,
      date: formatDate(now),
    };
    const result = saveAttachmentReflections(
      [record, ...items.filter((item) => item.id !== recordId)],
      owner,
    );
    if (result === 'saved') {
      setSavedAnswer(text);
      setSavedDate(record.date);
      setOpen(false);
      setSaveState('saved');
    } else {
      setSaveState('error');
    }
  }, [answer, owner, sectionId, sectionTitle, moduleId, moduleTitle, promptKey, prompt]);

  const startAnswering = useCallback(() => {
    setAnswer(savedAnswer ?? '');
    setSaveState('idle');
    setOpen(true);
  }, [savedAnswer]);

  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
      <p className="text-[15px] leading-7 text-slate-200">{prompt}</p>
      {savedAnswer !== null && !open && (
        <div className="mt-2.5 space-y-1.5 rounded-lg border border-emerald-300/20 bg-emerald-300/[0.05] p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-emerald-200">
            <CheckCircle2 size={12} aria-hidden="true" />
            Saved{savedDate ? ` · ${savedDate}` : ''}
          </p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">{savedAnswer}</p>
        </div>
      )}
      {!open ? (
        <button
          type="button"
          onClick={startAnswering}
          className="mt-2.5 inline-flex min-h-11 items-center gap-2 rounded-lg border border-cyan-300/30 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-cyan-100 transition-colors hover:border-cyan-300/60 hover:bg-cyan-300/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
        >
          {savedAnswer !== null ? <PencilLine size={14} aria-hidden="true" /> : <NotebookPen size={14} aria-hidden="true" />}
          {savedAnswer !== null ? 'Reopen my answer' : 'Write a reflection'}
        </button>
      ) : (
        <div className="mt-2.5 space-y-2.5">
          <label className="block">
            <span className="sr-only">Your reflection</span>
            <textarea
              autoFocus
              rows={4}
              value={answer}
              onChange={(event) => {
                setAnswer(event.target.value);
                setSaveState((state) => (state === 'saved' ? 'idle' : state));
              }}
              placeholder="Write in your own words. Leave blank anything that does not feel useful."
              className="w-full resize-y rounded-lg border border-white/10 bg-black/50 p-3 text-[15px] leading-7 text-slate-100 placeholder:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={!owner || answer.trim().length === 0 || saveState === 'saving'}
              className="inline-flex min-h-11 items-center rounded-lg bg-cyan-700 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition-opacity disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
            >
              {saveState === 'saving' ? 'Saving…' : 'Save to journal'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-11 items-center rounded-lg border border-white/10 px-4 py-2 text-xs uppercase tracking-wider text-slate-400 hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
            >
              Cancel
            </button>
          </div>
          {!owner && (
            <p className="text-xs leading-relaxed text-slate-500">
              Sign-in is still resolving — your answer will save once the journal owner is ready.
            </p>
          )}
          {saveState === 'error' && (
            <p role="alert" className="text-xs leading-relaxed text-rose-200">
              Could not save right now. Your words are still in the box above — try again.
            </p>
          )}
        </div>
      )}
      {saveState === 'saved' && !open && (
        <p role="status" className="mt-2 text-xs leading-relaxed text-emerald-200">
          Saved to your journal with this question, the topic, and today&apos;s date. Find it anytime under Saved reflections in your journal.
        </p>
      )}
    </div>
  );
};
