import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { useProfile, notifyProfileUpdated } from '../../hooks/useProfile';
import {
  FOCUS_AREA_IDS,
  FOCUS_AREA_LABELS,
  ONBOARDING_GOAL_IDS,
  ONBOARDING_GOAL_LABELS,
  PREFERRED_NAME_MAX_LENGTH,
  validatePreferredName,
  type FocusAreaId,
  type OnboardingGoalId,
} from '../../lib/profile/userProfile';
import {
  ONBOARDING_DESTINATIONS,
  completeOnboarding,
  restartOnboarding,
  saveOnboardingDraft,
  skipOnboarding,
  suggestedDestinations,
  type OnboardingDestinationId,
} from '../../lib/profile/onboarding';

const TOTAL_STEPS = 5;

interface OnboardingFlowProps {
  onNavigate: (tab: TabType) => void;
}

const GOAL_CHECK_LIMIT = 4;
const FOCUS_CHECK_LIMIT = 4;

export function OnboardingFlow({ onNavigate }: OnboardingFlowProps) {
  const { owner, onboardingResult } = useProfile();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [goals, setGoals] = useState<OnboardingGoalId[]>([]);
  const [focus, setFocus] = useState<FocusAreaId[]>([]);
  const [destination, setDestination] = useState<OnboardingDestinationId>('home');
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
    const state = onboardingResult.value;
    const draft = state.draft;
    const hasDraft = Boolean(draft.preferredName || draft.primaryGoals.length > 0 || draft.currentFocus.length > 0);
    if (hasDraft || state.currentStep > 1) {
      setName(draft.preferredName);
      setGoals([...draft.primaryGoals]);
      setFocus([...draft.currentFocus]);
      setDestination(draft.initialPath ?? 'home');
      setStep(Math.min(Math.max(state.currentStep, 1), TOTAL_STEPS - 1));
      setResumed(true);
    }
  }, [onboardingResult]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const suggestions = useMemo(() => suggestedDestinations({ primaryGoals: goals, currentFocus: focus }), [goals, focus]);

  if (!owner) {
    return (
      <main className="mx-auto w-full max-w-2xl p-4 sm:p-6 md:p-10">
        <p role="status" className="rounded-xl border border-white/10 p-4 text-sm text-slate-400">Loading…</p>
      </main>
    );
  }

  const saveDraft = async (nextStep: number, patch: { preferredName?: string; primaryGoals?: OnboardingGoalId[]; currentFocus?: FocusAreaId[]; initialPath?: OnboardingDestinationId }) => {
    const result = saveOnboardingDraft(owner, { step: nextStep, ...patch });
    return result.status === 'ok' || result.status === 'missing' || result.status === 'unavailable';
  };

  const goNext = async () => {
    if (busy) return;
    if (step === 2) {
      const checked = validatePreferredName(name);
      if (checked.ok === false) {
        setNameError(checked.error);
        return;
      }
      setNameError(null);
      setBusy(true);
      await saveDraft(3, { preferredName: checked.value });
      setBusy(false);
      setStep(3);
      return;
    }
    if (step === 3) {
      setBusy(true);
      await saveDraft(4, { primaryGoals: goals });
      setBusy(false);
      setStep(4);
      return;
    }
    if (step === 4) {
      setBusy(true);
      await saveDraft(5, { currentFocus: focus });
      setBusy(false);
      setStep(5);
      return;
    }
    if (step === 5) {
      setBusy(true);
      const result = completeOnboarding(owner, {
        preferredName: name,
        primaryGoals: goals,
        currentFocus: focus,
        initialPath: destination,
      });
      setBusy(false);
      if (result.status === 'ok' || result.status === 'missing' || result.status === 'unavailable') {
        notifyProfileUpdated();
        const route = ONBOARDING_DESTINATIONS[destination].route;
        onNavigate(route === 'home' ? 'home' : (route as TabType));
      }
    }
  };

  const goBack = async () => {
    if (step <= 1) return;
    setStep(step - 1);
  };

  const handleSkip = async () => {
    if (busy) return;
    setBusy(true);
    skipOnboarding(owner);
    notifyProfileUpdated();
    setBusy(false);
    onNavigate('home');
  };

  const handleStartOver = async () => {
    if (busy) return;
    setBusy(true);
    restartOnboarding(owner);
    setBusy(false);
    setName('');
    setGoals([]);
    setFocus([]);
    setDestination('home');
    setStep(1);
    setResumed(false);
    restoredRef.current = true;
  };

  const toggleGoal = (goal: OnboardingGoalId) => {
    if (goals.includes(goal)) {
      setGoals(goals.filter((entry) => entry !== goal));
      setLimitNotice(null);
      return;
    }
    if (goals.length >= GOAL_CHECK_LIMIT) {
      setLimitNotice(`You can pick up to ${GOAL_CHECK_LIMIT} goals. Unselect one first.`);
      return;
    }
    setLimitNotice(null);
    setGoals([...goals, goal]);
  };

  const toggleFocus = (entry: FocusAreaId) => {
    if (focus.includes(entry)) {
      setFocus(focus.filter((existing) => existing !== entry));
      setLimitNotice(null);
      return;
    }
    if (focus.length >= FOCUS_CHECK_LIMIT) {
      setLimitNotice(`You can pick up to ${FOCUS_CHECK_LIMIT} focus areas. Unselect one first.`);
      return;
    }
    setLimitNotice(null);
    setFocus([...focus, entry]);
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
              <li key={number} aria-current={number === step ? 'step' : undefined} className="flex items-center gap-1.5">
                <span className={`inline-block h-2 w-8 rounded-full ${number === step ? 'bg-cyan-300' : number < step ? 'bg-cyan-800' : 'bg-white/15'}`} />
                <span className="sr-only">{number === step ? `Current step ${number}` : number < step ? `Completed step ${number}` : `Step ${number}`}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {resumed && step === 1 && (
        <div className="rounded-xl border border-cyan-300/20 bg-cyan-300/[0.04] p-4 text-sm text-slate-200">
          <p>You have an unfinished setup saved on this device. Continue where you left off, or start over.</p>
          <button type="button" onClick={handleStartOver} className="mt-3 min-h-11 rounded-xl border border-white/15 px-4 text-xs font-bold uppercase tracking-wider text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            Start over
          </button>
        </div>
      )}

      {step === 1 && (
        <section aria-labelledby="onboarding-step-heading" className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
          <h1 ref={headingRef} id="onboarding-step-heading" tabIndex={-1} className="text-2xl font-black uppercase text-white sm:text-3xl">Welcome to BodySignal</h1>
          <p className="text-sm leading-relaxed text-slate-300">
            BodySignal helps you explore patterns across body, thoughts, relationships, and behavior — without treating every connection as a diagnosis.
          </p>
          <p className="text-sm leading-relaxed text-slate-400">
            Five short questions, about a minute. Everything you answer is optional and stored only on this device. You can change or erase it later in “About me”.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button type="button" onClick={() => setStep(2)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
              Get started <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button type="button" onClick={handleSkip} className="inline-flex min-h-11 items-center rounded-xl border border-white/15 px-4 text-sm text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
              Skip for now
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section aria-labelledby="onboarding-step-heading" className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
          <h1 ref={headingRef} id="onboarding-step-heading" tabIndex={-1} className="text-2xl font-black uppercase text-white sm:text-3xl">What should BodySignal call you?</h1>
          <p className="text-sm text-slate-400">Optional. A first name or nickname works. This is never taken from your email.</p>
          <div className="space-y-1">
            <label htmlFor="onboarding-name" className="block text-sm font-semibold text-slate-200">Preferred name</label>
            <input
              id="onboarding-name"
              value={name}
              maxLength={PREFERRED_NAME_MAX_LENGTH}
              aria-describedby={nameError ? 'onboarding-name-error' : 'onboarding-name-hint'}
              aria-invalid={nameError ? true : undefined}
              onChange={(event) => { setName(event.target.value); setNameError(null); }}
              onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void goNext(); } }}
              className="min-h-11 w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            />
            {nameError
              ? <p id="onboarding-name-error" role="alert" className="text-xs text-rose-300">{nameError}</p>
              : <p id="onboarding-name-hint" className="text-xs text-slate-500">Up to {PREFERRED_NAME_MAX_LENGTH} characters. Leave blank to skip.</p>}
          </div>
          <StepNav onBack={goBack} onNext={goNext} nextLabel={name.trim() ? 'Continue' : 'Continue without a name'} busy={busy} onSkip={handleSkip} />
        </section>
      )}

      {step === 3 && (
        <section aria-labelledby="onboarding-step-heading" className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
          <h1 ref={headingRef} id="onboarding-step-heading" tabIndex={-1} className="text-2xl font-black uppercase text-white sm:text-3xl">What brought you here?</h1>
          <p className="text-sm text-slate-400">Choose up to {GOAL_CHECK_LIMIT}. This changes which tools come first on Home — nothing else.</p>
          <fieldset className="space-y-2">
            <legend className="sr-only">Goals for using BodySignal</legend>
            {ONBOARDING_GOAL_IDS.map((goal) => (
              <label key={goal} className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 hover:bg-white/5 focus-within:ring-2 focus-within:ring-cyan-300">
                <input type="checkbox" checked={goals.includes(goal)} onChange={() => toggleGoal(goal)} className="h-4 w-4 accent-cyan-400" />
                <span>{ONBOARDING_GOAL_LABELS[goal]}</span>
              </label>
            ))}
          </fieldset>
          {limitNotice && <p role="status" className="text-xs text-amber-200">{limitNotice}</p>}
          <StepNav onBack={goBack} onNext={goNext} busy={busy} onSkip={handleSkip} />
        </section>
      )}

      {step === 4 && (
        <section aria-labelledby="onboarding-step-heading" className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
          <h1 ref={headingRef} id="onboarding-step-heading" tabIndex={-1} className="text-2xl font-black uppercase text-white sm:text-3xl">What feels most important right now?</h1>
          <p className="text-sm text-slate-400">Pick up to {FOCUS_CHECK_LIMIT}. You can change this any time.</p>
          <fieldset className="space-y-2">
            <legend className="sr-only">Current focus areas</legend>
            {FOCUS_AREA_IDS.map((entry) => (
              <label key={entry} className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 hover:bg-white/5 focus-within:ring-2 focus-within:ring-cyan-300">
                <input type="checkbox" checked={focus.includes(entry)} onChange={() => toggleFocus(entry)} className="h-4 w-4 accent-cyan-400" />
                <span>{FOCUS_AREA_LABELS[entry]}</span>
              </label>
            ))}
          </fieldset>
          {limitNotice && <p role="status" className="text-xs text-amber-200">{limitNotice}</p>}
          <StepNav onBack={goBack} onNext={goNext} busy={busy} onSkip={handleSkip} />
        </section>
      )}

      {step === 5 && (
        <section aria-labelledby="onboarding-step-heading" className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
          <h1 ref={headingRef} id="onboarding-step-heading" tabIndex={-1} className="text-2xl font-black uppercase text-white sm:text-3xl">Where would you like to start?</h1>
          <p className="text-sm text-slate-400">Based on what you picked. Every tool stays available from Home and search — this only chooses your first stop.</p>
          <fieldset className="space-y-2">
            <legend className="sr-only">Starting destination</legend>
            {suggestions.map((id) => {
              const target = ONBOARDING_DESTINATIONS[id];
              return (
                <label key={id} className="flex min-h-11 items-start gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 hover:bg-white/5 focus-within:ring-2 focus-within:ring-cyan-300">
                  <input type="radio" name="onboarding-destination" value={id} checked={destination === id} onChange={() => setDestination(id)} className="mt-1 h-4 w-4 accent-cyan-400" />
                  <span><strong className="block text-white">{target.label}</strong><span className="text-xs text-slate-400">{target.description}</span></span>
                </label>
              );
            })}
          </fieldset>
          <StepNav onBack={goBack} onNext={goNext} nextLabel="Finish" busy={busy} onSkip={handleSkip} />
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
