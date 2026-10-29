// Safety Construct detail (Genre 11, brief §36–§41).
//
// Information architecture: Overview · Satirical Guide · Recovery ·
// Reflection · Related. Safety/context material sits IN the Overview (never
// buried behind navigation). The Satirical and Recovery books reuse the
// established verbatim body renderer — the content class changes the
// classification, not the reading experience, and it never becomes a legal-
// disclaimer page (brief §40).
//
// Unpublished records are reachable only in development (same devUnlocked
// pattern as DynamicDetail); production surfaces see published records only,
// and there are none today.

import React, { useMemo, useState } from 'react';
import { Link2, Trash2 } from 'lucide-react';
import type { TabType } from '../../../hooks/useDictionaryNavigation';
import { AppBackButton } from '../../common/AppBackButton';
import { useAuth } from '../../../context/AuthContext';
import { resolveListOwner } from '../../../lib/storage/ownerScopedStorage';
import { getPatternById } from '../../../lib/patterns/catalog';
import { listPersonContexts } from '../../../lib/relationships/personContext';
import { getDraftSafetyGuide } from '../../../lib/safetyConstructs/draftRegistry';
import { deriveSafetyConstructEditorialStage, SAFETY_EDITORIAL_STAGE_LABELS } from '../../../lib/safetyConstructs/editorial';
import {
  SAFETY_CONSTRUCT_BADGE,
  SAFETY_GUIDE_KIND_LABELS,
  type SafetyConstructDefinition,
  type SafetyGuideKind,
} from '../../../lib/safetyConstructs/types';
import {
  deleteSafetyObservation,
  listSafetyObservations,
  saveSafetyObservation,
  SAFETY_OBSERVATION_MAX_LENGTH,
  type SafetyObservationRecord,
} from '../../../lib/storage/safetyObservationStorage';
import { ModuleBody } from '../dynamics/ModuleBody';
import { getSafetyCharacter, SafetyConstructBadge } from './SafetyConstructsBrowse';

type DetailTab = 'overview' | 'satirical' | 'recovery' | 'reflection' | 'related';

const TAB_ORDER: DetailTab[] = ['overview', 'satirical', 'recovery', 'reflection', 'related'];

function BulletList({ items }: { items?: readonly string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
      {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );
}

function DraftGuideBody({ constructId, guideType }: { constructId: string; guideType: SafetyGuideKind }) {
  const body = getDraftSafetyGuide(constructId, guideType)?.body ?? null;
  if (!body) return null;
  return <ModuleBody body={body} label={`${SAFETY_GUIDE_KIND_LABELS[guideType]} manuscript body`} />;
}

export interface SafetyConstructDetailProps {
  record: SafetyConstructDefinition;
  /** True when reached through the editorial/draft path (DEV only). */
  draft?: boolean;
  onBack: () => void;
  onNavigate: (tab: TabType) => void;
  onOpenPersonPattern?: (patternId: string) => void;
}

export function SafetyConstructDetail({ record, draft = false, onBack, onNavigate, onOpenPersonPattern }: SafetyConstructDetailProps) {
  const auth = useAuth();
  const owner = resolveListOwner(auth.authResolved, auth.authUser);
  const [tab, setTab] = useState<DetailTab>('overview');
  const [observations, setObservations] = useState<SafetyObservationRecord[] | null>(null);
  const [note, setNote] = useState('');
  const [reflected, setReflected] = useState(false);
  const [personContextId, setPersonContextId] = useState('');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const people = useMemo(() => (owner ? listPersonContexts(owner).value ?? [] : []), [owner]);
  const knownConstructIds = useMemo(() => new Set([record.id]), [record.id]);
  const character = getSafetyCharacter(record.characterId);
  const satirical = record.guides.find((guide) => guide.guideType === 'satirical');
  const recovery = record.guides.find((guide) => guide.guideType === 'recovery');

  const reloadObservations = () => {
    if (!owner) return;
    const loaded = listSafetyObservations(owner, { safetyConstructId: record.id });
    setObservations(loaded.status === 'ok' ? loaded.value : []);
  };
  React.useEffect(() => {
    reloadObservations();
  }, [owner, record.id]);

  const handleSave = () => {
    if (!owner) {
      setSaveStatus('Saving is unavailable until your session is ready.');
      return;
    }
    const result = saveSafetyObservation(
      owner,
      {
        safetyConstructId: record.id,
        observation: note,
        ...(personContextId ? { personContextId } : {}),
        ...(reflected ? { reflected: true } : {}),
      },
      { knownConstructIds },
    );
    if (result.status === 'ok') {
      setNote('');
      setReflected(false);
      setSaveStatus('Observation saved. Only you can see it, on this device. Reading never saves anything — only this button does.');
      reloadObservations();
      return;
    }
    setSaveStatus(result.status === 'invalid-data' ? 'That observation could not be saved — keep it under 1000 characters and phrase it as what you notice, not as a label for a person.' : 'Saving failed right now; nothing was written.');
  };

  const handleDelete = (id: string) => {
    if (!owner) return;
    deleteSafetyObservation(owner, id);
    reloadObservations();
  };

  return (
    <div className="space-y-6">
      <AppBackButton onBack={onBack} label="All Safety Constructs" ariaLabel="Back to Safety Constructs" />

      <header className="space-y-3">
        <SafetyConstructBadge />
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">{record.displayTitle}</h1>
        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-200">{SAFETY_CONSTRUCT_BADGE}</p>
        <p className="max-w-2xl text-base font-semibold leading-relaxed text-slate-200">{record.precisionSubtitle}</p>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-300">{record.summary}</p>
        <p className="text-xs text-slate-500">
          Also called {record.aliases.join(' · ')} · {record.guides.length} books · unscored reflection
        </p>
        {draft && (
          <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-200">
            <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1">{SAFETY_EDITORIAL_STAGE_LABELS[deriveSafetyConstructEditorialStage(record)]}</span>
            {record.humanSafetyReviewRequired && <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1">Human safety review required</span>}
            {record.editorialReviewRequired && <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1">Editorial review required</span>}
            <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1">Not published — editorial preview only</span>
          </p>
        )}
      </header>

      {/* Persistent responsibility framing — never buried (brief §18/§37). */}
      <section aria-label="Responsibility and safety" className="space-y-2 rounded-2xl border border-red-300/25 bg-red-300/[0.05] p-4">
        <h2 className="text-sm font-bold text-red-100">Responsibility and safety</h2>
        <BulletList items={record.responsibilityFrame} />
        <button type="button" onClick={() => setTab('overview')} className="min-h-9 rounded-lg border border-red-300/30 px-3 text-[11px] font-bold text-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          Read the full context and safety notes →
        </button>
      </section>

      <nav aria-label="Safety construct sections" className="flex flex-wrap gap-1.5">
        {TAB_ORDER.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            aria-pressed={tab === value}
            className={`min-h-9 rounded-lg border px-3 text-[11px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${tab === value ? 'border-amber-300/40 bg-amber-300/10 text-amber-100' : 'border-white/10 text-slate-300 hover:bg-white/5'}`}
          >
            {value === 'satirical' ? SAFETY_GUIDE_KIND_LABELS.satirical : value === 'recovery' ? SAFETY_GUIDE_KIND_LABELS.recovery : value === 'overview' ? 'Overview' : value === 'reflection' ? 'Reflection' : 'Related'}
          </button>
        ))}
      </nav>

      <section role="tabpanel" aria-label={`${tab} section`} className="space-y-4">
        {tab === 'overview' && (
          <div className="space-y-4">
            <p className="rounded-xl border border-white/10 bg-black/25 p-4 text-sm font-semibold leading-relaxed text-white">{record.teachingCenter}</p>

            {character && (
              <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
                <h2 className="mb-1 text-sm font-bold text-white">Narrator: {character.displayName}</h2>
                <p className="text-sm leading-relaxed text-slate-300">{character.description}</p>
                <p className="mt-2 text-xs text-slate-500">A fictional character and narrative metaphor — not an animal model, not evidence, and not a personality type.</p>
              </div>
            )}

            <div className="rounded-2xl border border-red-300/25 bg-red-300/[0.05] p-4">
              <h2 className="mb-2 text-sm font-bold text-red-100">Responsibility</h2>
              <BulletList items={record.responsibilityFrame} />
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
              <h2 className="mb-2 text-sm font-bold text-white">Context and safety</h2>
              <BulletList items={record.safetyContext} />
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
              <h2 className="mb-1 text-sm font-bold text-white">Distinctions</h2>
              <p className="mb-2 text-xs text-slate-500">What this is next to — and not automatically. These stay separate; one safety label does not cover them all.</p>
              <ul className="space-y-2.5">
                {record.distinctions.map((row) => (
                  <li key={row.neighbor} className="rounded-xl border border-white/10 bg-black/20 p-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-200">{row.neighbor}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">{row.distinction}</p>
                  </li>
                ))}
              </ul>
            </div>

            {draft && (
              <p className="rounded-xl border border-white/10 p-3 text-xs leading-relaxed text-slate-500">
                Provenance: {record.provenanceNote}
              </p>
            )}
          </div>
        )}

        {(tab === 'satirical' || tab === 'recovery') && (
          <div className="space-y-3">
            <p className="rounded-xl border border-white/10 bg-black/25 p-3 text-xs leading-relaxed text-slate-400">
              {tab === 'satirical'
                ? 'Satire targets the misleading story being told about the situation — never the person harmed, never anyone in danger. Read it as a comedy about bad paperwork, not as a verdict about anyone.'
                : 'The Recovery book keeps the same BodySignal voice: direct, practical, accountable, and asymmetric about who owns the harm.'}
            </p>
            <h2 className="text-lg font-black text-white">{(tab === 'satirical' ? satirical : recovery)?.title}</h2>
            <DraftGuideBody constructId={record.id} guideType={tab} />
            <p className="text-xs text-slate-500">
              Imported verbatim from the approved companion package and awaiting human editorial review.
            </p>
          </div>
        )}

        {tab === 'reflection' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-white/10 bg-black/25 p-5">
              <h2 className="mb-2 text-lg font-bold text-white">Unscored reflection</h2>
              <BulletList items={record.reflectionPrompts} />
              <p className="mt-2 text-xs text-slate-500">No scores, no percentages, no severity, no diagnosis, no “is your partner a…” — your answers stay private and unscored.</p>
            </div>
          </div>
        )}

        {tab === 'related' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
              <h2 className="mb-2 text-sm font-bold text-white">Related person patterns</h2>
              <p className="mb-2 text-xs text-slate-500">Education links only — a Safety Construct is not a person pattern, and these links never turn anyone into a label.</p>
              {record.relatedPersonPatternIds.length === 0 ? (
                <p className="text-sm text-slate-400">No package-supported links yet.</p>
              ) : (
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
              )}
            </div>
            <div className="rounded-2xl border border-white/10 p-4">
              <h2 className="mb-2 text-sm font-bold text-white">Related tools</h2>
              <ul className="flex flex-wrap gap-2">
                <li><button type="button" onClick={() => onNavigate('guidedPractices')} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Guided Practices →</button></li>
                <li><button type="button" onClick={() => onNavigate('eventReflection')} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Event Reflection →</button></li>
              </ul>
              <p className="mt-2 text-xs text-slate-500">No practice id is invented for this construct: the companion packages propose no specific Guided Practice, so none is linked.</p>
            </div>
          </div>
        )}
      </section>

      <section aria-label="Save an observation" className="space-y-3 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.03] p-5">
        <h2 className="text-lg font-bold text-white">Notice something worth keeping?</h2>
        <p className="text-sm text-slate-300">
          Saving records your own observation of conduct or context in one relationship. “I notice…” is what this saves —
          a person-label like “my partner is a Predator” is not representable here, on purpose.
        </p>
        <label className="block space-y-1 text-xs text-slate-300">
          <span>Your observation (up to {SAFETY_OBSERVATION_MAX_LENGTH} characters)</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            maxLength={SAFETY_OBSERVATION_MAX_LENGTH}
            placeholder="I notice the promise arrives before anything actually changes…"
            className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          />
        </label>
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input type="checkbox" checked={reflected} onChange={(event) => setReflected(event.target.checked)} className="accent-cyan-300" />
          I worked through the reflection questions above
        </label>
        {people.length > 0 && (
          <label className="block space-y-1 text-xs text-slate-300">
            <span>Relationship (optional — a construct can be learned about without one)</span>
            <select value={personContextId} onChange={(event) => setPersonContextId(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
              <option value="">No specific relationship</option>
              {people.map((person) => <option key={person.id} value={person.id}>{person.displayName}</option>)}
            </select>
          </label>
        )}
        <div className="flex items-center gap-3">
          <button type="button" onClick={handleSave} className="min-h-11 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Save observation</button>
          <button type="button" onClick={reloadObservations} className="text-xs text-cyan-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Refresh saved list</button>
        </div>
        {saveStatus && <p role="status" className="text-xs text-emerald-200">{saveStatus}</p>}
        {observations && observations.length > 0 && (
          <ul className="space-y-2">
            {observations.map((entry) => (
              <li key={entry.id} className="rounded-xl border border-white/10 bg-black/25 p-3">
                <p className="text-sm text-slate-200">{entry.observation}</p>
                <p className="mt-1 text-[10px] text-slate-500">
                  {new Date(entry.updatedAt).toLocaleDateString()}
                  {entry.reflected ? ' · reflection worked through' : ''}
                </p>
                <button type="button" onClick={() => handleDelete(entry.id)} className="mt-1 flex items-center gap-1 text-[11px] text-red-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><Trash2 size={12} /> Delete</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs leading-relaxed text-slate-500">
        Source: {record.sourceMaterialStatus ?? 'unknown'} companion package, imported verbatim and awaiting human
        editorial review. This page teaches recognition of conduct — it never diagnoses, never scores, and never concludes
        that a person is a type.
      </p>
    </div>
  );
}
