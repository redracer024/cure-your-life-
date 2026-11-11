import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { TabType } from '../../../hooks/useDictionaryNavigation';
import { AppBackButton } from '../../common/AppBackButton';
import { HandbookViewSwitch, type HandbookView } from './HandbookViewSwitch';
import { BrutalGuideReader } from './BrutalGuideReader';
import { RecoveryGuideReader } from './RecoveryGuideReader';
import { SynthesisBookReader, recoveryFooterNote, type HandbookReaderConfig } from '../../../satire/SynthesisBookReader';
import { readPlace, storageScopeForGuide, writePlace } from '../../../satire/bookPrefs';
import { readGuideViewUrlState } from '../../../lib/guideMode/guideUrlState';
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
import { buildGuideChapters } from '../../../lib/patterns/guideChapters';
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

function defaultViewForViewport(): HandbookView {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    // Mirrors the book's own single/mobile breakpoint: below it the phone
    // gets the continuous reader, at/above it the paged book.
    if (window.matchMedia('(max-width: 899px)').matches) return 'continuous';
  }
  return 'book';
}

type ResolvedGuide = { guide: BrutalGuide | RecoveryGuide; published: boolean } | null;

function resolveGuide(mode: 'brutal' | 'recovery', slug: string, preview: boolean): ResolvedGuide {
  if (mode === 'brutal') {
    const published = getBrutalGuideBySlug(slug);
    if (published) return { guide: published, published: true };
    if (preview) {
      const draft = getDraftBrutalGuideBySlug(slug);
      if (draft) return { guide: draft as BrutalGuide, published: false };
    }
    return null;
  }
  const published = getRecoveryGuideBySlug(slug);
  if (published) return { guide: published, published: true };
  if (preview) {
    const draft = getDraftRecoveryGuideBySlug(slug);
    if (draft) return { guide: draft as RecoveryGuide, published: false };
  }
  return null;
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
  const [view, setView] = useState<HandbookView>(() => defaultView ?? defaultViewForViewport());
  // The chapter both views stand on: a lead section id valid in the
  // manuscript, hence in the paged book (chapter key) and the continuous
  // reader (section anchor) alike.
  const [chapterKey, setChapterKey] = useState<string | null>(initialSectionId);
  const [landed, setLanded] = useState<string | null>(null);
  // A mode switch opens the counterpart manuscript: the previous landing note
  // names the wrong guide, so it clears until the next view switch.
  useEffect(() => {
    setLanded(null);
  }, [mode, slug]);

  const resolved = useMemo(() => resolveGuide(mode, slug, preview), [mode, slug, preview]);
  const guide = resolved?.guide ?? null;
  const originPattern = getPatternBySlug(origin.patternSlug) ?? null;

  const guideId = useMemo(() => {
    if (!guide) return null;
    return (guide as { id?: unknown }).id as string | undefined ?? null;
  }, [guide]);

  // Counterpart for the mode switch, resolved exactly like the continuous
  // readers resolve it (published first, the draft pair under preview).
  const counterpart = useMemo(() => {
    if (!guide) return null;
    const patternIds = [...guide.patternIds];
    const patterns = preview
      ? patternIds
          .map((id) => getPatternById(id))
          .filter((pattern): pattern is NonNullable<typeof pattern> => pattern !== null)
      : getPatternsForGuide(guide as never);
    if (mode === 'brutal') {
      const published = patterns
        .map((pattern) => getRecoveryGuideForPattern(pattern))
        .find((candidate): candidate is RecoveryGuide => candidate !== null) ?? null;
      const draft = preview
        ? patternIds
            .map((id) => getDraftRecoveryGuideForPattern(id))
            .find((candidate): candidate is NonNullable<typeof candidate> => candidate !== null) ?? null
        : null;
      const found = (guide as BrutalGuide).published ? published : draft ?? published;
      return found ? { slug: found.slug, preview: !found.published, guide: found } : null;
    }
    const published = patterns
      .map((pattern) => getBrutalGuideForPattern(pattern))
      .find((candidate): candidate is BrutalGuide => candidate !== null) ?? null;
    const draft = preview
      ? patternIds
          .map((id) => getDraftBrutalGuideForPattern(id))
          .find((candidate): candidate is NonNullable<typeof candidate> => candidate !== null) ?? null
      : null;
    const found = (guide as RecoveryGuide).published ? published : draft ?? published;
    return found ? { slug: found.slug, preview: !found.published, guide: found } : null;
  }, [guide, mode, preview]);

  const switchView = useCallback(
    (next: HandbookView) => {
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
          const heading = headingFor(guide as never, lead);
          setLanded(`Continuous view · ${heading ?? lead}`);
        }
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
    return {
      contentType: mode === 'brutal' ? 'brutal-guide' : 'recovery-guide',
      guideId,
      tone,
      editionEnabled: false,
      filmsEnabled: false,
      backHref: '/patterns',
      onBack,
      draft: !published,
      imprint:
        tone === 'recovery'
          ? demo
            ? 'Recovery handbook · demo fixture'
            : published
              ? 'Recovery handbook · direct guidance'
              : 'Recovery handbook · direct guidance · draft'
          : demo
            ? 'Facing-page edition · satire · demo fixture'
            : published
              ? 'Facing-page edition · satire'
              : 'Facing-page edition · satire · draft',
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
                switchModeInFlow('recovery', counterpart.slug, { sectionId: resolution.targetSectionId, preview: counterpart.preview, resume: false });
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
                switchModeInFlow('brutal', counterpart.slug, { sectionId: resolution.targetSectionId, preview: counterpart.preview, resume: false });
                setChapterKey(resolution.targetSectionId);
                return;
              }
              switchModeInFlow(mode === 'brutal' ? 'recovery' : 'brutal', counterpart.slug, { preview: counterpart.preview });
            },
          }
        : null,
    };
  }, [guide, guideId, mode, onBack, originPattern, counterpart, chapterKey, switchModeInFlow]);

  const backLabel = originPattern ? `Back to ${originPattern.title} (${origin.tab})` : 'Back';

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 p-4 sm:p-6 md:p-10">
      <div className="flex flex-wrap items-center gap-2">
        <AppBackButton onBack={onBack} label={originPattern?.title ?? 'Pattern'} ariaLabel={backLabel} />
      </div>
      <HandbookViewSwitch view={view} onChange={switchView} />
      {landed && (
        <p role="status" data-handbook-landing className="rounded-xl border border-white/10 p-3 text-xs text-slate-300">
          {landed}
        </p>
      )}
      {view === 'book' ? (
        bookConfig ? (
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
        <React.Fragment key={`continuous-${slug}-${chapterKey ?? 'start'}`}>
        <BrutalGuideReader
          slug={slug}
          preview={preview}
          stageLabel={stageLabel}
          initialSectionId={chapterKey ?? initialSectionId}
          resumeAtSavedPosition={resume && !chapterKey}
          backLabel={originPattern?.title ?? 'All patterns'}
          onActiveSectionChange={handleActiveSection}
          onBack={onBack}
          onOpenRecovery={(recoverySlug, options) => switchModeInFlow('recovery', recoverySlug, options)}
          onOpenPattern={onOpenPattern}
          onNavigate={onNavigate}
        />
        </React.Fragment>
      ) : (
        <React.Fragment key={`continuous-${slug}-${chapterKey ?? 'start'}`}>
        <RecoveryGuideReader
          slug={slug}
          preview={preview}
          stageLabel={stageLabel}
          initialSectionId={chapterKey ?? initialSectionId}
          resumeAtSavedPosition={resume && !chapterKey}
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
