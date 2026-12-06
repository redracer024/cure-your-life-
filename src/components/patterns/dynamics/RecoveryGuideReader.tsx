import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HeartHandshake, Skull } from 'lucide-react';
import type { TabType } from '../../../hooks/useDictionaryNavigation';
import { AppBackButton } from '../../common/AppBackButton';
import { GuideModeToggle } from '../../common/GuideModeToggle';
import { useActiveSection } from '../../../hooks/useActiveSection';
import { useGuideReaderPosition } from '../../../hooks/useGuideReaderPosition';
import { getLastBrutalOrigin, resolveReverseToggleTarget } from '../../../lib/guideLinks/resolve';
import { resolveLinkPatternId } from '../../../lib/guideLinks/registry';
import { writeGuideSectionUrlState } from '../../../lib/guideMode/guideUrlState';
import { settleAfterScroll } from '../../../lib/guideMode/scrollSettle';
import { FIELD_NOTE_MAX_LENGTH, listFieldNotes, saveFieldNote, type FieldNoteRecord } from '../../../lib/guideMode/fieldNotesStorage';
import { useAuth } from '../../../context/AuthContext';
import { resolveListOwner } from '../../../lib/storage/ownerScopedStorage';
import { isBrowserRuntime } from '../../../lib/env';
import {
  getAnimalById,
  getBrutalGuideForPattern,
  getPatternById,
  getPatternsForGuide,
  getRecoveryGuideBySlug,
  isSeedFixtureGuide,
} from '../../../lib/patterns/catalog';
import type { BrutalGuide, ContentSections } from '../../../lib/patterns/canonicalPattern';
import { GuideTableBlock } from './GuideTableBlock';
// The same sheet the satire reader uses: Continuous view is the edition's paper
// with the manuscript flowing down it.
import './reading-paper.css';
import {
  buildGuideChapters,
  chapterBodyPresence,
  hasOwnChapterNumber,
  manuscriptChapterNumber,
  sectionBlocks,
  sectionHasBody,
  shouldRenderChapterCards,
  type GuideChapterGroup,
} from '../../../lib/patterns/guideChapters';
import { handbookEditionLabelFor } from '../../../lib/patterns/handbookEditions';
import { HandbookChapterVideo } from '../../media/ChapterVideo';
import { resolveGuideDisplayStatus, REVIEW_PENDING_STAGE_LABELS } from '../../../lib/patterns/editorialPromotion';
import { getDraftBrutalGuideForPattern, getDraftRecoveryGuideBySlug } from '../../../lib/patterns/draftRegistry';
import { useDraftHandbookRecords } from '../../../hooks/useDraftHandbookRecords';
import { PracticeLinkList } from './PracticeLinks';
import { ACCOUNTABILITY_LINE, EPISTEMIC_LABEL_LABELS } from '../../../lib/patterns/taxonomy';

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** "Chapter 3: Stop Saying Yes…" → "Stop Saying Yes…" (visible chip label only). */
function chapterChipLabel(heading: string): string {
  return heading.replace(/^\s*chapter\s+\d+\s*:?\s*/i, '').trim() || heading;
}

/**
 * The chapter card currently being read, measured from scroll geometry.
 *
 * Deliberately NOT the shared section observer: that observer's reading band
 * sits above the point a chapter jump lands on (the sticky mode switch and the
 * `scroll-mt` offset push the card's top below it), so a jump would leave the
 * PREVIOUS chapter marked current. Measuring "the last card whose top has
 * passed the reading line" is correct for both a jump and a slow scroll, and it
 * only re-renders when the chapter actually changes.
 */
function useActiveChapter(chapters: readonly GuideChapterGroup[] | null): string | null {
  const [activeId, setActiveId] = useState<string | null>(null);
  useEffect(() => {
    if (!chapters || chapters.length === 0) {
      setActiveId(null);
      return;
    }
    const firstCard = document.getElementById(`guide-section-${chapters[0].lead.id}`);
    // The app shell owns the scroll container; `main` is the chapter list.
    // Measure against the container that actually scrolls (content taller
    // than its box), not merely the first ancestor with overflow set: an
    // unbounded overflow-auto main reports a reading line deep in the
    // document and pins the navigator on the introduction. The shell box may
    // hide its overflow while still being the scroller, so bounded height —
    // not the overflow value — decides.
    let scroller: HTMLElement | null = firstCard?.parentElement ?? null;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 4)) {
      scroller = scroller.parentElement;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      const viewportTop = scroller ? scroller.getBoundingClientRect().top : 0;
      const height = scroller ? scroller.clientHeight : window.innerHeight;
      const readingLine = viewportTop + height * 0.33;
      let current = chapters[0].lead.id;
      for (const chapter of chapters) {
        const element = document.getElementById(`guide-section-${chapter.lead.id}`);
        if (element && element.getBoundingClientRect().top <= readingLine) current = chapter.lead.id;
      }
      // Equality bail-out: no re-render on every scroll frame of a long guide.
      setActiveId((previous) => (previous === current ? previous : current));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    // Capture phase: scroll does not bubble, but it is observable here.
    document.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    };
  }, [chapters]);
  return activeId;
}

interface ChapterNavProps {
  chapters: readonly GuideChapterGroup[];
  /** Lead section id of the card currently being read, or null. */
  activeChapterId: string | null;
  onJump: (chapter: GuideChapterGroup) => void;
}

/**
 * Compact chapter navigator for the long-form Recovery reader.
 *
 * A single "Jump to chapter" menu — no horizontal strip, so there is no
 * scrollable row competing with the prose and nothing that can cover chapter
 * text, Field Notes, or practices. Entries are derived from the parsed chapter
 * groups (manuscript numbers, introduction labeled separately); nothing here
 * names a chapter. The native select keeps keyboard and AT behavior with no
 * custom key handling; the chapter being read is the selected option.
 */
function ChapterNav({ chapters, activeChapterId, onJump }: ChapterNavProps) {
  const selectedId = chapters.some((chapter) => chapter.lead.id === activeChapterId)
    ? (activeChapterId as string)
    : chapters[0].lead.id;
  return (
    <nav aria-label="Chapters" data-chapter-nav className="space-y-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2.5">
      <label htmlFor="guide-chapter-jump" className="block text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">Jump to chapter</label>
      <select
        id="guide-chapter-jump"
        data-chapter-nav-select
        value={selectedId}
        onChange={(event) => {
          const chapter = chapters.find((candidate) => candidate.lead.id === event.target.value);
          if (chapter) onJump(chapter);
        }}
        className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-xs leading-tight text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
      >
        {chapters.map((chapter) => {
          const optionLabel = chapter.kind === 'opening'
            ? (/^\s*introduction\b/i.test(chapter.lead.heading) ? chapter.lead.heading : `Introduction \u2014 ${chapter.lead.heading}`)
            : `Chapter ${chapter.number} \u2014 ${chapterChipLabel(chapter.lead.heading)}`;
          return (
            <option
              key={chapter.lead.id}
              value={chapter.lead.id}
              data-chapter-nav-entry={chapter.kind === 'chapter' ? chapter.number : undefined}
              data-chapter-nav-intro={chapter.kind === 'opening' ? 'true' : undefined}
              aria-label={chapter.lead.heading}
            >
              {optionLabel}
            </option>
          );
        })}
      </select>
    </nav>
  );
}

/** Stable-environment timestamp rendering: fixed locale/calendar, UTC clock. */
const NOTE_TIME_FORMAT = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });

/** ISO timestamp → readable UTC label; a malformed date renders nothing. */
function formatNoteTimestamp(iso: string): string | null {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : NOTE_TIME_FORMAT.format(new Date(ms));
}

interface FieldNoteReadBackProps {
  sectionId: string;
  notes: readonly FieldNoteRecord[];
}

/**
 * Read-back for ONE section id: the notes already stored under that exact id by
 * the current owner, most recent first by each note's saved-at timestamp so a
 * note added later in the same session stays where a later reload will keep it.
 * Notes never re-parse user text — React text nodes, never
 * dangerouslySetInnerHTML — and an unusable timestamp renders nothing. Renders
 * nothing at all when the section has no stored notes, so empty sections stay
 * visually quiet.
 */
function FieldNoteReadBack({ sectionId, notes }: FieldNoteReadBackProps) {
  if (notes.length === 0) return null;
  const ordered = [...notes]
    // Stable sort: notes with equal or missing timestamps keep their loaded
    // order, and storage is never rewritten.
    .sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
  return (
    <ul
      data-field-notes-for={sectionId}
      aria-label="Saved field notes"
      className="space-y-1.5 text-xs leading-relaxed text-slate-300"
    >
      {ordered.map((note) => {
        const formatted = formatNoteTimestamp(note.createdAt);
        return (
          <li key={note.id} data-field-note-id={note.id} className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
            <p className="whitespace-pre-wrap break-words">{note.note}</p>
            {formatted && (
              <time
                dateTime={note.createdAt}
                title={`Saved ${NOTE_TIME_FORMAT.format(new Date(Date.parse(note.createdAt)))} (UTC)`}
                className="mt-1 block text-[10px] font-mono uppercase tracking-wider text-slate-500"
              >
                {formatted} UTC
              </time>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const TOOL_LABELS: Record<string, { label: string; tab: TabType }> = {
  'guided-practices': { label: 'Guided Practices', tab: 'guidedPractices' },
  'event-reflection': { label: 'Event Reflection', tab: 'eventReflection' },
  'message-lab': { label: 'Message Lab', tab: 'messageLab' },
  'journal': { label: 'Journal', tab: 'journal' },
  'attachment-dynamics': { label: 'Attachment Dynamics', tab: 'attachment' },
  'relationship-timeline': { label: 'Relationship Timeline', tab: 'relationshipTimeline' },
};

/** Ordered body blocks for one parsed section (shared by chapter cards and subsections). */
function GuideSectionBody({ section }: { section: ContentSections }) {
  const rendered: React.ReactNode[] = [];
  let bulletRun: string[] = [];
  const flushBulletRun = () => {
    if (bulletRun.length > 0) {
      rendered.push(
        <ul key={`bullets-${rendered.length}`} className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
          {bulletRun.map((bullet, bulletIndex) => <li key={bulletIndex}>{bullet}</li>)}
        </ul>,
      );
      bulletRun = [];
    }
  };
  sectionBlocks(section).forEach((block, blockIndex) => {
    if (block.kind === 'bullet') {
      bulletRun.push(block.text);
      return;
    }
    flushBulletRun();
    // A table keeps its columns (the appendix comparison is the joke);
    // every other block prints its text.
    if (block.kind === 'table') {
      rendered.push(
        <React.Fragment key={`table-${blockIndex}`}>
          <GuideTableBlock rows={block.rows} />
        </React.Fragment>,
      );
      return;
    }
    rendered.push(<p key={`p-${blockIndex}`} className="text-sm leading-relaxed text-slate-300">{block.text}</p>);
  });
  flushBulletRun();
  return <>{rendered}</>;
}

interface FieldNoteAffordanceProps {
  section: ContentSections;
  editing: boolean;
  text: string;
  saved: boolean;
  canSave: boolean;
  /** Overrides the idle button text when two affordances sit in one card. */
  label?: string;
  onStart: () => void;
  onChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

/**
 * One Field Note affordance, bound to exactly ONE section id — the same id the
 * flat reader used, so chapter grouping never reassigns or hides stored notes.
 */
function FieldNoteAffordance({ section, editing, text, saved, canSave, label, onStart, onChange, onSave, onCancel }: FieldNoteAffordanceProps) {
  if (!editing) {
    return (
      <button
        type="button"
        onClick={onStart}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[11px] text-slate-400 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
      >
        {label ?? (saved ? 'Add another field note' : 'Add Field Note')}
        {saved && <span className="text-emerald-300">· saved</span>}
      </button>
    );
  }
  return (
    <div className="space-y-2">
      <label className="block space-y-1 text-xs text-slate-300">
        <span>Field note for “{section.heading}”</span>
        <textarea
          value={text}
          onChange={(event) => onChange(event.target.value)}
          rows={2}
          maxLength={FIELD_NOTE_MAX_LENGTH}
          aria-label={`Field note for ${section.heading}`}
          className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!canSave}
          onClick={onSave}
          className="min-h-10 rounded-lg bg-cyan-800 px-4 text-xs font-bold text-white disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          Save field note
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-10 rounded-lg border border-white/15 px-4 text-xs text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

interface RecoveryGuideReaderProps {
  slug: string;
  onBack: () => void;
  onOpenBrutal: (slug: string, options?: { sectionId?: string | null; preview?: boolean; resume?: boolean }) => void;
  onOpenPattern: (slug: string) => void;
  onNavigate: (tab: TabType) => void;
  /** Opened from the editorial drafts section — an accent only. Unpublished
   * manuscripts are readable in every build; this flag never gates them. */
  preview?: boolean;
  /** Ledger stage label for the manuscript's badge (Draft / Needs review / ...). Resolved by the parent from the editorial ledger. */
  stageLabel?: string;
  /** Section to land on after a Brutal → Recovery switch (§11, §16). */
  initialSectionId?: string | null;
  /** Opened by the Brutal ⇄ Recovery switch: restore where this mode was left. */
  resumeAtSavedPosition?: boolean;
  /** Back-button label: the originating pattern title when opened from a pattern tab. */
  backLabel?: string;
  /** Live section report for a hosting two-view flow (view switches keep the chapter). */
  onActiveSectionChange?: (sectionId: string | null) => void;
  /**
   * Whether reading here should own the guide view URL state. The pattern page
   * tracks ?guide/?section; the Handbook Library opens the same reader inside
   * its own room and leaves that URL alone.
   */
  trackUrl?: boolean;
  /** False when the host already renders the Back control above this reader
   * (the Handbook Library room does), so the same affordance is not printed
   * twice in one scroll view. */
  showBack?: boolean;
}

export function RecoveryGuideReader({ showBack = true, slug, onBack, onOpenBrutal, onOpenPattern, onNavigate, preview = false, stageLabel = 'Draft', initialSectionId = null, resumeAtSavedPosition = false, backLabel, onActiveSectionChange, trackUrl = true }: RecoveryGuideReaderProps) {
  // Readability is not approval: the published record wins, otherwise the
  // registered draft of this slug is readable — in every build.
  const draftLoad = useDraftHandbookRecords();
  const draftGuide = getDraftRecoveryGuideBySlug(slug);
  const guide = getRecoveryGuideBySlug(slug) ?? draftGuide;
  // The pattern behind an unpublished guide resolves without the published-only
  // filter (the guide names the pattern; the pattern's own status is separate).
  const patterns = useMemo(
    () => (guide ? guide.patternIds.map((id) => getPatternById(id)).filter((pattern): pattern is NonNullable<typeof pattern> => pattern !== null) : []),
    [guide, draftLoad.version],
  );

  const [initialApplied, setInitialApplied] = useState(false);
  // While the landing jump is still travelling, the trackers report every
  // chapter the smooth scroll passes through. Propagating those would remount
  // this reader (the host keys it by chapter) mid-flight and strand it on an
  // intermediate chapter instead of the landing. Suppress reports until the
  // jump has had time to settle; afterwards tracking resumes normally.
  const landingSettled = useRef(true);
  // The landing watch is released on unmount only (see the landing effect).
  const settleCleanup = useRef<null | (() => void)>(null);
  useEffect(() => () => settleCleanup.current?.(), []);
  // §68: optional Field Note entry — explicit saves only, no gamification.
  const auth = useAuth();
  const owner = React.useMemo(
    () => resolveListOwner(auth.authResolved, auth.authUser),
    [auth.authResolved, auth.authUser],
  );
  const [noteSectionId, setNoteSectionId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteStatus, setNoteStatus] = useState<string | null>(null);
  const [savedNotes, setSavedNotes] = useState<Set<string>>(new Set());
  // Notes already stored against a section id. Loaded read-only, and only for
  // chapter-card guides, so a note written before this presentation existed can
  // be seen again (see the opening-heading affordance below).
  const [storedNotes, setStoredNotes] = useState<FieldNoteRecord[]>([]);
  const noteAffordance = (section: ContentSections, label?: string) => (
    <FieldNoteAffordance
      section={section}
      editing={noteSectionId === section.id}
      text={noteSectionId === section.id ? noteText : ''}
      saved={savedNotes.has(section.id)}
      label={label}
      canSave={Boolean(owner) && noteText.trim().length > 0}
      onStart={() => { setNoteSectionId(section.id); setNoteStatus(null); setNoteText(''); }}
      onChange={setNoteText}
      onCancel={() => { setNoteSectionId(null); setNoteText(''); }}
      onSave={() => {
        if (!owner || !linkPatternId) return;
        const saved = saveFieldNote(owner, {
          patternId: linkPatternId,
          guideMode: 'recovery',
          sectionId: section.id,
          note: noteText,
        });
        if (saved.status === 'saved') {
          setSavedNotes((previous) => new Set(previous).add(section.id));
          // Keep the visible list honest within this session; a reload re-reads
          // the same owner-scoped store instead of trusting local state.
          setStoredNotes((previous) => [...previous, saved.note]);
          setNoteText('');
          setNoteSectionId(null);
          setNoteStatus('Field note saved on this device. Only you can see it.');
        } else {
          setNoteStatus(`Field note was not saved (${saved.status}).`);
        }
      }}
    />
  );
  const sectionIds = useMemo(() => (guide ? guide.sections.map((section) => section.id) : []), [guide]);
  // A chapter lead answers for its whole chapter: imported prose usually sits
  // in the level-3 subsections under the "Chapter N" heading.
  const bodyPresence = useMemo(() => chapterBodyPresence(guide?.sections ?? []), [guide]);
  // Notes stored under ONE section id used by the read-back lists below.
  const storedNotesFor = (sectionId: string) => storedNotes.filter((note) => note.sectionId === sectionId);
  // Read-back block for one section: the stored notes under its exact id, plus
  // — only while its editor is open with nothing stored yet — an honest empty
  // state. Sections a reader is not currently writing in show no extra UI.
  const readBackFor = (section: ContentSections) => {
    const stored = storedNotesFor(section.id);
    return (
      <>
        <FieldNoteReadBack sectionId={section.id} notes={stored} />
        {noteSectionId === section.id && stored.length === 0 && (
          <p className="text-[11px] leading-relaxed text-slate-500">
            No field notes here yet. Anything you save stays only on this device.
          </p>
        )}
      </>
    );
  };
  const activeSectionId = useActiveSection(sectionIds);
  const linkPatternId = guide ? resolveLinkPatternId(guide.patternIds) : null;
  // Chapter cards for the long-form pilot (see ./guideChapters): one card per
  // manuscript chapter, its `###` subsections inside it. Guides outside the
  // explicit opt-in keep the existing per-section cards untouched.
  const chapters = useMemo(
    () => (guide && shouldRenderChapterCards(guide) ? buildGuideChapters(guide.sections, { title: guide.title, subtitle: guide.subtitle }) : null),
    [guide],
  );
  // Read-only: never writes. Skipped entirely for guides outside the chapter
  // pilot, whose rendering is unchanged.
  useEffect(() => {
    if (!owner || !linkPatternId || !chapters) {
      setStoredNotes([]);
      return;
    }
    const result = listFieldNotes(owner, { patternId: linkPatternId, guideMode: 'recovery' });
    setStoredNotes(result.status === 'loaded' ? result.notes : []);
  }, [owner, linkPatternId, chapters]);
  // Which card the reader is in, for the navigator's aria-current.
  const activeChapterId = useActiveChapter(chapters);
  const jumpToChapter = (chapter: GuideChapterGroup) => {
    const element = document.getElementById(`guide-section-${chapter.lead.id}`);
    if (!element) return;
    // Keyboard and AT position follow the jump, not just the visual scroll.
    element.focus({ preventScroll: true });
    element.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  };

  // Where the person actually stopped, saved per pattern + mode. This is what
  // the Brutal/Recovery switch restores, instead of a guessed section id.
  useGuideReaderPosition({
    enabled: Boolean(guide),
    owner,
    guideKey: linkPatternId ?? guide?.slug ?? null,
    mode: 'recovery',
    resume: resumeAtSavedPosition,
    fallbackSectionId: initialSectionId,
    sectionIds,
  });

  // Keep ?section= current while reading (deep link / restore after navigation).
  // Chapter-card guides name the CHAPTER the navigator shows: the shared section
  // observer reports the previous section right after a jump, so using it here
  // would advertise a chapter one behind the one on screen.
  useEffect(() => {
    if (!guide || !landingSettled.current) return;
    const target = activeChapterId ?? activeSectionId;
    if (!target) return;
    if (trackUrl) writeGuideSectionUrlState(guide.slug, 'recovery', target);
    onActiveSectionChange?.(target);
  }, [guide, activeSectionId, activeChapterId, onActiveSectionChange, trackUrl]);

  // Land on the section the reviewed link selected (§16): focus first so the
  // keyboard/AT position follows, then scroll — respecting reduced motion.
  useEffect(() => {
    // A restored reading position outranks the mapped counterpart section.
    if (!initialSectionId || resumeAtSavedPosition || initialApplied) return;
    const element = document.getElementById(`guide-section-${initialSectionId}`);
    if (!element) return;
    setInitialApplied(true);
    landingSettled.current = false;
    // No effect cleanup for this watch: the setInitialApplied above re-renders
    // and re-runs this effect, and a cleanup here would cancel the settle
    // before it fires. The browser's own scrollend completes it; the helper's
    // timer is the fallback, and unmount releases both.
    settleCleanup.current?.();
    settleCleanup.current = settleAfterScroll(() => {
      landingSettled.current = true;
    });
    const reduce = isBrowserRuntime() && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.focus({ preventScroll: true });
    element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, [initialSectionId, initialApplied, resumeAtSavedPosition]);

  if (!guide) {
    return (
      <main data-reader-skin="paper" className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6 md:p-10">
        <AppBackButton onBack={onBack} ariaLabel="Back to previous view" />
        <p role="status" className="rounded-xl border border-white/10 p-4 text-sm text-slate-400">This guide is not available yet.</p>
      </main>
    );
  }

  const animal = guide.animalId ? getAnimalById(guide.animalId) : null;
  // Recovery -> Brutal: the central derived lookup resolves each linked pattern
  // through guide.patternIds[] (an explicit pattern.brutalGuideId still wins when
  // it names a published guide). Reading the pointer directly here missed every
  // published brutal guide whose canonical record carries no pointer.
  const publishedBrutal = patterns
    .map((pattern) => getBrutalGuideForPattern(pattern))
    .find((candidate): candidate is BrutalGuide => candidate !== null) ?? null;
  // Editorial preview: an UNPUBLISHED guide switches to its own draft
  // counterpart first, because that pair is what is under review; a published
  // counterpart that merely shares a pattern must not replace it. Published
  // guides use the published lookup above.
  const draftBrutal =
    guide.patternIds.map((id) => getDraftBrutalGuideForPattern(id)).find((candidate): candidate is NonNullable<typeof candidate> => candidate !== null) ?? null;
  const brutal = guide.published ? publishedBrutal ?? draftBrutal : draftBrutal ?? publishedBrutal;
  // One voice line per guide, in the header — not a caption repeated under
  // every section.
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
        <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-emerald-300"><HeartHandshake size={14} aria-hidden="true" /> Recovery guide</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">{guide.title}</h1>
        {guide.subtitle && <p className="max-w-2xl text-sm text-slate-300">{guide.subtitle}</p>}
        {/* Which edition this is, when the guide id has more than one on disk.
            Same resolution the registry enforces, so the label and the served
            manuscript cannot disagree. */}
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
            Demo fixture: this short sample proves the reading architecture. The full guide manuscript exists and is working through editorial review — nothing here is the complete guide.
          </p>
        )}
        {guideVoiceLine && <p className="text-[10px] uppercase tracking-wider text-slate-500">{guideVoiceLine}</p>}
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">Core theme: {guide.coreTheme}</p>
        <p className="text-xs leading-relaxed text-slate-500">Recovery here is not a straight line and not a finish line. Setbacks are part of the shape of this, not a verdict.</p>
        {(() => {
          // Central display rule: published runtime recovery guides never render
          // Draft/review-pending language from stale seed import metadata. An
          // unpublished guide states its real stage and publication status in
          // every build.
          const display = resolveGuideDisplayStatus({ published: guide.published, contentStatus: guide.contentStatus });
          if (!display.unpublished) return null;
          return (
            <p data-handbook-status="recovery" className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-200">
              <span className="rounded-full border border-emerald-300/40 bg-emerald-300/10 px-2.5 py-1">{stageLabel}</span>
              {REVIEW_PENDING_STAGE_LABELS.has(stageLabel) && <span className="rounded-full border border-emerald-300/40 px-2.5 py-1">Editorial review required</span>}
              <span className="rounded-full border border-emerald-300/40 px-2.5 py-1">Not published</span>
            </p>
          );
        })()}
        {animal && <p className="text-xs text-slate-500">{animal.displayName} — {animal.description}</p>}
        {/* In-header, in-flow switch: Satire is this guide's other view. It is
            not sticky, so it can never cover chapter text, Field Notes, or
            practices while reading. */}
        <GuideModeToggle
          mode="recovery"
          sticky={false}
          onChange={(next) => {
          if (next !== 'brutal' || !brutal) return;
          const linkPatternId = resolveLinkPatternId(guide.patternIds);
          const resolution = linkPatternId
            ? resolveReverseToggleTarget({
                patternId: linkPatternId,
                activeSectionId,
                sourceSectionIds: sectionIds,
                targetSectionIds: brutal.sections.map((section) => section.id),
                lastBrutalOriginId: getLastBrutalOrigin(linkPatternId),
              })
            : { targetSectionId: brutal.sections[0]?.id ?? null, strategy: 'top' as const, consideredSectionIds: [] };
          onOpenBrutal(brutal.slug, { sectionId: resolution.targetSectionId, preview: !brutal.published, resume: true });
        }}
        />
      </header>
      {!brutal && (
        <p className="rounded-xl border border-dashed border-amber-300/25 p-3 text-xs leading-relaxed text-slate-400">
          The satirical counterpart for this guide is not available yet, so that side of the switch has nothing to open.
        </p>
      )}

      {/* Chapter-card guides only: the flat published reader keeps its own layout. */}
      {chapters && (
        <ChapterNav chapters={chapters} activeChapterId={activeChapterId} onJump={jumpToChapter} />
      )}

      {chapters ? (
        <div className="space-y-5">
          {chapters.map((chapter) => (
            <section
              key={chapter.lead.id}
              id={`guide-section-${chapter.lead.id}`}
              data-section-id={chapter.lead.id}
              data-guide-chapter={chapter.kind === 'chapter' ? chapter.number : undefined}
              data-guide-opening={chapter.kind === 'opening' ? 'true' : undefined}
              tabIndex={-1}
              aria-labelledby={`recovery-${chapter.lead.id}-heading`}
              className="scroll-mt-24 space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5 focus-visible:outline-none"
            >
              {/* A heading that only echoed the title/subtitle keeps its id here
                  so deep links, saved reading positions, and older Field Notes
                  still resolve — without becoming an empty card. */}
              {chapter.anchors.map((anchorId) => (
                <span
                  key={anchorId}
                  id={`guide-section-${anchorId}`}
                  data-section-id={anchorId}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="block h-0"
                />
              ))}
              <div className="flex flex-wrap items-center gap-2">
                {chapter.kind === 'chapter' && !hasOwnChapterNumber(chapter.lead.heading) && (
                  <span className="grid h-7 w-7 place-items-center rounded-full border border-emerald-300/30 text-xs font-bold text-emerald-200" aria-hidden="true">{chapter.number}</span>
                )}
                <h2 id={`recovery-${chapter.lead.id}-heading`} className={chapter.kind === 'opening' ? 'text-base font-bold text-white' : 'text-lg font-bold text-white'}>{chapter.lead.heading}</h2>
                {chapter.lead.arcStage && <span className="rounded-full border border-emerald-300/25 px-2 py-0.5 text-[10px] uppercase tracking-wider text-emerald-200">{chapter.lead.arcStage.replace(/-/g, ' ')}</span>}
              </div>
              {/* The chapter's verified clip plays here when the chapter has
                  one; chapters past the uploads name that honestly instead. */}
              <HandbookChapterVideo
                guideId={(guide as { id: string }).id}
                chapter={manuscriptChapterNumber(chapter.lead.heading)}
                hasBody={chapter.sections.some((candidate) => sectionHasBody(candidate))}
              />
              <GuideSectionBody section={chapter.lead} />
              <div className="space-y-2 border-t border-white/5 pt-2">
                {readBackFor(chapter.lead)}
                {noteAffordance(chapter.lead)}
                {/* A title-echo heading no longer gets a card of its own, but its
                    Field Notes must stay reachable: same section id, same store,
                    and any note already written there is shown back. */}
                {chapter.echoes.map((echo) => {
                  const stored = storedNotesFor(echo.id);
                  return (
                    <div key={`echo-note-${echo.id}`} className="space-y-1 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Notes on the guide heading</p>
                      {readBackFor(echo)}
                      {noteAffordance(echo, stored.length > 0 ? 'Add another note on the guide heading' : 'Add a note on the guide heading')}
                    </div>
                  );
                })}
              </div>
              {chapter.sections.slice(1).map((sub) => (
                <section
                  key={sub.id}
                  id={`guide-section-${sub.id}`}
                  data-section-id={sub.id}
                  data-subsection-of={chapter.lead.id}
                  tabIndex={-1}
                  aria-labelledby={`recovery-${sub.id}-heading`}
                  className="space-y-2 border-t border-white/5 pt-3 focus-visible:outline-none"
                >
                  <h3 id={`recovery-${sub.id}-heading`} className="text-sm font-bold uppercase tracking-wider text-emerald-100/90">{sub.heading}</h3>
                  <GuideSectionBody section={sub} />
                  <div className="space-y-1 pt-1">
                    {readBackFor(sub)}
                    {noteAffordance(sub)}
                  </div>
                </section>
              ))}
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {guide.sections.map((section, index) => (
            <section
              key={section.id}
              id={`guide-section-${section.id}`}
              data-section-id={section.id}
              tabIndex={-1}
              aria-labelledby={`recovery-${section.id}-heading`}
              className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5 focus-visible:outline-none"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-full border border-emerald-300/30 text-xs font-bold text-emerald-200" aria-hidden="true">{index + 1}</span>
                <h2 id={`recovery-${section.id}-heading`} className="text-lg font-bold text-white">{section.heading}</h2>
                {section.arcStage && <span className="rounded-full border border-emerald-300/25 px-2 py-0.5 text-[10px] uppercase tracking-wider text-emerald-200">{section.arcStage.replace(/-/g, ' ')}</span>}
              </div>
              {(section.level ?? 2) === 2 && (
                <HandbookChapterVideo
                  guideId={(guide as { id: string }).id}
                  chapter={manuscriptChapterNumber(section.heading)}
                  hasBody={bodyPresence.get(section.id) ?? sectionHasBody(section)}
                />
              )}
              <GuideSectionBody section={section} />
              <div className="border-t border-white/5 pt-2">
                {noteAffordance(section)}
              </div>
            </section>
          ))}
        </div>
      )}

      {noteStatus && (
        <p role="status" className="rounded-xl border border-white/10 p-3 text-xs text-slate-300">{noteStatus}</p>
      )}

      {/* Real practice links: the guide's stable practice ids resolve to their
          library records and open that exact practice — no repeated generic
          button, and nothing starts automatically. */}
      <PracticeLinkList
        practiceIds={guide.relatedPracticeIds}
        title="Practices that pair with this"
        headingId="recovery-practices-heading"
        description="Each opens its own practice — the copy here is not a substitute for it."
        onBrowseAll={() => onNavigate('guidedPractices')}
      />

      {guide.relatedToolIds.length > 0 && (
        <section aria-labelledby="recovery-tools-heading" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-5">
          <h2 id="recovery-tools-heading" className="text-lg font-bold text-white">Keep working on it</h2>
          <ul className="flex flex-wrap gap-2">
            {guide.relatedToolIds.map((toolId) => {
              const tool = TOOL_LABELS[toolId];
              if (!tool) return null;
              return (
                <li key={toolId}>
                  <button type="button" onClick={() => onNavigate(tool.tab)} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{tool.label}</button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="recovery-patterns-heading" className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5">
        <h2 id="recovery-patterns-heading" className="text-lg font-bold text-white">The pattern this works with</h2>
        <ul className="flex flex-wrap gap-2">
          {patterns.map((pattern) => (
            <li key={pattern.id}>
              <button type="button" onClick={() => onOpenPattern(pattern.slug)} className="min-h-11 rounded-xl border border-white/10 px-3 text-sm text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{pattern.title}</button>
            </li>
          ))}
        </ul>
      </section>

      {brutal && (
        <section aria-labelledby="recovery-brutal-heading" className="space-y-2 rounded-2xl border border-amber-300/20 bg-amber-300/[0.03] p-5">
          <h2 id="recovery-brutal-heading" className="flex items-center gap-2 text-lg font-bold text-white"><Skull size={16} className="text-amber-300" /> The satirical counterpart</h2>
          <p className="text-sm text-slate-400">Recognition through exaggeration — clearly labeled satire.</p>
          <button type="button"          onClick={() => onOpenBrutal(brutal.slug, { preview: !brutal.published })} className="min-h-11 rounded-xl border border-amber-300/30 px-4 text-xs font-bold uppercase tracking-wider text-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
            Open “{brutal.title}”
          </button>
        </section>
      )}

      <p className="text-xs leading-relaxed text-slate-500">{ACCOUNTABILITY_LINE}</p>
    </main>
  );
}
