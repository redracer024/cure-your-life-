// Relationship Dynamics — tab container (Genre 10).
//
// Browse ⇄ Detail. Published records resolve from the published registry (the
// only production path; empty today). Draft records resolve only through the
// DEV-guarded draft loader — in production builds the loader returns [] and
// a draft slug simply 404s to the browse view, so unpublished dynamics are
// never reachable from a production surface (brief §53/§54).

import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import type { TabType } from '../../../hooks/useDictionaryNavigation';
import { useRelationshipDynamicsDrafts } from '../../../hooks/useRelationshipDynamicsDrafts';
import { getRelationshipDynamic, getRelationshipDynamics } from '../../../lib/relationshipDynamics/registry';
import type { RelationshipDynamicDefinition } from '../../../lib/relationshipDynamics/types';
import { getDraftRelationshipDynamic } from '../../../lib/relationshipDynamics/draftRegistry';
import { DynamicDetail } from './DynamicDetail';
import { RelationshipDynamicsBrowse } from './RelationshipDynamicsBrowse';

export interface RelationshipDynamicsProps {
  onNavigate: (tab: TabType) => void;
  /** Deep-link slug from unified search / related-dynamic references. */
  initialSlug?: string | null;
  onConsumeInitialSlug?: () => void;
  onOpenPersonPattern?: (patternId: string) => void;
}

export function RelationshipDynamics({ onNavigate, initialSlug, onConsumeInitialSlug, onOpenPersonPattern }: RelationshipDynamicsProps) {
  const { records: drafts, loading, error } = useRelationshipDynamicsDrafts();
  const [selected, setSelected] = useState<string | null>(initialSlug ?? null);

  useEffect(() => {
    if (initialSlug) {
      setSelected(initialSlug);
      onConsumeInitialSlug?.();
    }
  }, [initialSlug, onConsumeInitialSlug]);

  const published = getRelationshipDynamic(selected ?? '') ?? null;
  const draftRecord: RelationshipDynamicDefinition | null = published ? null : (selected ? getDraftRelationshipDynamic(selected) : null);
  const record: RelationshipDynamicDefinition | null = published ?? draftRecord;

  if (selected && loading) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6 md:p-10">
        <p className="rounded-xl border border-dashed border-white/15 p-4 text-sm text-slate-400">Loading Relationship Dynamics…</p>
      </main>
    );
  }

  if (selected && record) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
        <DynamicDetail
          record={record}
          draft={!record.published}
          onBack={() => setSelected(null)}
          onNavigate={onNavigate}
          {...(onOpenPersonPattern ? { onOpenPersonPattern } : {})}
          onOpenDynamic={(slug) => setSelected(slug)}
        />
      </main>
    );
  }

  if (selected && !record) {
    // Includes the honest production outcome for a draft slug: it is not
    // reachable (not found), which is the publication-exclusion rule working.
    return (
      <main className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6 md:p-10">
        <header className="space-y-2">
          <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-violet-300"><Users size={16} /> Relationship Lab</p>
          <h1 className="text-2xl font-black uppercase text-white sm:text-3xl">Relationship Dynamics</h1>
        </header>
        <p className="rounded-xl border border-white/10 bg-black/25 p-4 text-sm text-slate-300">
          This Relationship Dynamic is not available here. Unpublished dynamics are only visible in the development editorial preview; published accessors never serve drafts.
        </p>
        <button type="button" onClick={() => setSelected(null)} className="min-h-11 rounded-xl border border-white/15 px-4 text-sm font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Back to Relationship Dynamics</button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-violet-300"><Users size={16} /> Relationship Lab</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">Relationship Dynamics</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
          Recurring loops between positions — what happens between people, not a label for a person. Explore a loop, its positions, what keeps it going, how to interrupt it, and where safety overrides the whole analysis.
        </p>
      </header>
      <RelationshipDynamicsBrowse
        published={getRelationshipDynamics()}
        drafts={drafts}
        loading={loading}
        error={error}
        onOpenDynamic={(slug) => setSelected(slug)}
      />
      <p className="text-xs leading-relaxed text-slate-500">
        No assessment, no scores, no role assignment: a Relationship Dynamic is education about an interaction system. Where coercion, violence, stalking, threats, or credible danger are present, loop framing is secondary — safety and support come first.
      </p>
    </main>
  );
}
