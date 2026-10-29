// ConnectionChipRow — compact cross-page chips (Connected Exploration
// Parts XXVIII, XXIX, XL).
//
// Grammar: connections appear as chips, never as prose walls, and never as
// causal claims ("IBS is caused by Martyr behavior" is not expressible here —
// a chip only says "explore alongside this"). The row renders NOTHING when no
// typed data exists: sections are not filled with invented psychology (Part L).

import { ArrowUpRight } from 'lucide-react';

export interface PageConnectionChip {
  /** Must resolve against a real content registry id. */
  id: string;
  label: string;
  /** What kind of door this chip opens — drives the visual treatment. */
  kind: 'symptom' | 'pattern' | 'attachment' | 'relationship-dynamic' | 'safety-construct' | 'practice' | 'script';
  /** Short provenance/certainty note; never a recommendation (Part XV). */
  note?: string;
}

interface ConnectionChipRowProps {
  /** Row heading, e.g. "Explore alongside this" / "Body & symptom pages". */
  title: string;
  chips: PageConnectionChip[];
  onOpenChip: (chip: PageConnectionChip) => void;
  /**
   * ONE sentence saying WHY these chips are here (Experience Polish Part I).
   * It must describe PROVENANCE (which authored field or crosswalk produced the
   * chips), never aetiology: "both involve chronic holding" would be a causal
   * claim this app cannot support from its data.
   */
  reason?: string;
}

const KIND_BADGE: Partial<Record<PageConnectionChip['kind'], string>> = {
  'relationship-dynamic': 'badge',
  'safety-construct': 'badge',
};

export function ConnectionChipRow({ title, chips, onOpenChip, reason }: ConnectionChipRowProps) {
  if (chips.length === 0) return null;

  return (
    <section aria-label={title} className="space-y-2">
      <div className="text-[9px] font-mono uppercase tracking-widest text-[#8A94A6] font-black">
        {title}
      </div>
      {reason && <p className="text-xs leading-relaxed text-slate-500">{reason}</p>}
      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <button
            key={`${chip.kind}:${chip.id}`}
            type="button"
            onClick={() => onOpenChip(chip)}
            title={chip.note}
            className={`inline-flex items-center gap-1.5 min-h-10 px-4 rounded-full border text-xs transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/70 ${
              KIND_BADGE[chip.kind]
                ? 'border-amber-400/30 bg-amber-400/5 text-amber-100 hover:border-amber-300/60'
                : 'border-white/15 bg-white/[0.03] text-slate-200 hover:border-white/35 hover:bg-white/[0.06]'
            }`}
          >
            <span>{chip.label}</span>
            <ArrowUpRight className="w-3 h-3 opacity-60" aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  );
}
