import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Link2, ListTree, NotebookPen, ShieldAlert, X } from 'lucide-react';
import {
  ATTACHMENT_CONSTRUCTS,
  ATTACHMENT_DEVELOPMENT_NOTICE,
  ATTACHMENT_SECTIONS,
  getAttachmentAuthoredModulesForSection,
  getAttachmentSection,
} from '../../data/attachment';
import type { AttachmentEvidenceClass, AttachmentSectionId } from '../../types/attachment';
import { AttachmentTopicsEntry, AttachmentReadingSidebar } from './AttachmentSectionNav';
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
  onConsumeInitialSection?: () => void;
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

function hashSection(): AttachmentSectionId | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.hash.match(/^#attachment\/([a-z0-9-]+)/);
  if (!match) return null;
  const id = match[1] as AttachmentSectionId;
  return ATTACHMENT_SECTIONS.some((item) => item.id === id) ? id : null;
}

const RelationBadge: React.FC<{ relation: string }> = ({ relation }) => (
  <span className="rounded-full border border-indigo-400/25 bg-indigo-400/10 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-indigo-200">
    {relation.replace(/-/g, ' ')}
  </span>
);

const Overview: React.FC<Pick<AttachmentDynamicsProps, 'onOpenPattern'>> = ({ onOpenPattern }) => (
  <div className="space-y-5">
    <section className="space-y-4 rounded-3xl border border-white/10 bg-black/40 p-5 backdrop-blur-xl md:p-7">
      <h2 className="font-display text-2xl font-black uppercase tracking-tight text-slate-100 md:text-3xl">What Attachment Dynamics describes</h2>
      <p className="max-w-3xl text-[15px] leading-7 text-slate-200">
        Attachment Dynamics asks a different question from the Medical Dictionary and the Pattern Dictionary. It is about what happens to
        closeness, distance, reassurance, dependence, trust, vulnerability, autonomy, and repair when an important relationship feels
        uncertain — not what is happening in the body, and not which protective role you fall into.
      </p>
      <p className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4 text-sm leading-relaxed text-amber-200/90">
        {ATTACHMENT_DEVELOPMENT_NOTICE}
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        {DIMENSION_CARDS.map((card) => (
          <div key={card.title} className="space-y-1 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <p className="text-sm font-bold uppercase tracking-wider text-slate-200">{card.title}</p>
            <p className="text-[13px] leading-relaxed text-slate-300">{card.body}</p>
          </div>
        ))}
      </div>
      <div className="space-y-2 pt-1">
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

    <section className="space-y-4 rounded-3xl border border-white/10 bg-black/40 p-5 backdrop-blur-xl md:p-7">
      <div className="flex items-center gap-2 text-cyan-300">
        <Link2 size={16} />
        <span className="text-[10px] font-mono uppercase tracking-[0.22em]">Cross-links</span>
      </div>
      <h3 className="text-lg font-bold uppercase tracking-wider text-slate-100">Attachment constructs and BodySignal Patterns</h3>
      <p className="max-w-3xl text-[15px] leading-7 text-slate-200">
        Attachment constructs can point to Patterns, but they never equate with them and never claim to cause them. Each link carries an explicit
        relation: related, commonly overlapping, conceptually distinct, or possible interaction.
      </p>
      <ul className="space-y-3">
        {ATTACHMENT_CONSTRUCTS.map((construct) => (
          <li key={construct.id} className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-slate-200">{construct.name}</p>
              <p className="text-[13px] leading-relaxed text-slate-300">{construct.shortDescription}</p>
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
  <section className="space-y-4 rounded-3xl border border-white/10 bg-black/40 p-5 backdrop-blur-xl md:p-7">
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

export const AttachmentDynamics: React.FC<AttachmentDynamicsProps> = ({ onOpenJournal, onOpenPattern, initialSection, onConsumeInitialSection }) => {
  const [openSection, setOpenSection] = useState<AttachmentSectionId | null>(() => hashSection() ?? initialSection ?? null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const entryScrollRef = useRef(0);
  const topicsButtonRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  // Deep-link + browser Back: the open topic lives in the hash as
  // #attachment/<section-id>; no hash means the topics entry screen.
  useEffect(() => {
    const onPopState = () => setOpenSection(hashSection());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // External entry points: tab router initial section + custom open event.
  // The initial section also syncs the topic hash so a journal "Edit in
  // topic" arrival deep-links exactly like a direct topic open.
  useEffect(() => {
    if (initialSection && ATTACHMENT_SECTIONS.some((item) => item.id === initialSection) && hashSection() === null) {
      try {
        window.history.pushState(null, '', `#attachment/${initialSection}`);
      } catch {
        window.location.hash = `attachment/${initialSection}`;
      }
      setOpenSection(initialSection);
    }
    if (initialSection) onConsumeInitialSection?.();
  }, [initialSection, onConsumeInitialSection]);
  useEffect(() => {
    const openSectionEvent = (event: Event) => {
      const sectionId = (event as CustomEvent<AttachmentSectionId>).detail;
      if (ATTACHMENT_SECTIONS.some((item) => item.id === sectionId)) openTopic(sectionId, true);
    };
    window.addEventListener('bodysignal:attachment-open-section', openSectionEvent);
    return () => window.removeEventListener('bodysignal:attachment-open-section', openSectionEvent);
  }, []);

  const openTopic = useCallback((id: AttachmentSectionId, push = true) => {
    const main = mainRef.current;
    if (main && openSection === null) entryScrollRef.current = main.scrollTop;
    if (push) {
      try {
        window.history.pushState(null, '', `#attachment/${id}`);
      } catch {
        window.location.hash = `attachment/${id}`;
      }
    }
    setDrawerOpen(false);
    setOpenSection(id);
  }, [openSection]);

  const backToTopics = useCallback(() => {
    try {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    } catch {
      window.location.hash = '';
    }
    setDrawerOpen(false);
    setOpenSection(null);
  }, []);

  // Reading layout: start at the top with focus on the topic heading.
  // Entry screen: restore the previous scroll position.
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    if (openSection !== null) {
      main.scrollTop = 0;
      setShowBackToTop(false);
      headingRef.current?.focus({ preventScroll: true });
    } else {
      main.scrollTop = entryScrollRef.current;
    }
  }, [openSection]);

  // Back-to-top visibility follows the scroll container.
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const onScroll = () => setShowBackToTop(main.scrollTop > 700);
    main.addEventListener('scroll', onScroll, { passive: true });
    return () => main.removeEventListener('scroll', onScroll);
  }, []);

  // Escape closes the mobile Topics drawer and returns focus to its opener.
  useEffect(() => {
    if (!drawerOpen) return;
    drawerCloseRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        topicsButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const navigateToToolSection = (sectionId: 'journey-across-time' | 'pairings' | 'attachment-event-reflection') => openTopic(sectionId);

  const sectionIndex = openSection ? ATTACHMENT_SECTIONS.findIndex((item) => item.id === openSection) : -1;
  const section = sectionIndex >= 0 ? ATTACHMENT_SECTIONS[sectionIndex]! : null;
  const prevSection = sectionIndex > 0 ? ATTACHMENT_SECTIONS[sectionIndex - 1]! : null;
  const nextSection = sectionIndex >= 0 && sectionIndex < ATTACHMENT_SECTIONS.length - 1 ? ATTACHMENT_SECTIONS[sectionIndex + 1]! : null;
  // Derived from the authored registry rather than a hard-coded id list: a
  // content section with production authored copy no longer renders the generic
  // "Section scaffold" placeholder beneath it.
  const hasAuthoredContent = section ? getAttachmentAuthoredModulesForSection(section.id).length > 0 : false;

  return (
    <main ref={mainRef} className="w-full flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-8">
        {section === null ? (
          <>
            <header className="rounded-3xl border border-white/10 bg-black/40 px-5 py-5 backdrop-blur-xl md:px-7 md:py-6">
              <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-[0.22em] text-cyan-300">
                <ShieldAlert size={14} />
                <span>Self-reflection tools · not a diagnosis</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-black uppercase tracking-tight text-slate-100 md:text-3xl">
                Attachment <span className="text-indigo-400">Dynamics</span>
              </h1>
              <p className="mt-1.5 max-w-2xl text-[15px] leading-7 text-slate-200">
                What happens to closeness, distance, reassurance, dependence, trust, vulnerability, autonomy, and repair when an important
                relationship feels uncertain.
              </p>
            </header>

            <AttachmentTopicsEntry onSelect={(id) => openTopic(id)} />
          </>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_15rem]">
            <div className="min-w-0 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={backToTopics}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-slate-300 transition-colors hover:border-cyan-300/40 hover:text-cyan-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  Back to topics
                </button>
                <button
                  ref={topicsButtonRef}
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-haspopup="dialog"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-slate-300 transition-colors hover:border-cyan-300/40 hover:text-cyan-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60 lg:hidden"
                >
                  <ListTree size={14} aria-hidden="true" />
                  Topics
                </button>
              </div>

              <div role="tabpanel" id={`attachment-panel-${section.id}`} aria-labelledby={`attachment-tab-${section.id}`} className="scroll-mt-6 space-y-5">
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-slate-500">
                    {getAttachmentSection(section.id)?.group.replace(/-/g, ' ')}
                  </p>
                  <h2
                    ref={headingRef}
                    tabIndex={-1}
                    id={`attachment-tab-${section.id}`}
                    className="font-display text-2xl font-black tracking-tight text-slate-100 focus:outline-none md:text-3xl"
                  >
                    {section.label}
                  </h2>
                  <p className="max-w-3xl text-[15px] leading-7 text-slate-300">{section.blurb}</p>
                </div>

                {/* Authored production modules for this section, in sequence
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

              <nav aria-label="Previous and next topics" className="grid gap-2 sm:grid-cols-2">
                {prevSection ? (
                  <button
                    type="button"
                    onClick={() => openTopic(prevSection.id)}
                    className="group flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2.5 text-left transition-colors hover:border-cyan-300/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
                  >
                    <ArrowLeft size={14} aria-hidden="true" className="shrink-0 text-slate-500 group-hover:text-cyan-200" />
                    <span className="min-w-0">
                      <span className="block text-[10px] font-mono uppercase tracking-widest text-slate-500">Previous</span>
                      <span className="block truncate text-sm font-semibold text-slate-200">{prevSection.label}</span>
                    </span>
                  </button>
                ) : <span aria-hidden="true" />}
                {nextSection && (
                  <button
                    type="button"
                    onClick={() => openTopic(nextSection.id)}
                    className="group flex min-h-11 items-center justify-end gap-2 rounded-xl border border-white/10 px-3.5 py-2.5 text-right transition-colors hover:border-cyan-300/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
                  >
                    <span className="min-w-0">
                      <span className="block text-[10px] font-mono uppercase tracking-widest text-slate-500">Next</span>
                      <span className="block truncate text-sm font-semibold text-slate-200">{nextSection.label}</span>
                    </span>
                    <ArrowRight size={14} aria-hidden="true" className="shrink-0 text-slate-500 group-hover:text-cyan-200" />
                  </button>
                )}
              </nav>
            </div>

            <aside className="hidden lg:block" aria-label="Topic sidebar">
              <div className="sticky top-2 max-h-[calc(100vh-4rem)] space-y-3 overflow-y-auto rounded-3xl border border-white/10 bg-black/40 p-4 backdrop-blur-xl">
                <button
                  type="button"
                  onClick={backToTopics}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300 transition-colors hover:border-cyan-300/40 hover:text-cyan-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
                >
                  <ArrowLeft size={13} aria-hidden="true" />
                  All topics
                </button>
                <AttachmentReadingSidebar activeSection={section.id} onSelect={(id) => openTopic(id)} />
              </div>
            </aside>
          </div>
        )}
      </div>

      {drawerOpen && section !== null && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Attachment topics">
          <div className="absolute inset-0 bg-black/70" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 left-0 flex w-[19rem] max-w-[85vw] flex-col gap-3 overflow-y-auto border-r border-white/10 bg-[#0b0e14] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-200">Topics</p>
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  topicsButtonRef.current?.focus();
                }}
                aria-label="Close topics"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <AttachmentReadingSidebar
              activeSection={section.id}
              onSelect={(id) => openTopic(id)}
              ariaLabel="Attachment topics drawer"
            />
          </div>
        </div>
      )}

      {showBackToTop && (
        <button
          type="button"
          onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-6 right-6 z-40 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-cyan-300/40 bg-[#0b0e14]/95 p-3 text-cyan-100 shadow-xl backdrop-blur focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
        >
          <ArrowUp size={16} aria-hidden="true" />
        </button>
      )}
    </main>
  );
};
