import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HeartHandshake, Skull } from 'lucide-react';
import type { TabType } from '../../../hooks/useDictionaryNavigation';
import { AppBackButton } from '../../common/AppBackButton';
import { GuideModeToggle } from '../../common/GuideModeToggle';
import { useActiveSection } from '../../../hooks/useActiveSection';
import { useGuideReaderPosition } from '../../../hooks/useGuideReaderPosition';
import { useAuth } from '../../../context/AuthContext';
import { resolveListOwner } from '../../../lib/storage/ownerScopedStorage';
import { resolveToggleTarget, recordBrutalOrigin } from '../../../lib/guideLinks/resolve';
import { getGuidePivot, resolveLinkPatternId } from '../../../lib/guideLinks/registry';
import { writeGuideSectionUrlState } from '../../../lib/guideMode/guideUrlState';
import { settleAfterScroll } from '../../../lib/guideMode/scrollSettle';
import { isBrowserRuntime } from '../../../lib/env';
import { getBrutalGuideBySlug, getPatternById, getPatternsForGuide, getRecoveryGuideForPattern, isSeedFixtureGuide } from '../../../lib/patterns/catalog';
import { EDITORIAL_STAGE_LABELS, resolveGuideDisplayStatus, REVIEW_PENDING_STAGES } from '../../../lib/patterns/editorialPromotion';
import { getDraftBrutalGuideBySlug, getDraftRecoveryGuideForPattern } from '../../../lib/patterns/draftRegistry';
import { useDraftHandbookRecords } from '../../../hooks/useDraftHandbookRecords';
import type { BrutalGuide, ContentBlock, RecoveryGuide } from '../../../lib/patterns/canonicalPattern';
import { chapterBodyPresence, manuscriptChapterNumber, sectionHasBody } from '../../../lib/patterns/guideChapters';
import { handbookEditionLabelFor } from '../../../lib/patterns/handbookEditions';
import { HandbookChapterVideo } from '../../media/ChapterVideo';
import { useSatireAcknowledgement } from '../../../hooks/useSatireAcknowledgement';
import { GuideTableBlock } from './GuideTableBlock';
import { ACCOUNTABILITY_LINE, EPISTEMIC_LABEL_LABELS } from '../../../lib/patterns/taxonomy';
// Continuous view is the same manuscript on the same paper as Book view: one
// vertical flow instead of two facing leaves, never a second skin.
import './reading-paper.css';

interface BrutalGuideReaderProps {
  slug: string;
  onBack: () => void;
  onOpenRecovery: (slug: string, options?: { sectionId?: string | null; preview?: boolean; resume?: boolean }) => void;
  onOpenPattern: (slug: string) => void;
  onNavigate: (tab: TabType) => void;
  /** Opened from the editorial drafts section — an accent only. Unpublished
   * manuscripts are readable in every build; this flag never gates them. */
  preview?: boolean;
  /** Ledger stage label for the manuscript's badge (Draft / Needs review / ...). Resolved by the parent from the editorial ledger. */
  stageLabel?: string;
  /** Section to land on after a Brutal → Recovery → Brutal return trip. */
  initialSectionId?: string | null;
  /** Opened by the Brutal ⇄ Recovery switch: restore where this mode was left. */
  resumeAtSavedPosition?: boolean;
  /** Back-button label: the originating pattern title when opened from a pattern tab. */
  backLabel?: string;
  /** Live section report for a hosting two-view flow (view switches keep the chapter). */
  onActiveSectionChange?: (sectionId: string | null) => void;
  /**
   * Whether reading here should own the guide view URL state. The pattern page
   * hosts guides in a route, so it tracks ?guide/?section; the Handbook
   * Library opens the same reader inside its own room and leaves that URL
   * alone (a library read must not deep-link the pattern tab on the next mount).
   */
  trackUrl?: boolean;
  /** False when the host already renders the Back control above this reader
   * (the Handbook Library room does), so the same affordance is not printed
   * twice in one scroll view. */
  showBack?: boolean;
}

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Labels whose editorial review is genuinely still pending (derived from the
// central resolver's stage set — no duplicated display rules here).
const REVIEW_PENDING_STAGE_LABELS = new Set<string>([...REVIEW_PENDING_STAGES].map((stage) => EDITORIAL_STAGE_LABELS[stage]));

export function BrutalGuideReader({ showBack = true, slug, onBack, onOpenRecovery, onOpenPattern, onNavigate, preview = false, stageLabel = 'Draft', initialSectionId = null, resumeAtSavedPosition = false, backLabel, onActiveSectionChange, trackUrl = true }: BrutalGuideReaderProps) {
  // Readability is not approval: the published record wins, otherwise the
  // registered draft of this slug is readable — in every build.
  const draftLoad = useDraftHandbookRecords();
  const draftGuide = getDraftBrutalGuideBySlug(slug);
  const guide: BrutalGuide | null = getBrutalGuideBySlug(slug) ?? draftGuide;
  // The pattern behind an unpublished guide resolves without the published-only
  // filter (the guide names the pattern; the pattern's own status is separate).
  const patterns = useMemo(
    () => (guide ? guide.patternIds.map((id) => getPatternById(id)).filter((pattern): pattern is NonNullable<typeof pattern> => pattern !== null) : []),
    [guide, draftLoad.version],
  );
  // Shared across every reader of this manuscript: the paged book, this
  // continuous view, and both entry points (pattern Satire tab, Handbook
  // Library) see the same answer, so switching settings never repeats a notice
  // already accepted. Still per manuscript and per page load.
  const { acknowledged, acknowledge } = useSatireAcknowledgement(
    (guide as { id?: string } | null)?.id ?? null,
  );

  // Arriving through an explicit in-session mode switch (§16): the reader is
  // already framed by the satire notice in the header, so the confirmation
  // gate — which exists for first exposure — is pre-acknowledged and the
  // mapped section can actually be shown and focused.
  useEffect(() => {
    if (initialSectionId) acknowledge();
  }, [initialSectionId, acknowledge]);

  const sectionIds = useMemo(() => (guide ? guide.sections.map((section) => section.id) : []), [guide]);
  // A chapter lead answers for its whole chapter: imported prose usually sits
  // in the level-3 subsections under the "Chapter N" heading.
  const bodyPresence = useMemo(() => chapterBodyPresence(guide?.sections ?? []), [guide]);
  const activeSectionId = useActiveSection(acknowledged ? sectionIds : []);
  const appliedInitialSection = useRef(false);
  // While the landing jump is still travelling, the observer reports every
  // chapter the smooth scroll passes through. Propagating those would remount
  // this reader (the host keys it by chapter) mid-flight and strand it on an
  // intermediate chapter instead of the landing. Suppress reports until the
  // jump has had time to settle; afterwards tracking resumes normally.
  const landingSettled = useRef(true);
  // Cleanup for the landing's completion watch, released on unmount only: the
  // effect that starts it re-runs on state changes, and clearing the watcher
  // there would strand the reader in permanent suppression.
  const settleCleanup = useRef<null | (() => void)>(null);
  useEffect(() => () => settleCleanup.current?.(), []);
  const auth = useAuth();
  const owner = useMemo(
    () => resolveListOwner(auth.authResolved, auth.authUser),
    [auth.authResolved, auth.authUser],
  );
  const linkPatternId = guide ? resolveLinkPatternId(guide.patternIds) : null;

  // Where the person actually stopped, not where a heading-slug mapping
  // guessed they should be. Saved per pattern + mode, so the switch and a
  // later revisit land on the same paragraph.
  useGuideReaderPosition({
    enabled: Boolean(guide) && acknowledged,
    owner,
    guideKey: linkPatternId ?? guide?.slug ?? null,
    mode: 'brutal',
    resume: resumeAtSavedPosition,
    fallbackSectionId: initialSectionId,
    sectionIds,
  });

  // Keep ?section= current while reading (deep link / restore after navigation).
  useEffect(() => {
    if (!guide || !acknowledged || !activeSectionId || !landingSettled.current) return;
    if (trackUrl) writeGuideSectionUrlState(guide.slug, 'brutal', activeSectionId);
    onActiveSectionChange?.(activeSectionId);
  }, [guide, acknowledged, activeSectionId, onActiveSectionChange, trackUrl]);

  // Land on the section a reviewed link selected when arriving back here (§16).
  useEffect(() => {
    // A restored reading position outranks the mapped counterpart section.
    if (!initialSectionId || resumeAtSavedPosition || appliedInitialSection.current || !acknowledged) return;
    const element = document.getElementById(`guide-section-${initialSectionId}`);
    if (!element) return;
    appliedInitialSection.current = true;
    landingSettled.current = false;
    settleCleanup.current?.();
    settleCleanup.current = settleAfterScroll(() => {
      landingSettled.current = true;
    });
    const reduce = isBrowserRuntime() && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.focus({ preventScroll: true });
    element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    return undefined;
  }, [initialSectionId, acknowledged, resumeAtSavedPosition]);

  if (!guide) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6 md:p-10">
        <AppBackButton onBack={onBack} ariaLabel="Back to previous view" />
      </main>
    );
  }

  // Brutal -> Recovery: the same central derived lookup the pattern page uses.
  // guide.patternIds[] is the relationship source (an explicit
  // pattern.recoveryGuideId still wins when it names a published guide), so a
  // published counterpart is never hidden by a missing canonical pointer.
  const publishedRecovery = patterns
    .map((pattern) => getRecoveryGuideForPattern(pattern))
    .find((candidate): candidate is RecoveryGuide => candidate !== null) ?? null;
  // Editorial preview: when the guide being read is itself UNPUBLISHED, its own
  // draft counterpart is the pairing under review and outranks a published guide
  // that merely shares a pattern — flipping a draft manuscript to an unrelated
  // published handbook would review the wrong pair. Published guides always use
  // the published lookup above.
  const draftRecovery =
    guide.patternIds.map((id) => getDraftRecoveryGuideForPattern(id)).find((candidate): candidate is NonNullable<typeof candidate> => candidate !== null) ?? null;
  const recovery = guide.published ? publishedRecovery ?? draftRecovery : draftRecovery ?? publishedRecovery;
  const pivot = linkPatternId ? getGuidePivot(linkPatternId) : null;
  // Per-section voice captions: each section names its voice at the point of
  // reading. Observed behavior (sky) and possible function (violet) are
  // deliberately far apart so grounding never scans as explanation.
  // Satire stays amber to match the guide frame; reflection stays emerald.
  // The header keeps the aggregate voice line for the guide as a whole.
  const SECTION_VOICE_STYLES: Record<string, string> = {
    'satirical-interpretation': 'border-amber-300/40 bg-amber-300/10 text-amber-200',
    'observed-behavior': 'border-sky-300/40 bg-sky-300/10 text-sky-200',
    'possible-function': 'border-violet-300/40 bg-violet-300/10 text-violet-200',
    'bodysignal-reflection-lens': 'border-emerald-300/40 bg-emerald-300/10 text-emerald-200',
  };
  // One voice line per guide, in the header — the aggregate, not a substitute
  // for the per-section captions above.
  const guideVoiceLine = Array.from(
    new Set(
      guide.sections
        .map((section) => section.epistemicLabel)
        .filter((label): label is NonNullable<typeof label> => Boolean(label)),
    ),
  )
    .map((label) => EPISTEMIC_LABEL_LABELS[label])
    .join(' · ');

  return (
    <main data-reader-skin="paper" className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      {showBack && <AppBackButton onBack={onBack} label={backLabel ?? 'All patterns'} ariaLabel="Back to previous view" />}

      <header className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-amber-300"><Skull size={14} aria-hidden="true" /> Brutal guide · satirical recognition</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">{guide.title}</h1>
        {guide.subtitle && <p className="max-w-2xl text-sm text-slate-300">{guide.subtitle}</p>}
        {/* Which edition this is, when the guide id has more than one on disk.
            The label comes from the same resolution the registry enforces, so
            the page can never name a different edition than it serves. */}
        {(() => {
          const edition = handbookEditionLabelFor((guide as { id: string }).id);
          if (!edition) return null;
          return (
            <p data-handbook-edition={edition} className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              {edition} · the source the editorial ledger records for this guide
            </p>
          );
        })()}
        {isSeedFixtureGuide(guide) && (
          <p role="note" className="rounded-xl border border-dashed border-white/20 bg-white/[0.03] p-4 text-sm leading-relaxed text-slate-300">
            Demo fixture: this short sample proves the reading architecture. The full handbook manuscript exists and is working through editorial review — nothing here is the complete guide.
          </p>
        )}
        {guideVoiceLine && <p className="text-[10px] uppercase tracking-wider text-slate-500">{guideVoiceLine}</p>}
        <p role="note" aria-label="Satire notice" className="rounded-xl border border-amber-300/30 bg-amber-300/[0.05] p-4 text-sm font-semibold leading-relaxed text-amber-100">
          This is satire. It exaggerates a pattern on purpose so it is easier to recognize. It is not medical guidance, not a description of any person, and not advice to act this way.
        </p>
        {(() => {
          // ONE central display rule (editorialPromotion.resolveGuideDisplayStatus):
          // runtime publication outranks record metadata, so a published runtime
          // guide NEVER renders a Draft/review-pending badge from stale import
          // metadata; editorial-preview records render their real ledger stage.
          const display = resolveGuideDisplayStatus({ published: guide.published, contentStatus: guide.contentStatus });
          if (!display.unpublished) return null;
          return (
            <p data-handbook-status="satire" className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-200">
              <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1">{stageLabel}</span>
              {REVIEW_PENDING_STAGE_LABELS.has(stageLabel) && <span className="rounded-full border border-amber-300/40 px-2.5 py-1">Editorial review required</span>}
              <span className="rounded-full border border-amber-300/40 px-2.5 py-1">Not published</span>
            </p>
          );
        })()}
        {/* In-header, in-flow switch: Satire is where you are; Recovery is the
            same pattern's other view. It is not sticky, so it can never cover
            chapter text, Field Notes, or practices while reading. */}
        <GuideModeToggle
          mode="brutal"
          sticky={false}
          onChange={(next) => {
          if (next !== 'recovery' || !recovery) return;
          const resolution = linkPatternId
            ? resolveToggleTarget({
                patternId: linkPatternId,
                fromMode: 'brutal',
                activeSectionId: acknowledged ? activeSectionId : null,
                targetSectionIds: recovery.sections.map((section) => section.id),
                sourceSectionIds: sectionIds,
              })
            : { targetSectionId: recovery.sections[0]?.id ?? null, strategy: 'top' as const, consideredSectionIds: [] };
          if (linkPatternId) recordBrutalOrigin(linkPatternId, acknowledged ? activeSectionId : null);
          onOpenRecovery(recovery.slug, { sectionId: resolution.targetSectionId, preview: !recovery.published, resume: true });
        }}
        />
      </header>
      {!recovery && (
        <p className="rounded-xl border border-dashed border-emerald-300/25 p-3 text-xs leading-relaxed text-slate-400">
          The Recovery counterpart for this guide is still being written, so that side of the switch has nothing to open yet.
        </p>
      )}

      {!acknowledged && (
        <div className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-5">
          <p className="text-sm text-slate-300">The next sections are deliberately exaggerated bad advice. Keep that frame in mind while reading.</p>
          <button type="button" onClick={acknowledge} className="min-h-11 rounded-xl bg-amber-700 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
            Got it — show the satire
          </button>
        </div>
      )}

      {acknowledged && guide.sections.length > 6 && (() => {
        // One menu instead of a horizontal strip: the manuscript's own headings
        // ("Chapter N: …") supply the numbers, and a leading title opening is
        // labeled Introduction instead of becoming Chapter 1.
        const entries = guide.sections.filter((section) => section.level !== 3);
        return (
          <nav aria-label="Chapters" className="space-y-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5">
            <label htmlFor="brutal-chapter-jump" className="block text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">Jump to chapter</label>
            <select
              id="brutal-chapter-jump"
              data-brutal-chapter-jump
              defaultValue=""
              onChange={(event) => {
                if (!event.target.value) return;
                document.getElementById(`brutal-${event.target.value}-heading`)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
              }}
              className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-xs leading-tight text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <option value="">Jump to chapter…</option>
              {entries.map((section, index) => (
                <option
                  key={section.id}
                  value={section.id}
                  aria-label={section.heading}
                >
                  {index === 0 && !/^\s*chapter\s+\d+\b/i.test(section.heading)
                    ? `Introduction \u2014 ${section.heading}`
                    : section.heading}
                </option>
              ))}
            </select>
          </nav>
        );
      })()}

      {acknowledged && (
        <div className="space-y-5">
          {guide.sections.map((section) => {
            const SubHeading = section.level === 3 ? 'h3' : 'h2';
            // Imported long-form sections carry ordered blocks (bullets stay
            // exactly where the approved prose puts them); seed sections use
            // the compact paragraphs/bullets form.
            const blockItems = section.blocks ?? [
              ...(section.paragraphs ?? []).map((text): ContentBlock => ({ kind: 'paragraph', text })),
              ...(section.bullets ?? []).map((text): ContentBlock => ({ kind: 'bullet', text })),
            ];
            const rendered: React.ReactNode[] = [];
            let bulletRun: string[] = [];
            const flushBulletRun = () => {
              if (bulletRun.length > 0) {
                rendered.push(
                  <ul key={`bullets-${rendered.length}`} className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
                    {bulletRun.map((bullet, index) => <li key={index}>{bullet}</li>)}
                  </ul>,
                );
                bulletRun = [];
              }
            };
            blockItems.forEach((block, index) => {
              if (block.kind === 'bullet') {
                bulletRun.push(block.text);
                return;
              }
              flushBulletRun();
              // A table keeps its columns (the appendix comparison is the
              // joke); every other block prints its text.
              if (block.kind === 'table') {
                rendered.push(
                  <React.Fragment key={`table-${index}`}>
                    <GuideTableBlock rows={block.rows} />
                  </React.Fragment>,
                );
                return;
              }
              rendered.push(<p key={`p-${index}`} className="text-sm leading-relaxed text-slate-300">{block.text}</p>);
            });
            flushBulletRun();
            return (
              <section
                key={section.id}
                id={`guide-section-${section.id}`}
                data-section-id={section.id}
                tabIndex={-1}
                aria-labelledby={`brutal-${section.id}-heading`}
                className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5 focus-visible:outline-none"
              >
                <SubHeading id={`brutal-${section.id}-heading`} className={section.level === 3 ? 'text-base font-bold text-slate-100' : 'text-lg font-bold text-white'}>{section.heading}</SubHeading>
                {section.epistemicLabel && EPISTEMIC_LABEL_LABELS[section.epistemicLabel] && (
                  <p data-voice={section.epistemicLabel} className={`inline-flex w-fit items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${SECTION_VOICE_STYLES[section.epistemicLabel] ?? 'border-white/15 bg-white/5 text-slate-400'}`}>{EPISTEMIC_LABEL_LABELS[section.epistemicLabel]}</p>
                )}
                {/* The chapter's verified clip plays here when the chapter has
                    one; chapters past the uploads name that honestly instead. */}
                {(section.level ?? 2) === 2 && (
                  <HandbookChapterVideo
                    guideId={(guide as { id: string }).id}
                    chapter={manuscriptChapterNumber(section.heading)}
                    hasBody={bodyPresence.get(section.id) ?? sectionHasBody(section)}
                  />
                )}
                {rendered}
              </section>
            );
          })}
        </div>
      )}

      <section aria-labelledby="flip-heading" className="space-y-3 rounded-2xl border border-emerald-300/25 bg-emerald-300/[0.04] p-5">
        {/* §67: pivot metadata is optional and editorial-authored. With no
            pivot on file the neutral recognition→recovery line stays here —
            Builder never writes production pivot copy. */}
        <h2 id="flip-heading" className="text-lg font-bold text-white">{pivot?.heading ?? 'Okay. What do I do instead?'}</h2>
        {pivot && <p className="text-sm leading-relaxed text-slate-300">{pivot.body}</p>}
        {recovery ? (
          <button type="button" onClick={() => onOpenRecovery(recovery.slug)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-800 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
            Open the recovery guide: {recovery.title} <HeartHandshake size={15} aria-hidden="true" />
          </button>
        ) : (
          <p className="text-sm text-slate-300">A recovery counterpart for this guide is still being written. The pattern page and its related practices are the honest next step for now.</p>
        )}
        <p className="text-xs leading-relaxed text-slate-500">{ACCOUNTABILITY_LINE}</p>
      </section>

      {patterns.length > 0 && (
        <section aria-labelledby="brutal-patterns-heading" className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5">
          <h2 id="brutal-patterns-heading" className="text-lg font-bold text-white">The pattern behind the satire</h2>
          <ul className="flex flex-wrap gap-2">
            {patterns.map((pattern) => (
              <li key={pattern.id}>
                <button type="button" onClick={() => onOpenPattern(pattern.slug)} className="min-h-11 rounded-xl border border-white/10 px-3 text-sm text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{pattern.title}</button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500">The factual, non-satirical description lives on the pattern page — satire is never used as explanation.</p>
        </section>
      )}
    </main>
  );
}
