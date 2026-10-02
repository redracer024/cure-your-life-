import React, { useState } from 'react';
import { Link2, NotebookPen, ShieldAlert } from 'lucide-react';
import {
  ATTACHMENT_CONSTRUCTS,
  ATTACHMENT_DEVELOPMENT_NOTICE,
  ATTACHMENT_SECTIONS,
  getAttachmentAuthoredModulesForSection,
  getAttachmentSection,
} from '../../data/attachment';
import type { AttachmentEvidenceClass, AttachmentSectionId } from '../../types/attachment';
import { AttachmentSectionNav } from './AttachmentSectionNav';
import { AttachmentContentSection } from './AttachmentContentSection';
import { AttachmentOrContextPanel } from './AttachmentOrContextPanel';
import { AttachmentAssessmentShell } from './AttachmentAssessmentShell';
import { AttachmentPairingsShell } from './AttachmentPairingsShell';
import { AttachmentJourneyShell } from './AttachmentJourneyShell';
import { AttachmentEventShell } from './AttachmentEventShell';
import { AttachmentSpacePanel } from './AttachmentSpacePanel';
import { AttachmentDevelopmentPanel } from './AttachmentDevelopmentPanel';
import { AttachmentAuthoredSection } from './AttachmentAuthoredModule';

interface AttachmentDynamicsProps {
  onOpenJournal?: () => void;
  onOpenPattern?: (patternId: string) => void;
  initialSection?: AttachmentSectionId | null;
}

const EVIDENCE_BANDS: { id: AttachmentEvidenceClass; label: string; accent: string }[] = [
  { id: 'established', label: 'Established / well-supported', accent: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' },
  { id: 'plausible', label: 'Plausible / indirect', accent: 'border-sky-500/30 bg-sky-500/10 text-sky-300' },
  { id: 'emerging', label: 'Uncertain / emerging', accent: 'border-amber-500/30 bg-amber-500/10 text-amber-300' },
  { id: 'traditional', label: 'Traditional / metaphysical', accent: 'border-violet-500/30 bg-violet-500/10 text-violet-300' },
  { id: 'not-established', label: 'Not established as a cause', accent: 'border-rose-500/30 bg-rose-500/10 text-rose-300' },
];

const DIMENSION_CARDS = [
  {
    title: 'Attachment anxiety',
    body: 'Attention that sharpens around availability, closeness, and signs of distance. It is a continuous score, not a category.',
  },
  {
    title: 'Attachment avoidance',
    body: 'A pull toward self-reliance, distance, or handling things alone when closeness feels risky. Also continuous.',
  },
  {
    title: 'Security capacities',
    body: 'The skills and conditions that let closeness and distance both feel manageable. Measured separately, not assumed.',
  },
];

const RelationBadge: React.FC<{ relation: string }> = ({ relation }) => (
  <span className="rounded-full border border-indigo-400/25 bg-indigo-400/10 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-indigo-200">
    {relation.replace(/-/g, ' ')}
  </span>
);

const Overview: React.FC<Pick<AttachmentDynamicsProps, 'onOpenPattern'>> = ({ onOpenPattern }) => (
  <div className="space-y-6">
    <section className="rounded-[2rem] border border-white/10 bg-black/40 p-6 backdrop-blur-xl md:p-8 space-y-4">
      <h2 className="font-display text-2xl font-black uppercase tracking-tight text-slate-100 md:text-3xl">What Attachment Dynamics describes</h2>
      <p className="max-w-3xl text-sm font-light leading-relaxed text-slate-400">
        Attachment Dynamics asks a different question from the Medical Dictionary and the Pattern Dictionary. It is about what happens to
        closeness, distance, reassurance, dependence, trust, vulnerability, autonomy, and repair when an important relationship feels
        uncertain — not what is happening in the body, and not which protective role you fall into.
      </p>
      <p className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4 text-xs leading-relaxed text-amber-200/90">
        {ATTACHMENT_DEVELOPMENT_NOTICE}
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        {DIMENSION_CARDS.map((card) => (
          <div key={card.title} className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-1">
            <p className="text-sm font-bold uppercase tracking-wider text-slate-200">{card.title}</p>
            <p className="text-xs leading-relaxed text-slate-400">{card.body}</p>
          </div>
        ))}
      </div>
      <div className="space-y-2 pt-2">
        <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-slate-500">How claims are labelled</p>
        <div className="flex flex-wrap gap-2">
          {EVIDENCE_BANDS.map((band) => (
            <span key={band.id} className={`rounded-full border px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider ${band.accent}`}>
              {band.label}
            </span>
          ))}
        </div>
      </div>
    </section>

    <AttachmentOrContextPanel />

    <section className="rounded-[2rem] border border-white/10 bg-black/40 p-6 backdrop-blur-xl md:p-8 space-y-4">
      <div className="flex items-center gap-2 text-cyan-300">
        <Link2 size={16} />
        <span className="text-[10px] font-mono uppercase tracking-[0.22em]">Cross-links</span>
      </div>
      <h3 className="text-lg font-bold uppercase tracking-wider text-slate-100">Attachment constructs and BodySignal Patterns</h3>
      <p className="max-w-3xl text-sm font-light leading-relaxed text-slate-400">
        Attachment constructs can point to Patterns, but they never equate with them and never claim to cause them. Each link carries an explicit
        relation: related, commonly overlapping, conceptually distinct, or possible interaction.
      </p>
      <ul className="space-y-3">
        {ATTACHMENT_CONSTRUCTS.map((construct) => (
          <li key={construct.id} className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-slate-200">{construct.name}</p>
              <p className="text-xs leading-relaxed text-slate-400">{construct.shortDescription}</p>
            </div>
            <ul className="space-y-2">
              {construct.relatedPatterns.map((link) => (
                <li key={`${construct.id}-${link.patternId}`} className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <button
                    type="button"
                    onClick={() => onOpenPattern?.(link.patternId)}
                    disabled={!onOpenPattern}
                    className="rounded-lg border border-white/10 px-2 py-1 font-mono uppercase tracking-wider text-indigo-200 transition-all hover:border-indigo-300/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 disabled:opacity-60"
                  >
                    {link.patternId}
                  </button>
                  <RelationBadge relation={link.relation} />
                  <span className="leading-relaxed">{link.note}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  </div>
);

/**
 * Functional journal entry point. The authored Journal & Reflection copy is the
 * module that renders above this; this shell only carries the real
 * open-the-journal action so the interactive tool is preserved. It no longer
 * duplicates scaffold prompts or shows a development notice beneath production
 * content.
 */
const JournalShell: React.FC<Pick<AttachmentDynamicsProps, 'onOpenJournal'>> = ({ onOpenJournal }) => (
  <section className="space-y-4 rounded-[2rem] border border-white/10 bg-black/40 p-6 backdrop-blur-xl md:p-8">
    <div className="flex items-center gap-2 text-cyan-300">
      <NotebookPen size={16} />
      <span className="text-[10px] font-mono uppercase tracking-[0.22em]">Journal tool</span>
    </div>
    {onOpenJournal && (
      <button
        type="button"
        onClick={onOpenJournal}
        className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-xs font-mono font-bold uppercase tracking-widest text-slate-300 transition-all hover:border-cyan-300/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
      >
        Open the Somatic Journal
      </button>
    )}
  </section>
);

export const AttachmentDynamics: React.FC<AttachmentDynamicsProps> = ({ onOpenJournal, onOpenPattern, initialSection }) => {
  const [activeSection, setActiveSection] = useState<AttachmentSectionId>(initialSection ?? 'overview');
  React.useEffect(() => {
    if (initialSection && ATTACHMENT_SECTIONS.some((item) => item.id === initialSection)) setActiveSection(initialSection);
  }, [initialSection]);
  React.useEffect(() => {
    const openSection = (event: Event) => {
      const sectionId = (event as CustomEvent<AttachmentSectionId>).detail;
      if (ATTACHMENT_SECTIONS.some((item) => item.id === sectionId)) setActiveSection(sectionId);
    };
    window.addEventListener('bodysignal:attachment-open-section', openSection);
    return () => window.removeEventListener('bodysignal:attachment-open-section', openSection);
  }, []);
  const navigateToToolSection = (sectionId: 'journey-across-time' | 'pairings' | 'attachment-event-reflection') => setActiveSection(sectionId);
  const section = getAttachmentSection(activeSection) ?? ATTACHMENT_SECTIONS[0];
  // Derived from the authored registry rather than a hard-coded id list: a
  // content section with production authored copy no longer renders the generic
  // "Section scaffold" placeholder beneath it. Unauthored content sections still
  // get the scaffold, and functional tool shells are unaffected.
  const hasAuthoredContent = getAttachmentAuthoredModulesForSection(section.id).length > 0;

  return (
    <main className="flex-1 min-h-0 flex flex-col overflow-y-auto w-full p-6 md:p-10">
      <div className="mx-auto w-full max-w-6xl space-y-8">
        <header className="relative overflow-hidden rounded-[2rem] border border-white/10 px-6 py-8 md:px-10 md:py-12">
          <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-[0.22em] text-cyan-300">
            <ShieldAlert size={14} />
            <span>Self-reflection tools · not a diagnosis</span>
          </div>
          <h1 className="mt-3 font-display text-4xl font-black uppercase tracking-tighter leading-[0.95] text-slate-100 md:text-6xl">
            Attachment<br />
            <span className="text-indigo-400">Dynamics</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base font-light leading-relaxed text-slate-300/80">
            What happens to closeness, distance, reassurance, dependence, trust, vulnerability, autonomy, and repair when an important
            relationship feels uncertain.
          </p>
        </header>

        <AttachmentSectionNav activeSection={activeSection} onSelect={setActiveSection} />

        <div role="tabpanel" id={`attachment-panel-${section.id}`} aria-labelledby={`attachment-tab-${section.id}`} className="space-y-6">
          {/* Authored production modules for this section, rendered in sequence
              order. Returns null for sections that are still scaffolds. */}
          <AttachmentAuthoredSection sectionId={section.id} />
          {section.id === 'overview' && <Overview onOpenPattern={onOpenPattern} />}
          {section.id === 'origins' && <AttachmentDevelopmentPanel />}
          {section.id === 'space-and-independence' && <AttachmentSpacePanel />}
          {/* The interactive event-trace shell belongs with the authored event
              reflection, not under unrelated body/nervous content. */}
          {section.id === 'attachment-event-reflection' && <AttachmentEventShell />}
          {section.id === 'journal' && <JournalShell onOpenJournal={onOpenJournal} />}
          {section.id === 'pairings' && <AttachmentPairingsShell />}
          {section.id === 'journey-across-time' && <AttachmentJourneyShell />}
          {section.id === 'assessment' && <AttachmentAssessmentShell onNavigateSection={navigateToToolSection} />}
          {section.kind === 'content' && !hasAuthoredContent && <AttachmentContentSection section={section} />}
        </div>
      </div>
    </main>
  );
};
