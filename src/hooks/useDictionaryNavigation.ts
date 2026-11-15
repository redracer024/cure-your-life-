import { useState, useMemo } from 'react';
import { AilmentCore } from '../types/dictionary';
import { Ailment } from '../types';
import {
  getCoreAilments,
  getCoreAilmentsByCategory,
  searchCoreAilments,
  getCategories
} from '../data';
import { isSearchOnlyAilment } from '../lib/ailments/constants';

export type TabType =
  | 'home'
  | 'dictionary'
  | 'decoder'
  | 'daily'
  | 'journal'
  | 'patterns'
  | 'attachment'
  | 'assessments'
  | 'eventReflection'
  | 'lenses'
  | 'relationshipLab'
  | 'myBodySignal'
  | 'messageLab'
  | 'relationshipTimeline'
  | 'guidedPractices'
  | 'regulation'
  | 'safeScripts'
  | 'pause'
  | 'speakToVoid'
  | 'onboarding'
  | 'profile'
  | 'feedback'
  | 'patternDynamics'
  | 'relationshipDynamics'
  | 'safetyConstructs'
  | 'library'
  | 'mediaCenter'
  | 'events';

export interface JournalPromptData {
  sourceType: 'pattern-journal-prompt';
  sourcePatternId: string;
  sourcePatternName: string;
  prompt: string;
}

export interface DictionaryNavigation {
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
  highlightPatternId: string | null;
  setHighlightPatternId: (id: string | null) => void;
  journalPromptData: JournalPromptData | null;
  setJournalPromptData: (data: JournalPromptData | null) => void;
  setPendingMessageDraft: (message: string | null) => void;
  pendingMessageDraft: string | null;
}

export function useDictionaryNavigation(): DictionaryNavigation {
  // A topic deep-link (#attachment/<section>) implies the attachment tab from
  // the first render — so StrictMode double-effects and parent/child effect
  // ordering can never observe a mismatched tab and overwrite the link with
  // the tab hash. The journal "Edit in topic" round trip depends on this.
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (typeof window === 'undefined') return 'home';
    if (/^#attachment\//.test(window.location.hash)) return 'attachment';
    // ?pattern=<slug> is a deep link to Pattern Dynamics: reloading a pattern
    // page returns to that page, never to Home. (The pattern view itself
    // resolves the slug and ignores an unknown one.)
    const params = new URLSearchParams(window.location.search);
    if (params.get('pattern')) return 'patternDynamics';
    // A reloaded library book/media detail reopens its room; the reader's own
    // stored place restores the chapter.
    if (params.get('media')) return 'mediaCenter';
    if (params.get('book') || window.location.hash === '#/library') return 'library';
    return 'home';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedAilment, setSelectedAilment] = useState<Ailment | null>(null);
  const [highlightPatternId, setHighlightPatternId] = useState<string | null>(null);
  const [journalPromptData, setJournalPromptData] = useState<JournalPromptData | null>(null);
  const [pendingMessageDraft, setPendingMessageDraft] = useState<string | null>(null);

  const categories = useMemo(() => {
    return getCategories();
  }, []);

  const filteredAilments = useMemo(() => {
    const normalizedSearchQuery = searchQuery.trim().toLowerCase();
    const isSearching = normalizedSearchQuery.length > 0;

    let results: AilmentCore[];
    if (isSearching) {
      results = searchCoreAilments(normalizedSearchQuery);
    } else {
      results = selectedCategory && selectedCategory !== 'All'
        ? getCoreAilmentsByCategory(selectedCategory)
        : getCoreAilments();
    }

    const filtered = results.filter(ailment => {
      const searchOnly = isSearchOnlyAilment(ailment);
      if (searchOnly && !isSearching) return false;

      const matchesCategory = isSearching || selectedCategory === 'All' || ailment.category === selectedCategory;
      return matchesCategory;
    });

    return filtered.sort((a, b) => a.name.localeCompare(b.name));
  }, [searchQuery, selectedCategory]);

  return {
    activeTab, setActiveTab,
    searchQuery, setSearchQuery,
    selectedCategory, setSelectedCategory,
    selectedAilment, setSelectedAilment,
    filteredAilments, categories,
    highlightPatternId, setHighlightPatternId,
    journalPromptData, setJournalPromptData,
    pendingMessageDraft, setPendingMessageDraft,
  };
}
