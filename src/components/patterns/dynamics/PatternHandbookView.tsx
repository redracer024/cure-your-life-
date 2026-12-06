import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { TabType } from '../../../hooks/useDictionaryNavigation';
import { AppBackButton } from '../../common/AppBackButton';
import { HandbookViewSwitch, type HandbookView } from './HandbookViewSwitch';
import { SatireGate } from './SatireGate';
import { BrutalGuideReader } from './BrutalGuideReader';
import { RecoveryGuideReader } from './RecoveryGuideReader';
import { SynthesisBookReader, recoveryFooterNote, type HandbookReaderConfig } from '../../../satire/SynthesisBookReader';
import { readPlace, storageScopeForGuide, writePlace } from '../../../satire/bookPrefs';
import { readGuideViewUrlState } from '../../../lib/guideMode/guideUrlState';
import { initialHandbookView, writeHandbookViewChoice } from '../../../lib/guideMode/handbookView';
import {
  getBrutalGuideBySlug,
  getPatternById,
  getPatternBySlug,
  getPatternsForGuide,
  isSeedFixtureGuide,
  getBrutalGuideForPattern,
  getRecoveryGuideBySlug,
  getRecoveryGuideForPattern,
} from '../../../lib/patterns/catalog';
import { getDraftBrutalGuideBySlug, getDraftBrutalGuideForPattern, getDraftRecoveryGuideBySlug, getDraftRecoveryGuideForPattern } from '../../../lib/patterns/draftRegistry';
import { useDraftHandbookRecords } from '../../../hooks/useDraftHandbookRecords';
import { useSatireAcknowledgement } from '../../../hooks/useSatireAcknowledgement';
import { buildGuideChapters } from '../../../lib/patterns/guideChapters';
import { handbookEditionLabelFor } from '../../../lib/patterns/handbookEditions';
import { getGuidePivot, resolveLinkPatternId } from '../../../lib/guideLinks/registry';
import { getLastBrutalOrigin, recordBrutalOrigin, resolveReverseToggleTarget, resolveToggleTarget } from '../../../lib/guideLinks/resolve';
import type { BrutalGuide, RecoveryGuide } from '../../../lib/patterns/canonicalPattern';

export type HandbookOrigin = { patternSlug: string; tab: 'satire' | 'recovery' };

interface PatternHandbookViewProps {
  mode: 'brutal' | 'recovery';
  slug: string;
  preview?: boolean;
  stageLabel?: string;
  initialSectionId?: string | null;
  resume?: boolean;
  /** Where Back returns: the originating pattern tab. */
  origin: HandbookOrigin;
  /** The responsive default: paged book on desktop, continuous on phones. */
  defaultView: HandbookView;
  onBack: () => void;
  /** Satire <-> recovery switch that stays inside this handbook flow. */
  onSwitchMode: (
    next: 'brutal' | 'recovery',
    slug: string,
    options?: { sectionId?: string | null; preview?: boolean; resume?: boolean },
  ) => void;
  onOpenPattern: (slug: string) => void;
  onNavigate: (tab: TabType) => void;
  /** Reports Book <-> Continuous switches so the host can keep the default. */
  onViewChange?: (next: HandbookView) => void;
}

type ResolvedGuide = { guide: BrutalGuide | RecoveryGuide; published: boolean } | null;

/** Published first, then the readable draft of the same slug. Readability is
 * not approval: the returned `published` flag is the record's real structural
 * status, and the caller renders its editorial stage beside it. */
function resolveGuide(mode: 'brutal' | 'recovery', slug: string): ResolvedGuide {
  if (mode === 'brutal') {
    const published = getBrutalGuideBySlug(slug);
    if (published) return { guide: published, published: true };
    const draft = getDraftBrutalGuideBySlug(slug);
    return draft ? { guide: draft as BrutalGuide, published: false } : null;
  }
  const published = getRecoveryGuideBySlug(slug);
  if (published) return { guide: published, published: true };
  const draft = getDraftRecoveryGuideBySlug(slug);
  return draft ? { guide: draft as RecoveryGuide, published: false } : null;
}

/** A section id's chapter lead: the card that carries it in both views. */
function chapterLeadFor(
  guide: { sections: readonly { id: string }[]; title: string; subtitle?: string },
  sectionId: string | null,
): string | null {
  if (!sectionId) return null;
  const groups = buildGuideChapters(guide.sections as never, { title: guide.title, subtitle: guide.subtitle });
  for (const group of groups) {
    if (group.lead.id === sectionId) return group.lead.id;
    if (group.sections.some((section) => section.id === sectionId)) return group.lead.id;
    if (group.anchors.includes(sectionId)) return group.lead.id;
  }
  return null;
}

function headingFor(
  guide: { sections: readonly { id: string; heading: string }[] } | null,
  sectionId: string | null,
): string | null {
  if (!guide || !sectionId) return null;
  return guide.sections.find((section) => section.id === sectionId)?.heading ?? null;
}

export function PatternHandbookView({
  mode,
  slug,
  preview = false,
  stageLabel = 'Draft',
  initialSectionId = null,
  resume = false,
  origin,
  defaultView,
  onBack,
  onSwitchMode,
  onOpenPattern,
  onNavigate,
  onViewChange,
}: PatternHandbookViewProps) {
  // Same default and same stored choice as the Handbook Library reader: an
  // explicit switch on either entry path is honored on both.
  const [view, setView] = useState<HandbookView>(() => defaultView ?? initialHandbookView());
  // The chapter both views stand on: a lead section id valid in the
  // manuscript, hence in the paged book (chapter key) and the continuous
  // reader (section anchor) alike.
  const [chapterKey, setChapterKey] = useState<string | null>(initialSectionId);
  const [landed, setLanded] = useState<string | null>(null);
  // Remounts the continuous reader when the VIEW asks it to land somewhere
  // (book → continuous, deep link). The reader's own scrolling reports sections
  // back through `chapterKey`; re-keying on that would tear the reader down
  // mid-jump and undo the scroll, so the key ignores it.
  const [readerNonce, setReaderNonce] = useState(0);
  // The section the VIEW asked the reader to land on. Deliberately separate
  // from `chapterKey` (the section the reader reports while scrolling): feeding
  // a reported section back as a landing request would cancel the reader's own
  // jump — select a chapter and a reported section would scroll it away again.
  const [landingSection, setLandingSection] = useState<string | null>(initialSectionId ?? null);
  useEffect(() => {
    setLandingSection(initialSectionId ?? null);
  }, [initialSectionId]);
  // A mode switch opens the counterpart manuscript: the previous landing note
  // names the wrong guide, so it clears until the next view switch.
  useEffect(() => {
    setLanded(null);
  }, [mode, slug]);

  // Drafts load through a shared lazy chunk; `draftLoad.version` is the memo
  // dependency that re-resolves once the manuscripts are parsed.
  const draftLoad = useDraftHandbookRecords();
  const resolved = useMemo(
    () => resolveGuide(mode, slug),
    [mode, slug, draftLoad.version],
  );
  const guide = resolved?.guide ?? null;
  const originPattern = getPatternBySlug(origin.patternSlug) ?? null;

  const guideId = useMemo(() => {
    if (!guide) return null;
    return (guide as { id?: unknown }).id as string | undefined ?? null;
  }, [guide]);

  // Satire is acknowledged once per MANUSCRIPT, not once per mounted view: the
  // paged book and the continuous reader are two settings of the same
  // manuscript, and the Handbook Library is the same reader through another
  // door. Switching views (or arriving from the other entry point) after
  // acknowledging therefore does not ask again; a different satire manuscript
  // is still gated. Recovery never consults this.
  const { acknowledged: satireAcknowledged, acknowledge: acknowledgeSatireNotice } =
    useSatireAcknowledgement(guideId);

  // A chapter deep link (Media tab chapter rows, cross-book jumps) opens the
  // book ON that chapter: the paged reader restores from the stored place,
  // so the targeted chapter is written before it mounts. Plain opens
  // (no chapterKey) never touch the reader's saved place.
  const deepLinkWritten = useRef(false);
  useEffect(() => {
    if (deepLinkWritten.current || !guide || !guideId) return;
    if (view === 'book' && chapterKey) {
      writePlace({ chapterKey, unit: 0 }, storageScopeForGuide(guideId));
      deepLinkWritten.current = true;
    }
  }, [view, chapterKey, guide, guideId]);

  // Counterpart for the mode switch, resolved exactly like the continuous
  // readers resolve it (published first, then the readable draft of the same
  // pattern).
  const counterpart = useMemo(() => {
    if (!guide) return null;
    const patternIds = [...guide.patternIds];
    const patterns = patternIds
      .map((id) => getPatternById(id))
      .filter((pattern): pattern is NonNullable<typeof pattern> => pattern !== null);
    if (mode === 'brutal') {
      const published = patterns
        .map((pattern) => getRecoveryGuideForPattern(pattern))
        .find((candidate): candidate is RecoveryGuide => candidate !== null) ?? null;
      const draft = patternIds
        .map((id) => getDraftRecoveryGuideForPattern(id))
        .find((candidate): candidate is NonNullable<typeof candidate> => candidate !== null) ?? null;
      // An unpublished guide's own draft counterpart is the pairing; published
      // guides keep the published pairing and only fall back to a draft when
      // no approved counterpart exists yet.
      const found = (guide as BrutalGuide).published ? published ?? draft : draft ?? published;
      return found ? { slug: found.slug, published: found.published !== false, guide: found } : null;
    }
    const published = patterns
      .map((pattern) => getBrutalGuideForPattern(pattern))
      .find((candidate): candidate is BrutalGuide => candidate !== null) ?? null;
    const draft = patternIds
      .map((id) => getDraftBrutalGuideForPattern(id))
      .find((candidate): candidate is NonNullable<typeof candidate> => candidate !== null) ?? null;
    const found = (guide as RecoveryGuide).published ? published ?? draft : draft ?? published;
    return found ? { slug: found.slug, published: found.published !== false, guide: found } : null;
  }, [guide, mode, draftLoad.version]);

  const switchView = useCallback(
    (next: HandbookView) => {
      if (next !== view) writeHandbookViewChoice(next);
      if (next === view || !guide || !guideId) {
        setView(next);
        return;
      }
      if (next === 'book') {
        // Continuous -> book: the reader's live section becomes the book's
        // chapter. The URL already tracks it (both readers write ?section=).
        const live = chapterKey ?? readGuideViewUrlState().section ?? initialSectionId;
        const lead = chapterLeadFor(guide as never, live) ?? live;
        if (lead) {
          writePlace({ chapterKey: lead, unit: 0 }, storageScopeForGuide(guideId));
          setChapterKey(lead);
          const heading = headingFor(guide as never, lead);
          setLanded(`Book view · ${heading ?? lead}`);
        }
      } else {
        // Book -> continuous: the stored book place becomes the section the
        // continuous reader lands on.
        const stored = readPlace(storageScopeForGuide(guideId));
        const lead = stored?.chapterKey ?? chapterKey ?? initialSectionId;
        if (lead) {
          setChapterKey(lead);
          setLandingSection(lead);
          const heading = headingFor(guide as never, lead);
          setLanded(`Continuous view · ${heading ?? lead}`);
        }
        setReaderNonce((nonce) => nonce + 1);
      }
      setView(next);
      onViewChange?.(next);
    },
    [view, guide, guideId, chapterKey, initialSectionId, onViewChange],
  );

  const handleActiveSection = useCallback((sectionId: string | null) => {
    setChapterKey((current) => (current === sectionId ? current : sectionId));
  }, []);

  const switchModeInFlow = useCallback(
    (nextMode: 'brutal' | 'recovery', targetSlug: string, options?: { sectionId?: string | null; preview?: boolean; resume?: boolean }) => {
      // Carry the chapter across the mode switch, like the in-reader toggles.
      onSwitchMode(nextMode, targetSlug, options);
    },
    [onSwitchMode],
  );

  const bookConfig = useMemo<HandbookReaderConfig | null>(() => {
    if (!guide || !guideId) return null;
    const tone = mode === 'brutal' ? 'satire' : 'recovery';
    const published = (guide as { published?: boolean }).published === true;
    const demo = isSeedFixtureGuide(guide as never);
    const title = (guide as { title: string }).title;
    const pivot = mode === 'brutal' ? getGuidePivot(resolveLinkPatternId([...guide.patternIds]) ?? '') : null;
    void pivot;
    // A guide id with more than one manuscript on disk names the edition it
    // serves in the imprint, from the same resolution the registry enforces.
    const edition = handbookEditionLabelFor(guideId);
    const editionNote = edition ? ` · ${edition.toLowerCase()}` : '';
    return {
      contentType: mode === 'brutal' ? 'brutal-guide' : 'recovery-guide',
      guideId,
      tone,
      editionEnabled: false,
      // The Martyr lab films stay lab-only; this reader uses the verified
      // handbook clip program, which resolves per chapter below.
      filmsEnabled: false,
      stageLabel: published ? undefined : stageLabel,
      backHref: '/patterns',
      onBack,
      draft: !published,
      imprint:
        (tone === 'recovery'
          ? demo
            ? 'Recovery handbook · demo fixture'
            : published
              ? 'Recovery handbook · direct guidance'
              : `Recovery handbook · direct guidance · ${stageLabel.toLowerCase()}`
          : demo
            ? 'Facing-page edition · satire · demo fixture'
            : published
              ? 'Facing-page edition · satire'
              : `Facing-page edition · satire · ${stageLabel.toLowerCase()}`) + editionNote,
      footerNote:
        demo
          ? `Demo fixture: a short sample of ${title}, set into pages. The full handbook manuscript exists and is working through editorial review — this sample is not the complete guide.`
          : tone === 'recovery'
            ? recoveryFooterNote(title)
            : `The ${title} manuscript, set into pages. Satire throughout: it exaggerates a pattern on purpose so it is easier to recognize.`,
      links: originPattern
        ? [{ href: '/patterns', label: `Pattern: ${originPattern.title}`, onOpen: onBack }]
        : [],
      companion: counterpart
        ? {
            href: `/patterns`,
            label: `Companion: ${(counterpart.guide as { title: string }).title}`,
            onOpen: () => {
              // Map the current chapter across to the counterpart manuscript.
              const linkPatternId = resolveLinkPatternId([...guide.patternIds]);
              const live = chapterKey ?? readGuideViewUrlState().section ?? null;
              if (mode === 'brutal' && linkPatternId) {
                if (live) recordBrutalOrigin(linkPatternId, live);
                const resolution = resolveToggleTarget({
                  patternId: linkPatternId,
                  fromMode: 'brutal',
                  activeSectionId: live,
                  targetSectionIds: (counterpart.guide as RecoveryGuide).sections.map((section) => section.id),
                  sourceSectionIds: (guide as BrutalGuide).sections.map((section) => section.id),
                });
                switchModeInFlow('recovery', counterpart.slug, { sectionId: resolution.targetSectionId, preview: !counterpart.published, resume: false });
                setChapterKey(resolution.targetSectionId);
                return;
              }
              if (mode === 'recovery' && linkPatternId) {
                const resolution = resolveReverseToggleTarget({
                  patternId: linkPatternId,
                  activeSectionId: live,
                  sourceSectionIds: (guide as RecoveryGuide).sections.map((section) => section.id),
                  targetSectionIds: (counterpart.guide as BrutalGuide).sections.map((section) => section.id),
                  lastBrutalOriginId: getLastBrutalOrigin(linkPatternId),
                });
                switchModeInFlow('brutal', counterpart.slug, { sectionId: resolution.targetSectionId, preview: !counterpart.published, resume: false });
                setChapterKey(resolution.targetSectionId);
                return;
              }
              switchModeInFlow(mode === 'brutal' ? 'recovery' : 'brutal', counterpart.slug, { preview: !counterpart.published });
            },
          }
        : null,
    };
  }, [guide, guideId, mode, onBack, originPattern, counterpart, chapterKey, switchModeInFlow]);

  const backLabel = originPattern ? `Back to ${originPattern.title} (${origin.tab})` : 'Back';

  return (
    // The app's content region clips its children (`overflow-hidden`) and each
    // page supplies its own scroller. Without this one, a long handbook in
    // Continuous view was painted past the fold and could not be read at all.
    <div className="flex-1 min-h-0 w-full overflow-y-auto">
      {/* Same single bar as the Handbook Library reader: Back, the view switch
          and the landing note on one line, so the book gets the height. */}
      <div className="handbook-reader-head">
        <AppBackButton onBack={onBack} label={originPattern?.title ?? 'Pattern'} ariaLabel={backLabel} />
        <HandbookViewSwitch view={view} onChange={switchView} />
        {landed && (
          <p role="status" data-handbook-landing className="handbook-reader-landed">
            {landed}
          </p>
        )}
      </div>
      {view === 'book' ? (
        mode === 'brutal' && !satireAcknowledged ? (
          <div className="px-4 py-4 sm:px-6">
            <SatireGate onAcknowledge={acknowledgeSatireNotice} />
          </div>
        ) : bookConfig ? (
          <React.Fragment key={`book-${guideId}-${chapterKey ?? 'start'}`}>
            <SynthesisBookReader config={bookConfig} />
          </React.Fragment>
        ) : (
          <main className="mx-auto w-full max-w-3xl space-y-4">
            <p role="status" className="rounded-xl border border-white/10 p-4 text-sm text-slate-400">
              Setting the chapter into pages…
            </p>
          </main>
        )
      ) : mode === 'brutal' ? (
        <React.Fragment key={`continuous-brutal-${slug}-${readerNonce}`}>
        <BrutalGuideReader
          slug={slug}
          preview={preview}
          stageLabel={stageLabel}
          initialSectionId={landingSection}
          // The mapped counterpart section is only a FALLBACK: a reader coming
          // back through the mode switch gets the paragraph they actually
          // stopped at. Suppressing resume whenever a chapter key existed
          // landed them on the mapped heading instead of their place.
          resumeAtSavedPosition={resume}
          backLabel={originPattern?.title ?? 'All patterns'}
          onActiveSectionChange={handleActiveSection}
          onBack={onBack}
          onOpenRecovery={(recoverySlug, options) => switchModeInFlow('recovery', recoverySlug, options)}
          onOpenPattern={onOpenPattern}
          onNavigate={onNavigate}
        />
        </React.Fragment>
      ) : (
        <React.Fragment key={`continuous-recovery-${slug}-${readerNonce}`}>
        <RecoveryGuideReader
          slug={slug}
          preview={preview}
          stageLabel={stageLabel}
          initialSectionId={landingSection}
          // The mapped counterpart section is only a FALLBACK: a reader coming
          // back through the mode switch gets the paragraph they actually
          // stopped at. Suppressing resume whenever a chapter key existed
          // landed them on the mapped heading instead of their place.
          resumeAtSavedPosition={resume}
          backLabel={originPattern?.title ?? 'All patterns'}
          onActiveSectionChange={handleActiveSection}
          onBack={onBack}
          onOpenBrutal={(brutalSlug, options) => switchModeInFlow('brutal', brutalSlug, options)}
          onOpenPattern={onOpenPattern}
          onNavigate={onNavigate}
        />
        </React.Fragment>
      )}
    </div>
  );
}
