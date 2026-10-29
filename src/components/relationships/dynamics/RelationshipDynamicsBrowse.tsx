// Relationship Dynamics — Browse (Genre 10, model Part VI).
//
// Cards carry a hard content-class badge: "Relationship Dynamic — what
// happens between people, not a label for a person". Published records come
// from the published registry (empty today). Draft records are listed ONLY in
// development, with honest editorial badges — production browse never sees
// them, and there is no route, record, card, or mascot here for Trauma
// Bonder (a Safety Construct with its own tab) or the retired Enabler/Martyr
// Combo (brief §36/§37).

import React from 'react';
import { Repeat2, ShieldCheck, Users } from 'lucide-react';
import { DYNAMIC_CONTENT_CLASS_LABELS } from '../../../lib/relationshipDynamics/types';
import { deriveDynamicEditorialStage, DYNAMIC_EDITORIAL_STAGE_LABELS } from '../../../lib/relationshipDynamics/editorial';
import type { RelationshipDynamicDefinition } from '../../../lib/relationshipDynamics/types';

export const RELATIONSHIP_DYNAMIC_BADGE = 'Relationship Dynamic — what happens between people, not a label for a person';

const CLASS_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  'interaction-loop': Repeat2,
  'role-loop': Users,
  'safety-construct': ShieldCheck,
};

export function DynamicClassBadge({ contentClass }: { contentClass: RelationshipDynamicDefinition['contentClass'] }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-300/30 bg-violet-300/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-200">
      Relationship Dynamic · {DYNAMIC_CONTENT_CLASS_LABELS[contentClass]}
    </span>
  );
}

function DraftBadge({ record }: { record: RelationshipDynamicDefinition }) {
  const stage = deriveDynamicEditorialStage(record);
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-300/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
      {DYNAMIC_EDITORIAL_STAGE_LABELS[stage]} · not published
    </span>
  );
}

export interface RelationshipDynamicsBrowseProps {
  published: readonly RelationshipDynamicDefinition[];
  /** DEV only: draft records to list with honest draft badges. */
  drafts?: readonly RelationshipDynamicDefinition[];
  loading?: boolean;
  error?: string | null;
  onOpenDynamic: (slug: string, options: { draft: boolean }) => void;
}

export function RelationshipDynamicsBrowse({ published, drafts = [], loading = false, error = null, onOpenDynamic }: RelationshipDynamicsBrowseProps) {
  const publishedList = published.filter((record) => record.published);
  const publishedIds = new Set(publishedList.map((record) => record.id));
  // Drafts never duplicate a published record, and are only ever passed by
  // development surfaces (the loader returns [] in production builds).
  const listed = [...publishedList, ...drafts.filter((record) => !publishedIds.has(record.id))];
  return (
    <section aria-label="Relationship Dynamics library" className="space-y-4">
      <p className="rounded-xl border border-violet-300/20 bg-violet-300/[0.04] p-3 text-xs leading-relaxed text-violet-100">
        {RELATIONSHIP_DYNAMIC_BADGE}. A dynamic is a recurring loop between positions — not a person, not a diagnosis, and not a verdict about a relationship. Safety reality always comes before loop analysis.
      </p>

      {error && <p role="alert" className="rounded-xl border border-red-300/30 p-3 text-xs text-red-200">Draft dynamics failed to load: {error}</p>}
      {loading && <p className="rounded-xl border border-dashed border-white/15 p-3 text-xs text-slate-400">Loading draft dynamics…</p>}

      {listed.length === 0 && !loading ? (
        <p className="rounded-2xl border border-dashed border-white/15 p-5 text-sm text-slate-400">
          No published Relationship Dynamics yet. The editorial packages are imported and awaiting review; publication is a separate, human-gated step.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {listed.map((record) => {
            const Icon = CLASS_ICONS[record.contentClass] ?? Repeat2;
            const isDraft = !record.published;
            return (
              <li key={record.id}>
                <button
                  type="button"
                  onClick={() => onOpenDynamic(record.slug, { draft: isDraft })}
                  className="flex min-h-52 w-full flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.025] p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <span className="space-y-2">
                    <Icon size={20} className="text-violet-300" />
                    <strong className="block text-lg text-white">{record.title}</strong>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-violet-200">{RELATIONSHIP_DYNAMIC_BADGE}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-slate-400">{record.summary}</span>
                  </span>
                  <span className="mt-4 flex flex-wrap items-center gap-2">
                    <DynamicClassBadge contentClass={record.contentClass} />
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
