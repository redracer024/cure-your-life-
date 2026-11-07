import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { SubjectMedia } from '../../media/SubjectMedia';
import { getManifestByContent } from '../../../data/mediaManifest';
import { PatternCartoon } from '../PatternCartoon';
import type { TabType } from '../../../hooks/useDictionaryNavigation';
import { AppBackButton } from '../../common/AppBackButton';
import { OriginBackButton } from '../../common/OriginBackButton';
import { noteLeavingCurrentDoor, registerCurrentDoor } from '../../../lib/navigation/explorationOrigin';
import { PatternPrevNext } from './PatternPrevNext';
import { getGuideMode, isGuideModeExplicit, setGuideMode } from '../../../lib/guideMode/guideMode';
import {
  getPatternNavContext,
  rememberPatternNavContext,
  resolveAdjacentPatterns,
  subscribePatternNavContext,
} from '../../../lib/patterns/patternNavigation';
import { useAuth } from '../../../context/AuthContext';
import { resolveListOwner } from '../../../lib/storage/ownerScopedStorage';
import {
  getAnimalById,
  getBrutalGuideForPattern,
  getPatternBySlug,
  getRelatedPatterns,
  getRecoveryGuideForPattern,
} from '../../../lib/patterns/catalog';
import { resolveSourceAnimalForPattern } from '../../../lib/patterns/seed/sourceAnimals';
import { evaluatePatternCompleteness } from '../../../lib/patterns/contentCompleteness';
import { getRelationsForPattern } from '../../../lib/patterns/relationshipGraph';
import { getDraftBrutalGuideForPattern, getDraftRecoveryGuideForPattern } from '../../../lib/patterns/draftRegistry';
import { EDITORIAL_STAGE_LABELS, resolveGuideDisplayStatus, REVIEW_PENDING_STAGES } from '../../../lib/patterns/editorialPromotion';
import { isPatternSaved, savePattern, unsavePattern } from '../../../lib/patterns/savedPatternStorage';
import { ACCOUNTABILITY_LINE, PATTERN_FAMILIES } from '../../../lib/patterns/taxonomy';
import { getAdjacentLenses } from '../../../lib/patterns/lensChips';
import { genresForPattern } from '../../../lib/patterns/genreBrowse';
import { PatternMediaHub } from './PatternMediaHub';
import { LensChip } from '../../common/LensChip';
import { ConnectionChipRow } from '../../common/ConnectionChipRow';
import { getPatternBodyLinkChips } from '../../../lib/connections/pageConnections';
import { openDoor } from '../../../lib/navigation/doorNavigation';
import { ReflectionQuestionSlot } from '../../journal/ReflectionPrompt';
import { PATTERNS_DATA } from '../../../data/patterns';
import { CLINICAL_OVERLAP_GENERIC_COPY } from '../../../lib/patterns/canonicalPattern';
import {
  PATTERN_DETAIL_TABS,
  PatternDetailTabBar,
  PatternDraftStatusBanner,
  UnderstandTab,
  WittyTab,
  BrutalTab,
  RecoveryTab,
  PracticeTab,
  RelatedTab,
  type PatternDetailTab,
} from './PatternDetailTabs';

const TOOL_LABELS: Record<string, { label: string; tab: TabType }> = {
  'guided-practices': { label: 'Guided Practices', tab: 'guidedPractices' },
  'event-reflection': { label: 'Event Reflection', tab: 'eventReflection' },
  'message-lab': { label: 'Message Lab', tab: 'messageLab' },
  'journal': { label: 'Journal', tab: 'journal' },
  'attachment-dynamics': { label: 'Attachment Dynamics', tab: 'attachment' },
  'relationship-timeline': { label: 'Relationship Timeline', tab: 'relationshipTimeline' },
};

interface PatternDynamicsDetailProps {
  slug: string;
  onBack: () => void;
  onOpenPattern: (slug: string) => void;
  onOpenBrutal: (slug: string, options?: { preview?: boolean; sectionId?: string | null; resume?: boolean }) => void;
  onOpenRecovery: (slug: string, options?: { preview?: boolean; sectionId?: string | null; resume?: boolean }) => void;
  onNavigate: (tab: TabType) => void;
  /** Editorial preview: renders an unpublished draft pattern with honest badges. Never set in production paths. */
  preview?: boolean;
  /** Back-button label: family name when entered from a family, or a browse-all label. Preserves the entry context; never browser history. */
  backLabel?: string;
  /** Opens the genre view for one of this pattern's handbook genres. */
  onOpenGenre?: (genreId: string) => void;
}

export function PatternDynamicsDetail({ slug, onBack, onOpenPattern, onOpenBrutal, onOpenRecovery, onNavigate, preview = false, backLabel, onOpenGenre }: PatternDynamicsDetailProps) {
  const pattern = getPatternBySlug(slug);
  // §37: development shows ALL canonical records; production keeps the
  // published-only rule. preview=true is the explicit editorial preview path
  // (same visibility a DEV library card already grants in development).
  const devUnlocked = import.meta.env.DEV && !preview;
  const auth = useAuth();
  const owner = resolveListOwner(auth.authResolved, auth.authUser);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const saved = useMemo(() => (owner && pattern ? isPatternSaved(owner, pattern.id) : false), [owner, pattern, savedNote]);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState('');
  // §2: default tab follows the default mode (brutal) only in spirit — the
  // page still opens on Understand for a first-time reader, and switches to a
  // guide tab only once the user has explicitly chosen a mode.
  const [tab, setTab] = useState<PatternDetailTab>(() =>
    isGuideModeExplicit() ? (getGuideMode() === 'recovery' ? 'recovery' : 'brutal') : 'understand',
  );
  const navContext = useSyncExternalStore(subscribePatternNavContext, getPatternNavContext, getPatternNavContext);
  const patternId = pattern?.id ?? null;
  const adjacent = useMemo(
    () =>
      patternId
        ? resolveAdjacentPatterns(patternId)
        : { previous: null, next: null, usingCanonicalOrder: true, sourceType: 'canonical' as const },
    [patternId, navContext],
  );

  // The pattern page declares itself as the current exploration door so any
  // page opened from here can offer "← Back to <pattern>" (Parts XXX–XXXII).
  useEffect(() => {
    registerCurrentDoor(pattern ? { type: 'pattern', id: pattern.slug, label: pattern.title } : null);
    return () => registerCurrentDoor(null);
  }, [pattern]);

  if (!pattern || (!pattern.published && !preview && !devUnlocked)) {
    return (
      <main className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6 md:p-10">
        <AppBackButton onBack={onBack} ariaLabel="Back to previous view" />
      </main>
    );
  }

  const runtimeRecovery = getRecoveryGuideForPattern(pattern);
  // The imported handbook pairs are the content this page exists to open, so a
  // pattern whose pair is still unpublished in the runtime catalog resolves it
  // from the draft registry instead of saying "still being written". The
  // registry is populated ONLY by the DEV-guarded loader (see draftRegistry),
  // so a production build resolves exactly what it did before: published
  // guides, or an honest empty state. `preview` keeps its meaning — an explicit
  // editorial-preview entry renders the same records with ledger badges.
  const allowDraftGuides = import.meta.env.DEV || preview;
  const recovery = runtimeRecovery ?? (allowDraftGuides ? getDraftRecoveryGuideForPattern(pattern.id) : null);
  const related = getRelatedPatterns(pattern);
  const animal = pattern.animals.length > 0 ? getAnimalById(pattern.animals[0] ?? '') : null;
  // Editorial preview only: a draft guide paired to this pattern resolves from
  // the draft registry (source of truth: the imported handbook file), never
  // from the published catalog. Returns null in production builds by
  // construction (registry is only populated by the DEV-guarded loader).
  const draftBrutal = allowDraftGuides ? getDraftBrutalGuideForPattern(pattern.id) : null;
  const brutal = getBrutalGuideForPattern(pattern) ?? draftBrutal;
  // Source-animal metadata (fictional metaphor from the raw inventory).
  const sourceAnimal = animal ?? resolveSourceAnimalForPattern(pattern.id);
  const relations = getRelationsForPattern(pattern.id);
  // Typed adjacent lenses (§31): other content classes that point at this
  // pattern. Published-only registries today, so this can be empty — chips are
  // never invented to fill a category.
  const adjacentLenses = getAdjacentLenses(pattern.id);
  // Body & symptom doors (Part XXVIII): a canonical pattern carries no symptom
  // labels of its own, so the authored legacy entry (when one is linked) is
  // the only truthful source. Its labels are resolved EXACTLY against the real
  // symptom registry — nothing is inferred, and when nothing resolves the row
  // is absent rather than padded.
  const legacyEntry = useMemo(
    () => (pattern?.legacyPatternId ? PATTERNS_DATA.find((entry) => entry.id === pattern.legacyPatternId) ?? null : null),
    [pattern?.legacyPatternId],
  );
  const bodyLinkChips = useMemo(
    () => (legacyEntry ? getPatternBodyLinkChips(legacyEntry) : []),
    [legacyEntry],
  );
  const completeness = evaluatePatternCompleteness(pattern, { hasSourceAnimal: Boolean(sourceAnimal) });
  // The crosslink requires the classic entry to actually be registered, not
  // just linked: a needs-review DEV-preview classic (self-abandoner) leaves
  // production with the honest no-classic empty states instead of a dead end.
  const hasLegacyEntry = legacyEntry !== null;
  const classicLabel = hasLegacyEntry ? 'Open classic pattern entry' : null;
  // The authored witty tone layer belongs to this pattern's classic record; it
  // renders inside the Witty tab rather than sending the reader elsewhere.
  const wittyProfile = legacyEntry?.wittyProfile ?? null;
  const openClassic = () => onNavigate('patterns');

  // Where a previous/next jump should land: a guide or media tab the reader
  // is already in wins; otherwise the explicitly chosen global mode;
  // otherwise Understand.
  const tabForNavigation = (): PatternDetailTab => {
    if (tab === 'brutal' || tab === 'recovery' || tab === 'media') return tab;
    if (isGuideModeExplicit()) return getGuideMode() === 'recovery' ? 'recovery' : 'brutal';
    return 'understand';
  };

  const handleOpenNeighbor = (slug: string) => {
    setTab(tabForNavigation());
    noteLeavingCurrentDoor();
    onOpenPattern(slug);
  };

  // Selecting a guide tab IS choosing that view of the pattern (§24): the
  // global mode follows so the next pattern opens in the same mode.
  const handleTabChange = (next: PatternDetailTab) => {
    setTab(next);
    if (next === 'brutal') setGuideMode('brutal', true);
    else if (next === 'recovery') setGuideMode('recovery', true);
  };

  // Related-lens browsing order: ‹ Previous / Next › walks the relation set.
  const handleOpenRelated = (slug: string) => {
    rememberPatternNavContext({
      sourceType: 'related',
      orderedPatternIds: [pattern.id, ...relations.map((relation) => relation.pattern.id)],
      currentIndex: 0,
    });
    noteLeavingCurrentDoor();
    onOpenPattern(slug);
  };

  const toggleSave = () => {
    if (!owner || !pattern) return;
    if (saved) {
      unsavePattern(owner, pattern.id);
      setSavedNote('Removed from My BodySignal.');
      return;
    }
    if (note.trim().length > 0) {
      savePattern(owner, pattern.id, note.trim());
      setNoteOpen(false);
      setNote('');
      setSavedNote('Saved with your note. Only you can see it, on this device.');
      return;
    }
    savePattern(owner, pattern.id);
    setSavedNote('Saved to My BodySignal. Reading a pattern never saves anything — only this button does.');
  };

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 pb-24 sm:p-6 md:p-10 lg:pb-10">
      {/* ONE back control, never two (Part B/C): the origin door when the reader
          arrived through a real door, otherwise the local parent they entered
          from. Nothing here reads browser history. */}
      <div className="flex flex-wrap items-center gap-2">
        <OriginBackButton
          fallback={{ label: backLabel ?? 'All patterns', ariaLabel: 'Back to previous view', onFallback: onBack }}
        />
      </div>

      {/* The explainer cartoon is the first thing on the page, above the title:
          eleven seconds is shorter than the header copy beneath it, and this is
          the recognition the reader came for. Rendered from the cartoon registry
          (not the ratio-comparison manifest), never autoplayed, and simply
          absent for a pattern with no clip. */}
      <PatternCartoon patternId={pattern.id} />

      <header className="space-y-3">
        {/* Mode identity (Part A): this page is the CONNECTIONS view, not the
            encyclopedia entry. The eyebrow names the experience so the reader
            always knows which of the two they are in. */}
        <div className="space-y-1">
          <p className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-cyan-300">Pattern Dynamics</p>
          <p className="text-sm leading-relaxed text-slate-400">
            Exploring how {pattern.title} connects with other patterns, body pages, and relationship lenses — not reading a single definition.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {pattern.families.map((familyId) => (
            <span key={familyId} className="rounded-full border border-white/15 px-2.5 py-1 text-[10px] uppercase tracking-wider text-slate-300">{PATTERN_FAMILIES[familyId]?.label ?? familyId}</span>
          ))}
        </div>
        {genresForPattern(pattern.id).length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Handbook genres:</span>
            {genresForPattern(pattern.id).map((genre) => (
              <button
                key={genre.genreId}
                type="button"
                onClick={() => onOpenGenre?.(genre.genreId)}
                className="min-h-9 rounded-full border border-indigo-300/25 px-2.5 py-1 text-[10px] uppercase tracking-wider text-indigo-200 hover:bg-indigo-300/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
              >
                {genre.genreTitle}
              </button>
            ))}
          </div>
        )}
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">{pattern.title}</h1>
        {pattern.description && <p className="max-w-2xl text-sm leading-relaxed text-slate-300">{pattern.description}</p>}
        {resolveGuideDisplayStatus({ published: pattern.published, contentStatus: pattern.status }).reviewPending && pattern.editorialReviewRequired && (
          <p className="rounded-xl border border-amber-300/25 bg-amber-300/[0.04] p-3 text-xs text-amber-200">Draft — editorial review pending. This seed record exists to prove the architecture; the long editorial handbooks are imported later.</p>
        )}
        {preview && (
          <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-200">
            <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-1">{EDITORIAL_STAGE_LABELS[pattern.status] ?? pattern.status}</span>
            {pattern.editorialReviewRequired && REVIEW_PENDING_STAGES.has(pattern.status) && <span className="rounded-full border border-amber-300/40 px-2.5 py-1">Editorial review required</span>}
            {!pattern.published && <span className="rounded-full border border-amber-300/40 px-2.5 py-1">Not published</span>}
          </p>
        )}
        {sourceAnimal && (
          <p className="text-xs text-slate-500">
            {sourceAnimal.displayName} — {sourceAnimal.description} <span className="text-slate-600">(fictional metaphor)</span>
          </p>
        )}
      </header>

      {(preview || import.meta.env.DEV) && !pattern.published && (
        <PatternDraftStatusBanner pattern={pattern} completeness={completeness} />
      )}

      {/* Pattern-page media slot. The manifest decides which asset to deliver at
          the current viewport (21:9 wide / 16:9 narrow); the component respects
          reduced motion and never autoplays. DEV-only until the micro-video set
          is signed off, so draft assets never reach a production page. */}
      {devUnlocked && getManifestByContent(pattern.id).length > 0 && (
        <SubjectMedia contentId={pattern.id} previewLabel={`Development preview · ${getManifestByContent(pattern.id).length} ratio variants`} />
      )}

      {/* NOTE (Part XXVI): the after-intro questions are placed by the Understand
          surface itself (PatternDetailTabs), directly after its intro. Repeating
          the slot here would render the same registry question twice on one
          page, so this page only owns the field-notes placement below. */}

      {/* The [ Brutal | Recovery ] switch belongs to the handbook readers, so it
          lives there and not here: on this page the Brutal and Recovery tabs
          are the way into the two manuscripts, and a second mode control above
          them duplicated that choice (and read as "pick a tone for this page"
          when no guide was even open). */}

      <PatternDetailTabBar tabs={PATTERN_DETAIL_TABS} active={tab} onChange={handleTabChange} />

      <section role="tabpanel" aria-label={`${PATTERN_DETAIL_TABS.find((t) => t.id === tab)?.label ?? tab} section`}>
        {tab === 'understand' && <UnderstandTab pattern={pattern} classicCrosslinkLabel={classicLabel} onOpenClassic={openClassic} />}
        {tab === 'witty' && <WittyTab witty={wittyProfile} hasClassic={hasLegacyEntry} onOpenClassic={openClassic} />}
        {tab === 'brutal' && (
          <BrutalTab
            brutal={brutal}
            hasClassicBrutalTone={hasLegacyEntry && !brutal}
            onOpenBrutal={onOpenBrutal}
            onOpenClassic={openClassic}
          />
        )}
        {tab === 'recovery' && (
          <RecoveryTab recovery={recovery} practiceIds={pattern.relatedPracticeIds} onOpenRecovery={onOpenRecovery} onNavigatePractices={() => onNavigate('guidedPractices')} />
        )}
        {tab === 'practice' && <PracticeTab practiceIds={pattern.relatedPracticeIds} onNavigatePractices={() => onNavigate('guidedPractices')} />}
        {tab === 'media' && (
          <PatternMediaHub
            pattern={pattern}
            brutal={brutal}
            recovery={recovery}
            hasClassicBrutalTone={hasLegacyEntry && !brutal}
            practiceIds={pattern.relatedPracticeIds}
            onOpenBrutal={onOpenBrutal}
            onOpenRecovery={onOpenRecovery}
            onOpenClassic={openClassic}
            onNavigatePractices={() => onNavigate('guidedPractices')}
          />
        )}
        {tab === 'related' && (
          <RelatedTab
            refs={relations}
            families={pattern.families.map((id) => ({ id, label: PATTERN_FAMILIES[id]?.label ?? id }))}
            onOpenPattern={handleOpenRelated}
          />
        )}
      </section>

      {adjacentLenses.relationshipDynamics.length > 0 || adjacentLenses.safetyConstructs.length > 0 ? (
        <section aria-labelledby="adjacent-lenses-heading" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-5">
          <h2 id="adjacent-lenses-heading" className="text-lg font-bold text-white">Adjacent lenses</h2>
          <p className="text-xs leading-relaxed text-slate-500">Different content classes that point back at this pattern — a loop between positions or a safety construct, never another label for you.</p>
          <ul className="flex flex-wrap gap-2">
            {adjacentLenses.relationshipDynamics.map((chip) => (
              <li key={chip.id}>
                <LensChip
                  kind="relationship-dynamic"
                  onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:relationship-dynamic-open', { detail: chip.slug }))}
                >
                  {chip.title}
                </LensChip>
              </li>
            ))}
            {adjacentLenses.safetyConstructs.map((chip) => (
              <li key={chip.id}>
                <LensChip
                  kind="safety-construct"
                  onClick={() => window.dispatchEvent(new CustomEvent('bodysignal:safety-construct-open', { detail: chip.slug }))}
                >
                  {chip.title}
                </LensChip>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {bodyLinkChips.length > 0 && (
        <ConnectionChipRow
          title="Body & symptom pages"
          reason="Why these: this pattern's own record names these body pages. A pointer to a page, never a claim about what caused anything."
          chips={bodyLinkChips}
          onOpenChip={(chip) => openDoor({ type: 'symptom', id: chip.id, label: chip.label })}
        />
      )}

      <ReflectionQuestionSlot
        sourceType="pattern"
        sourceId={pattern.slug}
        placement="field-notes"
        title="Field notes"
        sourceTitle={pattern.title}
      />

      {pattern.relatedToolIds.length > 0 && (
        <section aria-labelledby="tools-heading" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-5">
          <h2 id="tools-heading" className="text-lg font-bold text-white">Related tools</h2>
          <ul className="flex flex-wrap gap-2">
            {pattern.relatedToolIds.map((toolId) => {
              const tool = TOOL_LABELS[toolId];
              if (!tool) return null;
              return (
                <li key={toolId}>
                  <button type="button" onClick={() => onNavigate(tool.tab)} className="min-h-11 rounded-xl border border-white/10 px-4 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">{tool.label} →</button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="clinical-heading" className="space-y-2 rounded-2xl border border-white/10 p-5">
        <h2 id="clinical-heading" className="flex flex-wrap items-center gap-2 text-lg font-bold text-white">Clinical overlap <LensChip kind="clinical-concept">Clinical concept</LensChip></h2>
        <p className="text-sm leading-relaxed text-slate-300">{CLINICAL_OVERLAP_GENERIC_COPY}</p>
        <p className="text-xs text-slate-500">Pattern Dynamics does not map patterns onto diagnoses, and pattern severity is never treated as a diagnosis. If something here connects with a condition you are curious about, that is a conversation for a professional.</p>
      </section>

      <section aria-label="Save this pattern" className="space-y-2 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.03] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-300">Does this feel like yours to explore? Saving only records that you chose to save.</p>
          <button type="button" onClick={toggleSave} aria-pressed={saved} className="min-h-11 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            {saved ? 'Saved — remove from My BodySignal' : 'Save to My BodySignal'}
          </button>
        </div>
        {savedNote && <p role="status" className="text-xs text-emerald-200">{savedNote}</p>}
        {!saved && !noteOpen && (
          <button type="button" onClick={() => setNoteOpen(true)} className="text-xs text-cyan-200 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Add a private note (optional, saved only with the pattern)</button>
        )}
        {noteOpen && !saved && (
          <label className="block space-y-1 text-xs text-slate-300">
            <span>Private note (optional)</span>
            <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} maxLength={400} className="w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" />
          </label>
        )}
      </section>

      <p className="text-xs leading-relaxed text-slate-500">{ACCOUNTABILITY_LINE}</p>

      <PatternPrevNext
        previous={adjacent.previous}
        next={adjacent.next}
        onOpen={handleOpenNeighbor}
        sourceLabel={adjacent.sourceType === 'canonical' ? 'all patterns' : adjacent.sourceType}
      />
    </main>
  );
}
