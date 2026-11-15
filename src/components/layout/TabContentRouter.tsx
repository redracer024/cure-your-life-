import React, { lazy, Suspense } from 'react';
import { Compass, AlertCircle } from 'lucide-react';
import { AppHeader, SearchCommandBar } from '../AppHeader';
import { CategoryDetailHeader } from '../ailments/CategoryDetailHeader';
import { DictionarySearchHeader } from '../ailments/DictionarySearchHeader';
import AilmentAccordionItem from '../ailments/AilmentAccordionItem';
import { FloatingBackToTop, scrollToTop } from '../ailments/BackToTop';
import { ArrowUp } from 'lucide-react';
const SymptomDecoder = lazy(() => import('../SymptomDecoder').then((module) => ({ default: module.SymptomDecoder })));
const CategoryGrid = lazy(() => import('../ailments/CategoryGrid').then((module) => ({ default: module.CategoryGrid })));
const DailyPromptsPanel = lazy(() => import('../DailyPromptsPanel'));
const SomaticJournalPanel = lazy(() => import('../SomaticJournalPanel'));
const PatternDictionary = lazy(() => import('../patterns/PatternDictionary').then((module) => ({ default: module.PatternDictionary })));
const UnderstandingLenses = lazy(() => import('../UnderstandingLenses').then((module) => ({ default: module.UnderstandingLenses })));
const AttachmentDynamics = lazy(() => import('../attachment/AttachmentDynamics').then((module) => ({ default: module.AttachmentDynamics })));
const PlatformHomepage = lazy(() => import('../home/PlatformHomepage').then((module) => ({ default: module.PlatformHomepage })));
const RelationshipLab = lazy(() => import('../relationships/RelationshipLab').then((module) => ({ default: module.RelationshipLab })));
const RelationshipDynamics = lazy(() => import('../relationships/dynamics/RelationshipDynamics').then((module) => ({ default: module.RelationshipDynamics })));
const SafetyConstructs = lazy(() => import('../relationships/safety/SafetyConstructs').then((module) => ({ default: module.SafetyConstructs })));
const MyBodySignal = lazy(() => import('../relationships/MyBodySignal').then((module) => ({ default: module.MyBodySignal })));
const MessageLab = lazy(() => import('../relationships/MessageLab').then((module) => ({ default: module.MessageLab })));
const RelationshipTimeline = lazy(() => import('../relationships/RelationshipTimeline').then((module) => ({ default: module.RelationshipTimeline })));
const GuidedPractices = lazy(() => import('../practices/GuidedPractices').then((module) => ({ default: module.GuidedPractices })));
const RegulationHub = lazy(() => import('../relationships/RegulationHub').then((module) => ({ default: module.RegulationHub })));
const SafeScripts = lazy(() => import('../relationships/SafeScripts').then((module) => ({ default: module.SafeScripts })));
const PauseNoContact = lazy(() => import('../relationships/PauseNoContact').then((module) => ({ default: module.PauseNoContact })));
const SpeakToVoid = lazy(() => import('../relationships/SpeakToVoid').then((module) => ({ default: module.SpeakToVoid })));
const OnboardingFlow = lazy(() => import('../onboarding/OnboardingFlow').then((module) => ({ default: module.OnboardingFlow })));
const AboutMe = lazy(() => import('../profile/AboutMe').then((module) => ({ default: module.AboutMe })));
const FeedbackAndIdeas = lazy(() => import('../feedback/FeedbackAndIdeas').then((module) => ({ default: module.FeedbackAndIdeas })));
const PatternDynamics = lazy(() => import('../patterns/dynamics/PatternDynamics').then((module) => ({ default: module.PatternDynamics })));
const AssessmentHub = lazy(() => import('../assessments/AssessmentHub').then((module) => ({ default: module.AssessmentHub })));
const LibraryExperience = lazy(() => import('../library/LibraryExperience').then((module) => ({ default: module.LibraryExperience })));
const EventsLibrary = lazy(() => import('../events/EventsLibrary').then((module) => ({ default: module.EventsLibrary })));
import type { Ailment } from '../../types';
import type { AilmentCore } from '../../types/dictionary';
import { getCoreAilments } from '../../data';
import type { TabType, JournalPromptData } from '../../hooks/useDictionaryNavigation';
import type { AttachmentSectionId } from '../../types/attachment';

function SectionLoadingFallback() {
  return (
    <div role="status" aria-live="polite" className="shell-loader flex flex-1 items-center justify-center p-8">
      <span className="shell-loader__label">Loading the room…</span>
    </div>
  );
}

interface TabContentRouterProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string | null;
  setSelectedCategory: (category: string | null) => void;
  selectedAilment: Ailment | null;
  setSelectedAilment: (ailment: Ailment | null) => void;
  filteredAilments: AilmentCore[];
  categories: string[];
  globalTone: 'clinical' | 'witty' | 'brutal';
  customSymptom: string;
  setCustomSymptom: (val: string) => void;
  customHabits: string;
  setCustomHabits: (val: string) => void;
  isDecoding: boolean;
  decodedResult: any;
  decodeError: string | null;
  handleDecodeSymptom: (e: React.FormEvent) => Promise<void>;
  setDecodedResult: (result: any) => void;
  onJournalRedirect: () => void;
  openDecoder: () => void;
  onOpenQuiz: () => void;
  highlightPatternId: string | null;
  onClearHighlightPattern: () => void;
  onOpenJournal: (data: { sourcePatternId: string; sourcePatternName: string; prompt: string }) => void;
  journalPromptData: JournalPromptData | null;
  onOpenLenses: () => void;
  onOpenAttachmentPattern: (patternId: string) => void;
  onSearch: (result: import('../../lib/search/unifiedSearch').UnifiedSearchResult) => void;
  pendingMessageDraft: string | null;
  pendingDraftPersonId: string | null;
  initialAttachmentSection: string | null;
  onConsumeInitialAttachmentSection: () => void;
  onConsumeMessageDraft: () => void;
  onOpenMessage: (recordId?: string, personId?: string) => void;
  pendingMessageRecordId: string | null;
  pendingMessagePersonId: string | null;
  onConsumeMessageRecord: () => void;
  initialPracticeSlug: string | null;
  onConsumePracticeSlug: () => void;
  initialDynamicsSlug: string | null;
  onConsumeDynamicsSlug: () => void;
  initialGenreId: string | null;
  onConsumeInitialGenreId: () => void;
  initialRelationshipDynamicSlug: string | null;
  onConsumeRelationshipDynamicSlug: () => void;
  initialSafetyConstructSlug: string | null;
  onConsumeSafetyConstructSlug: () => void;
  pendingMessageLabView?: 'compose-incoming' | 'compose-outgoing' | 'threads' | null;
  onConsumeMessageLabView?: () => void;
  pendingPausePurpose?: string | null;
  onConsumePausePurpose?: () => void;
  pendingSafeScriptSituation?: string | null;
  onConsumeSafeScriptSituation?: () => void;
  /** From a Relationship Dynamic detail page to a related person pattern. */
  onOpenPersonPattern: (patternId: string) => void;
  initialLibraryBookId: string | null;
  onConsumeLibraryBookId: () => void;
  initialLibraryMediaId: string | null;
  onConsumeLibraryMediaId: () => void;
}

export const TabContentRouter: React.FC<TabContentRouterProps> = ({
  activeTab,
  setActiveTab,
  searchQuery, setSearchQuery,
  selectedCategory, setSelectedCategory,
  selectedAilment, setSelectedAilment,
  filteredAilments, categories,
  globalTone,
  customSymptom, setCustomSymptom,
  customHabits, setCustomHabits,
  isDecoding, decodedResult, decodeError,
  handleDecodeSymptom, setDecodedResult,
  onJournalRedirect, openDecoder, onOpenQuiz,
  highlightPatternId, onClearHighlightPattern,
  onOpenJournal, journalPromptData,
  onOpenLenses,
  onOpenAttachmentPattern,
  onSearch,
  pendingMessageDraft,
  pendingDraftPersonId,
  initialAttachmentSection,
  onConsumeInitialAttachmentSection,
  onConsumeMessageDraft,
  onOpenMessage,
  pendingMessageRecordId,
  pendingMessagePersonId,
  onConsumeMessageRecord,
  initialPracticeSlug,
  onConsumePracticeSlug,
  initialDynamicsSlug,
  onConsumeDynamicsSlug,
  initialGenreId,
  onConsumeInitialGenreId,
  initialRelationshipDynamicSlug,
  onConsumeRelationshipDynamicSlug,
  initialSafetyConstructSlug,
  onConsumeSafetyConstructSlug,
  pendingMessageLabView,
  onConsumeMessageLabView,
  pendingPausePurpose,
  onConsumePausePurpose,
  pendingSafeScriptSituation,
  onConsumeSafeScriptSituation,
  onOpenPersonPattern,
  initialLibraryBookId,
  onConsumeLibraryBookId,
  initialLibraryMediaId,
  onConsumeLibraryMediaId,
}) => {
  if (activeTab === 'home') {
    return (
      <Suspense fallback={<SectionLoadingFallback />}>
        <PlatformHomepage onNavigateToTab={setActiveTab} onSearch={onSearch} />
      </Suspense>
    );
  }

  if (activeTab === 'dictionary') {
    return (
      <Suspense fallback={<SectionLoadingFallback />}>
      {/* Tighter rhythm: the dictionary is a browsing surface, so the hero, the
          decoder bar and the category grid sit close together instead of each
          claiming a screenful. */}
      <main className="flex-1 min-h-0 flex flex-col p-4 sm:p-6 md:p-8 overflow-y-auto w-full space-y-3">
        <AppHeader />
        <SearchCommandBar
          customSymptom={customSymptom}
          setCustomSymptom={setCustomSymptom}
          onAnalyze={openDecoder}
          selectedCategory={selectedCategory}
        />

        <div className="w-full max-w-4xl mx-auto space-y-3 mt-1 md:mt-2">
          <CategoryGrid
            categories={categories}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            browsableAilments={filteredAilments}
            allAilments={getCoreAilments()}
            selectedAilment={selectedAilment}
            setSelectedAilment={setSelectedAilment}
            onOpenQuiz={onOpenQuiz}
          />

          {selectedCategory === null ? (
            <div className="glass-panel p-6 md:p-8 rounded-[2rem] text-left space-y-3 relative z-10 transition-all duration-300 hover:shadow-[0_0_30px_rgba(99,102,241,0.05)] border border-white/5 bg-black/40">
              <Compass className="w-10 h-10 mx-auto text-indigo-400 animate-pulse mb-2" />
              <h3 className="text-sm font-mono text-indigo-300 uppercase tracking-widest font-black">Select a somatic region center</h3>
              <p className="text-xs text-[#8A94A6] max-w-md mx-auto leading-7 font-light font-sans">
                Choose one of the somatic groupings above to start exploring its patterns.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <CategoryDetailHeader
                selectedCategory={selectedCategory}
                filteredCount={filteredAilments.length}
              />

              <DictionarySearchHeader
                selectedCategory={selectedCategory}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
              />

              <div className="space-y-4">
                {filteredAilments.length === 0 ? (
                  <div className="bg-zinc-950/40 p-12 text-left rounded-3xl border border-white/10 border-dashed space-y-3">
                    <AlertCircle className="w-12 h-12 mx-auto text-indigo-500/50" />
                    <h3 className="text-sm font-mono text-slate-400 uppercase tracking-widest">No matching ailments found</h3>
                  </div>
                ) : (
                  filteredAilments.map((ailment, idx) => (
                    <AilmentAccordionItem
                      key={ailment.id}
                      ailment={ailment}
                      isSelected={selectedAilment?.id === ailment.id}
                      onSelect={() => setSelectedAilment(selectedAilment?.id === ailment.id ? null : ailment)}
                      globalTone={globalTone}
                      onJournalRedirect={onJournalRedirect}
                      index={idx}
                      onOpenLenses={onOpenLenses}
                    />
                  ))
                )}
              </div>

              <nav
                aria-label="Symptom list navigation"
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-4 mt-4 border-t border-white/5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory(null);
                    scrollToTop();
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-white/10 bg-black/40 backdrop-blur-xl text-slate-300 hover:border-indigo-400/40 hover:text-indigo-300 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
                >
                  <span aria-hidden="true">←</span>
                  <span className="text-xs font-mono uppercase tracking-widest font-bold">Back to symptom groups</span>
                </button>
                <button
                  type="button"
                  onClick={scrollToTop}
                  aria-label="Back to top"
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-white/10 bg-black/40 backdrop-blur-xl text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60"
                >
                  <ArrowUp className="w-4 h-4" />
                  <span className="text-xs font-mono uppercase tracking-widest font-bold">Back to top</span>
                </button>
              </nav>
            </div>
          )}
        </div>

        {selectedCategory !== null && <FloatingBackToTop />}
      </main>
      </Suspense>
    );
  }

  if (activeTab === 'patterns') {
    return (
      <Suspense fallback={<SectionLoadingFallback />}>
        <PatternDictionary
          onOpenQuiz={onOpenQuiz}
          highlightPatternId={highlightPatternId}
          onClearHighlight={onClearHighlightPattern}
          onOpenJournal={onOpenJournal}
        />
      </Suspense>
    );
  }

  if (activeTab === 'patternDynamics') {
    return (
      <Suspense fallback={<SectionLoadingFallback />}>
        <PatternDynamics onNavigate={setActiveTab} initialSlug={initialDynamicsSlug} onConsumeInitialSlug={onConsumeDynamicsSlug} initialGenreId={initialGenreId} onConsumeInitialGenreId={onConsumeInitialGenreId} />
      </Suspense>
    );
  }

  if (activeTab === 'assessments') {
    return (
      <Suspense fallback={<SectionLoadingFallback />}>
        <AssessmentHub onNavigate={setActiveTab} />
      </Suspense>
    );
  }

  if (activeTab === 'decoder') {
    return (
      <Suspense fallback={<SectionLoadingFallback />}>
        <SymptomDecoder
          customSymptom={customSymptom}
          setCustomSymptom={setCustomSymptom}
          customHabits={customHabits}
          setCustomHabits={setCustomHabits}
          isDecoding={isDecoding}
          decodedResult={decodedResult}
          decodeError={decodeError}
          handleDecodeSymptom={handleDecodeSymptom}
          setDecodedResult={setDecodedResult}
        />
      </Suspense>
    );
  }

  if (activeTab === 'daily') {
    return (
      <main className="flex-1 min-h-0 flex flex-col p-6 md:p-12 overflow-y-auto max-w-5xl mx-auto w-full space-y-6">
        <div className="space-y-2">
          <span className="text-xs font-mono text-indigo-400 uppercase tracking-widest">SUBCONSCIOUS TRACE RECORDS</span>
          <h1 className="text-4xl md:text-7xl font-black uppercase tracking-tighter">Somatic<br /><span className="text-indigo-500">Reflections</span></h1>
          <p className="text-base text-slate-400 max-w-xl font-light">Write, process, and release the tension.</p>
        </div>
        <Suspense fallback={<SectionLoadingFallback />}><div className="pt-4"><DailyPromptsPanel /></div></Suspense>
      </main>
    );
  }

  if (activeTab === 'relationshipLab') return <Suspense fallback={<SectionLoadingFallback />}><RelationshipLab onNavigate={setActiveTab} /></Suspense>;

  if (activeTab === 'relationshipTimeline') return <Suspense fallback={<SectionLoadingFallback />}><RelationshipTimeline onNavigate={setActiveTab} onOpenMessage={onOpenMessage} /></Suspense>;

  if (activeTab === 'relationshipDynamics') return <Suspense fallback={<SectionLoadingFallback />}><RelationshipDynamics onNavigate={setActiveTab} initialSlug={initialRelationshipDynamicSlug} onConsumeInitialSlug={onConsumeRelationshipDynamicSlug} onOpenPersonPattern={onOpenPersonPattern} /></Suspense>;

  if (activeTab === 'safetyConstructs') return <Suspense fallback={<SectionLoadingFallback />}><SafetyConstructs onNavigate={setActiveTab} initialSlug={initialSafetyConstructSlug} onConsumeInitialSlug={onConsumeSafetyConstructSlug} onOpenPersonPattern={onOpenPersonPattern} /></Suspense>;

  if (activeTab === 'messageLab') return <Suspense fallback={<SectionLoadingFallback />}><MessageLab initialMessage={pendingMessageDraft ?? ''} initialDraftPersonId={pendingDraftPersonId ?? undefined} onConsumeInitialMessage={onConsumeMessageDraft} initialRecordId={pendingMessageRecordId ?? undefined} initialPersonId={pendingMessagePersonId ?? undefined} onConsumeInitialRecord={onConsumeMessageRecord} initialView={pendingMessageLabView?.startsWith('compose') ? 'compose' : pendingMessageLabView ?? undefined} initialDirection={pendingMessageLabView === 'compose-incoming' ? 'incoming' : undefined} onConsumeInitialView={onConsumeMessageLabView} onNavigate={setActiveTab} /></Suspense>;

  if (activeTab === 'guidedPractices') return <Suspense fallback={<SectionLoadingFallback />}><GuidedPractices onNavigate={setActiveTab} initialSlug={initialPracticeSlug ?? undefined} onConsumeInitialSlug={onConsumePracticeSlug} /></Suspense>;

  if (activeTab === 'regulation') return <Suspense fallback={<SectionLoadingFallback />}><RegulationHub onNavigate={setActiveTab} /></Suspense>;

  if (activeTab === 'safeScripts') return <Suspense fallback={<SectionLoadingFallback />}><SafeScripts onNavigate={setActiveTab} initialCategory={pendingSafeScriptSituation ?? undefined} onConsumeInitialCategory={onConsumeSafeScriptSituation} onUseScript={(text, personId) => { window.dispatchEvent(new CustomEvent('bodysignal:message-draft', { detail: { text, personId } })); setActiveTab('messageLab'); }} /></Suspense>;

  if (activeTab === 'pause') return <Suspense fallback={<SectionLoadingFallback />}><PauseNoContact onNavigate={setActiveTab} initialPurpose={pendingPausePurpose ?? undefined} onConsumeInitialPurpose={onConsumePausePurpose} /></Suspense>;

  if (activeTab === 'speakToVoid') return <Suspense fallback={<SectionLoadingFallback />}><SpeakToVoid onNavigate={setActiveTab} onUseMessage={(text, personId) => { window.dispatchEvent(new CustomEvent('bodysignal:message-draft', { detail: { text, personId } })); setActiveTab('messageLab'); }} /></Suspense>;

  if (activeTab === 'myBodySignal') return <Suspense fallback={<SectionLoadingFallback />}><MyBodySignal onNavigate={setActiveTab} onOpenMessage={onOpenMessage} /></Suspense>;

  if (activeTab === 'onboarding') return <Suspense fallback={<SectionLoadingFallback />}><OnboardingFlow onNavigate={setActiveTab} /></Suspense>;

  if (activeTab === 'profile') return <Suspense fallback={<SectionLoadingFallback />}><AboutMe onNavigate={setActiveTab} /></Suspense>;

  if (activeTab === 'feedback') return <Suspense fallback={<SectionLoadingFallback />}><FeedbackAndIdeas onNavigate={setActiveTab} /></Suspense>;

  if (activeTab === 'attachment' || activeTab === 'eventReflection') {
    return (
      <Suspense fallback={<SectionLoadingFallback />}>
        <AttachmentDynamics onOpenJournal={onJournalRedirect} onOpenPattern={onOpenAttachmentPattern} initialSection={(activeTab === 'eventReflection' ? 'attachment-event-reflection' : initialAttachmentSection) as AttachmentSectionId | null} onConsumeInitialSection={onConsumeInitialAttachmentSection} />
      </Suspense>
    );
  }

  if (activeTab === 'lenses') {
    return <Suspense fallback={<SectionLoadingFallback />}><UnderstandingLenses /></Suspense>;
  }

  if (activeTab === 'events') {
    return <Suspense fallback={<SectionLoadingFallback />}><EventsLibrary /></Suspense>;
  }

  if (activeTab === 'library' || activeTab === 'mediaCenter') {
    return (
      <Suspense fallback={<SectionLoadingFallback />}>
        <LibraryExperience
          section={activeTab === 'mediaCenter' ? 'media' : 'library'}
          onSelectSection={setActiveTab}
          initialBookId={initialLibraryBookId}
          initialMediaId={initialLibraryMediaId}
          onConsumeInitial={() => { onConsumeLibraryBookId(); onConsumeLibraryMediaId(); }}
          onOpenPattern={onOpenPersonPattern}
        />
      </Suspense>
    );
  }

  return (
    <main className="flex-1 min-h-0 flex flex-col p-6 md:p-12 overflow-y-auto w-full space-y-6">
      <div className="space-y-2 max-w-6xl mx-auto w-full">
        <span className="text-xs font-mono text-indigo-400 uppercase tracking-widest">SOMATIC TRACE LEDGER</span>
        <h1 className="text-4xl md:text-7xl font-black uppercase tracking-tighter">Somatic<br /><span className="text-indigo-500">Journal</span></h1>
        <p className="text-base text-slate-400 max-w-xl font-light">Log physical symptoms and decode connections.</p>
      </div>
      <Suspense fallback={<SectionLoadingFallback />}><div className="pt-4"><SomaticJournalPanel initialPromptData={journalPromptData} onSearch={onSearch} /></div></Suspense>
    </main>
  );
};
