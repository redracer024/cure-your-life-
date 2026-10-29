import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Pause, Play, RotateCcw, X } from 'lucide-react';
import type { GuidedPractice } from '../../lib/practices/guidedPractice';
import { PRACTICE_STEP_TYPE_LABELS, isPacedPracticeStep, practiceFormatCapabilities } from '../../lib/practices/guidedPractice';
import { getPracticeAudio } from '../../lib/practices/practiceAudio';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import {
  PRACTICE_REFLECTION_RESPONSES,
  PRACTICE_REFLECTION_RESPONSE_LABELS,
  completePracticeHistory,
  isPracticeFavorite,
  savePracticeReflection,
  startPracticeHistory,
  togglePracticeFavorite,
  type PracticeHistoryMode,
  type PracticeReflectionResponse,
} from '../../lib/practices/practiceStorage';

export type PracticePlayerMode = 'read' | 'guided';

interface PracticePlayerProps {
  practice: GuidedPractice;
  initialMode?: PracticePlayerMode;
  onClose: () => void;
  onNavigate: (tab: TabType) => void;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * The persistent practice player.
 *
 * Text-first: read mode shows the authored steps as a page, guided mode paces
 * one step at a time with an optional timer. Audio controls appear ONLY when a
 * real, validated asset exists — never as a placeholder. Nothing here autoplays,
 * and nothing claims a physiological effect.
 */
export function PracticePlayer({ practice, initialMode = 'read', onClose, onNavigate }: PracticePlayerProps) {
  const auth = useAuth();
  const owner = useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);
  const audio = getPracticeAudio(practice);
  const capabilities = practiceFormatCapabilities(practice);

  const [mode, setMode] = useState<PracticePlayerMode>(initialMode);
  const [stepIndex, setStepIndex] = useState(0);
  const [timerRunning, setTimerRunning] = useState(initialMode === 'guided');
  const [secondsLeft, setSecondsLeft] = useState(practice.steps[0]?.durationSeconds ?? 0);
  const [favorited, setFavorited] = useState(false);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [response, setResponse] = useState<PracticeReflectionResponse | null>(null);
  const [note, setNote] = useState('');
  const [saveStatus, setSaveStatus] = useState('');
  const [reflectionSaved, setReflectionSaved] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [minimized, setMinimized] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const step = practice.steps[stepIndex];
  // A duration on an instruction/reframe step is a reading pace, not a task to
  // sit inside. Only paced step types get a countdown.
  const stepIsPaced = isPacedPracticeStep(step.type);
  const isLastStep = stepIndex >= practice.steps.length - 1;
  const isFirstStep = stepIndex === 0;
  const currentMode: PracticeHistoryMode = mode;

  // Record that the practice was opened. Completion is separate and optional.
  useEffect(() => {
    if (!owner) return;
    const started = startPracticeHistory(owner, { practiceId: practice.id, mode: currentMode });
    if (started.status === 'ok') setHistoryId(started.value.id);
    setFavorited(isPracticeFavorite(owner, practice.id));
  }, [owner, practice.id, currentMode]);

  useEffect(() => {
    setSecondsLeft(practice.steps[stepIndex]?.durationSeconds ?? 0);
  }, [practice.steps, stepIndex]);

  // Guided pacing. The person can pause or move on at any time.
  useEffect(() => {
    if (mode !== 'guided' || !timerRunning) return;
    if (!step?.durationSeconds || !isPacedPracticeStep(step.type)) return;
    const id = window.setInterval(() => {
      setSecondsLeft((value) => {
        if (value <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, timerRunning, step?.durationSeconds, step?.type, stepIndex]);

  const goToStep = useCallback((next: number) => {
    const bounded = Math.max(0, Math.min(practice.steps.length - 1, next));
    setStepIndex(bounded);
    setSecondsLeft(practice.steps[bounded]?.durationSeconds ?? 0);
  }, [practice.steps]);

  const handleComplete = useCallback(() => {
    if (owner && historyId) completePracticeHistory(owner, historyId, {});
    setSaveStatus('Practice ended. Nothing was sent anywhere.');
  }, [owner, historyId]);

  // Audio is progressive enhancement only. No autoplay, no background promise.
  useEffect(() => {
    if (!audio) return;
    const element = new Audio(audio.src);
    element.preload = 'metadata';
    audioRef.current = element;
    const onEnded = () => setIsPlaying(false);
    const onError = () => { setAudioError(true); setIsPlaying(false); };
    const onTime = () => setAudioTime(element.currentTime);
    const onMeta = () => setAudioDuration(element.duration || audio.durationSeconds);
    element.addEventListener('ended', onEnded);
    element.addEventListener('error', onError);
    element.addEventListener('timeupdate', onTime);
    element.addEventListener('loadedmetadata', onMeta);
    return () => {
      element.pause();
      element.removeEventListener('ended', onEnded);
      element.removeEventListener('error', onError);
      element.removeEventListener('timeupdate', onTime);
      element.removeEventListener('loadedmetadata', onMeta);
      element.src = '';
      audioRef.current = null;
    };
  }, [audio]);

  const toggleAudio = useCallback(() => {
    const element = audioRef.current;
    if (!element) return;
    if (isPlaying) {
      element.pause();
      setIsPlaying(false);
      return;
    }
    element.play().then(() => {
      setIsPlaying(true);
      // Progressive enhancement: metadata only. Background playback is not promised.
      const mediaSession = (navigator as Navigator & { mediaSession?: { metadata: unknown; setActionHandler?: (action: string, handler: (() => void) | null) => void } }).mediaSession;
      if (mediaSession && typeof MediaMetadata !== 'undefined') {
        mediaSession.metadata = new MediaMetadata({ title: practice.title, artist: 'BodySignal' });
        mediaSession.setActionHandler?.('play', () => { void element.play(); setIsPlaying(true); });
        mediaSession.setActionHandler?.('pause', () => { element.pause(); setIsPlaying(false); });
      }
    }).catch(() => {
      setAudioError(true);
      setIsPlaying(false);
    });
  }, [isPlaying, practice.title]);

  const seekAudio = useCallback((seconds: number) => {
    const element = audioRef.current;
    if (!element) return;
    const bounded = Math.max(0, Math.min(audioDuration || element.duration || 0, seconds));
    element.currentTime = bounded;
    setAudioTime(bounded);
  }, [audioDuration]);

  const changeRate = useCallback((rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }, []);

  const handleFavorite = useCallback(() => {
    if (!owner) return;
    const result = togglePracticeFavorite(owner, practice.id);
    if (result.status === 'ok') setFavorited(result.favorited);
  }, [owner, practice.id]);

  const handleSaveReflection = useCallback(() => {
    if (!owner || !response) return;
    const saved = savePracticeReflection(owner, { practiceId: practice.id, response, ...(note.trim() ? { note: note.trim() } : {}) });
    if (saved.status === 'ok') {
      setReflectionSaved(true);
      setSaveStatus('Saved privately to this device. You can delete it later.');
    } else {
      setSaveStatus('Could not save this reflection.');
    }
  }, [owner, response, note, practice.id]);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  const close = useCallback(() => {
    audioRef.current?.pause();
    onClose();
  }, [onClose]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${practice.title} practice player`}
      className="fixed inset-0 z-[60] flex flex-col bg-[#05060a]/95 backdrop-blur-xl"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">{mode === 'guided' ? 'Guided mode' : 'Read mode'}</p>
          <h2 className="truncate text-lg font-bold text-white sm:text-xl">{practice.title}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Practice mode" className="flex rounded-xl border border-white/10 p-0.5">
            <button type="button" onClick={() => { setMode('read'); setTimerRunning(false); }} aria-pressed={mode === 'read'} className={`min-h-10 rounded-lg px-3 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${mode === 'read' ? 'bg-white/10 text-white' : 'text-slate-300'}`}>Read</button>
            <button type="button" onClick={() => { setMode('guided'); setTimerRunning(true); }} aria-pressed={mode === 'guided'} className={`min-h-10 rounded-lg px-3 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${mode === 'guided' ? 'bg-white/10 text-white' : 'text-slate-300'}`}>Guided</button>
          </div>
          <button type="button" onClick={handleFavorite} disabled={!owner} aria-pressed={favorited} aria-label={favorited ? 'Remove from saved practices' : 'Save this practice'} className={`grid min-h-11 min-w-11 place-items-center rounded-xl border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:opacity-50 ${favorited ? 'border-rose-300/40 bg-rose-400/10 text-rose-200' : 'border-white/10 text-slate-300'}`}><Heart size={17} fill={favorited ? 'currentColor' : 'none'} /></button>
          <button ref={closeButtonRef} type="button" onClick={close} aria-label="Close practice player" className="grid min-h-11 min-w-11 place-items-center rounded-xl border border-white/10 text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><X size={18} /></button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto w-full max-w-3xl space-y-5">
          {capabilities.audio && audio && (
            <section aria-label="Practice audio" className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-white">Recorded version</p>
                <button type="button" onClick={() => setMinimized((value) => !value)} aria-expanded={!minimized} className="min-h-10 rounded-lg border border-white/10 px-3 text-xs text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{minimized ? 'Expand player' : 'Minimize player'}</button>
              </div>
              {audioError ? (
                <p className="mt-2 text-sm text-slate-300">This recording could not be loaded. The written steps below cover the same material.</p>
              ) : minimized ? (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={toggleAudio} aria-label={isPlaying ? 'Pause recording' : 'Play recording'} className="grid min-h-11 min-w-11 place-items-center rounded-full bg-cyan-500/20 text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{isPlaying ? <Pause size={18} /> : <Play size={18} />}</button>
                  <span className="text-xs font-mono tabular-nums text-slate-400">{formatClock(audioTime)} / {formatClock(audioDuration || audio.durationSeconds)}</span>
                </div>
              ) : (
                <div className="mt-2 space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={toggleAudio} aria-label={isPlaying ? 'Pause recording' : 'Play recording'} className="grid min-h-11 min-w-11 place-items-center rounded-full bg-cyan-500/20 text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{isPlaying ? <Pause size={18} /> : <Play size={18} />}</button>
                    <span className="text-xs font-mono tabular-nums text-slate-400">{formatClock(audioTime)} / {formatClock(audioDuration || audio.durationSeconds)}</span>
                    <label className="ml-auto flex items-center gap-2 text-xs text-slate-400"><span>Speed</span>
                      <select aria-label="Playback speed" value={playbackRate} onChange={(event) => changeRate(Number(event.target.value))} className="min-h-10 rounded-lg border border-white/10 bg-slate-950 px-2 text-xs text-white">
                        {[0.75, 1, 1.25, 1.5].map((rate) => <option key={rate} value={rate}>{rate}×</option>)}
                      </select>
                    </label>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={audioDuration || audio.durationSeconds}
                    step={0.5}
                    value={Math.min(audioTime, audioDuration || audio.durationSeconds)}
                    onChange={(event) => seekAudio(Number(event.currentTarget.value))}
                    aria-label="Seek recording"
                    aria-valuetext={`${formatClock(audioTime)} of ${formatClock(audioDuration || audio.durationSeconds)}`}
                    className="h-11 w-full cursor-pointer accent-cyan-400"
                  />
                  <p className="text-xs text-slate-400">Optional. The written steps are always available. Playing may stop if you leave this screen; background playback is not guaranteed.</p>
                </div>
              )}
              <details className="mt-3">
                <summary className="min-h-10 cursor-pointer text-xs font-bold uppercase tracking-wider text-slate-300">Transcript</summary>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300">{audio.transcript}</p>
              </details>
            </section>
          )}

          {practice.safetyNote && (
            <p className="rounded-2xl border border-amber-300/25 bg-amber-300/[0.05] p-3 text-sm leading-relaxed text-amber-100">{practice.safetyNote}</p>
          )}

          {mode === 'read' ? (
            <ol className="space-y-3">
              {practice.steps.map((item, index) => (
                <li key={item.id} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                  <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Step {index + 1} · {PRACTICE_STEP_TYPE_LABELS[item.type]}{item.durationSeconds ? ` · about ${item.durationSeconds}s` : ''}</p>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-200">{item.text}</p>
                  {item.prompt && <p className="mt-2 text-sm italic text-cyan-200">{item.prompt}</p>}
                  {item.options && <ul className="mt-2 space-y-1 text-sm text-slate-300">{item.options.map((option) => <li key={option}>· {option}</li>)}</ul>}
                </li>
              ))}
            </ol>
          ) : (
            <section aria-live="polite" className="rounded-2xl border border-white/10 bg-black/30 p-5">
              <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">
                Step {stepIndex + 1} of {practice.steps.length} · {PRACTICE_STEP_TYPE_LABELS[step.type]}
                {step.durationSeconds && !stepIsPaced ? ` · about ${step.durationSeconds}s to read` : ''}
              </p>
              <p className="mt-3 whitespace-pre-line text-lg leading-relaxed text-white">{step.text}</p>
              {step.prompt && <p className="mt-3 text-base italic text-cyan-200">{step.prompt}</p>}
              {step.options && <ul className="mt-3 space-y-1 text-sm text-slate-300">{step.options.map((option) => <li key={option}>· {option}</li>)}</ul>}
              {step.durationSeconds && stepIsPaced ? (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="text-2xl font-black tabular-nums text-white">{formatClock(secondsLeft)}</span>
                  <button type="button" onClick={() => setTimerRunning((value) => !value)} className="min-h-10 rounded-xl border border-white/10 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{timerRunning ? 'Pause pacing' : 'Resume pacing'}</button>
                  <span className="text-xs text-slate-500">Take longer if you want. The timer is a suggestion, not a limit.</span>
                </div>
              ) : null}
              {step.durationSeconds && !stepIsPaced ? (
                <p className="mt-4 text-xs leading-relaxed text-slate-500">
                  About {step.durationSeconds}s to read. There is nothing to do for those seconds — no action to hold for the whole time.
                  When the words land, move on.
                </p>
              ) : null}
            </section>
          )}

          {mode === 'guided' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => goToStep(stepIndex - 1)} disabled={isFirstStep} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:opacity-40"><ChevronLeft size={16} /> Back</button>
              <button type="button" onClick={() => { setStepIndex(0); setSecondsLeft(practice.steps[0]?.durationSeconds ?? 0); setTimerRunning(true); }} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><RotateCcw size={15} /> Start over</button>
              {isLastStep
                ? <button type="button" onClick={handleComplete} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-700 px-4 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Finish</button>
                : <button type="button" onClick={() => goToStep(stepIndex + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-700 px-4 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Next <ChevronRight size={16} /></button>}
            </div>
          )}

          {practice.closingText && <p className="text-sm leading-relaxed text-slate-300">{practice.closingText}</p>}
          {practice.reflectionPrompt && <p className="rounded-2xl border border-white/10 p-3 text-sm leading-relaxed text-slate-300">To sit with afterwards: {practice.reflectionPrompt}</p>}

          <section aria-label="After this practice" className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div>
              <h3 className="text-sm font-bold text-white">Optional check-in</h3>
              <p className="text-xs leading-relaxed text-slate-400">This is your own report, not a measurement. Nothing here is analysed, and nothing is saved unless you choose to save it.</p>
            </div>
            <div role="group" aria-label="How do you feel now?" className="flex flex-wrap gap-2">
              {PRACTICE_REFLECTION_RESPONSES.map((value) => (
                <button key={value} type="button" onClick={() => setResponse(value)} aria-pressed={response === value} className={`min-h-11 rounded-xl border px-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${response === value ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-200'}`}>{PRACTICE_REFLECTION_RESPONSE_LABELS[value]}</button>
              ))}
            </div>
            {response && !reflectionSaved && (
              <div className="space-y-2">
                <label className="block text-xs text-slate-400" htmlFor="practice-reflection-note">Add a note (optional, saved only if you press save)</label>
                <textarea id="practice-reflection-note" value={note} maxLength={400} onChange={(event) => setNote(event.target.value)} rows={3} className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" />
                <button type="button" onClick={handleSaveReflection} disabled={!owner} className="min-h-11 rounded-xl bg-cyan-700 px-4 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:opacity-50">Save this reflection</button>
              </div>
            )}
            {saveStatus && <p role="status" className="text-xs text-slate-300">{saveStatus}</p>}
          </section>

          {practice.relatedTools.length > 0 && (
            <section aria-label="Related tools" className="space-y-2">
              <h3 className="text-xs font-mono uppercase tracking-widest text-slate-500">Next, if you want</h3>
              <div className="flex flex-wrap gap-2">
                {practice.relatedTools.map((tab) => (
                  <button key={tab} type="button" onClick={() => { close(); onNavigate(tab); }} className="min-h-11 rounded-xl border border-white/10 px-3 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Open {tab === 'speakToVoid' ? 'Speak to the Void' : tab}</button>
                ))}
              </div>
            </section>
          )}

          <p className="pb-6 text-xs leading-relaxed text-slate-500">Regulation helps you respond more clearly. It does not require you to tolerate conditions that keep harming you. This practice is not a substitute for urgent medical or safety action.</p>
        </div>
      </div>
    </div>
  );
}
