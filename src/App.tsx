import React, { useCallback, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AccountSyncProvider } from './hooks/useAccountSync';
import { PremiumProvider, usePremium } from './context/PremiumContext';
import { CurrentSignalProvider } from './context/CurrentSignalContext';
import { AppLayout } from './components/layout/AppLayout';
import { Navigation } from './components/Navigation';
import { AuthSection } from './components/AuthSection';
import { PremiumPaywall } from './components/PremiumPaywall';
import { AssessmentQuizHost } from './components/quiz/AssessmentQuizHost';
import { AppFooter } from './components/AppFooter';
import { TabContentRouter } from './components/layout/TabContentRouter';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { useDecoderState } from './hooks/useDecoderState';
import { useDictionaryNavigation } from './hooks/useDictionaryNavigation';
import type { JournalPromptData, TabType } from './hooks/useDictionaryNavigation';
import { authFetch } from './lib/supabaseClient';
import { getCoreAilments } from './data';
import { openDoor } from './lib/navigation/doorNavigation';
import type { ExplorationDoor } from './lib/navigation/explorationOrigin';
import { MedicalDisclosureModal, hasDisclosureAcknowledged, MEDICAL_DISCLOSURE_VERSION } from './components/legal/MedicalDisclosureModal';
import { resolveListOwner } from './lib/storage/ownerScopedStorage';
import { recordRecentContent, type RecentContentKind } from './lib/recent/recentContent';
import { requestAccountSync } from './lib/sync/syncSignal';
import { getPatternBySlug } from './lib/patterns/catalog';
import { getBrowseGenre } from './lib/patterns/genreBrowse';
import { getRelationshipDynamicBySlug } from './lib/relationshipDynamics/registry';
import { getLibraryPracticeBySlug } from './lib/practices/library/index';

// Every tab the shell can show. Hash routing validates against this list so an
// unrecognised fragment can never switch the shell anywhere.
const HASHABLE_TABS: readonly TabType[] = ['home', 'dictionary', 'decoder', 'daily', 'journal', 'patterns', 'attachment', 'assessments', 'eventReflection', 'lenses', 'relationshipLab', 'myBodySignal', 'messageLab', 'relationshipTimeline', 'guidedPractices', 'regulation', 'safeScripts', 'pause', 'speakToVoid', 'onboarding', 'profile', 'feedback', 'patternDynamics', 'relationshipDynamics', 'safetyConstructs', 'library', 'mediaCenter', 'events'];

function AppInner() {
  const auth = useAuth();
  const premium = usePremium();
  const decoder = useDecoderState(premium.isPremium, premium.setShowPaywall);
  const dict = useDictionaryNavigation();
  // Recent content powers Home's compact "Continue" surface. Only deliberate
  // opens are recorded (a search selection or an explicit content open) — never
  // a hover or an incidental tab switch.
  const recentOwner = React.useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);
  const recordOpen = React.useCallback((kind: RecentContentKind, refId: string, title: string, tab: TabType, extra: { subtitle?: string; progressRef?: string } = {}) => {
    if (!recentOwner) return;
    const saved = recordRecentContent(recentOwner, { kind, refId, title, tab, ...extra });
    // A deliberate open is exactly what "Continue" carries between devices.
    if (saved.status === 'ok') requestAccountSync();
  }, [recentOwner]);
  const [showQuiz, setShowQuiz] = useState(false);
  const [pendingMessageRecordId, setPendingMessageRecordId] = useState<string | null>(null);
  const [pendingMessagePersonId, setPendingMessagePersonId] = useState<string | null>(null);
  const [pendingDraftPersonId, setPendingDraftPersonId] = useState<string | null>(null);
  const [pendingAttachmentSection, setPendingAttachmentSection] = useState<string | null>(null);
  const [pendingPracticeSlug, setPendingPracticeSlug] = useState<string | null>(null);
  const [pendingDynamicsSlug, setPendingDynamicsSlug] = useState<string | null>(null);
  const [pendingGenreId, setPendingGenreId] = useState<string | null>(null);
  const [pendingRelationshipDynamicSlug, setPendingRelationshipDynamicSlug] = useState<string | null>(null);
  const [pendingSafetyConstructSlug, setPendingSafetyConstructSlug] = useState<string | null>(null);
  const [pendingLibraryBookId, setPendingLibraryBookId] = useState<string | null>(null);
  const [pendingLibraryMediaId, setPendingLibraryMediaId] = useState<string | null>(null);
  const [pendingMessageLabView, setPendingMessageLabView] = useState<'compose-incoming' | 'compose-outgoing' | 'threads' | null>(null);
  const [pendingPausePurpose, setPendingPausePurpose] = useState<string | null>(null);
  const [pendingSafeScriptSituation, setPendingSafeScriptSituation] = useState<string | null>(null);
  const [disclosureOpen, setDisclosureOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [disclosureAcknowledged, setDisclosureAcknowledged] = useState(() => hasDisclosureAcknowledged());

  useState(() => {
    if (!hasDisclosureAcknowledged()) {
      setDisclosureOpen(true);
    }
  });

  const requireDisclosure = useCallback((action: () => void) => {
    if (disclosureAcknowledged || hasDisclosureAcknowledged()) {
      action();
    } else {
      setPendingAction(() => action);
      setDisclosureOpen(true);
    }
  }, [disclosureAcknowledged]);

  const handleDisclosureAcknowledge = useCallback(() => {
    setDisclosureAcknowledged(true);
    setDisclosureOpen(false);
    if (pendingAction) {
      const action = pendingAction;
      setPendingAction(null);
      action();
    }
  }, [pendingAction]);

  const openDecoder = useCallback(() => {
    if (!premium.isPremium) {
      premium.setShowPaywall(true);
      premium.setBillingMessage('AI Somatic Decoder is Premium. The free version keeps the dictionary, symptom cards, safety info, reflections, and basic journal open.');
      return;
    }
    requireDisclosure(() => dict.setActiveTab('decoder'));
  }, [premium.isPremium, premium.setShowPaywall, premium.setBillingMessage, dict.setActiveTab, requireDisclosure]);

  const handleOpenJournal = useCallback((data: { sourcePatternId: string; sourcePatternName: string; prompt: string }) => {
    const journalData: JournalPromptData = {
      sourceType: 'pattern-journal-prompt',
      sourcePatternId: data.sourcePatternId,
      sourcePatternName: data.sourcePatternName,
      prompt: data.prompt,
    };
    dict.setJournalPromptData(journalData);
    requireDisclosure(() => dict.setActiveTab('journal'));
  }, [dict, requireDisclosure]);

  const handleOpenQuiz = useCallback(() => {
    requireDisclosure(() => setShowQuiz(true));
  }, [requireDisclosure]);

  const handleSetActiveTab = useCallback((tab: TabType) => {
    if (tab === 'decoder') {
      openDecoder();
    } else if (tab === 'journal') {
      requireDisclosure(() => dict.setActiveTab('journal'));
    } else {
      dict.setActiveTab(tab);
    }
  }, [openDecoder, requireDisclosure, dict]);

  const handleOpenLenses = useCallback(() => {
    dict.setActiveTab('lenses');
  }, [dict]);

  const handleOpenAttachmentPattern = useCallback((patternId: string) => {
    dict.setHighlightPatternId(patternId);
    dict.setActiveTab('patterns');
  }, [dict]);

  React.useEffect(() => {
    // Allowlist, not a blind `setActiveTab(detail)`: this event is app-wide, and
    // an unrecognised value must not be able to switch the shell anywhere. Every
    // tab the door router (`lib/navigation/doorNavigation.ts`) can dispatch is
    // listed here — 'home' and 'assessments' were missing, which silently
    // swallowed "Back to Home" and assessment doors.
    const NAVIGABLE_EVENT_TABS: readonly TabType[] = ['home', 'journal', 'assessments', 'attachment', 'eventReflection', 'regulation', 'guidedPractices', 'messageLab', 'relationshipTimeline', 'safeScripts', 'pause', 'speakToVoid', 'onboarding', 'profile', 'feedback', 'patternDynamics', 'library', 'mediaCenter', 'events'];
    const navigate = (event: Event) => {
      const tab = (event as CustomEvent<TabType>).detail;
      if (NAVIGABLE_EVENT_TABS.includes(tab)) dict.setActiveTab(tab);
    };
    const receiveMessageDraft = (event: Event) => {
      const detail: unknown = (event as CustomEvent<unknown>).detail;
      if (typeof detail === 'string') {
        dict.setPendingMessageDraft(detail);
        setPendingDraftPersonId(null);
      } else if (detail && typeof detail === 'object' && 'text' in detail && typeof detail.text === 'string') {
        dict.setPendingMessageDraft(detail.text);
        setPendingDraftPersonId('personId' in detail && typeof detail.personId === 'string' ? detail.personId : null);
      }
    };
    const attachmentSection = (event: Event) => {
      const section = (event as CustomEvent<string>).detail;
      if (typeof section !== 'string') return;
      setPendingAttachmentSection(section);
      dict.setActiveTab('attachment');
    };
    const practiceOpen = (event: Event) => {
      const slug = (event as CustomEvent<string>).detail;
      if (typeof slug !== 'string') return;
      const practice = getLibraryPracticeBySlug(slug);
      if (practice) recordOpen('practice', practice.id, practice.title, 'guidedPractices', { progressRef: practice.id });
      setPendingPracticeSlug(slug);
      dict.setActiveTab('guidedPractices');
    };
    const dynamicsOpen = (event: Event) => {
      const slug = (event as CustomEvent<string>).detail;
      if (typeof slug !== 'string') return;
      const pattern = getPatternBySlug(slug);
      if (pattern) recordOpen('pattern', pattern.id, pattern.title, 'patternDynamics');
      setPendingDynamicsSlug(slug);
      dict.setActiveTab('patternDynamics');
    };
    const genreOpen = (event: Event) => {
      const genreId = (event as CustomEvent<string>).detail;
      if (typeof genreId !== 'string' || !getBrowseGenre(genreId)) return;
      setPendingGenreId(genreId);
      dict.setActiveTab('patternDynamics');
    };
    const relationshipDynamicOpen = (event: Event) => {
      const slug = (event as CustomEvent<string>).detail;
      if (typeof slug !== 'string') return;
      const published = getRelationshipDynamicBySlug(slug);
      if (published) recordOpen('relationship-dynamic', published.id, published.title, 'relationshipDynamics');
      setPendingRelationshipDynamicSlug(slug);
      dict.setActiveTab('relationshipDynamics');
    };
    const messageLabView = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail === 'compose-incoming' || detail === 'compose-outgoing' || detail === 'threads') setPendingMessageLabView(detail);
      dict.setActiveTab('messageLab');
    };
    const pauseStart = (event: Event) => {
      const detail: unknown = (event as CustomEvent<unknown>).detail;
      const purpose = detail && typeof detail === 'object' && 'purpose' in detail && typeof detail.purpose === 'string' ? detail.purpose : null;
      setPendingPausePurpose(purpose);
      dict.setActiveTab('pause');
    };
    const safeScriptOpen = (event: Event) => {
      const situation = (event as CustomEvent<string>).detail;
      setPendingSafeScriptSituation(typeof situation === 'string' ? situation : null);
      dict.setActiveTab('safeScripts');
    };
    const safetyConstructOpen = (event: Event) => {
      const slug = (event as CustomEvent<string>).detail;
      if (typeof slug !== 'string') return;
      setPendingSafetyConstructSlug(slug);
      dict.setActiveTab('safetyConstructs');
    };
    const libraryBookOpen = (event: Event) => {
      const guideId = (event as CustomEvent<string>).detail;
      if (typeof guideId !== 'string' || guideId.length === 0) return;
      setPendingLibraryBookId(guideId);
      setPendingLibraryMediaId(null);
      dict.setActiveTab('library');
    };
    const mediaOpen = (event: Event) => {
      const mediaId = (event as CustomEvent<string>).detail;
      if (typeof mediaId !== 'string' || mediaId.length === 0) return;
      setPendingLibraryMediaId(mediaId);
      setPendingLibraryBookId(null);
      dict.setActiveTab('mediaCenter');
    };
    const symptomOpen = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      if (typeof id !== 'string') return;
      const match = getCoreAilments().find((item) => item.id === id);
      if (!match) return;
      recordOpen('symptom', match.id, match.name, 'dictionary', { subtitle: match.category });
      dict.setSearchQuery('');
      dict.setSelectedCategory(match.category);
      dict.setSelectedAilment(match as import('./types').Ailment);
      dict.setActiveTab('dictionary');
    };
    const originBack = (event: Event) => {
      const door = (event as CustomEvent<ExplorationDoor>).detail;
      if (!door || typeof door !== 'object' || typeof door.type !== 'string') return;
      openDoor(door, { recordOrigin: false });
    };
    window.addEventListener('bodysignal:navigate', navigate);
    window.addEventListener('bodysignal:message-lab-view', messageLabView);
    window.addEventListener('bodysignal:pause-start', pauseStart);
    window.addEventListener('bodysignal:safe-script', safeScriptOpen);
    window.addEventListener('bodysignal:message-draft', receiveMessageDraft);
    window.addEventListener('bodysignal:attachment-section', attachmentSection);
    window.addEventListener('bodysignal:practice-open', practiceOpen);
    window.addEventListener('bodysignal:dynamics-open', dynamicsOpen);
    window.addEventListener('bodysignal:genre-open', genreOpen);
    window.addEventListener('bodysignal:relationship-dynamic-open', relationshipDynamicOpen);
    window.addEventListener('bodysignal:safety-construct-open', safetyConstructOpen);
    window.addEventListener('bodysignal:library-book-open', libraryBookOpen);
    window.addEventListener('bodysignal:media-open', mediaOpen);
    window.addEventListener('bodysignal:symptom-open', symptomOpen);
    window.addEventListener('bodysignal:origin-back', originBack);
      return () => { window.removeEventListener('bodysignal:navigate', navigate); window.removeEventListener('bodysignal:message-lab-view', messageLabView); window.removeEventListener('bodysignal:pause-start', pauseStart); window.removeEventListener('bodysignal:safe-script', safeScriptOpen); window.removeEventListener('bodysignal:message-draft', receiveMessageDraft); window.removeEventListener('bodysignal:attachment-section', attachmentSection); window.removeEventListener('bodysignal:practice-open', practiceOpen); window.removeEventListener('bodysignal:dynamics-open', dynamicsOpen); window.removeEventListener('bodysignal:genre-open', genreOpen); window.removeEventListener('bodysignal:relationship-dynamic-open', relationshipDynamicOpen); window.removeEventListener('bodysignal:safety-construct-open', safetyConstructOpen); window.removeEventListener('bodysignal:library-book-open', libraryBookOpen); window.removeEventListener('bodysignal:media-open', mediaOpen); window.removeEventListener('bodysignal:symptom-open', symptomOpen); window.removeEventListener('bodysignal:origin-back', originBack); };
  }, [dict.setActiveTab, dict.setPendingMessageDraft, recordOpen]);

  // Browser Back support: tab switches push a same-document hash entry, so
  // Back and Forward move between tabs instead of leaving the app. A reload
  // returns to Home (existing behavior the toolkit specs rely on).
  const firstTabRef = React.useRef(true);
  React.useEffect(() => {
    const tab = dict.activeTab;
    if (firstTabRef.current) {
      firstTabRef.current = false;
      // A topic deep-link (#attachment/<section>) implies the attachment tab:
      // honor it across reloads and fresh loads instead of resetting the
      // shell. The journal "Edit in topic" round trip depends on this — the
      // topic hash in the URL reopens the section it names.
      if (/^#attachment\/[a-z0-9-]+/.test(window.location.hash)) {
        handleSetActiveTab('attachment');
        return;
      }
      const nav = window.performance?.getEntriesByType?.('navigation')[0] as { type?: string } | undefined;
      if (nav?.type === 'reload') {
        window.history.replaceState({ tab: 'home' }, '', '#/home');
        return;
      }
      const match = window.location.hash.match(/^#\/([A-Za-z]+)$/);
      if (match && (HASHABLE_TABS as readonly string[]).includes(match[1])) {
        if (match[1] !== tab) handleSetActiveTab(match[1] as TabType);
        return;
      }
      window.history.replaceState({ tab }, '', `#/${tab}`);
      return;
    }
    // A topic deep-link owns the URL while its tab is active. The attachment
    // reader syncs an arriving initial section to the hash from a child
    // effect, which runs before this parent effect — overwriting it here with
    // the tab hash would drop the deep-link the child just wrote (and break
    // the journal "Edit in topic" round trip).
    if ((tab === 'attachment' || tab === 'eventReflection') && /^#attachment\//.test(window.location.hash)) return;
    if (window.location.hash !== `#/${tab}`) window.history.pushState({ tab }, '', `#/${tab}`);
  }, [dict.activeTab, handleSetActiveTab]);
  React.useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const tab = (event.state as { tab?: unknown } | null)?.tab;
      if (typeof tab === 'string' && (HASHABLE_TABS as readonly string[]).includes(tab)) handleSetActiveTab(tab as TabType);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [handleSetActiveTab]);

  return (
    <AppLayout>
      <Navigation
        activeTab={dict.activeTab}
        setActiveTab={handleSetActiveTab}
        openDecoder={openDecoder}
      />
      <AuthSection />
      {/* No z-index here: a stacking context on the whole content region would
          trap every in-page dialog (the practice player, the assessment host)
          beneath the primary navigation, and make their controls unclickable.
          The content still paints above the decorative z-0 background layer by
          document order. */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden relative">
        <TabContentRouter
          activeTab={dict.activeTab}
          setActiveTab={handleSetActiveTab}
          searchQuery={dict.searchQuery}
          setSearchQuery={dict.setSearchQuery}
          selectedCategory={dict.selectedCategory}
          setSelectedCategory={dict.setSelectedCategory}
          selectedAilment={dict.selectedAilment}
          setSelectedAilment={dict.setSelectedAilment}
          filteredAilments={dict.filteredAilments}
          categories={dict.categories}
          globalTone="witty"
          customSymptom={decoder.customSymptom}
          setCustomSymptom={decoder.setCustomSymptom}
          customHabits={decoder.customHabits}
          setCustomHabits={decoder.setCustomHabits}
          isDecoding={decoder.isDecoding}
          decodedResult={decoder.decodedResult}
          decodeError={decoder.decodeError}
          handleDecodeSymptom={decoder.handleDecodeSymptom}
          setDecodedResult={decoder.setDecodedResult}
          onJournalRedirect={() => dict.setActiveTab('journal')}
          openDecoder={openDecoder}
          onOpenQuiz={handleOpenQuiz}
          highlightPatternId={dict.highlightPatternId}
          onClearHighlightPattern={() => dict.setHighlightPatternId(null)}
          onOpenJournal={handleOpenJournal}
          journalPromptData={dict.journalPromptData}
          onOpenLenses={handleOpenLenses}
          onOpenAttachmentPattern={handleOpenAttachmentPattern}
          pendingMessageDraft={dict.pendingMessageDraft}
          onConsumeMessageDraft={() => { dict.setPendingMessageDraft(null); setPendingDraftPersonId(null); }}
          pendingDraftPersonId={pendingDraftPersonId}
          initialAttachmentSection={pendingAttachmentSection}
          onConsumeInitialAttachmentSection={() => setPendingAttachmentSection(null)}
          onOpenMessage={(recordId, personId) => { setPendingMessageRecordId(recordId ?? null); setPendingMessagePersonId(personId ?? null); dict.setActiveTab('messageLab'); }}
          pendingMessageRecordId={pendingMessageRecordId}
          pendingMessagePersonId={pendingMessagePersonId}
          onConsumeMessageRecord={() => { setPendingMessageRecordId(null); setPendingMessagePersonId(null); }}
          pendingMessageLabView={pendingMessageLabView}
          onConsumeMessageLabView={() => setPendingMessageLabView(null)}
          pendingPausePurpose={pendingPausePurpose}
          onConsumePausePurpose={() => setPendingPausePurpose(null)}
          pendingSafeScriptSituation={pendingSafeScriptSituation}
          onConsumeSafeScriptSituation={() => setPendingSafeScriptSituation(null)}
          initialPracticeSlug={pendingPracticeSlug}
          onConsumePracticeSlug={() => setPendingPracticeSlug(null)}
          initialDynamicsSlug={pendingDynamicsSlug}
          onConsumeDynamicsSlug={() => setPendingDynamicsSlug(null)}
          initialGenreId={pendingGenreId}
          onConsumeInitialGenreId={() => setPendingGenreId(null)}
          initialRelationshipDynamicSlug={pendingRelationshipDynamicSlug}
          onConsumeRelationshipDynamicSlug={() => setPendingRelationshipDynamicSlug(null)}
          initialSafetyConstructSlug={pendingSafetyConstructSlug}
          onConsumeSafetyConstructSlug={() => setPendingSafetyConstructSlug(null)}
          initialLibraryBookId={pendingLibraryBookId}
          onConsumeLibraryBookId={() => setPendingLibraryBookId(null)}
          initialLibraryMediaId={pendingLibraryMediaId}
          onConsumeLibraryMediaId={() => setPendingLibraryMediaId(null)}
          onOpenPersonPattern={(patternId) => { setPendingDynamicsSlug(patternId); handleSetActiveTab('patternDynamics'); }}
          onSearch={(result) => {
            // A deliberate search selection is exactly the kind of open the
            // "Continue" surface is for. Index/self-referential results are not.
            if (result.type !== 'profile' && result.type !== 'feedback') {
              const KIND_BY_SEARCH_TYPE: Partial<Record<string, RecentContentKind>> = {
                medical: 'symptom', pattern: 'pattern', attachment: 'attachment', practice: 'practice',
                'pattern-dynamics': 'pattern', 'relationship-dynamic': 'relationship-dynamic', 'safety-construct': 'safety-construct',
              };
              const kind = KIND_BY_SEARCH_TYPE[result.type];
              if (kind && result.destination.id) {
                recordOpen(kind, result.destination.id, result.title, result.destination.tab, { subtitle: result.subtitle });
              }
            }
            dict.setSearchQuery(result.type === 'medical' ? result.title : '');
            dict.setSelectedCategory(result.type === 'medical' ? 'All' : null);
            if (result.type === 'medical' && result.destination.id) {
              const match = getCoreAilments().find((item) => item.id === result.destination.id);
              dict.setSelectedAilment((match as import('./types').Ailment | undefined) ?? null);
            } else {
              dict.setSelectedAilment(null);
            }
            if (result.type === 'pattern' && result.destination.id) dict.setHighlightPatternId(result.destination.id);
            if (result.type === 'pattern-dynamics' && result.destination.id) { setPendingDynamicsSlug(result.destination.id); }
            if (result.type === 'relationship-dynamic' && result.destination.id) { setPendingRelationshipDynamicSlug(result.destination.id); }
            if (result.type === 'safety-construct' && result.destination.id) { setPendingSafetyConstructSlug(result.destination.id); }
            if (result.type === 'attachment' && result.destination.id) setPendingAttachmentSection(result.destination.id);
            if (result.type === 'practice' && result.destination.id) { setPendingPracticeSlug(result.destination.id); }
            handleSetActiveTab(result.destination.tab);
          }}
        />
      </div>
      <AssessmentQuizHost
        isOpen={showQuiz}
        onClose={() => setShowQuiz(false)}
        onNavigateToPattern={(patternId) => {
          setShowQuiz(false);
          dict.setHighlightPatternId(patternId);
          dict.setActiveTab('patterns');
        }}
      />
      <PremiumPaywall authFetch={authFetch} />
      <AppFooter />
      <MedicalDisclosureModal
        open={disclosureOpen}
        onAcknowledge={handleDisclosureAcknowledge}
      />
    </AppLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      {/* Mounts cross-device sync AFTER auth resolves; renders children
          immediately and reconciles in the background. */}
      <AccountSyncProvider>
      <PremiumProvider>
        <CurrentSignalProvider>
          <AppErrorBoundary>
            <AppInner />
          </AppErrorBoundary>
        </CurrentSignalProvider>
      </PremiumProvider>
      </AccountSyncProvider>
    </AuthProvider>
  );
}