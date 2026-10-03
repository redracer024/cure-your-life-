import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { hasMicroFeedbackForSurface, saveMicroFeedback, MICRO_FEEDBACK_RESPONSES, MICRO_FEEDBACK_RESPONSE_LABELS, type MicroFeedbackResponse } from '../../lib/profile/feedbackStorage';
import { notifyProfileUpdated } from '../../hooks/useProfile';

interface MicroFeedbackProps {
  /** Stable surface id, e.g. 'guided-practices-chooser'. One response per owner per surface. */
  surfaceId: string;
  question?: string;
}

/**
 * Reusable, OPTIONAL micro-feedback: "Was this useful?" with an optional
 * follow-up. Responses are saved locally with a truthful status; nothing is
 * sent anywhere in this build. Renders nothing after the person responds.
 */
export function MicroFeedback({ surfaceId, question = 'Was this useful?' }: MicroFeedbackProps) {
  const auth = useAuth();
  const owner = resolveListOwner(auth.authResolved, auth.authUser);
  const [response, setResponse] = useState<MicroFeedbackResponse | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);

  if (!owner) return null;
  if (response === null && hasMicroFeedbackForSurface(owner, surfaceId)) return null;

  const submit = (chosen: MicroFeedbackResponse) => {
    setResponse(chosen);
    if (chosen === 'useful') {
      saveMicroFeedback(owner, { surfaceId, response: chosen });
      notifyProfileUpdated();
      setSaved(true);
    }
  };

  const submitWithNote = () => {
    if (response === null) return;
    saveMicroFeedback(owner, { surfaceId, response, note: note.trim() || undefined });
    notifyProfileUpdated();
    setSaved(true);
  };

  if (saved) {
    return <p role="status" className="text-xs text-slate-500">Thanks — noted on this device.</p>;
  }

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <fieldset className="flex flex-wrap items-center gap-2">
        <legend className="text-xs font-semibold text-slate-300">{question}</legend>
        {MICRO_FEEDBACK_RESPONSES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={response === value}
            onClick={() => submit(value)}
            className="min-h-11 rounded-lg border border-white/15 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            {MICRO_FEEDBACK_RESPONSE_LABELS[value]}
          </button>
        ))}
      </fieldset>
      {response && response !== 'useful' && !noteOpen && (
        <button type="button" onClick={() => setNoteOpen(true)} className="text-xs text-cyan-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          What would have made it better? (optional)
        </button>
      )}
      {noteOpen && (
        <div className="space-y-2">
          <label htmlFor={`micro-feedback-note-${surfaceId}`} className="block text-xs text-slate-300">What would have made it better?</label>
          <textarea
            id={`micro-feedback-note-${surfaceId}`}
            value={note}
            rows={2}
            maxLength={400}
            onChange={(event) => setNote(event.target.value)}
            className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          />
          <button type="button" onClick={submitWithNote} className="min-h-11 rounded-lg bg-cyan-800 px-4 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            Save
          </button>
        </div>
      )}
    </div>
  );
}
