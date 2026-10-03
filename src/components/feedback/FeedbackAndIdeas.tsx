import React, { useMemo, useState } from 'react';
import { Lightbulb, Trash2 } from 'lucide-react';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { notifyProfileUpdated, useProfile } from '../../hooks/useProfile';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_CATEGORY_LABELS,
  FEEDBACK_IMPORTANCE_LEVELS,
  FEEDBACK_IMPORTANCE_LABELS,
  FEEDBACK_MESSAGE_MAX_LENGTH,
  FEEDBACK_TITLE_MAX_LENGTH,
  deleteProductFeedback,
  listProductFeedback,
  saveProductFeedback,
  type FeedbackCategory,
  type FeedbackImportance,
  type ProductFeedback,
} from '../../lib/profile/feedbackStorage';

function deviceClass(): 'phone' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'unknown' as never;
  const width = window.innerWidth;
  if (width < 640) return 'phone';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function browserFamily(): string {
  if (typeof navigator === 'undefined') return 'unknown';
  const agent = navigator.userAgent.toLowerCase();
  if (agent.includes('firefox')) return 'firefox';
  if (agent.includes('edg/')) return 'edge';
  if (agent.includes('chrome') || agent.includes('chromium')) return 'chromium';
  if (agent.includes('safari')) return 'webkit';
  return 'other';
}

const IDEA_CATEGORIES: FeedbackCategory[] = ['idea', 'feature-request'];

export function FeedbackAndIdeas({ onNavigate }: { onNavigate?: (tab: TabType) => void }) {
  const auth = useAuth();
  const { profileResult, version } = useProfile();
  const owner = resolveListOwner(auth.authResolved, auth.authUser);
  const [category, setCategory] = useState<FeedbackCategory | ''>('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [importance, setImportance] = useState<FeedbackImportance | ''>('');
  const [contactPermission, setContactPermission] = useState(false);
  const [wantsWhat, setWantsWhat] = useState('');
  const [problemSolved, setProblemSolved] = useState('');
  const [expectedLocation, setExpectedLocation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  const savedRecords = useMemo(
    () => (owner ? listProductFeedback(owner) : { status: 'missing' as const, value: null }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [owner, version, savedNote],
  );

  const showIdeaExtras = category !== '' && IDEA_CATEGORIES.includes(category);

  if (!owner) {
    return (
      <main className="mx-auto w-full max-w-3xl p-4 sm:p-6 md:p-10">
        <p role="status" className="rounded-xl border border-white/10 p-4 text-sm text-slate-400">Loading…</p>
      </main>
    );
  }

  const submit = () => {
    setError(null);
    setSavedNote(null);
    if (category === '') {
      setError('Choose a category first.');
      return;
    }
    if (message.trim().length === 0) {
      setError('Write a short message so this is actionable.');
      return;
    }
    if (message.length > FEEDBACK_MESSAGE_MAX_LENGTH) {
      setError(`Message can be at most ${FEEDBACK_MESSAGE_MAX_LENGTH} characters.`);
      return;
    }
    const result = saveProductFeedback(owner, {
      category,
      ...(title.trim() ? { title: title.trim() } : {}),
      message: message.trim(),
      ...(showIdeaExtras && (wantsWhat.trim() || problemSolved.trim() || expectedLocation.trim())
        ? {
            featureIdeaDetails: {
              ...(wantsWhat.trim() ? { wantsWhat: wantsWhat.trim() } : {}),
              ...(problemSolved.trim() ? { problemSolved: problemSolved.trim() } : {}),
              ...(expectedLocation.trim() ? { expectedLocation: expectedLocation.trim() } : {}),
            },
          }
        : {}),
      ...(importance ? { importance } : {}),
      contactPermission,
      technicalContext: {
        route: typeof window !== 'undefined' ? 'feedback' : 'unknown',
        deviceClass: deviceClass(),
        browserFamily: browserFamily(),
        createdAt: new Date().toISOString(),
        authState: auth.authUser ? 'authenticated' : 'anonymous',
      },
    });
    if (result.status === 'ok') {
      setSavedNote('Saved on this device. Feedback submission to the BodySignal team is not available in this build yet — nothing was sent.');
      setCategory('');
      setTitle('');
      setMessage('');
      setImportance('');
      setContactPermission(false);
      setWantsWhat('');
      setProblemSolved('');
      setExpectedLocation('');
      notifyProfileUpdated();
      return;
    }
    setError('Could not save feedback locally. Please try again.');
  };

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-widest text-amber-300">Feedback &amp; Ideas</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">Tell BodySignal what to fix, add, or clarify</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
          Honest, specific feedback changes what gets built. In this build, feedback is saved on this device with a clear “not submitted” status — BodySignal never pretends something was sent when it wasn’t.
        </p>
      </header>

      <section aria-labelledby="feedback-form-heading" className="space-y-4 rounded-2xl border border-white/10 bg-black/25 p-5">
        <h2 id="feedback-form-heading" className="text-lg font-bold text-white">New feedback</h2>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-slate-200">What is this about?</legend>
          {FEEDBACK_CATEGORIES.map((value) => (
            <label key={value} className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 focus-within:ring-2 focus-within:ring-cyan-300">
              <input type="radio" name="feedback-category" value={value} checked={category === value} onChange={() => setCategory(value)} className="h-4 w-4 accent-cyan-400" />
              <span>{FEEDBACK_CATEGORY_LABELS[value]}</span>
            </label>
          ))}
        </fieldset>

        {showIdeaExtras && (
          <div className="space-y-3 rounded-xl border border-amber-300/20 bg-amber-300/[0.03] p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-amber-100"><Lightbulb size={16} aria-hidden="true" /> Help make the idea concrete</p>
            <label className="block space-y-1 text-sm text-slate-200">
              <span className="block">What would you like BodySignal to do?</span>
              <textarea aria-label="What would you like BodySignal to do?" value={wantsWhat} onChange={(event) => setWantsWhat(event.target.value)} rows={2} maxLength={2000} className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" />
            </label>
            <label className="block space-y-1 text-sm text-slate-200">
              <span className="block">What problem would this solve for you?</span>
              <textarea aria-label="What problem would this solve for you?" value={problemSolved} onChange={(event) => setProblemSolved(event.target.value)} rows={2} maxLength={2000} className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" />
            </label>
            <label className="block space-y-1 text-sm text-slate-200">
              <span className="block">Where would you expect to find it?</span>
              <input aria-label="Where would you expect to find it?" value={expectedLocation} onChange={(event) => setExpectedLocation(event.target.value)} maxLength={200} className="min-h-11 w-full rounded-lg border border-white/15 bg-slate-950 px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" />
            </label>
          </div>
        )}

        <label className="block space-y-1 text-sm text-slate-200">
          <span className="block">Title (optional)</span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={FEEDBACK_TITLE_MAX_LENGTH} className="min-h-11 w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" />
        </label>
        <label className="block space-y-1 text-sm text-slate-200">
          <span className="block">Message</span>
          <textarea aria-required="true" value={message} onChange={(event) => setMessage(event.target.value)} rows={4} maxLength={FEEDBACK_MESSAGE_MAX_LENGTH} className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" />
        </label>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-slate-200">How important is this? (optional)</legend>
          {FEEDBACK_IMPORTANCE_LEVELS.map((value) => (
            <label key={value} className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 focus-within:ring-2 focus-within:ring-cyan-300">
              <input type="radio" name="feedback-importance" value={value} checked={importance === value} onChange={() => setImportance(value)} className="h-4 w-4 accent-cyan-400" />
              <span>{FEEDBACK_IMPORTANCE_LABELS[value]}</span>
            </label>
          ))}
        </fieldset>

        <label className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200">
          <input type="checkbox" checked={contactPermission} onChange={(event) => setContactPermission(event.target.checked)} className="h-4 w-4 accent-cyan-400" />
          <span>It’s OK to follow up with me about this <span className="block text-xs text-slate-500">No contact information is collected in this build.</span></span>
        </label>

        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        {savedNote && <p role="status" className="text-sm text-emerald-200">{savedNote}</p>}

        <button type="button" onClick={submit} className="min-h-11 rounded-xl bg-amber-700 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
          Save feedback
        </button>
      </section>

      <section aria-labelledby="feedback-context-heading" className="space-y-2 rounded-2xl border border-emerald-300/15 bg-emerald-300/[0.03] p-5">
        <h2 id="feedback-context-heading" className="text-lg font-bold text-white">What gets attached automatically</h2>
        <p className="text-sm leading-relaxed text-slate-300">
          Only low-risk technical context: this section (route), coarse device class, browser family, the time, whether you were signed in, and the app version.
        </p>
        <p className="text-sm leading-relaxed text-slate-300">
          Never attached: journal entries, Message Lab text, timeline records, assessment answers, relationship notes, health entries, or anything you typed elsewhere. There are no screenshots or file uploads.
        </p>
      </section>

      {savedRecords.status === 'ok' && savedRecords.value && savedRecords.value.length > 0 && (
        <section aria-labelledby="feedback-saved-heading" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-5">
          <h2 id="feedback-saved-heading" className="text-lg font-bold text-white">Saved on this device</h2>
          <p className="text-xs text-slate-500">Status is shown honestly: these records are local and not yet submitted anywhere.</p>
          <ul className="space-y-2">
            {savedRecords.value.map((record: ProductFeedback) => (
              <li key={record.id} className="space-y-1 rounded-xl border border-white/10 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-100">{FEEDBACK_CATEGORY_LABELS[record.category]}</span>
                  <span className="flex items-center gap-2">
                    <span className="rounded-full border border-amber-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">Saved locally — not submitted</span>
                    <button
                      type="button"
                      aria-label={`Delete saved feedback from ${new Date(record.createdAt).toLocaleDateString()}`}
                      onClick={() => { if (owner && deleteProductFeedback(owner, record.id).status === 'ok') notifyProfileUpdated(); }}
                      className="grid min-h-10 min-w-10 place-items-center rounded-lg text-slate-400 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </span>
                </div>
                {record.title && <p className="text-sm font-semibold text-white">{record.title}</p>}
                <p className="break-words text-xs text-slate-300">{record.message}</p>
                <p className="text-[10px] text-slate-500">{new Date(record.createdAt).toLocaleString()} · {record.technicalContext.deviceClass} · {record.technicalContext.browserFamily}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {profileResult?.status === 'ok' && profileResult.profile && onNavigate && (
        <button type="button" onClick={() => onNavigate('profile')} className="text-xs text-cyan-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          See what BodySignal knows about you
        </button>
      )}
    </main>
  );
}
