// Assessment Hub — "Find what fits" (Part VI §33–§34, §51–§53; Part VIII §60–§63).
//
// Three assessment families, two tiers each, one honest framing: assessments
// are a discovery mechanism for a large catalog — never a diagnosis, never a
// personality verdict, and never a marketing funnel.
//
//   ATTACHMENT DYNAMICS      live — routes into the existing Attachment
//                            assessment (scoring, snapshots, Journey intact)
//   PATTERN PROFILE          development — infrastructure + DEV fixtures
//   RELATIONSHIP & CONFLICT  development — infrastructure + DEV fixtures
//
// Production cards for development families read "Coming soon · in
// development"; the fixture runner exists only under `import.meta.env.DEV`.

import React, { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Compass, Lock, Sparkles, Target } from 'lucide-react';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import {
  getAssessmentDefinition,
  listAssessmentDefinitions,
  ASSESSMENT_FAMILY_IDS,
} from '../../lib/assessments/registry';
import { ASSESSMENT_ACCESS_COPY } from '../../lib/assessments/entitlement';
import { useAssessmentEntitlement } from '../../hooks/useAssessmentEntitlement';
import { listGenericAssessmentSnapshots } from '../../lib/assessments/snapshotStorage';
import { listAssessmentSnapshots } from '../../lib/profile/assessmentSnapshots';
import { RESULT_FRAMING } from '../../lib/assessments/engine';
import { setGuideMode } from '../../lib/guideMode/guideMode';
import type { AssessmentFamilyId, AssessmentTierId } from '../../lib/assessments/types';
import { AssessmentRunner } from './AssessmentRunner';

const FAMILY_ICONS: Record<AssessmentFamilyId, React.ReactNode> = {
  'attachment-dynamics': <Compass size={18} aria-hidden="true" />,
  'pattern-profile': <Target size={18} aria-hidden="true" />,
  'relationship-conflict-profile': <Sparkles size={18} aria-hidden="true" />,
};

export interface AssessmentHubProps {
  onNavigate: (tab: TabType) => void;
}

export function AssessmentHub({ onNavigate }: AssessmentHubProps) {
  const auth = useAuth();
  const owner = useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);
  const entitlement = useAssessmentEntitlement();
  const [running, setRunning] = useState<{ id: AssessmentFamilyId; tier: AssessmentTierId } | null>(null);
  const [historyVersion, setHistoryVersion] = useState(0);

  const definitions = listAssessmentDefinitions();
  const attachmentHistory = useMemo(
    () => (owner ? listAssessmentSnapshots(owner, { assessmentType: 'attachment' }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [owner, historyVersion],
  );
  const genericHistory = useMemo(
    () => (owner ? listGenericAssessmentSnapshots(owner) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [owner, historyVersion],
  );

  if (running) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
        <AssessmentRunner
          definition={getAssessmentDefinition(running.id)}
          tier={running.tier}
          onExit={() => {
            setRunning(null);
            setHistoryVersion((version) => version + 1);
          }}
        />
      </main>
    );
  }

  const openAttachmentAssessment = () => {
    // The existing Attachment assessment owns its own scoring/session/history;
    // the hub only routes into it (§35 — nothing about scoring changes here).
    window.dispatchEvent(new CustomEvent('bodysignal:attachment-section', { detail: 'assessment' }));
  };

  const startFamily = (id: AssessmentFamilyId, tier: AssessmentTierId) => {
    const definition = getAssessmentDefinition(id);
    if (definition.implementation === 'attachment') {
      const decision = entitlement.decideTier(definition, tier);
      if (!decision.allowed) {
        entitlement.requestDeepAccess();
        return;
      }
      openAttachmentAssessment();
      return;
    }
    // Development families: only reachable under the Vite dev runtime, where
    // the DEV fixture bank loads. Production cards never call this.
    if (!import.meta.env.DEV) return;
    setRunning({ id, tier });
  };

  const retake = (id: AssessmentFamilyId, tier: AssessmentTierId) => {
    const definition = getAssessmentDefinition(id);
    if (definition.implementation === 'attachment') {
      openAttachmentAssessment();
      return;
    }
    startFamily(id, tier);
  };

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 overflow-y-auto p-4 pb-10 sm:p-6 md:p-10">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-violet-300"><Target size={16} aria-hidden="true" /> Assessments</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">Find what fits</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
          The catalog is large; these help you decide where to start. {ASSESSMENT_ACCESS_COPY.notDiagnosis}
        </p>
      </header>

      <section aria-label="Assessment families" className="grid gap-4 lg:grid-cols-3">
        {definitions.map((definition) => {
          const isLive = definition.status === 'live';
          const devAvailable = isLive || import.meta.env.DEV;
          return (
            <article key={definition.id} className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-cyan-200">{FAMILY_ICONS[definition.id]}</p>
                <h2 className="text-lg font-black uppercase text-white">{definition.title}</h2>
                <p className="text-xs leading-relaxed text-slate-400">{definition.description}</p>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">
                  {isLive ? 'Live' : 'In development · coming soon'}
                </p>
              </div>

              <ul className="space-y-2">
                {definition.tiers.map((tier) => {
                  const decision = entitlement.decideTier(definition, tier.id);
                  const locked = !decision.allowed;
                  const startable = devAvailable;
                  return (
                    <li key={tier.id} className="rounded-xl border border-white/10 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white">
                          {tier.label}
                          <span className={`ml-2 rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider ${tier.access === 'free' ? 'border-emerald-300/40 text-emerald-200' : 'border-violet-300/40 text-violet-200'}`}>
                            {tier.access === 'free' ? 'Free' : 'Premium'}
                          </span>
                        </span>
                        <span className="text-[10px] uppercase tracking-wider text-slate-500">
                          {tier.id === 'quick' ? 'Starting point' : 'More depth'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">{tier.id === 'quick' ? ASSESSMENT_ACCESS_COPY.quickSummary : tier.summary}</p>
                      <div className="mt-3">
                        {!isLive ? (
                          <p className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[11px] text-slate-500">
                            Coming soon · in development
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startFamily(definition.id, tier.id)}
                            disabled={!startable}
                            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-40 ${
                              locked ? 'border border-white/15 text-slate-300' : 'bg-cyan-700 text-white'
                            }`}
                          >
                            {locked && <Lock size={13} aria-hidden="true" />}
                            {locked ? ASSESSMENT_ACCESS_COPY.lockedDeepAction : `Start ${tier.label}`}
                            {!locked && <ArrowRight size={13} aria-hidden="true" />}
                          </button>
                        )}
                      </div>
                      {isLive && locked && (
                        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{ASSESSMENT_ACCESS_COPY.lockedDeepBody}</p>
                      )}
                    </li>
                  );
                })}
              </ul>

              {isLive && definition.id !== 'attachment-dynamics' && (
                <button type="button" onClick={() => onNavigate('attachment')} className="text-left text-[11px] text-cyan-200 underline-offset-2 hover:underline">
                  Open in Attachment Dynamics
                </button>
              )}
            </article>
          );
        })}
      </section>

      {import.meta.env.DEV && (
        <section aria-label="Development entitlement fixture" className="space-y-2 rounded-2xl border border-dashed border-white/15 p-4">
          <p className="text-[11px] uppercase tracking-wider text-slate-500">Development only · entitlement fixture</p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400">Simulated entitlement:</span>
            {([null, 'free', 'premium'] as const).map((value) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={entitlement.fixture === value}
                onClick={() => entitlement.setFixture(value)}
                className={`min-h-9 rounded-lg border px-3 text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  entitlement.fixture === value ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-100' : 'border-white/15 text-slate-400'
                }`}
              >
                {value ?? 'none (real state)'}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">Playwright can also set this with <code>?entitlement=free|premium</code>.</p>
        </section>
      )}

      <section aria-label="Assessment history" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white"><Bookmark size={16} aria-hidden="true" /> Assessment history</h2>
        {!owner && <p className="text-sm text-slate-400">Saved results appear here once this device has an owner to scope them to.</p>}
        {owner && (
          <>
            {(attachmentHistory?.snapshots.length ?? 0) === 0 && (genericHistory?.snapshots.length ?? 0) === 0 && (
              <p className="text-sm text-slate-400">No saved assessment snapshots yet. Saving is always a separate, explicit step.</p>
            )}
            <ul className="space-y-2">
              {attachmentHistory?.snapshots.map((snapshot) => (
                <li key={snapshot.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3">
                  <span className="text-xs text-slate-300">
                    <strong className="text-white">Attachment Dynamics</strong> · {snapshot.assessmentVersion} · {new Date(snapshot.completedAt).toLocaleDateString()}
                    <span className="block text-[11px] text-slate-500">{snapshot.summary}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => retake('attachment-dynamics', 'quick')}
                    className="min-h-9 rounded-lg border border-white/15 px-3 text-[11px] font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    Retake
                  </button>
                </li>
              ))}
              {genericHistory?.snapshots.map((snapshot) => (
                <li key={snapshot.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3">
                  <span className="text-xs text-slate-300">
                    <strong className="text-white">{getAssessmentDefinition(snapshot.assessmentId as AssessmentFamilyId)?.title ?? snapshot.assessmentId}</strong>
                    {' · '}{snapshot.version} · {new Date(snapshot.completedAt).toLocaleDateString()} · {snapshot.tier === 'quick' ? 'Quick' : 'Deep'}
                    <span className="block text-[11px] text-slate-500">{snapshot.summary}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => retake(snapshot.assessmentId as AssessmentFamilyId, snapshot.tier)}
                    className="min-h-9 rounded-lg border border-white/15 px-3 text-[11px] font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    Retake
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section aria-label="How to read results" className="space-y-2 rounded-2xl border border-white/10 p-5">
        <h2 className="text-base font-bold text-white">How results are meant to be read</h2>
        <p className="text-xs leading-relaxed text-slate-400">{RESULT_FRAMING.responses}</p>
        <p className="text-xs leading-relaxed text-slate-400">{ASSESSMENT_ACCESS_COPY.deepSummary} A Quick result is not a broken version of a Deep one.</p>
        <p className="text-xs leading-relaxed text-slate-400">{RESULT_FRAMING.notDiagnosis}</p>
        <p className="text-xs leading-relaxed text-slate-500">
          Results open patterns in your current guide mode, so “show me what I’m doing” and “show me what to do instead” stay the same reading.
        </p>
        <button
          type="button"
          onClick={() => { setGuideMode('recovery', true); onNavigate('patternDynamics'); }}
          className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-300/25 px-4 text-xs font-bold text-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
        >
          Browse patterns in Recovery mode <ArrowRight size={13} aria-hidden="true" />
        </button>
      </section>

      <p className="text-[10px] leading-relaxed text-slate-500">
        Families: {ASSESSMENT_FAMILY_IDS.join(' · ')}. Attachment results, snapshots, and Journey history are unchanged by this hub.
      </p>
    </main>
  );
}
