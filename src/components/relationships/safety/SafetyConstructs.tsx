// Safety Constructs — tab container (Genre 11).
//
// Browse ⇄ Detail. Published records resolve from the published registry (the
// only production path; empty today). Draft records resolve only through the
// DEV-guarded draft loader — in production builds the loader returns [] and a
// draft slug simply 404s to the browse view, so unpublished safety content is
// never reachable from a production surface (brief §30).

import React, { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import type { TabType } from '../../../hooks/useDictionaryNavigation';
import { useSafetyConstructDrafts } from '../../../hooks/useSafetyConstructDrafts';
import { getSafetyConstruct, getSafetyConstructs } from '../../../lib/safetyConstructs/registry';
import type { SafetyConstructDefinition } from '../../../lib/safetyConstructs/types';
import { getDraftSafetyConstruct } from '../../../lib/safetyConstructs/draftRegistry';
import { SafetyConstructDetail } from './SafetyConstructDetail';
import { SafetyConstructsBrowse } from './SafetyConstructsBrowse';

export interface SafetyConstructsProps {
  onNavigate: (tab: TabType) => void;
  /** Deep-link slug from unified search. */
  initialSlug?: string | null;
  onConsumeInitialSlug?: () => void;
  onOpenPersonPattern?: (patternId: string) => void;
}

export function SafetyConstructs({ onNavigate, initialSlug, onConsumeInitialSlug, onOpenPersonPattern }: SafetyConstructsProps) {
  const { records: drafts, loading, error } = useSafetyConstructDrafts();
  const [selected, setSelected] = useState<string | null>(initialSlug ?? null);

  useEffect(() => {
    if (initialSlug) {
      setSelected(initialSlug);
      onConsumeInitialSlug?.();
    }
  }, [initialSlug, onConsumeInitialSlug]);

  const published = getSafetyConstruct(selected ?? '') ?? null;
  const draftRecord: SafetyConstructDefinition | null = published ? null : (selected ? getDraftSafetyConstruct(selected) : null);
  const record: SafetyConstructDefinition | null = published ?? draftRecord;

  if (selected && loading) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6 md:p-10">
        <p className="rounded-xl border border-dashed border-white/15 p-4 text-sm text-slate-400">Loading Safety Constructs…</p>
      </main>
    );
  }

  if (selected && record) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
        <SafetyConstructDetail
          record={record}
          draft={!record.published}
          onBack={() => setSelected(null)}
          onNavigate={onNavigate}
          {...(onOpenPersonPattern ? { onOpenPersonPattern } : {})}
        />
      </main>
    );
  }

  if (selected && !record) {
    // The honest production outcome for a draft slug: it is not reachable
    // (not found), which is the publication-exclusion rule working.
    return (
      <main className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6 md:p-10">
        <header className="space-y-2">
          <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-amber-300"><ShieldAlert size={16} /> Safety &amp; Harm</p>
          <h1 className="text-2xl font-black uppercase text-white sm:text-3xl">Safety Constructs</h1>
        </header>
        <p className="rounded-xl border border-white/10 bg-black/25 p-4 text-sm text-slate-300">
          This Safety Construct is not available here. Unpublished constructs are only visible in the development
          editorial preview; published accessors never serve drafts.
        </p>
        <button type="button" onClick={() => setSelected(null)} className="min-h-11 rounded-xl border border-white/15 px-4 text-sm font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Back to Safety Constructs</button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <header className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-amber-300"><ShieldAlert size={16} /> Safety &amp; Harm</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">Safety Constructs</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
          When power, harm, coercion, or exploitation changes how a situation should be understood. Relationship Dynamics
          covers what happens between people; a Safety Construct covers asymmetric harm — where responsibility,
          freedom, and risk are not shared, and where safety comes before any analysis.
        </p>
      </header>
      <SafetyConstructsBrowse
        published={getSafetyConstructs()}
        drafts={drafts}
        loading={loading}
        error={error}
        onOpenConstruct={(slug) => setSelected(slug)}
      />
      <p className="text-xs leading-relaxed text-slate-500">
        No scores, no diagnoses, no personality typing: a Safety Construct is recognition education. Responsibility for
        abusive or exploitative conduct remains with the person doing it — never redistributed to the person harmed.
      </p>
    </main>
  );
}
