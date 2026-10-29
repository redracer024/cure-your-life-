import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { useProfile, notifyProfileUpdated } from '../../hooks/useProfile';
import { validatePreferredName, PREFERRED_NAME_MAX_LENGTH } from '../../lib/profile/userProfile';
import {
  ONBOARDING_DESTINATIONS,
  ENTRY_TO_DESTINATION,
  bucketsToProfileSelections,
  completeOnboarding,
  restartOnboarding,
  saveOnboardingDraft,
  skipOnboarding,
  type OnboardingBucketId,
} from '../../lib/profile/onboarding';
import {
  HOME_ENTRIES,
  HOME_ENTRY_ORDER,
  HOME_FOCUS_AREAS,
  HOME_FOCUS_EXPLORE_DEFINITION,
  type HomeEntryId,
  type HomeFocusAreaId,
} from '../../lib/profile/homeLayout';
import { applyHomePersonalization } from '../../lib/profile/homePreferencesStorage';
import { markSetupCompleted, markSetupSkipped } from '../../lib/profile/setupState';
import { requestAccountSync } from '../../lib/sync/syncSignal';

// Two screens, by design. The v1 flow asked five questions across five screens
// and repeated the same categorisation twice ("what brought you here?" and
// "what feels most important right now?"). Setup now asks what matters (with
// copy that teaches the concepts rather than testing vocabulary) and where to
// start, and nothing else.
const TOTAL_STEPS = 2;
const BUCKET_LIMIT = 4;

interface OnboardingFlowProps {
  onNavigate: (tab: TabType) => void;
}

function isFocusArea(bucket: OnboardingBucketId): bucket is HomeFocusAreaId {
  return bucket !== 'explore';
}

export function OnboardingFlow({ onNavigate }: OnboardingFlowProps) {
  const { owner, onboardingResult } = useProfile();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [buckets, setBuckets] = useState<OnboardingBucketId[]>([]);
  const [entry, setEntry] = useState<HomeEntryId>('home');
  const [nameError, setNameError] = useState<string | null>(null);
  const [limitNotice, setLimitNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resumed, setResumed] = useState(false);
  const restoredRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  // Resume a saved draft once storage has loaded. Never clobbers typing.
  useEffect(() => {
    if (restoredRef.current || !onboardingResult || onboardingResult.status !== 'ok') return;
    restoredRef.current = true;
    const draft = onboardingResult.value.draft;
    const hasDraft = Boolean(draft.preferredName || draft.primaryGoals.length > 0 || draft.currentFocus.length > 0);
    if (hasDraft) {
      setName(draft.preferredName);
      // Reverse-map the saved v1 goals/focus onto the v2 buckets so a draft
      // written by either flow resumes with the right boxes ticked.
      const restored: OnboardingBucketId[] = [];
      if (draft.currentFocus.includes('body-symptoms') || draft.primaryGoals.includes('understand-body')) restored.push('body');
      if (draft.currentFocus.includes('relationships') || draft.currentFocus.includes('attachment') || draft.primaryGoals.includes('understand-relationships')) restored.push('relationships');
      if (draft.currentFocus.includes('stress-overwhelm') || draft.currentFocus.includes('emotional-regulation')) restored.push('stress-emotions');
      if (draft.currentFocus.includes('repeating-patterns') || draft.primaryGoals.includes('understand-repeating-patterns')) restored.push('patterns');
      setBuckets(restored.length > 0 ? restored : ['explore']);
      const path = draft.initialPath;
      const match = path ? (Object.entries(ENTRY_TO_DESTINATION).find(([, destination]) => destination === path)?.[0] as HomeEntryId | undefined) : undefined;
      setEntry(match ?? 'home');
      setResumed(true);
    }
  }, [onboardingResult]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const mapping = useMemo(() => bucketsToProfileSelections(buckets), [buckets]);

  if (!owner) {
    return (
      <main className="mx-auto w-full max-w-2xl p-4 sm:p-6 md:p-10">
        <p role="status" className="rounded-xl border border-white/10 p-4 text-sm text-slate-400">Loading…</p>
      </main>
    );
  }

  const toggleBucket = (bucket: OnboardingBucketId) => {
    setLimitNotice(null);
    if (buckets.includes(bucket)) {
      setBuckets(buckets.filter((entry2) => entry2 !== bucket));
      return;
    }
    // "Just let me explore" is a statement about not knowing: it is exclusive.
    if (bucket === 'explore') {
      setBuckets(['explore']);
      return;
    }
    const withoutExplore = buckets.filter((entry2) => entry2 !== 'explore');
    if (withoutExplore.length >= BUCKET_LIMIT) {
      setLimitNotice(`Pick up to ${BUCKET_LIMIT}. Unselect one first.`);
      return;
    }
    setBuckets([...withoutExplore, bucket]);
  };

  const goNext = async () => {
    if (busy) return;
    if (step === 1) {
      const checked = validatePreferredName(name);
      if (checked.ok === false) {
        setNameError(checked.error);
        return;
      }
      setNameError(null);
      setBusy(true);
      saveOnboardingDraft(owner, {
        step: 2,
        preferredName: checked.value,
        primaryGoals: mapping.primaryGoals,
        currentFocus: mapping.currentFocus,
      });
      setBusy(false);
      setStep(2);
      return;
    }
    setBusy(true);
    const destination = ENTRY_TO_DESTINATION[entry];
    const result = completeOnboarding(owner, {
      preferredName: name,
      primaryGoals: mapping.primaryGoals,
      currentFocus: mapping.currentFocus,
      initialPath: destination,
    });
    // The v2 focus areas are what Home actually reorders from.
    const personalization = applyHomePersonalization(owner, { focusAreas: buckets.filter(isFocusArea), preferredEntry: entry });
    // Account-level setup completion: this is what stops a second device from
    // offering first-run setup after the same account already finished here.
    // It is separate from the profile on purpose — no profile field is uploaded.
    const setup = result.status === 'ok' ? markSetupCompleted(owner) : null;
    // A local choice uploads on its own signal; nothing here waits on the network.
    if (personalization.status === 'ok' || setup?.status === 'ok') requestAccountSync();
    setBusy(false);
    if (result.status === 'ok' || result.status === 'missing' || result.status === 'unavailable') {
      notifyProfileUpdated();
      const route = ONBOARDING_DESTINATIONS[destination].route;
      onNavigate(route === 'home' ? 'home' : (route as TabType));
    }
  };

  const handleSkip = () => {
    if (busy) return;
    setBusy(true);
    skipOnboarding(owner);
    // A skip is a decision, not an absence of one: record it at account level so
    // the first-run offer does not reappear on another device.
    markSetupSkipped(owner);
    requestAccountSync();
    notifyProfileUpdated();
    setBusy(false);
    onNavigate('home');
  };

  const handleStartOver = () => {
    restartOnboarding(owner);
    setName('');
    setBuckets([]);
    setEntry('home');
    setStep(1);
    setResumed(false);
    restoredRef.current = true;
  };

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-mono uppercase tracking-widest text-cyan-300">Set up BodySignal</p>
          <p aria-hidden="true" className="text-xs font-mono uppercase tracking-widest text-slate-500">Step {step} of {TOTAL_STEPS}</p>
        </div>
        <ol aria-label={`Onboarding progress: step ${step} of ${TOTAL_STEPS}`} className="flex gap-1.5">
          {Array.from({ length: TOTAL_STEPS }, (_, index) => {
            const number = index + 1;
            return (
              <li key={number} aria-current={number === step ? 'step' : undefined}>
                <span className={`inline-block h-2 w-12 rounded-full ${number === step ? 'bg-cyan-300' : number < step ? 'bg-cyan-800' : 'bg-white/15'}`} />
                <span className="sr-only">{number === step ? `Current step ${number}` : number < step ? `Completed step ${number}` : `Step ${number}`}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {resumed && step === 1 && (
        <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/[0.04] p-4 text-sm text-slate-200">
          <p>You have an unfinished setup saved on this device. Your previous answers are filled in — or start over.</p>
          <button type="button" onClick={handleStartOver} className="mt-3 min-h-11 rounded-xl border border-white/15 px-4 text-xs font-bold uppercase tracking-wider text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            Start over
          </button>
        </div>
      )}

      {step === 1 && (
        <section aria-labelledby="onboarding-step-heading" className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
          <h1 ref={headingRef} id="onboarding-step-heading" tabIndex={-1} className="text-2xl font-black uppercase text-white sm:text-3xl">What feels most important to you?</h1>
          <p className="text-sm leading-relaxed text-slate-300">
            This only changes the order of things on Home — never what you can reach. Pick up to {BUCKET_LIMIT}, or let BodySignal just show you around.
          </p>
          <fieldset className="space-y-3">
            <legend className="sr-only">What feels most important</legend>
            {[HOME_FOCUS_AREAS.body, HOME_FOCUS_AREAS.relationships, HOME_FOCUS_AREAS['stress-emotions'], HOME_FOCUS_AREAS.patterns, HOME_FOCUS_EXPLORE_DEFINITION].map((definition) => {
              const bucket = definition.id as OnboardingBucketId;
              const selected = buckets.includes(bucket);
              return (
                <label key={definition.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 text-sm text-slate-200 transition-colors focus-within:ring-2 focus-within:ring-cyan-300 ${selected ? 'border-cyan-300/40 bg-cyan-300/[0.06]' : 'border-white/10 hover:bg-white/5'}`}>
                  {/* The accessible name is the bucket label alone. Without this the
                      wrapping copy (which mentions "relationships" inside the body &
                      symptoms blurb) would leak into the control's name. */}
                  <input type="checkbox" aria-label={definition.label} checked={selected} onChange={() => toggleBucket(bucket)} className="mt-1 h-4 w-4 accent-cyan-400" />
                  <span>
                    <strong className="block text-white">{definition.label}</strong>
                    <span className="mt-1 block leading-relaxed text-slate-300">{definition.meaning}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-slate-500">{definition.supporting}</span>
                  </span>
                </label>
              );
            })}
          </fieldset>
          {limitNotice && <p role="status" className="text-xs text-amber-200">{limitNotice}</p>}
          <div className="space-y-1">
            <label htmlFor="onboarding-name" className="block text-sm font-semibold text-slate-200">Preferred name <span className="font-normal text-slate-500">(optional)</span></label>
            <input
              id="onboarding-name"
              value={name}
              maxLength={PREFERRED_NAME_MAX_LENGTH}
              aria-describedby={nameError ? 'onboarding-name-error' : undefined}
              aria-invalid={nameError ? true : undefined}
              onChange={(event) => { setName(event.target.value); setNameError(null); }}
              onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void goNext(); } }}
              className="min-h-11 w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            />
            {nameError && <p id="onboarding-name-error" role="alert" className="text-xs text-rose-300">{nameError}</p>}
          </div>
          <StepNav onBack={null} onNext={goNext} nextLabel="Continue" busy={busy} onSkip={handleSkip} />
        </section>
      )}

      {step === 2 && (
        <section aria-labelledby="onboarding-step-heading" className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
          <h1 ref={headingRef} id="onboarding-step-heading" tabIndex={-1} className="text-2xl font-black uppercase text-white sm:text-3xl">Where should BodySignal start for you?</h1>
          <p className="text-sm text-slate-400">This is a starting point, not a limitation. Every tool stays available from Home and search.</p>
          <fieldset className="space-y-2">
            <legend className="sr-only">Starting point</legend>
            {HOME_ENTRY_ORDER.map((id) => {
              const target = HOME_ENTRIES[id];
              return (
                <label key={id} className="flex min-h-11 items-start gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 hover:bg-white/5 focus-within:ring-2 focus-within:ring-cyan-300">
                  <input type="radio" aria-label={target.label} name="onboarding-entry" value={id} checked={entry === id} onChange={() => setEntry(id)} className="mt-1 h-4 w-4 accent-cyan-400" />
                  <span><strong className="block text-white">{target.label}</strong><span className="text-xs text-slate-400">{target.description}</span></span>
                </label>
              );
            })}
          </fieldset>
          <StepNav onBack={() => setStep(1)} onNext={goNext} nextLabel="Finish" busy={busy} onSkip={handleSkip} />
        </section>
      )}
    </main>
  );
}

interface StepNavProps {
  onBack: (() => void) | null;
  onNext: () => void;
  nextLabel?: string;
  busy: boolean;
  onSkip: () => void;
}

function StepNav({ onBack, onNext, nextLabel = 'Continue', busy, onSkip }: StepNavProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 pt-2">
      {onBack && (
        <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-sm text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          <ArrowLeft size={15} aria-hidden="true" /> Back
        </button>
      )}
      <button type="button" onClick={onNext} disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:opacity-60">
        {nextLabel} <ArrowRight size={16} aria-hidden="true" />
      </button>
      <button type="button" onClick={onSkip} className="min-h-11 rounded-xl px-3 text-xs text-slate-400 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
        Skip for now
      </button>
    </div>
  );
}
