// Relationship Dynamic detail (Genre 10, model Part VI / brief §31–35).
//
// Tab order follows the ruling: Understand · Loop · Positions · Reality Check
// · Repair · Safety · Related, with optional Satire / Conversation Examples /
// Practice after. Safety-class records open ON safety; loop records carry a
// persistent safety banner at the top so the coercion override is never
// buried (brief §32). Positions render as dual-label function cards with the
// asymmetry statement — never as personality chips, never as "you are…".
//
// Unpublished records are reachable only in development (same devUnlocked
// pattern as PatternDynamicsDetail); production surfaces see published
// records only, and there are none today.

import React, { useMemo, useState } from 'react';
import { Link2, Repeat2, ShieldAlert, Trash2 } from 'lucide-react';
import type { TabType } from '../../../hooks/useDictionaryNavigation';
import { AppBackButton } from '../../common/AppBackButton';
import { useAuth } from '../../../context/AuthContext';
import { resolveListOwner } from '../../../lib/storage/ownerScopedStorage';
import { getPatternById } from '../../../lib/patterns/catalog';
import { listPersonContexts } from '../../../lib/relationships/personContext';
import { DYNAMIC_MODULE_KIND_LABELS, DYNAMIC_MODULE_KINDS, type DynamicModuleKind, type RelationshipDynamicDefinition } from '../../../lib/relationshipDynamics/types';
import { deriveDynamicEditorialStage, DYNAMIC_EDITORIAL_STAGE_LABELS } from '../../../lib/relationshipDynamics/editorial';
import { ASYMMETRY_STATEMENT, COERCION_CHECK_NOTE, SAFETY_BANNER_LABEL } from '../../../lib/relationshipDynamics/safetyRules';
import { getDraftRelationshipDynamicModule } from '../../../lib/relationshipDynamics/draftRegistry';
import {
  deleteDynamicObservation,
  listDynamicObservations,
  saveDynamicObservation,
  DYNAMIC_OBSERVATION_MAX_LENGTH,
  type DynamicObservationRecord,
} from '../../../lib/storage/dynamicObservationStorage';
import { DynamicClassBadge, RELATIONSHIP_DYNAMIC_BADGE } from './RelationshipDynamicsBrowse';
import { ModuleBody } from './ModuleBody';

const TOOL_LABELS: Record<string, { label: string; tab: TabType }> = {
  'guided-practices': { label: 'Guided Practices', tab: 'guidedPractices' },
  'event-reflection': { label: 'Event Reflection', tab: 'eventReflection' },
  'message-lab': { label: 'Message Lab', tab: 'messageLab' },
  'safe-scripts': { label: 'Safe Scripts', tab: 'safeScripts' },
  pause: { label: 'Pause / No Contact', tab: 'pause' },
};

type DetailTab = DynamicModuleKind | 'related';

function tabOrderFor(record: RelationshipDynamicDefinition): DetailTab[] {
  const present = new Set(record.modules.map((module) => module.kind));
  const ordered = DYNAMIC_MODULE_KINDS.filter((kind) => present.has(kind));
  // Safety-class pages open on safety (the safety module is first by record
  // construction; loop pages open on Understand).
  return [...ordered, 'related'];
}

function BulletList({ items }: { items?: readonly string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
      {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );
}

function DraftModuleBody({ dynamicId, kind }: { dynamicId: string; kind: DynamicModuleKind }) {
  const body = getDraftRelationshipDynamicModule(dynamicId, kind)?.body ?? null;
  if (!body) return null;
  return <ModuleBody body={body} label={`${DYNAMIC_MODULE_KIND_LABELS[kind]} module body`} />;
}

export interface DynamicDetailProps {
  record: RelationshipDynamicDefinition;
  /** True when reached through the editorial/draft path (DEV only). */
  draft?: boolean;
  onBack: () => void;
  onNavigate: (tab: TabType) => void;
  onOpenPersonPattern?: (patternId: string) => void;
  onOpenDynamic?: (slug: string) => void;
}

export function DynamicDetail({ record, draft = false, onBack, onNavigate, onOpenPersonPattern, onOpenDynamic }: DynamicDetailProps) {
  const auth = useAuth();
  const owner = resolveListOwner(auth.authResolved, auth.authUser);
  const tabs = tabOrderFor(record);
  const [tab, setTab] = useState<DetailTab>(record.contentClass === 'safety-construct' ? 'safety' : (tabs[0] ?? 'understand'));
  const [observations, setObservations] = useState<DynamicObservationRecord[] | null>(null);
  const [note, setNote] = useState('');
  const [positionsNoticed, setPositionsNoticed] = useState<string[]>([]);
  const [personContextId, setPersonContextId] = useState('');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const people = useMemo(() => (owner ? listPersonContexts(owner).value ?? [] : []), [owner]);
  const knownDynamicIds = useMemo(() => new Set([record.id]), [record.id]);

  const reloadObservations = () => {
    if (!owner) return;
    const loaded = listDynamicObservations(owner, { dynamicId: record.id });
    setObservations(loaded.status === 'ok' ? loaded.value : []);
  };
  React.useEffect(() => {
    reloadObservations();
  }, [owner, record.id]);

  const toggleSaveArea = () => reloadObservations();

  const handleSave = () => {
    if (!owner) {
      setSaveStatus('Saving is unavailable until your session is ready.');
      return;
    }
    const result = saveDynamicObservation(
      owner,
      {
        dynamicId: record.id,
        observation: note,
        ...(personContextId ? { personContextId } : {}),
        ...(positionsNoticed.length > 0 ? { positionsNoticed } : {}),
      },
      { knownDynamicIds, ...(record.positions.length > 0 ? { knownPositionIds: new Set(record.positions.map((position) => position.id)) } : {}) },
    );
    if (result.status === 'ok') {
      setNote('');
      setPositionsNoticed([]);
      setSaveStatus('Observation saved. Only you can see it, on this device. Reading never saves anything — only this button does.');
      reloadObservations();
      return;
    }
    setSaveStatus(result.status === 'invalid-data' ? 'That observation could not be saved — keep it under 1000 characters and phrase it as what you notice.' : 'Saving failed right now; nothing was written.');
  };

  const handleDelete = (id: string) => {
    if (!owner) return;
    deleteDynamicObservation(owner, id);
    reloadObservations();
  };

  const moduleContentStatus = (kind: DynamicModuleKind) => record.modules.find((module) => module.kind === kind)?.contentStatus;

  return (
    <div className="space-y-6">
      <AppBackButton onBack={onBack} label="All Relationship Dynamics" ariaLabel="Back to Relationship Dynamics" />

      <header className="space-y-3">
        <DynamicClassBadge contentClass={record.contentClass} />
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">{record.title}</h1>
        <p className="text-[10px] font-bold uppercase tracking-wider text-violet-200">{RELATIONSHIP_DYNAMIC_BADGE}</p>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-300">{record.summary}</p>
        <p className="text-xs text-slate-500">Provenance: {record.provenance.replace(/-/g, ' ')} · {record.aliases.length > 0 ? `also called ${record.aliases.join(', ')}` : 'no aliases'}</p>
        {draft && (
          <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-200">
            <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1">{DYNAMIC_EDITORIAL_STAGE_LABELS[deriveDynamicEditorialStage(record)]}</span>
            {record.editorialReviewRequired && <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1">Editorial review required</span>}
            <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1">Not published — editorial preview only</span>
          </p>
        )}
      </header>

      {/* Persistent safety affordance — never buried (brief §32, Part VII). */}
      <section aria-label={`${SAFETY_BANNER_LABEL} summary`} className="space-y-2 rounded-2xl border border-red-300/25 bg-red-300/[0.05] p-4">
        <h2 className="flex items-center gap-2 text-sm font-bold text-red-100"><ShieldAlert size={16} /> {SAFETY_BANNER_LABEL}</h2>
        <p className="text-xs leading-relaxed text-red-100/90">{COERCION_CHECK_NOTE}</p>
        <button type="button" onClick={() => setTab('safety')} className="min-h-9 rounded-lg border border-red-300/30 px-3 text-[11px] font-bold text-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          Read the full Safety module →
        </button>
      </section>

      <nav aria-label="Dynamic sections" className="flex flex-wrap gap-1.5">
        {tabs.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            aria-pressed={tab === value}
            className={`min-h-9 rounded-lg border px-3 text-[11px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${tab === value ? 'border-violet-300/40 bg-violet-300/10 text-violet-100' : 'border-white/10 text-slate-300 hover:bg-white/5'}`}
          >
            {value === 'related' ? 'Related' : DYNAMIC_MODULE_KIND_LABELS[value as DynamicModuleKind]}
            {value !== 'related' && moduleContentStatus(value as DynamicModuleKind) && (
              <span className="ml-1.5 text-[9px] font-normal uppercase text-slate-500">{moduleContentStatus(value as DynamicModuleKind)}</span>
            )}
          </button>
        ))}
      </nav>

      <section role="tabpanel" aria-label={`${tab} section`} className="space-y-4">
        {tab === 'understand' && (
          <div className="space-y-4">
            <p className="rounded-xl border border-white/10 bg-black/25 p-4 text-sm font-semibold leading-relaxed text-white">{record.teachingCenter}</p>
            <DraftModuleBody dynamicId={record.id} kind="understand" />
          </div>
        )}

        {tab === 'loop-map' && (
          <div className="space-y-4">
            {record.loopSteps && record.loopSteps.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
                <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-white"><Repeat2 size={16} /> The loop, step by step</h2>
                <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">{record.loopSteps.map((step, index) => <li key={index}>{step}</li>)}</ol>
                <p className="mt-3 text-xs text-slate-500">Each step is a possibility, not a deterministic reflex — and the loop, not any person, is what this map describes.</p>
              </div>
            )}
            {record.entryPoints && record.entryPoints.length > 0 && (
              <div className="rounded-2xl border border-white/10 p-4"><h2 className="mb-2 text-sm font-bold text-white">Entry points</h2><BulletList items={record.entryPoints} /></div>
            )}
            <DraftModuleBody dynamicId={record.id} kind="loop-map" />
          </div>
        )}

        {tab === 'positions' && (
          <div className="space-y-4">
            {record.positions.length > 0 && (
              <div className="rounded-2xl border border-violet-300/20 bg-violet-300/[0.04] p-4 text-xs leading-relaxed text-violet-100">
                Positions are temporary spots inside the loop — not kinds of person. Either person can hold or switch any position. {ASYMMETRY_STATEMENT}
              </div>
            )}
            <ul className="grid gap-3 sm:grid-cols-2">
              {record.positions.map((position) => (
                <li key={position.id} className="rounded-2xl border border-white/10 bg-black/25 p-4">
                  <p className="text-sm font-bold text-white">
                    {position.label}
                    {position.sourceName && <span className="ml-2 text-[10px] font-bold uppercase tracking-wider text-violet-300">Karpman: “{position.sourceName}”</span>}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{position.description}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">Switching: {position.switchingNote}</p>
                </li>
              ))}
            </ul>
            {record.asymmetryNote && (
              <div className="rounded-2xl border border-white/10 p-4">
                <h2 className="mb-1 text-sm font-bold text-white">Asymmetry and responsibility</h2>
                <p className="text-sm leading-relaxed text-slate-300">{record.asymmetryNote}</p>
              </div>
            )}
            <DraftModuleBody dynamicId={record.id} kind="positions" />
          </div>
        )}

        {tab === 'reality-check' && (
          <div className="space-y-4">
            {record.notAutomatically && record.notAutomatically.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
                <h2 className="mb-2 text-sm font-bold text-white">What this is not</h2>
                <BulletList items={record.notAutomatically} />
              </div>
            )}
            {record.contextNotes.length > 0 && (
              <div className="rounded-2xl border border-white/10 p-4">
                <h2 className="mb-2 text-sm font-bold text-white">Context and limits</h2>
                <BulletList items={record.contextNotes} />
              </div>
            )}
            <DraftModuleBody dynamicId={record.id} kind="reality-check" />
          </div>
        )}

        {tab === 'repair' && (
          <div className="space-y-4">
            {record.deEscalatingMoves && record.deEscalatingMoves.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
                <h2 className="mb-2 text-sm font-bold text-white">What changes the loop</h2>
                <BulletList items={record.deEscalatingMoves} />
              </div>
            )}
            {record.repairPrinciples && record.repairPrinciples.length > 0 && (
              <div className="rounded-2xl border border-white/10 p-4">
                <h2 className="mb-2 text-sm font-bold text-white">Repair principles</h2>
                <BulletList items={record.repairPrinciples} />
              </div>
            )}
            <p className="text-xs leading-relaxed text-slate-500">One person can change their own move without guaranteeing a cooperative answer. Repair is not endless access or compulsory reconciliation.</p>
            <DraftModuleBody dynamicId={record.id} kind="repair" />
          </div>
        )}

        {tab === 'safety' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-red-300/30 bg-red-300/[0.06] p-4 text-sm leading-relaxed text-red-100">{COERCION_CHECK_NOTE}</div>
            {(record.safetyNotes ?? []).filter((noteText) => noteText !== COERCION_CHECK_NOTE).map((safetyNote, index) => (
              <div key={index} className="rounded-2xl border border-red-300/20 p-4 text-sm leading-relaxed text-slate-200">{safetyNote}</div>
            ))}
            <DraftModuleBody dynamicId={record.id} kind="safety" />
          </div>
        )}

        {tab === 'related' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
              <h2 className="mb-2 text-sm font-bold text-white">Related person patterns</h2>
              <p className="mb-2 text-xs text-slate-500">Education links only — a loop is not a person pattern, and these links never change what any pattern means.</p>
              <ul className="space-y-1">
                {record.relatedPersonPatternIds.map((patternId) => {
                  const pattern = getPatternById(patternId);
                  return (
                    <li key={patternId}>
                      <button
                        type="button"
                        onClick={() => onOpenPersonPattern?.(patternId)}
                        disabled={!pattern || !onOpenPersonPattern}
                        className="text-left text-sm text-cyan-200 underline-offset-2 hover:underline disabled:text-slate-500 disabled:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                      >
                        <Link2 size={13} className="mr-1 inline" />{pattern?.title ?? patternId}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            {record.relatedAttachmentConcepts && record.relatedAttachmentConcepts.length > 0 && (
              <div className="rounded-2xl border border-white/10 p-4">
                <h2 className="mb-2 text-sm font-bold text-white">Related attachment concepts</h2>
                <BulletList items={record.relatedAttachmentConcepts} />
                <p className="mt-2 text-xs text-slate-500">Concepts, never assignments: no attachment style is inferred from a loop, and no loop feeds an attachment score.</p>
              </div>
            )}
            <div className="rounded-2xl border border-white/10 p-4">
              <h2 className="mb-2 text-sm font-bold text-white">Related dynamics</h2>
              <ul className="space-y-1">
                {record.relatedDynamicIds.map((dynamicId) => (
                  <li key={dynamicId}>
                    <button type="button" onClick={() => onOpenDynamic?.(dynamicId)} className="text-left text-sm text-cyan-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{dynamicId}</button>
                  </li>
                ))}
              </ul>
            </div>
            {record.relatedToolIds.length > 0 && (
              <div className="rounded-2xl border border-white/10 p-4">
                <h2 className="mb-2 text-sm font-bold text-white">Related tools</h2>
                <ul className="flex flex-wrap gap-2">
                  {record.relatedToolIds.map((toolId) => {
                    const tool = TOOL_LABELS[toolId];
                    if (!tool) return null;
                    return <li key={toolId}><button type="button" onClick={() => onNavigate(tool.tab)} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{tool.label} →</button></li>;
                  })}
                </ul>
              </div>
            )}
          </div>
        )}

        {(tab === 'satirical-dynamic' || tab === 'conversation-examples' || tab === 'practice') && (
          <div className="space-y-3">
            <DraftModuleBody dynamicId={record.id} kind={tab as DynamicModuleKind} />
            <p className="text-xs text-slate-500">{tab === 'satirical-dynamic'
              ? 'Satire targets the loop and cultural scripts — never a person, never a need, never anyone in danger. Optional module; inclusion is an editorial proposal, not publication approval.'
              : 'Optional module from the approved package; included verbatim and awaiting editorial review.'}</p>
          </div>
        )}
      </section>

      {record.reflectionPrompts && record.reflectionPrompts.length > 0 && (
        <section aria-label="Unscored reflection" className="rounded-2xl border border-white/10 bg-black/25 p-5">
          <h2 className="mb-2 text-lg font-bold text-white">Unscored reflection</h2>
          <BulletList items={record.reflectionPrompts} />
          <p className="mt-2 text-xs text-slate-500">No scores, no percentages, no automatic roles, no partner labels — reflection only.</p>
        </section>
      )}

      <section aria-label="Save an observation" className="space-y-3 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.03] p-5">
        <h2 className="text-lg font-bold text-white">Notice this loop?</h2>
        <p className="text-sm text-slate-300">Saving records your own observation of a loop in one relationship. “I notice…” and “this loop may be happening” are what this saves — not “this person is [a dynamic]”. A person-label is not representable here, on purpose.</p>
        <label className="block space-y-1 text-xs text-slate-300">
          <span>Your observation (up to {DYNAMIC_OBSERVATION_MAX_LENGTH} characters)</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            maxLength={DYNAMIC_OBSERVATION_MAX_LENGTH}
            placeholder="I notice the issue re-enters every time we plan a return conversation…"
            className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          />
        </label>
        {record.positions.length > 0 && (
          <fieldset className="space-y-1">
            <legend className="text-xs text-slate-300">Positions you noticed (optional)</legend>
            <div className="flex flex-wrap gap-2">
              {record.positions.map((position) => (
                <label key={position.id} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={positionsNoticed.includes(position.id)}
                    onChange={(event) => setPositionsNoticed((current) => event.target.checked ? [...current, position.id] : current.filter((entry) => entry !== position.id))}
                    className="accent-cyan-300"
                  />
                  {position.label}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {people.length > 0 && (
          <label className="block space-y-1 text-xs text-slate-300">
            <span>Relationship (optional — a dynamic can be learned about without one)</span>
            <select value={personContextId} onChange={(event) => setPersonContextId(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
              <option value="">No specific relationship</option>
              {people.map((person) => <option key={person.id} value={person.id}>{person.displayName}</option>)}
            </select>
          </label>
        )}
        <div className="flex items-center gap-3">
          <button type="button" onClick={handleSave} className="min-h-11 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Save observation</button>
          <button type="button" onClick={toggleSaveArea} className="text-xs text-cyan-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Refresh saved list</button>
        </div>
        {saveStatus && <p role="status" className="text-xs text-emerald-200">{saveStatus}</p>}
        {observations && observations.length > 0 && (
          <ul className="space-y-2">
            {observations.map((entry) => (
              <li key={entry.id} className="rounded-xl border border-white/10 bg-black/25 p-3">
                <p className="text-sm text-slate-200">{entry.observation}</p>
                <p className="mt-1 text-[10px] text-slate-500">
                  {new Date(entry.updatedAt).toLocaleDateString()}
                  {entry.positionsNoticed && entry.positionsNoticed.length > 0 ? ` · positions: ${entry.positionsNoticed.join(', ')}` : ''}
                </p>
                <button type="button" onClick={() => handleDelete(entry.id)} className="mt-1 flex items-center gap-1 text-[11px] text-red-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><Trash2 size={12} /> Delete</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs leading-relaxed text-slate-500">
        Source: {record.sourceMaterialStatus ?? 'unknown'} editorial material, imported verbatim from the approved package and awaiting human editorial review. This page describes a recurring interaction system — it never diagnoses, never scores, and never concludes a relationship is safe or unsafe.
      </p>
    </div>
  );
}
