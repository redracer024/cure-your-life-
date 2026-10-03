import React, { useCallback, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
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
import { MedicalDisclosureModal, hasDisclosureAcknowledged, MEDICAL_DISCLOSURE_VERSION } from './components/legal/MedicalDisclosureModal';

function AppInner() {
  const auth = useAuth();
  const premium = usePremium();
  const decoder = useDecoderState(premium.isPremium, premium.setShowPaywall);
  const dict = useDictionaryNavigation();
  const [showQuiz, setShowQuiz] = useState(false);
  const [pendingMessageRecordId, setPendingMessageRecordId] = useState<string | null>(null);
  const [pendingMessagePersonId, setPendingMessagePersonId] = useState<string | null>(null);
  const [pendingDraftPersonId, setPendingDraftPersonId] = useState<string | null>(null);
  const [pendingAttachmentSection, setPendingAttachmentSection] = useState<string | null>(null);
  const [pendingPracticeSlug, setPendingPracticeSlug] = useState<string | null>(null);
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
    const navigate = (event: Event) => {
      const tab = (event as CustomEvent<TabType>).detail;
      if (tab === 'journal' || tab === 'attachment' || tab === 'eventReflection' || tab === 'regulation' || tab === 'guidedPractices' || tab === 'messageLab' || tab === 'relationshipTimeline' || tab === 'safeScripts' || tab === 'pause' || tab === 'speakToVoid' || tab === 'onboarding' || tab === 'profile' || tab === 'feedback') dict.setActiveTab(tab);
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
      setPendingPracticeSlug(slug);
      dict.setActiveTab('guidedPractices');
    };
    window.addEventListener('bodysignal:navigate', navigate);
    window.addEventListener('bodysignal:message-draft', receiveMessageDraft);
    window.addEventListener('bodysignal:attachment-section', attachmentSection);
    window.addEventListener('bodysignal:practice-open', practiceOpen);
    return () => { window.removeEventListener('bodysignal:navigate', navigate); window.removeEventListener('bodysignal:message-draft', receiveMessageDraft); window.removeEventListener('bodysignal:attachment-section', attachmentSection); window.removeEventListener('bodysignal:practice-open', practiceOpen); };
  }, [dict.setActiveTab, dict.setPendingMessageDraft]);

  return (
    <AppLayout>
      <Navigation
        activeTab={dict.activeTab}
        setActiveTab={handleSetActiveTab}
        openDecoder={openDecoder}
      />
      <AuthSection />
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden relative z-10">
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
          onOpenMessage={(recordId, personId) => { setPendingMessageRecordId(recordId ?? null); setPendingMessagePersonId(personId ?? null); dict.setActiveTab('messageLab'); }}
          pendingMessageRecordId={pendingMessageRecordId}
          pendingMessagePersonId={pendingMessagePersonId}
          onConsumeMessageRecord={() => { setPendingMessageRecordId(null); setPendingMessagePersonId(null); }}
          initialPracticeSlug={pendingPracticeSlug}
          onConsumePracticeSlug={() => setPendingPracticeSlug(null)}
          onSearch={(result) => {
            dict.setSearchQuery(result.type === 'medical' ? result.title : '');
            dict.setSelectedCategory(result.type === 'medical' ? 'All' : null);
            if (result.type === 'medical' && result.destination.id) {
              const match = getCoreAilments().find((item) => item.id === result.destination.id);
              dict.setSelectedAilment((match as import('./types').Ailment | undefined) ?? null);
            } else {
              dict.setSelectedAilment(null);
            }
            if (result.type === 'pattern' && result.destination.id) dict.setHighlightPatternId(result.destination.id);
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
      <PremiumProvider>
        <CurrentSignalProvider>
          <AppErrorBoundary>
            <AppInner />
          </AppErrorBoundary>
        </CurrentSignalProvider>
      </PremiumProvider>
    </AuthProvider>
  );
}