// Generic assessment runner — the shared UI for assessment families that use
// the generic engine (Part VI §38, §47–§49).
//
// It renders whatever a validated bank gives it: Likert, scenario choice,
// multi-select, and honest "not enough context" handling. It never invents
// questions, never renders a personality type, and never turns a score into a
// claim about abuse or diagnosis (§50).
//
// Development families run DEV fixtures and say so, loudly — production never
// reaches this component with a draft bank because the hub only offers
// development families under `import.meta.env.DEV`.

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BarChart3, Bookmark, Lock, RotateCcw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { loadAssessmentQuestionBank } from '../../lib/assessments/registry';
import { filterProductionQuestions, validateAssessmentDefinition } from '../../lib/assessments/validation';
import { RESULT_FRAMING, runGenericAssessment } from '../../lib/assessments/engine';
import { saveGenericAssessmentSnapshot } from '../../lib/assessments/snapshotStorage';
import type {
  AssessmentAnswer,
  AssessmentAnswerMap,
  AssessmentDefinition,
  AssessmentQuestion,
  AssessmentRunResult,
  AssessmentTierId,
} from '../../lib/assessments/types';

export interface AssessmentRunnerProps {
  definition: AssessmentDefinition;
  tier: AssessmentTierId;
  onExit: () => void;
}

type Phase = 'loading' | 'intro' | 'questions' | 'results' | 'blocked';

const LIKERT_LABELS: Record<string, string> = {
  '1': 'Not at all',
  '2': 'Slightly',
  '3': 'Somewhat',
  '4': 'Mostly',
  '5': 'Very much',
};

function RouteButton({ label, route, onRoute }: { label: string; route: NonNullable<AssessmentRunResult['primary'][number]['route']> | undefined; onRoute: (route: NonNullable<AssessmentRunResult['primary'][number]['route']>) => void }) {
  if (!route || route.kind === 'none') {
    return <span className="text-xs text-slate-400">{label}</span>;
  }
  return (
    <button
      type="button"
      onClick={() => onRoute(route)}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-4 text-xs font-bold text-cyan-50 hover:bg-cyan-300/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
    >
      {label} <ArrowRight size={13} aria-hidden="true" />
    </button>
  );
}

export function AssessmentRunner({ definition, tier, onExit }: AssessmentRunnerProps) {
  const auth = useAuth();
  const owner = useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);
  const [phase, setPhase] = useState<Phase>('loading');
  const [bankItems, setBankItems] = useState<AssessmentQuestion[]>([]);
  const [isFixture, setIsFixture] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<AssessmentAnswerMap>({});
  const [result, setResult] = useState<AssessmentRunResult | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      const bank = await loadAssessmentQuestionBank(definition);
      if (cancelled) return;
      if (!bank) {
        setLoadError('No question bank is available for this assessment yet.');
        setPhase('blocked');
        return;
      }
      const validation = validateAssessmentDefinition(definition, bank);
      if (!validation.ok) {
        setLoadError(validation.errors.map((issue) => issue.detail).join(' · '));
        setPhase('blocked');
        return;
      }
      // Production banks: only published items (§58). Development banks are
      // fixtures by construction and are labeled as such everywhere below.
      const fixtureRun = definition.status === 'development';
      const usable = fixtureRun ? bank : filterProductionQuestions(bank).bank;
      if (usable.items.length === 0) {
        setLoadError('This assessment has no published questions yet.');
        setPhase('blocked');
        return;
      }
      const tierItems = usable.items.filter((item) => item.tiers.includes(tier));
      setBankItems(tierItems);
      setIsFixture(fixtureRun);
      setPhase('intro');
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [definition, tier]);

  const tierItems = bankItems;
  const answeredCount = tierItems.filter((item) => answers[item.id] !== undefined).length;
  const requiredAnswered = tierItems.every(
    (item) => answers[item.id] !== undefined || item.notApplicableAllowed === true,
  );

  const setAnswer = (item: AssessmentQuestion, answer: AssessmentAnswer | null) => {
    setAnswers((previous) => {
      const next = { ...previous };
      if (answer === null) delete next[item.id];
      else next[item.id] = answer;
      return next;
    });
  };

  const submit = () => {
    const runResult = runGenericAssessment({ definition, bank: { version: `tier:${tier}`, items: tierItems }, answers, tier });
    setResult(runResult);
    setPhase('results');
    setSaveStatus(null);
    window.scrollTo?.({ top: 0 });
  };

  const handleRoute = (route: NonNullable<AssessmentRunResult['primary'][number]['route']>) => {
    if (route.kind === 'pattern') {
      window.dispatchEvent(new CustomEvent('bodysignal:dynamics-open', { detail: route.slug }));
    } else if (route.kind === 'relationship-dynamic') {
      window.dispatchEvent(new CustomEvent('bodysignal:relationship-dynamic-open', { detail: route.slug }));
    } else if (route.kind === 'safety-construct') {
      window.dispatchEvent(new CustomEvent('bodysignal:safety-construct-open', { detail: '' }));
    } else if (route.kind === 'attachment-section') {
      window.dispatchEvent(new CustomEvent('bodysignal:attachment-section', { detail: route.sectionId }));
    }
  };

  const renderItem = (item: AssessmentQuestion) => {
    const answer = answers[item.id];
    return (
      <fieldset key={item.id} className="space-y-3 border-b border-white/5 pb-5 last:border-0">
        <legend className="max-w-3xl text-sm leading-relaxed text-slate-200">{item.prompt}</legend>
        {item.clarification && <p className="text-xs text-slate-500">{item.clarification}</p>}

        {item.responseType === 'likert' && (
          <div className="grid grid-cols-5 gap-2">
            {item.options.map((option) => {
              const selected = answer?.kind === 'likert' && answer.value === Number(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${option.value}: ${option.label}`}
                  onClick={() => setAnswer(item, { itemId: item.id, kind: 'likert', value: Number(option.value) })}
                  className={`min-h-12 rounded-xl border px-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${
                    selected ? 'border-cyan-300/60 bg-cyan-300/15 text-cyan-100' : 'border-white/10 bg-white/[0.02] text-slate-300'
                  }`}
                >
                  <span className="block">{option.value}</span>
                  <span className="hidden text-[9px] font-normal sm:block">{LIKERT_LABELS[option.value] ?? option.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {item.responseType !== 'likert' && item.responseType !== 'multi-select' && (
          <div className="grid gap-2 sm:grid-cols-2">
            {item.options.map((option) => {
              const selected = answer?.kind === 'choice' && answer.value === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setAnswer(item, { itemId: item.id, kind: 'choice', value: option.value })}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-left text-xs leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${
                    selected ? 'border-cyan-300/60 bg-cyan-300/15 text-cyan-100' : 'border-white/10 bg-white/[0.02] text-slate-300'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        )}

        {item.responseType === 'multi-select' && (
          <div className="grid gap-2 sm:grid-cols-2">
            {item.options.map((option) => {
              const selected = answer?.kind === 'multi' && answer.values.includes(option.value);
              return (
                <label
                  key={option.value}
                  className={`flex min-h-11 items-center gap-3 rounded-xl border px-3 py-2 text-xs leading-relaxed focus-within:ring-2 focus-within:ring-cyan-300/70 ${
                    selected ? 'border-cyan-300/60 bg-cyan-300/15 text-cyan-100' : 'border-white/10 bg-white/[0.02] text-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    aria-label={option.label}
                    onChange={() => {
                      const current = answer?.kind === 'multi' ? answer.values : [];
                      const nextValues = selected ? current.filter((value) => value !== option.value) : [...current, option.value];
                      setAnswer(item, { itemId: item.id, kind: 'multi', values: nextValues });
                    }}
                    className="h-4 w-4 shrink-0 accent-cyan-400"
                  />
                  {option.label}
                </label>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {item.notApplicableAllowed && (
            <button
              type="button"
              aria-pressed={answer?.kind === 'not-applicable'}
              onClick={() => setAnswer(item, { itemId: item.id, kind: 'not-applicable' })}
              className={`min-h-9 rounded-lg border px-3 text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                answer?.kind === 'not-applicable' ? 'border-amber-300/50 bg-amber-300/10 text-amber-100' : 'border-white/15 text-slate-400'
              }`}
            >
              Not applicable / not enough context
            </button>
          )}
          {answer && (
            <button
              type="button"
              onClick={() => setAnswer(item, null)}
              className="text-[11px] text-slate-500 underline-offset-2 hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      </fieldset>
    );
  };

  if (phase === 'loading') {
    return (
      <div className="space-y-3">
        <p role="status" className="rounded-xl border border-white/10 p-4 text-sm text-slate-400">Loading the assessment…</p>
        <button type="button" onClick={onExit} className="min-h-11 rounded-xl border border-white/15 px-4 text-xs font-bold text-slate-200">Back to assessments</button>
      </div>
    );
  }

  if (phase === 'blocked') {
    return (
      <div className="space-y-3">
        <p className="rounded-xl border border-amber-300/25 bg-amber-300/[0.04] p-4 text-sm text-amber-100">
          {loadError ?? 'This assessment is not available yet.'}
        </p>
        <button type="button" onClick={onExit} className="min-h-11 rounded-xl border border-white/15 px-4 text-xs font-bold text-slate-200">Back to assessments</button>
      </div>
    );
  }

  if (phase === 'intro') {
    const tierDef = definition.tiers.find((entry) => entry.id === tier);
    return (
      <div className="space-y-5">
        <header className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-5 sm:p-7">
          <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-200">{tierDef?.label} assessment · {definition.currentVersion.version}</p>
          <h2 className="text-2xl font-black uppercase text-white sm:text-3xl">{definition.title}</h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-300">{definition.description}</p>
          <p className="text-xs leading-relaxed text-slate-400">
            {tier === 'quick' ? RESULT_FRAMING.quickStart : RESULT_FRAMING.deepDepth} {RESULT_FRAMING.notDiagnosis}
          </p>
          <p className="text-xs text-slate-500">{tierItems.length} items in this pass · answers stay on this device.</p>
          {isFixture && (
            <p className="rounded-lg border border-dashed border-amber-300/40 bg-amber-300/[0.05] p-3 text-[11px] text-amber-200">
              Development fixture — draft test items used to exercise the engine. This is not a production assessment and the items never ship.
            </p>
          )}
        </header>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setPhase('questions')}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-700 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            Begin <ArrowRight size={15} aria-hidden="true" />
          </button>
          <button type="button" onClick={onExit} className="min-h-11 rounded-xl border border-white/15 px-4 text-xs font-bold text-slate-300">
            Back to assessments
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'results' && result) {
    const summaryLine =
      result.primary.length > 0
        ? result.primary.map((match) => match.label).join(' · ')
        : 'No strong matches this time — that is information too.';
    return (
      <div className="space-y-5">
        <header className="space-y-3 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.04] p-5 sm:p-7">
          <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-200">{definition.title} · {result.tier} · {result.version}</p>
          <h2 className="text-2xl font-black text-white">Your responses this time</h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-300">{RESULT_FRAMING.responses} {RESULT_FRAMING.notDiagnosis}</p>
          <p className="text-xs text-slate-500">Completed {new Date(result.completedAt).toLocaleDateString()} · {result.itemCount} answers · scoring {result.scoringVersion}</p>
        </header>

        {result.safetyNote && (
          <section aria-label="Safety pointer" className="space-y-3 rounded-2xl border border-amber-300/30 bg-amber-300/[0.06] p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-amber-100"><ShieldAlert size={16} aria-hidden="true" /> Safety pointer</p>
            <p className="text-sm leading-relaxed text-amber-100/90">{result.safetyNote}</p>
            <p className="text-xs text-amber-100/70">A score never establishes abuse, a trauma bond, or anyone’s intent — it only points at material worth reading.</p>
            <button
              type="button"
              onClick={() => handleRoute({ kind: 'safety-construct' })}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-300/40 px-4 text-xs font-bold text-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              Open Safety &amp; Harm <ArrowRight size={13} aria-hidden="true" />
            </button>
          </section>
        )}

        {result.primary.length > 0 && (
          <section aria-label="Primary matches" className="space-y-3 rounded-2xl border border-white/10 bg-black/35 p-5">
            <h3 className="text-base font-bold text-white">Worth exploring first</h3>
            <ul className="space-y-3">
              {result.primary.map((match) => (
                <li key={match.targetId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4">
                  <span className="text-sm text-slate-100">{match.label}</span>
                  <RouteButton label="Open" route={match.route} onRoute={handleRoute} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {result.secondary.length > 0 && (
          <section aria-label="Secondary matches" className="space-y-3 rounded-2xl border border-white/10 bg-black/35 p-5">
            <h3 className="text-base font-bold text-white">Also showing up</h3>
            <ul className="flex flex-wrap gap-2">
              {result.secondary.map((match) => (
                <li key={match.targetId} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-200">{match.label}</li>
              ))}
            </ul>
          </section>
        )}

        {result.contrasts.length > 0 && (
          <section aria-label="Contrasts" className="space-y-3 rounded-2xl border border-white/10 bg-black/35 p-5">
            <h3 className="text-base font-bold text-white">Contrasts</h3>
            <ul className="space-y-2 text-sm text-slate-300">
              {result.contrasts.map((contrast) => (
                <li key={`${contrast.match.targetId}-${contrast.against.targetId}`} className="rounded-lg border border-white/10 p-3">
                  {contrast.match.label} <span className="text-slate-500">shows up more than</span> {contrast.against.label}
                </li>
              ))}
            </ul>
          </section>
        )}

        {result.contextual.length > 0 && (
          <section aria-label="Contextual results" className="space-y-3 rounded-2xl border border-white/10 bg-black/35 p-5">
            <h3 className="text-base font-bold text-white">By context</h3>
            <div className="space-y-3">
              {result.contextual.map((entry) => (
                <p key={entry.context} className="text-xs text-slate-300">
                  <span className="font-bold uppercase tracking-wider text-slate-400">{entry.context.replace(/-/g, ' ')}:</span>{' '}
                  {entry.matches.map((match) => match.label).join(' · ')}
                </p>
              ))}
            </div>
          </section>
        )}

        {result.uncertain.length > 0 && (
          <section aria-label="Not enough information" className="space-y-3 rounded-2xl border border-dashed border-white/15 p-5">
            <h3 className="text-base font-bold text-white">Not enough information</h3>
            <ul className="flex flex-wrap gap-2">
              {result.uncertain.map((match) => (
                <li key={match.targetId} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-400">{match.label}</li>
              ))}
            </ul>
            <p className="text-xs text-slate-500">Too few of the relevant situations were answered to say anything about these — left open instead of guessed.</p>
          </section>
        )}

        <section aria-label="Next steps" className="space-y-3 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.03] p-5">
          <h3 className="text-base font-bold text-white">Where this can go next</h3>
          <ul className="space-y-2">
            {result.nextSteps.map((step, index) => (
              <li key={`${step.kind}-${index}`} className="text-sm text-slate-300">· {step.label}</li>
            ))}
          </ul>
        </section>

        <section aria-label="Save this result" className="space-y-3 rounded-2xl border border-white/10 bg-black/35 p-5">
          <p className="text-sm text-slate-300">{summaryLine}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!owner}
              onClick={() => {
                if (!owner) return;
                const saved = saveGenericAssessmentSnapshot(owner, result, summaryLine);
                setSaveStatus(saved.status === 'saved' ? 'Saved a versioned snapshot on this device — older snapshots are never rewritten.' : `Not saved (${saved.status}).`);
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-700 px-4 text-xs font-bold text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <Bookmark size={14} aria-hidden="true" /> Save snapshot
            </button>
            <button
              type="button"
              onClick={() => { setAnswers({}); setResult(null); setPhase('intro'); }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-xs font-bold text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <RotateCcw size={14} aria-hidden="true" /> Start again
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-xs font-bold text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <ArrowLeft size={14} aria-hidden="true" /> Back to assessments
            </button>
          </div>
          {saveStatus && <p role="status" className="text-xs text-emerald-200">{saveStatus}</p>}
        </section>
      </div>
    );
  }

  // questions
  return (
    <div className="space-y-5">
      <header className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-200">{definition.title} · {tier}</p>
          <p className="text-[10px] uppercase tracking-wider text-slate-500">{answeredCount}/{tierItems.length} answered</p>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Assessment progress" aria-valuemin={0} aria-valuemax={tierItems.length} aria-valuenow={answeredCount}>
          <div className="h-full rounded-full bg-cyan-300" style={{ width: `${Math.round((answeredCount / Math.max(1, tierItems.length)) * 100)}%` }} />
        </div>
        {isFixture && (
          <p className="rounded-lg border border-dashed border-amber-300/40 bg-amber-300/[0.05] p-3 text-[11px] text-amber-200">
            Development fixture items — engine testing only, never a production assessment.
          </p>
        )}
      </header>

      <div className="space-y-5 rounded-[2rem] border border-white/10 bg-black/40 p-5 sm:p-7">{tierItems.map(renderItem)}</div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!requiredAnswered}
          onClick={submit}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <BarChart3 size={15} aria-hidden="true" /> Review results
        </button>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-xs font-bold text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <Lock size={13} aria-hidden="true" /> Leave assessment
        </button>
      </div>
      {!requiredAnswered && (
        <p className="text-xs text-slate-500">Items marked “not applicable” can be left out — opt-outs are never scored as a midpoint.</p>
      )}
    </div>
  );
}
