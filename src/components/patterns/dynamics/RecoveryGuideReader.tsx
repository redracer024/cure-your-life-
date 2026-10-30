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
} from '../../../lib/patterns/catalog';
import type { BrutalGuide, ContentSections } from '../../../lib/patterns/canonicalPattern';
import {
  buildGuideChapters,
  hasOwnChapterNumber,
  sectionBlocks,
  shouldRenderChapterCards,
} from '../../../lib/patterns/guideChapters';
import { resolveGuideDisplayStatus } from '../../../lib/patterns/editorialPromotion';
import { getDraftBrutalGuideForPattern, getDraftRecoveryGuideBySlug } from '../../../lib/patterns/draftRegistry';
import { PracticeLinkList } from './PracticeLinks';
import { ACCOUNTABILITY_LINE, EPISTEMIC_LABEL_LABELS } from '../../../lib/patterns/taxonomy';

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
  /** Editorial preview: allows rendering an unpublished draft with honest badges. Never set in production paths. */
  preview?: boolean;
  /** Ledger stage label for the preview badge (Draft / Needs review / ...). Resolved by the parent from the editorial ledger. */
  stageLabel?: string;
  /** Section to land on after a Brutal → Recovery switch (§11, §16). */
  initialSectionId?: string | null;
  /** Opened by the Brutal ⇄ Recovery switch: restore where this mode was left. */
  resumeAtSavedPosition?: boolean;
}

export function RecoveryGuideReader({ slug, onBack, onOpenBrutal, onOpenPattern, onNavigate, preview = false, stageLabel = 'Draft', initialSectionId = null, resumeAtSavedPosition = false }: RecoveryGuideReaderProps) {
  // The synchronous draft lookup returns only what the DEV-guarded loader has
  // already parsed; production builds never populate it.
  const draftGuide = getDraftRecoveryGuideBySlug(slug);
  const guide = preview ? (getRecoveryGuideBySlug(slug) ?? draftGuide) : getRecoveryGuideBySlug(slug);
  // Editorial preview resolves the pattern behind a draft guide without the
  // published-only filter; production keeps the published-only resolution.
  const patterns = useMemo(
    () => (guide ? (preview ? guide.patternIds.map((id) => getPatternById(id)).filter((pattern): pattern is NonNullable<typeof pattern> => pattern !== null) : getPatternsForGuide(guide)) : []),
    [guide, preview],
  );

  const [initialApplied, setInitialApplied] = useState(false);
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
  useEffect(() => {
    if (!guide || !activeSectionId) return;
    writeGuideSectionUrlState(guide.slug, 'recovery', activeSectionId);
  }, [guide, activeSectionId]);

  // Land on the section the reviewed link selected (§16): focus first so the
  // keyboard/AT position follows, then scroll — respecting reduced motion.
  useEffect(() => {
    // A restored reading position outranks the mapped counterpart section.
    if (!initialSectionId || resumeAtSavedPosition || initialApplied) return;
    const element = document.getElementById(`guide-section-${initialSectionId}`);
    if (!element) return;
    setInitialApplied(true);
    const reduce = isBrowserRuntime() && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.focus({ preventScroll: true });
    element.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, [initialSectionId, initialApplied, resumeAtSavedPosition]);

  if (!guide || (!guide.published && !preview)) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6 md:p-10">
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
  const draftBrutal = preview
    ? guide.patternIds.map((id) => getDraftBrutalGuideForPattern(id)).find((candidate): candidate is NonNullable<typeof candidate> => candidate !== null) ?? null
    : null;
  const brutal = guide.published ? publishedBrutal : draftBrutal ?? publishedBrutal;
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
    <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <AppBackButton onBack={onBack} label="All patterns" ariaLabel="Back to previous view" />

      <header className="space-y-3">
        <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-emerald-300"><HeartHandshake size={14} aria-hidden="true" /> Recovery guide</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">{guide.title}</h1>
        {guide.subtitle && <p className="max-w-2xl text-sm text-slate-300">{guide.subtitle}</p>}
        {guideVoiceLine && <p className="text-[10px] uppercase tracking-wider text-slate-500">{guideVoiceLine}</p>}
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">Core theme: {guide.coreTheme}</p>
        <p className="text-xs leading-relaxed text-slate-500">Recovery here is not a straight line and not a finish line. Setbacks are part of the shape of this, not a verdict.</p>
        {(() => {
          // Central display rule: published runtime recovery guides never render
          // Draft/review-pending language from stale seed import metadata.
          const display = resolveGuideDisplayStatus({ published: guide.published, contentStatus: guide.contentStatus });
          return !preview && display.reviewPending ? <p className="text-xs text-slate-500">Draft — editorial review pending.</p> : null;
        })()}
        {preview && (
          <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-200">
            <span className="rounded-full border border-emerald-300/40 bg-emerald-300/10 px-2.5 py-1">{stageLabel}</span>
            {!guide.published && <span className="rounded-full border border-emerald-300/40 px-2.5 py-1">Not published</span>}
          </p>
        )}
        {animal && <p className="text-xs text-slate-500">{animal.displayName} — {animal.description}</p>}
      </header>

      <GuideModeToggle
        mode="recovery"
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
      {!brutal && (
        <p className="rounded-xl border border-dashed border-amber-300/25 p-3 text-xs leading-relaxed text-slate-400">
          The satirical counterpart for this guide is not available yet, so that side of the switch has nothing to open.
        </p>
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
              className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-5 focus-visible:outline-none"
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
              <GuideSectionBody section={chapter.lead} />
              <div className="space-y-2 border-t border-white/5 pt-2">
                {noteAffordance(chapter.lead)}
                {/* A title-echo heading no longer gets a card of its own, but its
                    Field Notes must stay reachable: same section id, same store,
                    and any note already written there is shown back. */}
                {chapter.echoes.map((echo) => {
                  const stored = storedNotes.filter((note) => note.sectionId === echo.id);
                  return (
                    <div key={`echo-note-${echo.id}`} className="space-y-1 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Notes on the guide heading</p>
                      {stored.length > 0 && (
                        <ul data-field-notes-for={echo.id} className="space-y-1 text-xs leading-relaxed text-slate-400">
                          {stored.map((note) => <li key={note.id}>{note.note}</li>)}
                        </ul>
                      )}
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
                  <div className="pt-1">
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
