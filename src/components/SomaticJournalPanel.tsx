import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SomaticJournalEntry } from '../types';
import { authFetch } from '../lib/supabaseClient';
import { 
  Plus, 
  BookOpen, 
  Activity, 
  Smile, 
  Calendar, 
  Trash2, 
  Sparkles, 
  TrendingUp, 
  AlertCircle,
  Clock,
  Heart,
  ChevronRight,
  Brain,
  PenLine,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar, 
  Legend, 
  Tooltip 
} from 'recharts';
import type { JournalPromptData } from '../hooks/useDictionaryNavigation';
import { useAuth } from '../context/AuthContext';
import {
  loadJournalEntries,
  saveJournalEntries,
  getJournalOwnerKey,
} from '../lib/storage/journalStorage';
import {
  loadAilmentReflections,
  getAilmentReflectionOwnerKey,
} from '../lib/storage/ailmentReflectionStorage';
import type {
  AilmentReflectionRecord,
} from '../lib/ailments/reflectionPrompts';
import {
  loadAttachmentReflections,
} from '../lib/storage/attachmentReflectionStorage';
import type {
  AttachmentReflectionRecord,
} from '../lib/storage/attachmentReflectionStorage';
import { resolveListOwner } from '../lib/storage/ownerScopedStorage';
import {
  isSomaticCheckin,
  saveFreeformObservation,
  OBSERVATION_TEXT_MAX,
} from '../lib/journal/observationModel';
import { ObservationCard } from './journal/ObservationCard';
import {
  buildJournalRadarData,
  getJournalInsight,
} from '../lib/analysis/journalInsights';
import { ObservedInterpreted } from './ui/ObservedInterpreted';
import type { StorageOwner } from '../lib/storage/ownerScopedStorage';
import {
  buildJournalAnalysisRequest,
  JOURNAL_AI_TRANSMISSION_DISCLOSURE,
  JOURNAL_LOCAL_SAVE_DISCLOSURE,
  SAFE_JOURNAL_AI_UNAVAILABLE_CONNECTION,
  SAFE_JOURNAL_FALLBACK_CONNECTION,
  SAFE_JOURNAL_FALLBACK_REVIEW,
} from '../lib/analysis/symptomAnalysisContract';

interface SomaticJournalPanelProps {
  initialPromptData?: JournalPromptData | null;
  /** Unified-search style navigation, threaded for connection chips (Part XI). */
  onSearch?: (result: import('../lib/search/unifiedSearch').UnifiedSearchResult) => void;
}

export default function SomaticJournalPanel({ initialPromptData, onSearch }: SomaticJournalPanelProps) {
  const [entries, setEntries] = useState<SomaticJournalEntry[]>([]);
  const [physicalSymptom, setPhysicalSymptom] = useState('');
  const [emotionalState, setEmotionalState] = useState('');
  const [descriptionOfDay, setDescriptionOfDay] = useState('');
  const [intensity, setIntensity] = useState<number>(5);
  const [radarMode, setRadarMode] = useState<'profile' | 'progress'>('profile');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterEmotion, setFilterEmotion] = useState('All');
  const [activePrompt, setActivePrompt] = useState<JournalPromptData | null>(null);
  const [reflectionResponse, setReflectionResponse] = useState('');
  const [sendJournalToAI, setSendJournalToAI] = useState(false);
  const [draftSaveStatus, setDraftSaveStatus] = useState<'idle' | 'saved' | 'unavailable'>('idle');
  const [ailmentReflections, setAilmentReflections] = useState<AilmentReflectionRecord[]>([]);
  const [attachmentReflections, setAttachmentReflections] = useState<AttachmentReflectionRecord[]>([]);
  const [openReflectionSets, setOpenReflectionSets] = useState<Set<string>>(new Set());
  const [reflectionSearch, setReflectionSearch] = useState('');
  // Part IX: the Journal's primary surface — one Today note + recent observations.
  const [todayText, setTodayText] = useState('');
  const [todayStatus, setTodayStatus] = useState<'idle' | 'saved' | 'error' | 'unavailable'>('idle');

  const auth = useAuth();
  const ownerRef = useRef<StorageOwner | null>(null);
  const ownerKeyRef = useRef<string | null>(null);
  const ownerEpochRef = useRef(0);
  const restoredDraftOwnerRef = useRef<string | null>(null);
  const restoringDraftRef = useRef(false);

  // Resolve the explicit owner only once auth ownership is settled.
  const owner = resolveListOwner(auth.authResolved, auth.authUser);

  // Track the owner the in-memory state belongs to. Any ownership change must
  // invalidate prior in-memory data immediately.
  useEffect(() => {
    if (!auth.authResolved) {
      ownerRef.current = null;
      ownerKeyRef.current = null;
      ownerEpochRef.current += 1;
      setEntries([]);
      return;
    }
    if (!owner) {
      setEntries([]);
      return;
    }
    const key = getJournalOwnerKey(owner);
    if (ownerKeyRef.current === key) return;

    ownerKeyRef.current = key;
    ownerRef.current = owner;
    ownerEpochRef.current += 1;
    const epoch = ownerEpochRef.current;
    // Invalidate prior owner's in-memory entries immediately on switch.
    setEntries([]);

    const loaded = loadJournalEntries(owner);
    if (epoch !== ownerEpochRef.current) return;
    if (loaded.status === 'loaded') {
      setEntries(loaded.items as SomaticJournalEntry[]);
      return;
    }
    // A new owner starts with an empty journal. Example or demo entries are
    // never seeded into a user's journal, never persisted, and never counted
    // as their history.
    setEntries([]);
  }, [auth.authResolved, owner]);

  useEffect(() => {
    if (!auth.authResolved || !owner) {
      restoredDraftOwnerRef.current = null;
      restoringDraftRef.current = false;
      setPhysicalSymptom('');
      setEmotionalState('');
      setDescriptionOfDay('');
      setIntensity(5);
      setReflectionResponse('');
      setActivePrompt(null);
      setSendJournalToAI(false);
      return;
    }
    const ownerKey = getJournalOwnerKey(owner);
    if (restoredDraftOwnerRef.current === ownerKey) return;
    restoredDraftOwnerRef.current = ownerKey;
    restoringDraftRef.current = true;
    setPhysicalSymptom('');
    setEmotionalState('');
    setDescriptionOfDay('');
    setIntensity(5);
    setReflectionResponse('');
    setActivePrompt(null);
    setSendJournalToAI(false);

    try {
      const raw = window.localStorage.getItem(`${ownerKey}:entry-draft:v1`);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const draft = parsed as Record<string, unknown>;
          if (typeof draft.physicalSymptom === 'string') setPhysicalSymptom(draft.physicalSymptom);
          if (typeof draft.emotionalState === 'string') setEmotionalState(draft.emotionalState);
          if (typeof draft.descriptionOfDay === 'string') setDescriptionOfDay(draft.descriptionOfDay);
          if (typeof draft.intensity === 'number' && Number.isFinite(draft.intensity)) setIntensity(Math.max(1, Math.min(10, draft.intensity)));
          if (typeof draft.reflectionResponse === 'string') setReflectionResponse(draft.reflectionResponse);
          if (typeof draft.prompt === 'string' && draft.prompt.trim()) {
            setActivePrompt({ sourceType: 'pattern-journal-prompt', prompt: draft.prompt, sourcePatternId: typeof draft.sourcePatternId === 'string' ? draft.sourcePatternId : '', sourcePatternName: typeof draft.sourcePatternName === 'string' ? draft.sourcePatternName : 'Saved reflection' });
          }
          setDraftSaveStatus('saved');
        }
      }
    } catch {
      setDraftSaveStatus('unavailable');
    }
    queueMicrotask(() => { restoringDraftRef.current = false; });
  }, [auth.authResolved, owner]);

  useEffect(() => {
    if (!auth.authResolved || !owner || restoringDraftRef.current) return;
    const ownerKey = getJournalOwnerKey(owner);
    const hasDraft = physicalSymptom || emotionalState || descriptionOfDay || reflectionResponse || activePrompt;
    if (!hasDraft) {
      try { window.localStorage.removeItem(`${ownerKey}:entry-draft:v1`); } catch { setDraftSaveStatus('unavailable'); }
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(`${ownerKey}:entry-draft:v1`, JSON.stringify({
          physicalSymptom, emotionalState, descriptionOfDay, intensity, reflectionResponse,
          prompt: activePrompt?.prompt, sourcePatternId: activePrompt?.sourcePatternId,
          sourcePatternName: activePrompt?.sourcePatternName, updatedAt: Date.now(),
        }));
        setDraftSaveStatus('saved');
      } catch {
        setDraftSaveStatus('unavailable');
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [auth.authResolved, owner, physicalSymptom, emotionalState, descriptionOfDay, intensity, reflectionResponse, activePrompt]);

  // Load the generic ailment reflection worksheet sets for the current owner.
  // Kept fully separate from the somatic log list so reflection Q/A never
  // pollutes the radar analytics or somatic filters.
  //
  // Deps are keyed on the OWNER KEY (string), not the owner object:
  // resolveListOwner returns a fresh object each render, so listing `owner`
  // here re-ran this effect every render and its unconditional setState fed
  // React's "Maximum update depth exceeded" loop. ownerRef is set by the
  // entry-loading effect above, which declares the same key and runs first.
  const ownerKey = owner ? getJournalOwnerKey(owner) : null;
  useEffect(() => {
    if (!auth.authResolved || !ownerKey || !ownerRef.current) {
      setAilmentReflections([]);
      setAttachmentReflections([]);
      return;
    }
    const loaded = loadAilmentReflections(ownerRef.current);
    if (loaded.status === 'loaded') {
      const records = (loaded.items as AilmentReflectionRecord[]).filter(
        (r) => r.type === 'ailment-reflection',
      );
      setAilmentReflections(records);
      setOpenReflectionSets(new Set(records.length > 0 ? [records[0].id] : []));
    } else {
      setAilmentReflections([]);
    }
    // Attachment Dynamics reflection answers (question, answer, topic, date)
    // live in their own owner-scoped list and surface here beside the ailment
    // sets so a saved answer is findable through the journal's normal
    // navigation. Editing happens back in the topic (see Edit in topic).
    const attachmentLoaded = loadAttachmentReflections(ownerRef.current);
    if (attachmentLoaded.status === 'loaded') {
      setAttachmentReflections(
        (attachmentLoaded.items as AttachmentReflectionRecord[]).filter(
          (r) => r.type === 'attachment-reflection',
        ),
      );
    } else {
      setAttachmentReflections([]);
    }
  }, [auth.authResolved, ownerKey]);

  // Handle incoming journal prompt from pattern detail
  useEffect(() => {
    if (initialPromptData) {
      if (activePrompt?.prompt === initialPromptData.prompt && activePrompt?.sourcePatternId === initialPromptData.sourcePatternId) return;
      setActivePrompt(initialPromptData);
      setReflectionResponse('');
    }
  }, [initialPromptData]);

  const dismissPrompt = useCallback(() => {
    if (reflectionResponse.trim() && !confirm("You have an unsaved reflection response. Discard it?")) return;
    setActivePrompt(null);
    setReflectionResponse('');
  }, [reflectionResponse]);
  
  // Suggested emotions for quick selection
  const suggestedEmotions = [
    "Overwhelmed", "Anxious", "Suppressing Anger", "Insecure", 
    "Micro-managing", "Stubborn", "Guilty", "Grieving", "Numb"
  ];


  const handleLogSymptom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!physicalSymptom.trim() || !emotionalState.trim()) return;

    setIsAnalyzing(true);

    // Capture ownership at request start. The AI fetch below is async; if the
    // owner switches before it resolves, the stale response must never be
    // appended to the new owner's journal.
    const startEpoch = ownerEpochRef.current;
    const startOwner = ownerRef.current;

    let connectionText = SAFE_JOURNAL_FALLBACK_CONNECTION;
    let roastText = SAFE_JOURNAL_FALLBACK_REVIEW;

    if (sendJournalToAI) {
      try {
        const response = await authFetch('/api/analyze-symptom', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(buildJournalAnalysisRequest({
            physicalSymptom,
            emotionalState,
            descriptionOfDay,
          })),
        });

        if (response.ok) {
          const data = await response.json();
          if (data.emotionalRoot) connectionText = data.emotionalRoot;
          if (data.sarcasticReview) roastText = data.sarcasticReview;
        } else {
          connectionText = SAFE_JOURNAL_AI_UNAVAILABLE_CONNECTION;
        }
      } catch (err) {
        console.warn("AI analysis endpoint failed; saving journal entry without personalized analysis.", err);
        connectionText = SAFE_JOURNAL_AI_UNAVAILABLE_CONNECTION;
      }
    }

    const newEntry: SomaticJournalEntry = {
      id: `sje-${Date.now()}`,
      date: new Date().toLocaleDateString(undefined, { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric',
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      physicalSymptom: physicalSymptom.trim(),
      emotionalState: emotionalState.trim(),
      descriptionOfDay: descriptionOfDay.trim() || "No specific daily notes provided.",
      potentialConnection: connectionText,
      sarcasticReview: roastText,
      intensity: intensity,
      reflectionPrompt: activePrompt?.prompt,
      reflectionResponse: reflectionResponse.trim() || undefined,
      sourcePatternId: activePrompt?.sourcePatternId,
      sourcePatternName: activePrompt?.sourcePatternName,
    };

    // Ownership must be unchanged across the async AI fetch. If the user
    // switched accounts, discard the stale result instead of cross-appending.
    if (ownerEpochRef.current !== startEpoch || !startOwner) {
      setIsAnalyzing(false);
      setReflectionResponse('');
      return;
    }

    const updated = [newEntry, ...entries];
    setEntries(updated);
    saveJournalEntries(updated, startOwner);
    try { window.localStorage.removeItem(`${getJournalOwnerKey(startOwner)}:entry-draft:v1`); } catch { /* saved entry remains safe */ }
    setDraftSaveStatus('idle');

    // Reset inputs
    setPhysicalSymptom('');
    setEmotionalState('');
    setDescriptionOfDay('');
    setIntensity(5);
    setReflectionResponse('');
    setIsAnalyzing(false);
  };

  const reloadEntries = useCallback(() => {
    const activeOwner = ownerRef.current;
    if (!activeOwner) return;
    const loaded = loadJournalEntries(activeOwner);
    if (loaded.status === 'loaded') setEntries(loaded.items as SomaticJournalEntry[]);
  }, []);

  const handleSaveToday = (e: React.FormEvent) => {
    e.preventDefault();
    const activeOwner = ownerRef.current;
    if (!activeOwner) {
      setTodayStatus('unavailable');
      return;
    }
    const result = saveFreeformObservation(activeOwner, {
      text: todayText,
      source: { type: 'journal', id: 'today' },
    });
    if (result.status === 'saved' && result.entry) {
      setEntries([result.entry, ...entries]);
      setTodayText('');
      setTodayStatus('saved');
    } else if (result.status === 'unavailable' || result.status === 'invalid-owner') {
      setTodayStatus('unavailable');
    } else {
      setTodayStatus('error');
    }
  };

  const deleteEntry = (id: string) => {
    if (confirm("Delete this journal entry? This also removes it from your charts. This cannot be undone.")) {
      const updated = entries.filter(e => e.id !== id);
      const activeOwner = ownerRef.current;
      if (!activeOwner) {
        setEntries(updated);
        return;
      }
      setEntries(updated);
      saveJournalEntries(updated, activeOwner);
    }
  };  // Observation-model entries (guided questions, body notes, freeform Today
  // notes) render as observation cards ABOVE the somatic ledger; the radar,
  // emotion filters, and somatic history only count real somatic check-ins so
  // non-somatic entries never pollute the analytics (Part IX).
  const observationEntries = entries.filter((entry) => !isSomaticCheckin(entry));
  const somaticEntries = entries.filter(isSomaticCheckin);

  // Extract all unique logged emotions for filtering
  const uniqueEmotions = ['All', ...Array.from(new Set(somaticEntries.map(e => e.emotionalState)))];

  // Filter entries
  const filteredEntries = somaticEntries.filter(e => {
    const matchesSearch = e.physicalSymptom.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          e.descriptionOfDay.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          e.potentialConnection?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesEmotion = filterEmotion === 'All' || e.emotionalState === filterEmotion;
    return matchesSearch && matchesEmotion;
  });

  // Calculate some fun connection insights
  const totalLogs = somaticEntries.length;
  const filteredAilmentReflections = ailmentReflections.filter((rec) => {
    const query = reflectionSearch.trim().toLowerCase();
    if (!query) return true;
    return rec.ailmentTitle.toLowerCase().includes(query) ||
      Object.values(rec.prompts).some((prompt) => typeof prompt === 'string' && prompt.toLowerCase().includes(query)) ||
      Object.values(rec.answers).some((answer) => typeof answer === 'string' && answer.toLowerCase().includes(query));
  });
  const filteredAttachmentReflections = attachmentReflections.filter((rec) => {
    const query = reflectionSearch.trim().toLowerCase();
    if (!query) return true;
    return rec.sectionTitle.toLowerCase().includes(query) ||
      rec.moduleTitle.toLowerCase().includes(query) ||
      Object.values(rec.prompts).some((prompt) => typeof prompt === 'string' && prompt.toLowerCase().includes(query)) ||
      Object.values(rec.answers).some((answer) => typeof answer === 'string' && answer.toLowerCase().includes(query));
  });
  const openAttachmentTopic = (sectionId: string) => {
    window.dispatchEvent(new CustomEvent('bodysignal:attachment-section', { detail: sectionId }));
  };
  const mostCommonEmotion = somaticEntries.reduce((acc, current) => {
    acc[current.emotionalState] = (acc[current.emotionalState] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const sortedEmotions = Object.entries(mostCommonEmotion).sort((a, b) => {
    const countA = Number(a[1]) || 0;
    const countB = Number(b[1]) || 0;
    return countB - countA;
  });
  const mostLoggedEmotion = sortedEmotions.length > 0 ? sortedEmotions[0][0] : "None yet";

  // Pure, tested categorization and insight logic (see
  // src/lib/analysis/journalInsights.ts). Domain labels describe body regions
  // only; they never assign emotions or causes to body parts.
  const radarData = buildJournalRadarData(somaticEntries).map((domain) => ({
    subject: domain.subject,
    description: domain.description,
    "Log Frequency": domain.frequency,
    "Average Severity": domain.averageSeverity,
    "Recent Tension": domain.recentTension,
    "Baseline Tension": domain.baselineTension,
  }));

  // Observation vs interpretation: currentInsight.observed reports only what
  // the user's own entries show; currentInsight.interpreted is one possible
  // reading to explore, never a diagnosis or a claim about cause.
  const currentInsight = getJournalInsight(somaticEntries, radarMode, buildJournalRadarData(somaticEntries));

  return (
    <div className="space-y-8 max-w-6xl mx-auto w-full">
      {/* Part IX — Today: one line in, one action. Voice-ready later. */}
      <section aria-label="Today" className="rounded-2xl border border-white/10 bg-zinc-950 p-5 md:p-6 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-mono uppercase tracking-widest text-slate-300">
          <PenLine className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <span>Today</span>
        </h3>
        <form onSubmit={handleSaveToday} className="space-y-3">
          <label htmlFor="journal-today-note" className="block text-xs font-mono text-slate-400 uppercase tracking-wider">
            What do you want to note?
          </label>
          <textarea
            id="journal-today-note"
            rows={2}
            value={todayText}
            maxLength={OBSERVATION_TEXT_MAX}
            onChange={(e) => setTodayText(e.target.value)}
            placeholder="One line is enough. Skippable, private, saved on this device."
            className="w-full resize-y rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white placeholder-slate-500 focus:border-cyan-400/60 focus:outline-none font-sans"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={!todayText.trim()}
              className="min-h-11 rounded-xl border border-cyan-300/40 px-5 text-xs font-bold uppercase tracking-widest text-cyan-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:outline-none"
            >
              Save
            </button>
            <p role="status" aria-live="polite" className="min-h-5 text-xs text-slate-400">
              {todayStatus === 'saved'
                ? 'Saved to Journal.'
                : todayStatus === 'error'
                  ? 'Could not save right now — your text stays above.'
                  : todayStatus === 'unavailable'
                    ? 'Journal is unavailable in this browser.'
                    : ''}
            </p>
          </div>
        </form>
      </section>

      {/* Part IX–X — recent observations: one card per moment (cluster). */}
      {observationEntries.length > 0 && (
        <section aria-label="Recent observations" className="space-y-4">
          <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400">
            Recent observations
          </h3>
          {observationEntries.map((entry) => (
            <ObservationCard
              key={entry.id}
              entry={entry}
              onDelete={deleteEntry}
              owner={owner}
              onEntriesChanged={reloadEntries}
              onSearch={onSearch}
            />
          ))}
        </section>
      )}

      {/* Visual Stats Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-zinc-950 p-5 rounded-2xl border border-white/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Total Somatic Logs</div>
            <div className="text-2xl font-black">{totalLogs} entries</div>
          </div>
        </div>

        <div className="bg-zinc-950 p-5 rounded-2xl border border-white/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Most Logged Emotion</div>
            <div className="text-xl font-black text-amber-400 truncate max-w-[200px]" title={mostLoggedEmotion}>
              {mostLoggedEmotion}
            </div>
          </div>
        </div>

        <div className="bg-zinc-950 p-5 rounded-2xl border border-white/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-400 shrink-0">
            <Heart className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Postural Alert</div>
            <div className="text-xs font-mono text-rose-300 leading-normal">
              A gentle nudge: if your shoulders are up near your ears, consider letting them drop.
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form to log new day */}
        <div className="lg:col-span-5 bg-zinc-950 p-6 rounded-2xl border border-white/10 space-y-6">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <Plus className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-mono text-slate-300 uppercase tracking-widest">
              Log Today's Discomfort
            </h3>
          </div>

          <form onSubmit={handleLogSymptom} className="space-y-5">
            {/* Active Prompt Banner */}
            {activePrompt && (
              <div className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <PenLine className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-widest font-black block">
                        Reflection Prompt
                      </span>
                      <span className="text-[10px] font-mono text-indigo-300/70">
                        from {activePrompt.sourcePatternName}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={dismissPrompt}
                    className="text-slate-500 hover:text-slate-300 transition-colors cursor-pointer shrink-0"
                    aria-label="Dismiss prompt"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-slate-200 font-sans font-light leading-6 italic">
                  &ldquo;{activePrompt.prompt}&rdquo;
                </p>
                <div className="space-y-1.5">
                  <label htmlFor="journal-reflection-response" className="block text-[10px] font-mono text-indigo-300 uppercase tracking-wider">
                    My Response
                  </label>
                  <textarea
                    id="journal-reflection-response"
                    rows={3}
                    value={reflectionResponse}
                    onChange={(e) => setReflectionResponse(e.target.value)}
                    placeholder="Write your reflection here..."
                    className="w-full bg-black/40 border border-indigo-500/20 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors font-sans resize-none"
                  />
                </div>
              </div>
            )}

            {/* Symptom Input */}
            <div className="space-y-1.5">
              <label htmlFor="journal-physical-symptom" className="block text-xs font-mono text-slate-400 uppercase tracking-wider">
                What physically hurts or feels tight? *
              </label>
              <input
                id="journal-physical-symptom"
                required
                type="text"
                value={physicalSymptom}
                onChange={(e) => setPhysicalSymptom(e.target.value)}
                placeholder="e.g. Throbbing lower back, stiff right wrist..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors font-sans"
              />
            </div>

            {/* Emotional State Input */}
            <div className="space-y-1.5">
              <label htmlFor="journal-emotional-state" className="block text-xs font-mono text-slate-400 uppercase tracking-wider">
                What emotion is lurking in the background? *
              </label>
              <input
                id="journal-emotional-state"
                required
                type="text"
                value={emotionalState}
                onChange={(e) => setEmotionalState(e.target.value)}
                placeholder="e.g. Underappreciated, terrified of failure..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors font-sans"
              />

              {/* Quick Suggestion Chips */}
              <div className="flex flex-wrap gap-1 pt-1.5">
                {suggestedEmotions.map((emo, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setEmotionalState(emo)}
                    className="min-h-11 text-[9px] font-mono bg-white/5 border border-white/5 hover:border-indigo-500/40 text-slate-400 hover:text-white px-2 py-2 rounded transition-all"
                  >
                    {emo}
                  </button>
                ))}
              </div>
            </div>

            {/* Somatic Intensity Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider">
                Symptom Intensity (1-10)
              </label>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setIntensity(num)}
                    aria-pressed={intensity === num}
                    className={`min-h-11 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      intensity === num
                        ? 'bg-amber-500 text-black border border-amber-400 shadow-md shadow-amber-500/20'
                        : 'bg-white/5 text-slate-400 hover:bg-white/10 border border-white/5'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <p className="text-[10px] font-mono text-slate-500 flex justify-between px-1">
                <span>1: Mild Tension</span>
                <span>10: Very intense</span>
              </p>
            </div>

            {/* Day Description */}
            <div className="space-y-1.5">
              <label htmlFor="journal-description-of-day" className="block text-xs font-mono text-slate-400 uppercase tracking-wider">
                Briefly describe your day / bad habits
              </label>
              <textarea
                id="journal-description-of-day"
                rows={3}
                value={descriptionOfDay}
                onChange={(e) => setDescriptionOfDay(e.target.value)}
                placeholder="e.g. Argued with boss, sat staring at the screen for 6 hours straight, drank 3 energy drinks..."
                className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors font-sans resize-none"
              />
            </div>

            <label className="flex gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-left cursor-pointer">
              <input
                type="checkbox"
                checked={sendJournalToAI}
                onChange={(e) => setSendJournalToAI(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-white/20 bg-black accent-indigo-500 shrink-0"
              />
              <span className="space-y-1">
                <span className="block text-[10px] font-mono text-amber-300 uppercase tracking-wider">
                  Send this entry for AI decode
                </span>
                <span className="block text-[11px] text-slate-400 leading-relaxed font-sans">
                  {JOURNAL_AI_TRANSMISSION_DISCLOSURE} {JOURNAL_LOCAL_SAVE_DISCLOSURE}
                </span>
              </span>
            </label>

            <button
              type="submit"
              disabled={isAnalyzing || !physicalSymptom.trim() || !emotionalState.trim()}
              className="min-h-11 w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold uppercase text-xs tracking-widest py-3 px-4 rounded-xl transition-all shadow-lg disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <div className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent" />
                  <span>{sendJournalToAI ? 'Decoding Somatic Link...' : 'Saving Journal Entry...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>{sendJournalToAI ? 'Log & Send to AI' : 'Save Journal Entry'}</span>
                </>
              )}
            </button>
          </form>

          <p role="status" aria-live="polite" className="min-h-5 text-xs text-slate-500">
            {draftSaveStatus === 'saved' ? 'Unsubmitted entry saved on this device.' : draftSaveStatus === 'unavailable' ? 'Unsubmitted entry could not be saved in this browser.' : 'Unsubmitted details are kept as a local draft while you type.'}
          </p>

          <div className="p-4 bg-indigo-500/5 rounded-xl border border-indigo-500/20">
            <div className="flex items-center gap-2 text-indigo-400 font-mono text-[10px] mb-1">
              <Brain className="w-3.5 h-3.5" />
              <span>HOW IT WORKS</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
              Journal entries are saved in this browser. AI decoding is optional and sends only the disclosed fields when selected; local saving does not require AI analysis.
            </p>
          </div>
        </div>

        {/* Right Column: Historical Logs and Trends */}
        <div className="lg:col-span-7 space-y-6">
          {/* Somatic Tension Profile Radar Card */}
          <div className="bg-zinc-950 p-6 rounded-2xl border border-white/10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/5">
              <div>
                <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-widest block mb-0.5">Logged Pattern Overview</span>
                <h3 className="text-sm font-mono text-slate-300 uppercase tracking-widest flex items-center gap-2">
                  <Activity className="w-4 h-4 text-rose-500 animate-pulse" />
                  <span>Somatic Tension Profile</span>
                </h3>
              </div>
              
              {/* Toggle Buttons */}
              <div className="flex bg-white/5 p-1 rounded-xl border border-white/5 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setRadarMode('profile')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-mono transition-all cursor-pointer ${
                    radarMode === 'profile' 
                      ? 'bg-indigo-600 text-white font-bold shadow-md' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  By body region
                </button>
                <button
                  type="button"
                  onClick={() => setRadarMode('progress')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-mono transition-all cursor-pointer ${
                    radarMode === 'progress' 
                      ? 'bg-indigo-600 text-white font-bold shadow-md' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Recent vs earlier
                </button>
              </div>
            </div>

            {/* Radar layout grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Recharts Chart */}
              <div className="md:col-span-7 h-[260px] w-full flex items-center justify-center relative">
                {somaticEntries.length === 0 ? (
                  <div className="text-center text-slate-600 font-mono text-xs">
                    No data logged yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                      <PolarGrid stroke="rgba(255, 255, 255, 0.08)" />
                      <PolarAngleAxis 
                        dataKey="subject" 
                        tick={{ fill: '#94a3b8', fontSize: 9, fontFamily: 'monospace' }} 
                      />
                      <PolarRadiusAxis 
                        angle={30} 
                        domain={[0, 10]} 
                        tick={{ fill: '#64748b', fontSize: 8 }}
                        stroke="rgba(255, 255, 255, 0.04)"
                      />
                      
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#09090b', 
                          border: '1px solid rgba(255, 255, 255, 0.1)', 
                          borderRadius: '8px',
                          fontFamily: 'monospace',
                          fontSize: '11px'
                        }}
                      />
                      
                      {radarMode === 'profile' ? (
                        <>
                          <Radar 
                            name="Avg Severity (1-10)" 
                            dataKey="Average Severity" 
                            stroke="#f59e0b" 
                            fill="#f59e0b" 
                            fillOpacity={0.15} 
                          />
                          <Radar 
                            name="Log Frequency" 
                            dataKey="Log Frequency" 
                            stroke="#6366f1" 
                            fill="#6366f1" 
                            fillOpacity={0.15} 
                          />
                        </>
                      ) : (
                        <>
                          <Radar 
                            name="Baseline Tension" 
                            dataKey="Baseline Tension" 
                            stroke="#f43f5e" 
                            fill="#f43f5e" 
                            fillOpacity={0.12} 
                          />
                          <Radar 
                            name="Recent Tension" 
                            dataKey="Recent Tension" 
                            stroke="#10b981" 
                            fill="#10b981" 
                            fillOpacity={0.18} 
                          />
                        </>
                      )}
                      <Legend 
                        wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace', paddingTop: '10px' }} 
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Humorous / Bio-feedback text */}
              <div className="md:col-span-5 space-y-4">
                <div className="bg-white/[0.02] border border-white/5 p-4 rounded-xl space-y-2">
                  <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[9px] uppercase tracking-wider">
                    <Brain className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Pattern Reflection</span>
                  </div>
                  <h4 className="text-xs font-bold text-white uppercase font-mono tracking-tight leading-tight">
                    {currentInsight.title}
                  </h4>
                  <ObservedInterpreted
                    observed={currentInsight.observed}
                    interpreted={currentInsight.interpreted}
                    tip={currentInsight.tip}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* How the chart works note */}
          <div className="p-3 rounded-xl border border-white/5 bg-white/[0.02]">
            <p className="text-[9px] font-mono text-slate-500 leading-relaxed">
              <strong className="text-slate-400">How this chart works:</strong> The amber shape shows average intensity (1&ndash;10 scale) per body region. The indigo shape shows how many entries each region has. Both use all logged journal entries. This is not a medical diagnosis.
            </p>
          </div>

          {/* Header & Filter workspace */}
          <div className="bg-zinc-950 p-5 rounded-2xl border border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <h4 className="text-xs font-mono text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-400" />
                <span>Your Somatic History Ledger ({filteredEntries.length})</span>
              </h4>
              
              {/* Search Bar */}
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter logs by keyword..."
                className="bg-white/5 border border-white/15 px-3 py-1.5 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all font-mono"
              />
            </div>

            {/* Filter by Emotion tags */}
            {uniqueEmotions.length > 2 && (
              <div className="space-y-1.5 pt-2 border-t border-white/5">
                <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">Filter by logged emotion:</span>
                <div className="flex flex-wrap gap-1">
                  {uniqueEmotions.map(emo => (
                    <button
                      key={emo}
                      onClick={() => setFilterEmotion(emo)}
                      className={`text-[9px] font-mono px-2 py-0.5 rounded transition-all ${
                        filterEmotion === emo
                          ? 'bg-indigo-500 text-white font-bold'
                          : 'bg-white/5 text-slate-400 hover:text-white'
                      }`}
                    >
                      {emo}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* List of Entries */}
          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {filteredEntries.length === 0 ? (
                <div className="bg-zinc-950/40 border border-white/10 border-dashed p-12 rounded-2xl text-center space-y-2">
                  <Activity className="w-8 h-8 mx-auto text-slate-700" />
                  <p className="text-xs font-mono text-slate-500 uppercase">No somatic logs match your filters</p>
                  <p className="text-xs text-slate-600 max-w-xs mx-auto">
                    Start by typing your current muscle tightness or physical complaint in the left panel to begin your somatic journey.
                  </p>
                </div>
              ) : (
                filteredEntries.map((entry, idx) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.05, 0.3) }}
                    className="bg-zinc-950 border border-white/10 rounded-2xl p-6 space-y-4 relative hover:border-indigo-500/30 transition-all shadow-lg"
                  >
                    {/* Header line */}
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-indigo-400 bg-indigo-950/40 border border-indigo-500/20 px-2 py-0.5 rounded uppercase font-mono">
                            Symptom: {entry.physicalSymptom}
                          </span>
                          <span className="text-xs font-mono text-amber-400 bg-amber-500/10 border border-amber-500/10 px-2 py-0.5 rounded uppercase">
                            Emotion: {entry.emotionalState}
                          </span>
                          <span className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 border border-rose-500/15 px-2 py-0.5 rounded uppercase">
                            Intensity: {entry.intensity || 5}/10
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] text-slate-500 font-mono">
                          <Calendar className="w-3 h-3 text-slate-600" />
                          <span>{entry.date}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => deleteEntry(entry.id)}
                        className="text-slate-600 hover:text-rose-400 p-1 rounded transition-colors cursor-pointer"
                        title="Delete log"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Day description */}
                    <div className="space-y-1">
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">Daily Context & Habits</span>
                      <p className="text-xs text-slate-300 leading-relaxed bg-white/[0.01] p-3 rounded-lg border border-white/5 font-sans italic">
                        "{entry.descriptionOfDay}"
                      </p>
                    </div>

                    {/* Potential connection block */}
                    {entry.potentialConnection && (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-[9px] font-mono text-indigo-400 uppercase tracking-wider">
                          <Brain className="w-3 h-3" />
                          <span>One Possible Connection · reflection only</span>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed font-sans pl-3 border-l-2 border-indigo-500/50">
                          {entry.potentialConnection}
                        </p>
                      </div>
                    )}

                    {/* Sarcastic review block */}
                    {entry.sarcasticReview && (
                      <div className="p-4 bg-amber-500 text-black rounded-xl space-y-1">
                        <div className="flex items-center gap-1.5 text-[9px] font-mono font-bold uppercase tracking-widest text-black/70">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>A Dry Aside · not medical advice</span>
                        </div>
                        <p className="text-xs font-semibold leading-relaxed font-sans">
                          {entry.sarcasticReview}
                        </p>
                      </div>
                    )}
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Saved reflections history: ailment worksheet sets plus Attachment
          Dynamics answers. One shared search covers both. */}
      {(ailmentReflections.length > 0 || attachmentReflections.length > 0) && (
        <div className="bg-zinc-950 p-5 md:p-6 rounded-2xl border border-white/10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/10">
            <h4 className="text-xs font-mono text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-400" />
              <span>Saved reflections</span>
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-[9px] text-slate-400">
                {ailmentReflections.length + attachmentReflections.length}
              </span>
            </h4>
            <label className="text-xs text-slate-400">
              <span className="sr-only">Search saved reflections</span>
              <input
                type="search"
                value={reflectionSearch}
                onChange={(event) => setReflectionSearch(event.target.value)}
                placeholder="Find a reflection…"
                className="w-full sm:w-56 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-indigo-300/70"
              />
            </label>
          </div>

          {ailmentReflections.length > 0 && (
          <div className="space-y-4">
            <h5 className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
              Ailment Reflections · {ailmentReflections.length}
            </h5>
            {filteredAilmentReflections.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-4 text-xs leading-relaxed text-slate-500">
                {reflectionSearch.trim() ? 'No saved reflection matches that search.' : 'No saved reflections yet. Your completed worksheets will appear here as one expandable record per ailment.'}
              </p>
            ) : null}
            {filteredAilmentReflections.map((rec) => {
              const open = openReflectionSets.has(rec.id);
              return (
                <div
                  key={rec.id}
                  className="rounded-xl border border-white/10 bg-black/40 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenReflectionSets((prev) => {
                        const next = new Set(prev);
                        if (next.has(rec.id)) next.delete(rec.id);
                        else next.add(rec.id);
                        return next;
                      })
                    }
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:gap-3">
                      <ChevronRight
                        className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-300 ${open ? 'rotate-90' : ''}`}
                      />
                      <span className="text-sm font-mono font-black uppercase tracking-widest text-white break-words">
                        {rec.ailmentTitle} — Reflections
                      </span>
                    </span>
                    <span className="shrink-0 flex flex-wrap items-center justify-end gap-2 text-[9px] font-mono text-slate-400">
                      <Calendar className="w-3 h-3 text-slate-600" />
                      <span>{rec.date}</span>
                      <span className="rounded-full border border-white/10 px-2 py-0.5">
                        {rec.answeredCount}/{rec.totalPrompts}
                      </span>
                    </span>
                  </button>

                  {open && (
                    <div className="space-y-5 border-t border-white/5 p-4">
                      {rec.sections.map((section) => {
                        const answered = section.promptIds.filter(
                          (id) => (rec.answers[id] ?? '').trim().length > 0,
                        );
                        if (answered.length === 0) return null;
                        return (
                          <div key={section.key} className="space-y-3">
                            <h5 className="text-[10px] font-mono uppercase tracking-widest text-indigo-300">
                              {section.label}
                            </h5>
                            <div className="space-y-3">
                              {answered.map((id) => (
                                <div
                                  key={id}
                                  className="rounded-lg border border-white/5 bg-white/[0.02] p-3"
                                >
                                  <p className="text-[11px] font-sans font-light leading-6 text-slate-300">
                                    {rec.prompts[id]}
                                  </p>
                                  <p className="mt-2 text-xs font-sans leading-7 text-slate-100 whitespace-pre-wrap">
                                    {rec.answers[id]}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          )}

          {/* Attachment Dynamics answers: question, answer, topic, date.
              Editing happens back in the topic so the prompt context stays
              attached to the answer. */}
          {attachmentReflections.length > 0 && (
          <div className="space-y-4">
            <h5 className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
              Attachment Reflections · {attachmentReflections.length}
            </h5>
            {filteredAttachmentReflections.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-4 text-xs leading-relaxed text-slate-500">
                {reflectionSearch.trim() ? 'No saved attachment reflection matches that search.' : 'No saved attachment reflections yet. Answers you save from Attachment Dynamics topics will appear here.'}
              </p>
            ) : null}
            {filteredAttachmentReflections.map((rec) => {
              const open = openReflectionSets.has(rec.id);
              const answeredIds = Object.keys(rec.answers).filter(
                (id) => (rec.answers[id] ?? '').trim().length > 0,
              );
              return (
                <div
                  key={rec.id}
                  className="rounded-xl border border-white/10 bg-black/40 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenReflectionSets((prev) => {
                        const next = new Set(prev);
                        if (next.has(rec.id)) next.delete(rec.id);
                        else next.add(rec.id);
                        return next;
                      })
                    }
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:gap-3">
                      <ChevronRight
                        className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-300 ${open ? 'rotate-90' : ''}`}
                      />
                      <span className="text-sm font-mono font-black uppercase tracking-widest text-white break-words">
                        {rec.sectionTitle} — {rec.moduleTitle}
                      </span>
                    </span>
                    <span className="shrink-0 flex flex-wrap items-center justify-end gap-2 text-[9px] font-mono text-slate-400">
                      <Calendar className="w-3 h-3 text-slate-600" />
                      <span>{rec.date}</span>
                      <span className="rounded-full border border-white/10 px-2 py-0.5">
                        {answeredIds.length} answered
                      </span>
                    </span>
                  </button>

                  {open && (
                    <div className="space-y-3 border-t border-white/5 p-4">
                      {answeredIds.map((id) => (
                        <div
                          key={id}
                          className="rounded-lg border border-white/5 bg-white/[0.02] p-3"
                        >
                          <p className="text-[11px] font-sans font-light leading-6 text-slate-300">
                            {rec.prompts[id]}
                          </p>
                          <p className="mt-2 text-xs font-sans leading-7 text-slate-100 whitespace-pre-wrap">
                            {rec.answers[id]}
                          </p>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => openAttachmentTopic(rec.sectionId)}
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-cyan-300/30 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-cyan-100 transition-colors hover:border-cyan-300/60 hover:bg-cyan-300/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
                      >
                        <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
                        Edit in topic
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}
    </div>
  );
}
