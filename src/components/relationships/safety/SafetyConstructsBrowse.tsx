// Safety Constructs — Browse (Genre 11, brief §31–§35).
//
// Cards carry a hard content-class badge: "Safety Construct — recognition,
// not a diagnosis or a label for a person". Published records come from the
// published registry (empty today). Draft records are listed ONLY in
// development, with honest editorial badges — production browse never sees
// them. There is deliberately no "Pattern" or "Relationship Dynamic" label
// anywhere on these cards (§38: one clear structural distinction is enough).

import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { SEED_PATTERN_ANIMALS } from '../../../lib/patterns/seed/catalog';
import { deriveSafetyConstructEditorialStage, SAFETY_EDITORIAL_STAGE_LABELS } from '../../../lib/safetyConstructs/editorial';
import { SAFETY_CONSTRUCT_BADGE, SAFETY_CONSTRUCT_CONTENT_CLASS_LABELS, type SafetyConstructDefinition } from '../../../lib/safetyConstructs/types';

export { SAFETY_CONSTRUCT_BADGE };

export function getSafetyCharacter(constructId: string): { displayName: string; description?: string } | null {
  const animal = SEED_PATTERN_ANIMALS.find((entry) => entry.id === constructId);
  if (!animal) return null;
  return { displayName: animal.displayName, ...(animal.description ? { description: animal.description } : {}) };
}

export function SafetyConstructBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
      <ShieldAlert size={12} /> {SAFETY_CONSTRUCT_CONTENT_CLASS_LABELS['safety-construct']}
    </span>
  );
}

function DraftBadge({ record }: { record: SafetyConstructDefinition }) {
  const stage = deriveSafetyConstructEditorialStage(record);
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
      {SAFETY_EDITORIAL_STAGE_LABELS[stage]} · not published
    </span>
  );
}

export interface SafetyConstructsBrowseProps {
  published: readonly SafetyConstructDefinition[];
  /** DEV only: draft records to list with honest draft badges. */
  drafts?: readonly SafetyConstructDefinition[];
  loading?: boolean;
  error?: string | null;
  onOpenConstruct: (slug: string) => void;
}

export function SafetyConstructsBrowse({ published, drafts = [], loading = false, error = null, onOpenConstruct }: SafetyConstructsBrowseProps) {
  const publishedList = published.filter((record) => record.published);
  const publishedIds = new Set(publishedList.map((record) => record.id));
  // Drafts never duplicate a published record, and are only ever passed by
  // development surfaces (the loader returns [] in production builds).
  const listed = [...publishedList, ...drafts.filter((record) => !publishedIds.has(record.id))];
  return (
    <section aria-label="Safety Constructs library" className="space-y-4">
      <p className="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] p-3 text-xs leading-relaxed text-amber-100">
        {SAFETY_CONSTRUCT_BADGE}. A Safety Construct is education about harmful, coercive, or exploitative conduct in an
        asymmetric situation — not a personality test, not a diagnosis, and never a verdict about who someone is.
        Responsibility for abusive conduct stays with the person choosing it.
      </p>

      {error && <p role="alert" className="rounded-xl border border-red-300/30 p-3 text-xs text-red-200">Draft safety constructs failed to load: {error}</p>}
      {loading && <p className="rounded-xl border border-dashed border-white/15 p-3 text-xs text-slate-400">Loading safety constructs…</p>}

      {listed.length === 0 && !loading ? (
        <p className="rounded-2xl border border-dashed border-white/15 p-5 text-sm text-slate-400">
          No published Safety Constructs yet. The companion packages are imported and awaiting review; publication is a
          separate, human-gated step that includes safety review.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {listed.map((record) => {
            const isDraft = !record.published;
            const character = getSafetyCharacter(record.characterId);
            return (
              <li key={record.id}>
                <button
                  type="button"
                  onClick={() => onOpenConstruct(record.slug)}
                  className="flex min-h-52 w-full flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.025] p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <span className="space-y-2">
                    <ShieldAlert size={20} className="text-amber-300" />
                    <strong className="block text-lg text-white">{record.displayTitle}</strong>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-200">{SAFETY_CONSTRUCT_BADGE}</span>
                    <span className="mt-1 block text-sm font-semibold leading-relaxed text-slate-200">{record.precisionSubtitle}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-slate-400">{record.summary}</span>
                  </span>
                  <span className="mt-4 flex flex-wrap items-center gap-2">
                    <SafetyConstructBadge />
                    {character && (
                      <span className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        Narrator: {character.displayName}
                      </span>
                    )}
                    {isDraft ? <DraftBadge record={record} /> : <span className="rounded-full border border-emerald-300/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">Published</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
