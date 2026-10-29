import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BarChart3, BookOpen, Lock, RotateCcw, Save, ShieldQuestion } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAssessmentEntitlement } from '../../hooks/useAssessmentEntitlement';
import { getAssessmentDefinition } from '../../lib/assessments/registry';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { clearAttachmentResult, loadAttachmentResult, saveAttachmentResult } from '../../lib/storage/attachmentAssessmentStorage';
import { listAttachmentSnapshots, saveAttachmentSnapshot } from '../../lib/storage/attachmentJourneyStorage';
import { listAttachmentEvents } from '../../lib/storage/attachmentEventStorage';
import { toAttachmentResultSnapshot, getScore } from '../../lib/attachment/scoring';
import { ATTACHMENT_ASSESSMENT_DEFINITION, ATTACHMENT_ASSESSMENT_NOTICE, ATTACHMENT_ASSESSMENT_VERSION, ATTACHMENT_BASELINE_GUIDANCE, getAttachmentAssessmentItems } from '../../data/attachment/assessment';
import { ATTACHMENT_NON_NUMERIC_LABELS, ATTACHMENT_NON_NUMERIC_REASONS, getScaleForFormat, scoreAttachmentAssessment } from '../../lib/attachment/scoring';
import { ATTACHMENT_READINESS_LABELS, ATTACHMENT_READINESS_NOTICE } from '../../data/attachment';
import type { AttachmentAssessmentItemDefinition, AttachmentAssessmentMode, AttachmentAssessmentResult, AttachmentDimension, AttachmentDimensionScore, AttachmentNonNumericReason, AttachmentRelationshipTargetId, AttachmentResponse, AttachmentScope, AttachmentStateContextId, AttachmentSubstanceStateId } from '../../types/attachment';

const SCOPE_LABELS: Record<AttachmentScope, string> = { general: 'General tendency', 'current-relationship': 'Current relationship', state: 'Recent interaction', security: 'Security capacities' };
const DIMENSION_LABELS: Record<AttachmentDimension, string> = { anxiety: 'Anxiety', avoidance: 'Avoidance', security: 'Security capacities', activation: 'Recent state' };
type ResponseMap = Record<string, AttachmentResponse>;
type Step = { id: string; title: string; intro?: string; items: AttachmentAssessmentItemDefinition[] };

const SECTION_ORDER = [
  ['general-anxiety', 'General tendency · Anxiety'], ['general-avoidance', 'General tendency · Avoidance'],
  ['security-support', 'Secure capacities · Support'], ['security-autonomy', 'Secure capacities · Autonomy'],
  ['security-repair', 'Secure capacities · Repair'], ['current-anxiety', 'Current relationship · Anxiety'],
  ['current-avoidance', 'Current relationship · Avoidance'], ['context-state-check', 'Context and state check'],
  ['recent-interaction', 'One recent interaction'],
] as const;
const SECURITY_CAPACITIES_BY_COMPOSITE = {
  'security-support': ['direct-support-seeking', 'receiving-care', 'responsive-support'],
  'security-autonomy': ['tolerating-ordinary-separateness', 'autonomy-with-connection', 'communicated-space'],
  'security-repair': ['re-engagement', 'repair', 'flexible-reassurance'],
} as const;
const CONTEXT_ID_BY_OPTION: Record<string, AttachmentStateContextId> = {
  'major-relationship-conflict': 'major-conflict', 'recent-betrayal-breakup': 'betrayal', 'severe-stress': 'acute-stress', grief: 'grief',
  'poor-sleep': 'fatigue', illness: 'illness', 'user-intoxicated': 'user-intoxicated', 'withdrawal-comedown': 'withdrawal-comedown',
  'early-recovery': 'early-recovery', 'partner-intoxicated': 'partner-intoxicated', 'both-intoxicated': 'both-intoxicated',
  'fear-intimidation-coercion': 'coercion-threat', 'other-instability': 'unclear',
};
const SUBSTANCE_BY_OPTION: Record<string, AttachmentSubstanceStateId> = {
  'user-intoxicated': 'intoxicated', 'withdrawal-comedown': 'withdrawal-comedown', 'early-recovery': 'early-recovery',
  'partner-intoxicated': 'partner-intoxicated', 'both-intoxicated': 'both-intoxicated',
};
const DIMENSION_LABEL = (score: AttachmentDimensionScore) => `${SCOPE_LABELS[score.scope]} · ${DIMENSION_LABELS[score.dimension]}`;
const uniqueId = () => typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `snapshot-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
const nice = (id: string) => id.replace(/-/g, ' ');

function contextValues(responses: ResponseMap) {
  const selected = responses['ctx-current-factors']?.selectedOptions ?? [];
  const stateChoice = responses['ctx-state-description']?.choice;
  const contexts = selected.map((key) => CONTEXT_ID_BY_OPTION[key]).filter((value): value is AttachmentStateContextId => Boolean(value));
  if (stateChoice === 'high-stress-or-conflict') contexts.push('acute-stress');
  const substance = selected.map((key) => SUBSTANCE_BY_OPTION[key]).find(Boolean)
    ?? (stateChoice ? SUBSTANCE_BY_OPTION[stateChoice] : undefined);
  return { contextIds: [...new Set(contexts)], substanceState: substance };
}

const ScoreCard: React.FC<{ score: AttachmentDimensionScore }> = ({ score }) => (
  <article className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
    <div className="flex flex-wrap items-start justify-between gap-2"><h4 className="text-sm font-semibold text-slate-100">{DIMENSION_LABEL(score)}</h4><span className="text-[10px] text-slate-500">{score.answeredCount}/{score.itemCount} answers</span></div>
    {score.hasInsufficientData || score.normalized === null
      ? <p className="text-xs leading-relaxed text-slate-400">Not enough numeric answers to describe this band. Opt-outs were left out, not treated as a midpoint.</p>
      : <><div className="h-2 overflow-hidden rounded-full bg-white/10" role="img" aria-label={`${DIMENSION_LABEL(score)} descriptive position ${Math.round(score.normalized * 100)} out of 100`}><div className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-cyan-300" style={{ width: `${Math.round(score.normalized * 100)}%` }} /></div><p className="text-xs text-slate-400">{Math.round(score.normalized * 100)} / 100 on this response scale · mean {score.mean?.toFixed(1)} of 5</p></>}
  </article>
);

export const AttachmentAssessmentShell: React.FC<{ onNavigateSection?: (section: 'journey-across-time' | 'pairings' | 'attachment-event-reflection') => void }> = ({ onNavigateSection }) => {
  const auth = useAuth();
  // Quick stays free; Deep follows the app's entitlement state (Assessment
  // Platform §41). Scoring, snapshots, and Journey storage are untouched.
  const entitlement = useAssessmentEntitlement();
  const attachmentDefinition = getAssessmentDefinition('attachment-dynamics');
  const owner = useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);
  const [mode, setMode] = useState<AttachmentAssessmentMode | null>(null);
  const [includeCurrent, setIncludeCurrent] = useState(false);
  const [targetLabel, setTargetLabel] = useState('');
  const [responses, setResponses] = useState<ResponseMap>({});
  const [stepIndex, setStepIndex] = useState(-1);
  const [result, setResult] = useState<AttachmentAssessmentResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [savedSnapshotId, setSavedSnapshotId] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [eventCount, setEventCount] = useState(0);
  const [recentSkipped, setRecentSkipped] = useState(false);

  useEffect(() => {
    if (!owner) return;
    const loaded = loadAttachmentResult(owner);
    if (loaded.status === 'loaded') setResult(loaded.result);
  }, [owner]);

  const selectedItems = useMemo(() => mode ? getAttachmentAssessmentItems(mode, mode === 'deep' && includeCurrent) : [], [mode, includeCurrent]);
  const steps = useMemo<Step[]>(() => SECTION_ORDER.map(([id, title]) => ({
    id, title,
    items: selectedItems.filter((item) => {
      if (id === 'general-anxiety') return item.band === 'general-romantic' && item.dimension === 'anxiety';
      if (id === 'general-avoidance') return item.band === 'general-romantic' && item.dimension === 'avoidance';
      if (id.startsWith('security-')) return item.band === 'secure-functioning' && SECURITY_CAPACITIES_BY_COMPOSITE[id as keyof typeof SECURITY_CAPACITIES_BY_COMPOSITE].includes(item.securityCapacity as never);
      if (id === 'current-anxiety') return item.band === 'current-relationship' && item.dimension === 'anxiety';
      if (id === 'current-avoidance') return item.band === 'current-relationship' && item.dimension === 'avoidance';
      if (id === 'context-state-check') return item.band === 'context-state-check';
      return item.band === 'recent-interaction';
    }),
  })).filter((step) => step.items.length > 0), [selectedItems]);
  const step = steps[stepIndex];
  const answeredInStep = step?.items.filter((item) => responses[item.id] !== undefined).length ?? 0;
  const requiredStepsComplete = steps.filter((item) => item.id !== 'recent-interaction').every((item) => item.items.every((question) => responses[question.id] !== undefined));
  const stateReady = ['ctx-current-factors', 'ctx-state-description'].every((id) => responses[id] !== undefined);
  const assessmentSteps = steps.filter((item) => item.id !== 'recent-interaction');
  const currentStepIndex = stepIndex - 1;
  const currentStep = stepIndex > 0 ? (stepIndex - 1 < assessmentSteps.length ? assessmentSteps[stepIndex - 1] : steps.find((item) => item.id === 'recent-interaction')) : undefined;
  const lastAssessmentStep = currentStepIndex === assessmentSteps.length - 1;
  const hasRecentInteraction = mode === 'deep' && steps.some((item) => item.id === 'recent-interaction');
  const displayStepNumber = currentStep ? (currentStep.id === 'recent-interaction' ? assessmentSteps.length + 1 : currentStepIndex + 1) : 0;
  const displayStepCount = assessmentSteps.length + (hasRecentInteraction ? 1 : 0);

  const updateNumeric = useCallback((itemId: string, value: number) => setResponses((previous) => ({ ...previous, [itemId]: { itemId, value } })), []);
  const updateOptOut = useCallback((itemId: string, reason: AttachmentNonNumericReason) => setResponses((previous) => ({ ...previous, [itemId]: { itemId, value: null, nonNumericReason: reason } })), []);
  const updateChoice = useCallback((itemId: string, choice: string) => setResponses((previous) => ({ ...previous, [itemId]: { itemId, value: null, choice } })), []);
  const updateMulti = useCallback((itemId: string, selectedOptions: string[]) => setResponses((previous) => ({ ...previous, [itemId]: { itemId, value: null, selectedOptions } })), []);
  const clearResponse = useCallback((itemId: string) => setResponses((previous) => {
    const next = { ...previous };
    delete next[itemId];
    return next;
  }), []);

  const startAssessment = () => {
    setResult(null); setIsSaved(false); setSavedSnapshotId(null); setRecentSkipped(false); setStatusMessage(null); setResponses({}); setMode((current) => current ?? 'quick');
    setStepIndex(0);
  };
  const showResults = () => {
    if (!mode || !requiredStepsComplete || !stateReady) {
      setStatusMessage('Complete the required sections and both context checks before reviewing results.');
      return;
    }
    const scoringItems = selectedItems.filter((item) => item.scored);
    const selectedDefinition = { ...ATTACHMENT_ASSESSMENT_DEFINITION, items: scoringItems };
    const allResponses = Object.values(responses) as AttachmentResponse[];
    const { contextIds, substanceState } = contextValues(responses);
    const currentIsTarget = mode === 'deep' && includeCurrent;
    const relationshipTarget = currentIsTarget
      ? { id: 'current-romantic-partner' as const, ...(targetLabel.trim() ? { label: targetLabel.trim() } : {}) }
      : { id: 'general' as const };
    const computed = scoreAttachmentAssessment(selectedDefinition, allResponses, { relationshipTarget, contextIds, substanceState, showDescriptiveProfile: true });
    setResult({ ...computed, responses: allResponses, relationshipTarget });
    setStepIndex(-1); setStatusMessage(null);
  };
  const saveToJourney = () => {
    if (!result || !owner) { setStatusMessage('Resolve the current owner before saving locally.'); return; }
    const saved = saveAttachmentResult(result, owner);
    if (saved.status !== 'saved') { setStatusMessage(`Could not save this result (${saved.status}).`); return; }
    const snapshotId = savedSnapshotId ?? uniqueId();
    const snapshot = toAttachmentResultSnapshot(result, snapshotId, result.contextIds ?? []);
    const snapshotStatus = saveAttachmentSnapshot(snapshot, owner);
    if (snapshotStatus === 'saved') setSavedSnapshotId(snapshotId);
    setIsSaved(snapshotStatus === 'saved');
    setStatusMessage(snapshotStatus === 'saved' ? 'Saved result and a separate, versioned snapshot to Journey on this device.' : `Result saved, but its Journey snapshot was not saved (${snapshotStatus}).`);
    if (snapshotStatus === 'saved') {
      const listed = listAttachmentSnapshots(owner);
      setSavedCount(listed.status === 'loaded' ? listed.snapshots.length : 0);
    }
  };
  const clearCurrentResult = () => {
    if (owner) clearAttachmentResult(owner);
    setResponses({}); setResult(null); setMode(null); setStepIndex(-1); setIsSaved(false); setSavedSnapshotId(null); setStatusMessage('Current result cleared. Saved Journey snapshots remain unchanged.');
  };

  useEffect(() => {
    if (!owner) return;
    const snapshots = listAttachmentSnapshots(owner);
    const events = listAttachmentEvents(owner);
    setSavedCount(snapshots.status === 'loaded' ? snapshots.snapshots.length : 0);
    setEventCount(events.status === 'loaded' ? events.events.length : 0);
  }, [owner, result, isSaved]);

  const previousSnapshot = useMemo(() => {
    if (!owner || !result) return null;
    const loaded = listAttachmentSnapshots(owner);
    if (loaded.status !== 'loaded') return null;
    return loaded.snapshots.filter((snapshot) => snapshot.snapshotId !== savedSnapshotId && snapshot.scope === (result.relationshipTarget.id === 'general' ? 'general' : 'current-relationship') && snapshot.relationshipTarget === result.relationshipTarget.id && snapshot.assessmentVersion === result.assessmentVersion && snapshot.scoringVersion === result.scoringVersion).at(-1) ?? null;
  }, [owner, result, savedSnapshotId]);

  const renderItem = (item: AttachmentAssessmentItemDefinition) => {
    const response = responses[item.id];
    if (!item.scored) {
      const selected = response?.selectedOptions ?? [];
      return <fieldset key={item.id} className="space-y-3 border-b border-white/5 pb-5 last:border-0"><legend className="max-w-3xl text-sm leading-relaxed text-slate-200">{item.text}</legend>
        {item.responseFormat === 'context-multi-select' ? <div className="grid gap-2 sm:grid-cols-2">{item.options?.map((option) => {
          const checked = selected.includes(option.value);
          return <label key={option.value} className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-xs leading-relaxed text-slate-300"><input type="checkbox" checked={checked} onChange={() => updateMulti(item.id, checked ? selected.filter((entry) => entry !== option.value) : [...selected.filter((entry) => !['none', 'prefer-not-to-answer'].includes(entry)), option.value])} aria-label={option.label} className="h-4 w-4 shrink-0 accent-cyan-400" />{option.label}</label>;
        })}</div> : <div className="grid gap-2 sm:grid-cols-2">{item.options?.map((option) => <button key={option.value} type="button" aria-pressed={response?.choice === option.value} onClick={() => updateChoice(item.id, option.value)} className={`min-h-11 rounded-xl border px-3 py-2 text-left text-xs leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${response?.choice === option.value ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-100' : 'border-white/10 bg-white/[0.02] text-slate-300'}`}>{option.label}</button>)}</div>}
      </fieldset>;
    }
    const scale = getScaleForFormat(item.responseFormat);
    return <fieldset key={item.id} className="space-y-3 border-b border-white/5 pb-5 last:border-0"><legend className="max-w-3xl text-sm leading-relaxed text-slate-200">{item.text}</legend>
      <div className="grid grid-cols-5 gap-2">{scale.map((anchor) => <button key={anchor.value} type="button" aria-label={`${anchor.value}: ${anchor.label}`} aria-pressed={response?.value === anchor.value} onClick={() => updateNumeric(item.id, anchor.value)} className={`min-h-12 rounded-xl border text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${response?.value === anchor.value ? 'border-cyan-300/60 bg-cyan-300/15 text-cyan-100' : 'border-white/10 bg-white/[0.02] text-slate-300'}`}><span className="block">{anchor.value}</span><span className="hidden text-[9px] font-normal sm:block">{anchor.label}</span></button>)}</div>
      <label className="block max-w-lg space-y-1 text-xs text-slate-400"><span>Or choose an honest opt-out (not scored)</span><select aria-label={`Opt out for: ${item.text}`} value={response?.value === null ? response.nonNumericReason ?? '' : ''} onChange={(event) => event.target.value ? updateOptOut(item.id, event.target.value as AttachmentNonNumericReason) : clearResponse(item.id)} className="min-h-11 w-full rounded-xl border border-white/10 bg-[#07080d] px-3 text-xs text-slate-200"><option value="">Choose…</option>{ATTACHMENT_NON_NUMERIC_REASONS.map((reason) => <option key={reason} value={reason}>{ATTACHMENT_NON_NUMERIC_LABELS[reason]}</option>)}</select></label>
    </fieldset>;
  };

  return <section aria-labelledby="attachment-assessment-heading" className="space-y-6">
    <header className="space-y-4 rounded-[2rem] border border-white/10 bg-black/40 p-5 backdrop-blur-xl sm:p-7"><div className="flex items-center gap-2 text-cyan-300"><ShieldQuestion size={16} /><span className="text-[10px] font-mono uppercase tracking-[0.2em]">BodySignal self-reflection · {ATTACHMENT_ASSESSMENT_VERSION}</span></div><h2 id="attachment-assessment-heading" className="font-display text-2xl font-black tracking-tight text-slate-100 sm:text-3xl">Explore relationship patterns as dimensions</h2><p className="max-w-3xl text-sm leading-relaxed text-slate-300/80">{ATTACHMENT_ASSESSMENT_NOTICE}</p></header>

    {!result && !mode && <div className="grid gap-4 md:grid-cols-2">{(['quick', 'deep'] as const).map((choice) => {
      const decision = entitlement.decideTier(attachmentDefinition, choice);
      const locked = !decision.allowed;
      return (
        <div key={choice} className="min-h-28 rounded-2xl border border-white/10 bg-black/35 p-5">
          <button type="button" onClick={() => { if (locked) { entitlement.requestDeepAccess(); return; } setMode(choice); setStepIndex(0); setResponses({}); setResult(null); }} className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70">
            <span className="inline-flex items-center gap-2 text-lg font-bold capitalize text-slate-100">{choice === 'quick' ? 'Quick reflection' : 'Deep reflection'}{locked && <Lock size={15} aria-label="Premium" className="text-violet-300" />}</span>
            <span className="mt-2 block text-xs leading-relaxed text-slate-400">{choice === 'quick' ? '20 scored prompts plus required context checks.' : `36 scored prompts, or 46 with the optional current-relationship band, plus required context and optional recent-event reflection.`}</span>
          </button>
          <p className="mt-2 text-[10px] uppercase tracking-wider text-slate-500">{choice === 'quick' ? 'Quick · Free' : 'Deep · Premium'}</p>
          {locked && <p className="mt-1 text-[11px] leading-relaxed text-slate-400">Deep is part of Premium — more situations and finer distinctions. Quick stays free and is still a real starting point.</p>}
        </div>
      );
    })}</div>}

    {mode && !result && stepIndex === 0 && <div className="space-y-4 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.04] p-5"><h3 className="text-base font-semibold text-slate-100">Before the scored questions</h3><p className="text-sm leading-relaxed text-slate-300">{ATTACHMENT_BASELINE_GUIDANCE}</p><p className="text-xs leading-relaxed text-slate-400">Response scale: 1 = Not at all like me · 2 = Slightly like me · 3 = Somewhat like me · 4 = Mostly like me · 5 = Very much like me. These items are original BodySignal prompts, not official items from ECR, ECR-R, ECR-RS, or another published questionnaire.</p>{mode === 'deep' && <div className="space-y-3 border-t border-white/10 pt-4"><label className="flex min-h-11 items-start gap-3 text-sm leading-relaxed text-slate-300"><input type="checkbox" checked={includeCurrent} onChange={(event) => setIncludeCurrent(event.target.checked)} className="mt-1 h-4 w-4 accent-cyan-400" />Include optional current-relationship questions (10 prompts), kept separate from the general pattern.</label>{includeCurrent && <><label className="block space-y-1 text-xs text-slate-400"><span>Optional local relationship label</span><input value={targetLabel} onChange={(event) => setTargetLabel(event.target.value)} maxLength={60} placeholder="For example, Partner A" className="min-h-11 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-sm text-slate-100" /></label><p className="text-xs text-slate-500">Only a current romantic partner can be selected for this band. Do not include identifying details you do not want stored locally.</p></>}</div>}<button type="button" onClick={() => setStepIndex(1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-700 px-4 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70">Begin <ArrowRight size={15} /></button></div>}

    {mode && !result && stepIndex > 0 && currentStep && currentStep.id !== 'recent-interaction' && <div className="space-y-5 rounded-[2rem] border border-white/10 bg-black/40 p-5 sm:p-7"><div className="space-y-2"><div className="flex justify-between gap-3 text-[10px] font-mono uppercase tracking-wider text-slate-400"><span>{currentStep.title}</span><span>Section {displayStepNumber} of {displayStepCount} · {answeredInStep}/{currentStep.items.length} answered</span></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Assessment section progress" aria-valuemin={1} aria-valuemax={displayStepCount} aria-valuenow={displayStepNumber}><div className="h-full rounded-full bg-cyan-300" style={{ width: `${Math.round(displayStepNumber / displayStepCount * 100)}%` }} /></div></div>{currentStep.id === 'context-state-check' && <p className="text-xs leading-relaxed text-slate-400">These are unscored context qualifiers. They do not raise or lower anxiety, avoidance, or capacity results. Select “None” or “Prefer not to answer” if that fits.</p>}{currentStep.id === 'recent-interaction' && <p className="text-xs leading-relaxed text-slate-400">Optional, unscored reflection on one recent interaction. It never changes dimensional scores.</p>}{currentStep.items.map(renderItem)}<div className="flex flex-wrap justify-between gap-3 border-t border-white/10 pt-4"><button type="button" onClick={() => setStepIndex((index) => Math.max(0, index - 1))} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs text-slate-300 focus-visible:ring-2 focus-visible:ring-cyan-300/70"><ArrowLeft size={15} />Back</button>{currentStep.id === 'recent-interaction' ? <button type="button" onClick={showResults} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 text-xs font-bold text-white focus-visible:ring-2 focus-visible:ring-cyan-300/70"><BarChart3 size={15} />Review results</button> : !lastAssessmentStep ? <button type="button" onClick={() => { if (currentStep.id === 'context-state-check' && !(responses['ctx-current-factors']?.selectedOptions?.length && responses['ctx-state-description']?.choice)) { setStatusMessage('Complete both context checks, or choose a prefer-not-to-answer response.'); return; } setStatusMessage(null); setStepIndex((index) => index + 1); }} disabled={currentStep.items.some((item) => responses[item.id] === undefined)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-700 px-4 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-cyan-300/70">Continue<ArrowRight size={15} /></button> : hasRecentInteraction ? <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setStepIndex(assessmentSteps.length + 1)} className="min-h-11 rounded-xl border border-white/10 px-3 text-xs text-slate-300">Add optional event reflection</button><button type="button" onClick={showResults} disabled={!requiredStepsComplete || !stateReady} className="min-h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 text-xs font-bold text-white disabled:opacity-40">Skip and review</button></div> : <button type="button" onClick={showResults} disabled={!requiredStepsComplete || !stateReady} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 text-xs font-bold text-white disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-cyan-300/70"><BarChart3 size={15} />Review results</button>}</div>{statusMessage && <p role="status" className="text-xs text-amber-200">{statusMessage}</p>}</div>}

    {mode === 'deep' && currentStep?.id === 'recent-interaction' && !result && <div className="space-y-5 rounded-[2rem] border border-white/10 bg-black/40 p-5 sm:p-7"><h3 className="text-sm font-semibold text-slate-100">Optional · One recent interaction</h3><p className="text-xs leading-relaxed text-slate-400">Each prompt is unscored and can be skipped. These details never enter anxiety or avoidance scoring.</p>{currentStep.items.map(renderItem)}<div className="flex flex-wrap justify-between gap-3 border-t border-white/10 pt-4"><button type="button" onClick={() => setStepIndex((index) => Math.max(0, index - 1))} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs text-slate-300 focus-visible:ring-2 focus-visible:ring-cyan-300/70"><ArrowLeft size={15} />Back</button><button type="button" onClick={showResults} disabled={!requiredStepsComplete || !stateReady} className="min-h-11 rounded-xl bg-cyan-700 px-4 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Review results</button></div>{statusMessage && <p role="status" className="text-xs text-amber-200">{statusMessage}</p>}</div>}      {result && <div aria-live="polite" className="space-y-5">
      <section className="space-y-4 rounded-[2rem] border border-cyan-300/20 bg-black/40 p-5 sm:p-7"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-mono uppercase tracking-wider text-cyan-200">1 · Your dimensions</p><h3 className="mt-1 text-lg font-bold text-slate-100">Patterns, not a permanent identity</h3></div><span className="text-[10px] text-slate-500">{new Date(result.createdAt).toLocaleDateString()}</span></div><p className="text-xs leading-relaxed text-slate-400">Scores describe how strongly these BodySignal-authored prompts appeared in your answers. They are not diagnoses, fixed traits, or explanations of why a pattern developed.</p><div className="grid gap-3 md:grid-cols-2">{result.scores.filter((score) => score.dimension === 'anxiety' || score.dimension === 'avoidance').map((score) => <ScoreCard key={score.key} score={score} />)}</div></section>

      <section className="space-y-3 rounded-2xl border border-white/10 bg-black/35 p-5"><h3 className="text-sm font-semibold text-slate-100">2 · General and current-relationship comparison</h3>{(['anxiety', 'avoidance'] as const).map((dimension) => { const general = getScore(result.scores, 'general', dimension); const current = getScore(result.scores, 'current-relationship', dimension); if (!general || !current) return null; const delta = general.normalized !== null && current.normalized !== null && !general.hasInsufficientData && !current.hasInsufficientData ? Math.round((current.normalized - general.normalized) * 100) : null; return <p key={dimension} className="text-xs leading-relaxed text-slate-300">{DIMENSION_LABELS[dimension]}: general {general.normalized === null ? 'not enough data' : `${Math.round(general.normalized * 100)} / 100`} · {result.relationshipTarget.label || 'current relationship'} {current.normalized === null ? 'not enough data' : `${Math.round(current.normalized * 100)} / 100`}. {delta === null ? 'This scope difference is not comparable with the available answers.' : delta === 0 ? 'The recorded scores are similar.' : `The current-relationship score is ${delta > 0 ? 'higher' : 'lower'} by ${Math.abs(delta)} points.`} This describes a difference in this relationship context; the score alone cannot explain it or show that a partner caused it.</p>; })}{!result.scores.some((score) => score.scope === 'current-relationship') && <p className="text-xs text-slate-400">No current-relationship band was selected. Your general pattern stands on its own; you can include a specific relationship in a Deep reflection later.</p>}</section>

      <section className="space-y-4 rounded-2xl border border-white/10 bg-black/35 p-5"><h3 className="text-sm font-semibold text-slate-100">3 · Security capacities</h3><p className="text-xs leading-relaxed text-slate-400">These capacities are considered separately from anxiety and avoidance. “Support,” “Autonomy,” and “Repair” are BodySignal-created summary groupings of related capacities, not validated clinical subscales.</p><div className="grid gap-3 sm:grid-cols-2">{result.securityCapacity.map((capacity) => <div key={capacity.capacityId} className="flex min-h-16 items-center justify-between gap-3 rounded-xl border border-white/10 px-3 py-2"><div><p className="text-xs font-medium capitalize text-slate-200">{capacity.label}</p><p className="text-[10px] text-slate-500">{capacity.hasInsufficientData ? 'Not enough answers' : 'More available · context may matter'}</p></div><span className="text-xs text-slate-300">{capacity.hasInsufficientData || capacity.normalized === null ? '—' : `${Math.round(capacity.normalized * 100)} / 100`}</span></div>)}</div><div className="grid gap-2 sm:grid-cols-3">{result.securityComposites.map((composite) => <p key={composite.compositeId} className="rounded-xl border border-cyan-300/15 bg-cyan-300/[0.04] p-3 text-xs text-slate-200"><strong>{composite.label}</strong><span className="block text-[10px] text-slate-400">BodySignal-created summary · {composite.hasInsufficientData || composite.normalized === null ? 'not enough answers to summarize' : `${Math.round(composite.normalized * 100)} / 100`}</span></p>)}</div></section>

      <section className="rounded-2xl border border-white/10 bg-black/35 p-5"><h3 className="text-sm font-semibold text-slate-100">4 · Interpretation readiness</h3><p className="mt-2 text-xs leading-relaxed text-slate-300">{ATTACHMENT_READINESS_NOTICE} This result has <strong>{ATTACHMENT_READINESS_LABELS[result.interpretationReadiness.level]}</strong>. This is separate from the scores and is not psychometric confidence.</p>{result.interpretationReadiness.reasons.length > 0 && <p className="mt-2 text-[10px] capitalize text-slate-500">Context notes: {result.interpretationReadiness.reasons.map(nice).join(' · ')}</p>}</section>

      {result.overlay && <section className="rounded-2xl border border-indigo-300/15 bg-indigo-300/[0.035] p-5"><p className="text-[10px] font-mono uppercase tracking-wider text-indigo-200">5 · Optional familiar shorthand · secondary</p><h3 className="mt-1 text-base font-semibold text-slate-100">{({ 'lower-anxiety-lower-avoidance': 'Relatively secure region', 'higher-anxiety-lower-avoidance': 'Anxious / preoccupied region', 'lower-anxiety-higher-avoidance': 'Avoidant / dismissive region', 'higher-anxiety-higher-avoidance': 'Fearful-avoidant shorthand · higher anxiety + higher avoidance' } as const)[result.overlay.position]}</h3><p className="mt-2 text-xs leading-relaxed text-slate-400">{result.overlay.label}. This is a rough descriptive overlay of continuous dimensions, not a type or diagnosis, and may differ across relationships and time. Higher anxiety with higher avoidance does not by itself mean adult disorganized attachment.</p></section>}

      <section className="space-y-3 rounded-2xl border border-white/10 bg-black/35 p-5"><h3 className="text-sm font-semibold text-slate-100">6 · What these patterns may look like</h3>{result.scores.filter((score) => (score.dimension === 'anxiety' || score.dimension === 'avoidance') && !score.hasInsufficientData && score.normalized !== null).map((score) => <p key={score.key} className="text-xs leading-relaxed text-slate-300">{score.dimension === 'anxiety' ? score.normalized! > 0.5 ? 'Higher anxiety responses may sometimes involve noticing relational distance quickly, having difficulty settling uncertainty, or wanting reassurance.' : 'Lower anxiety responses may sometimes involve more flexibility around reassurance, closeness, and ordinary separateness.' : score.normalized! > 0.5 ? 'Higher avoidance responses may sometimes involve preferring self-reliance, feeling discomfort receiving support, or wanting distance when closeness feels demanding.' : 'Lower avoidance responses may sometimes involve greater flexibility between closeness, support, and autonomy.'} These are possibilities, not certainties; circumstances and relationship behavior matter.</p>)}</section>

      <section className="space-y-2 rounded-2xl border border-amber-300/15 bg-amber-300/[0.035] p-5"><h3 className="text-sm font-semibold text-slate-100">7 · What this does not mean</h3><ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-slate-300"><li>A higher anxiety score does not mean your concerns are imaginary, that a relationship is safe, or that you are needy.</li><li>A higher avoidance score does not mean you do not care; wanting space or leaving hostile conflict is not automatically unhealthy avoidance.</li><li>No score identifies a childhood cause or determines why a pattern developed.</li><li>Higher anxiety and avoidance together do not establish adult disorganized attachment.</li><li>Lower scores do not promise perfect relationships or mean you will never need reassurance or feel overwhelmed.</li></ul></section>

      <section className="rounded-2xl border border-white/10 bg-black/35 p-5"><h3 className="text-sm font-semibold text-slate-100">8 · Relationship-specific differences</h3><p className="mt-2 text-xs leading-relaxed text-slate-300">A difference between general and current-relationship responses can be meaningful, but the score alone cannot distinguish relationship-specific expectations, current instability, older concerns activated in this situation, or a combination. One scope is not more “real” than the other.</p><h3 className="mt-4 text-sm font-semibold text-slate-100">9 · Next reflection</h3><p className="mt-2 text-xs leading-relaxed text-slate-300">What part feels familiar? What surprises you? Which result would you rather understand in context than simply label?</p></section>

      <section className="space-y-3 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.035] p-5"><h3 className="text-sm font-semibold text-slate-100">10 · Save to Journey</h3><p className="text-xs leading-relaxed text-slate-400">Save is your choice. It stores this result locally for the current owner and creates a separate snapshot with scope, context, readiness, and assessment/scoring versions. Snapshots are not silently rewritten by later comparisons.</p>{previousSnapshot && <p className="text-xs text-slate-300">A previous matching snapshot is available ({new Date(previousSnapshot.createdAt).toLocaleDateString()}); open Journey to compare recorded values descriptively.</p>}<div className="flex flex-wrap gap-2"><button type="button" onClick={saveToJourney} disabled={!owner || isSaved} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-700 px-4 text-xs font-bold text-white disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-cyan-300/70"><Save size={14} />{isSaved ? 'Saved to Journey' : 'Save result and snapshot'}</button><button type="button" onClick={() => onNavigateSection?.('journey-across-time')} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300/70"><BookOpen size={14} />Journey ({savedCount})</button><button type="button" onClick={() => onNavigateSection?.('pairings')} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300/70">Explore Pairings</button><button type="button" onClick={() => onNavigateSection?.('attachment-event-reflection')} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs text-slate-200 focus-visible:ring-2 focus-visible:ring-cyan-300/70">Add event context ({eventCount})</button></div>{statusMessage && <p role="status" className="text-xs text-cyan-100">{statusMessage}</p>}</section>
      <button type="button" onClick={() => { clearCurrentResult(); setRecentSkipped(false); }} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-xs text-slate-400 focus-visible:ring-2 focus-visible:ring-cyan-300/70"><RotateCcw size={14} />Start a new reflection</button>
    </div>}
  </section>;
};
