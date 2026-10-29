import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { AilmentCore } from '../../types/dictionary';
import { getDetailForAilment, mergeCoreAndDetail } from '../../data';
import type { Ailment } from '../../types';
import {
  getEnrichedAilment,
  triggerHapticPattern,
  getSymptomHapticPattern,
  shiftHue,
} from '../../lib/ailmentHelpers';
import { CATEGORY_META } from './ailmentCategoryMeta';
import { CATEGORY_SLUGS } from '../../data';
import { AnatomicalSilhouette } from '../visuals/AnatomicalSilhouette';
import { AilmentHeroCard } from './AilmentHeroCard';
import { AilmentTabNav, type AilmentPageSection } from './AilmentTabNav';
import { ClinicalToneCard, WittyToneCard, BrutalToneCard } from './panels/AilmentTonePanel';
import { AilmentInfluencePanel } from './panels/AilmentInfluencePanel';
import { AilmentSafetyPanel } from './panels/AilmentSafetyPanel';
import { AilmentResetPanel } from './panels/AilmentResetPanel';
import { AilmentLateralityPanel } from './panels/AilmentLateralityPanel';
import { AilmentLocationSectionsPanel } from './panels/AilmentLocationSectionsPanel';
import { AilmentSubsectionsPanel } from './panels/AilmentSubsectionsPanel';
import AilmentReflectionSheet from './panels/AilmentReflectionSheet';
import { AilmentSupportPanel } from './panels/AilmentSupportPanel';
import { QuickBodyCheck } from '../journal/QuickBodyCheck';
import { StickyLensSelector } from '../common/StickyLensSelector';
import { ConnectionChipRow, type PageConnectionChip } from '../common/ConnectionChipRow';
import { OriginBackButton } from '../common/OriginBackButton';
import { groupAilmentReflectionPrompts } from '../../lib/ailments/reflectionPrompts';
import { getInitialSymptomLens, getSymptomLenses, type SymptomLensId } from '../../lib/ailments/symptomLenses';
import { getSymptomConnectionChips } from '../../lib/connections/pageConnections';
import { registerCurrentDoor } from '../../lib/navigation/explorationOrigin';
import { openDoor } from '../../lib/navigation/doorNavigation';
import { AlertTriangle, BookOpen } from 'lucide-react';

interface AilmentAccordionItemProps {
  key?: React.Key;
  ailment: AilmentCore;
  isSelected: boolean;
  onSelect: () => void;
  globalTone: 'clinical' | 'witty' | 'brutal';
  onJournalRedirect: () => void;
  index?: number;
  onOpenLenses: () => void;
}

function criticalAlertLines(enriched: any): string[] {
  const alerts = enriched?.medical_safety?.critical_alerts ?? enriched?.medical_safety?.seek_immediate_care_if;
  if (!Array.isArray(alerts)) return [];
  return alerts.filter((line: unknown): line is string => typeof line === 'string' && line.trim().length > 0).slice(0, 3);
}

function AilmentAccordionItem({ ailment, isSelected, onSelect, globalTone, onJournalRedirect, index = 0, onOpenLenses }: AilmentAccordionItemProps) {
  const [detail, setDetail] = useState<Ailment | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const enriched = getEnrichedAilment(mergeCoreAndDetail(ailment, detail) as Ailment);
  const reflectionGroups = groupAilmentReflectionPrompts(enriched);
  const lenses = getSymptomLenses(enriched);
  const [section, setSection] = useState<AilmentPageSection>('safety');
  const [lens, setLens] = useState<SymptomLensId | null>(() => getInitialSymptomLens(lenses));
  const [isDisclaimerExpanded, setIsDisclaimerExpanded] = useState(false);
  const [showReflectionSheet, setShowReflectionSheet] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const categoryMeta = CATEGORY_META[enriched.category] || { color: '#6366f1' };
  const optionsRef = useRef<HTMLDivElement>(null);

  const hasTools = Boolean(enriched.structuredContent?.reset || enriched.structuredContent?.naturalSupport);
  const enabledSections: AilmentPageSection[] = lenses.length > 0
    ? ['safety', 'lenses', ...(hasTools ? (['tools'] as AilmentPageSection[]) : [])]
    : ['safety', ...(hasTools ? (['tools'] as AilmentPageSection[]) : [])];

  const sectionLabels: Record<AilmentPageSection, string> = {
    safety: 'Safety',
    lenses: 'Lenses',
    tools: 'Tools',
  };

  const activeSection: AilmentPageSection = enabledSections.includes(section) ? section : (enabledSections[0] ?? 'safety');
  const nextSection = enabledSections[(enabledSections.indexOf(activeSection) + 1) % enabledSections.length];
  const alertLines = criticalAlertLines(enriched);
  const connectionChips: PageConnectionChip[] = getSymptomConnectionChips(enriched);

  // Sync with global tone when it changes (legacy global tone control).
  useEffect(() => {
    setSection(enabledSections.includes('safety') ? 'safety' : (enabledSections[0] ?? 'safety'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalTone]);

  // Load detail data when accordion is selected
  useEffect(() => {
    if (!isSelected) return;

    const slug = CATEGORY_SLUGS[ailment.category];
    if (!slug) return;

    let cancelled = false;

    async function loadDetail() {
      setIsLoadingDetail(true);
      const found = await getDetailForAilment(ailment.id, slug);
      if (!cancelled && found) {
        setDetail(found);
      }
      setIsLoadingDetail(false);
    }

    loadDetail();

    return () => {
      cancelled = true;
    };
  }, [isSelected, ailment.id, ailment.category]);

  // Safety opens first every time a symptom panel is selected (Part XXI).
  useEffect(() => {
    if (isSelected) {
      setSection('safety');
      setShowReflectionSheet(false);
    }
  }, [isSelected, enriched.id]);

  // One active lens, re-resolved whenever the record changes: clinical first.
  useEffect(() => {
    const available = getSymptomLenses(enriched);
    if (available.length === 0) {
      setLens(null);
      return;
    }
    setLens((current) => (current && available.some((entry) => entry.id === current)
      ? current
      : getInitialSymptomLens(available)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enriched.id, detail]);

  // The symptom page declares itself as the current exploration door so a page
  // opened from here can offer "← Back to <symptom>" (Parts XXX–XXXII).
  useEffect(() => {
    if (isSelected) {
      registerCurrentDoor({ type: 'symptom', id: enriched.id, label: enriched.name });
    } else {
      registerCurrentDoor(null);
    }
    return () => registerCurrentDoor(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSelected, enriched.id, enriched.name]);

  const isFirstRender = useRef(true);

  // Scroll to the beginning of the symptom when it is selected.
  useEffect(() => {
    if (isSelected) {
      if (isFirstRender.current) {
        isFirstRender.current = false;
        return;
      }
      const timer = setTimeout(() => {
        containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 450);
      return () => clearTimeout(timer);
    }
    isFirstRender.current = false;
  }, [isSelected]);

  const staggerDelay = index * 0.06;
  const activeLens = lenses.find((entry) => entry.id === lens) ?? null;

  const changeLens = (id: string) => {
    setLens(id as SymptomLensId);
    // Switching a lens replaces the body in place. Return to the top of the
    // lens body only when it is already in view (Part XXII).
    lensRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut', delay: staggerDelay }}
      className={`scroll-mt-36 rounded-2xl overflow-x-clip relative z-10 border group ${isSelected
        ? 'glass-panel-heavy -translate-y-1'
        : 'glass-panel-interactive border-transparent'
        }`}
      style={{
        borderColor: isSelected ? `${categoryMeta.color}70` : undefined,
        boxShadow: isSelected ? `0 0 30px ${categoryMeta.color}15` : undefined,
      } as React.CSSProperties}
    >
      <div
        className={`absolute inset-y-0 left-0 w-64 pointer-events-none transition-all duration-500 z-0 ${isSelected ? 'opacity-[0.28]' : 'opacity-[0.18] group-hover:opacity-[0.28]'
          }`}
        style={{
          background: `linear-gradient(to right, ${shiftHue(categoryMeta.color, index * 10)}, transparent)`
        }}
      />

      <AilmentHeroCard
        enriched={enriched}
        isSelected={isSelected}
        onSelect={onSelect}
        categoryMeta={categoryMeta}
        hexToRgbNormalized={hexToRgbNormalized}
        index={index}
      />

      <AnimatePresence initial={false}>
        {isSelected && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
            className="border-t border-white/5 bg-black/55 backdrop-blur-xl relative overflow-x-clip"
          >
            <AnatomicalSilhouette category={enriched.category} color={categoryMeta.color} />

            <div className="p-6 md:p-8 space-y-6 relative z-10">
              {/* Always exactly one return control: the origin door when the
                  reader arrived through one, otherwise this card collapses back
                  to the symptom list (Part B — never a dead end). */}
              <OriginBackButton fallback={{ label: 'All symptoms', ariaLabel: 'Back to all symptoms', onFallback: onSelect }} />

              {enriched.structuredContent?.laterality && (
                <AilmentLateralityPanel laterality={enriched.structuredContent.laterality} />
              )}

              {enriched.structuredContent?.locationSections && (
                <AilmentLocationSectionsPanel locationSections={enriched.structuredContent.locationSections} />
              )}

              {enriched.structuredContent?.subsections && (
                <AilmentSubsectionsPanel subsections={enriched.structuredContent.subsections} onOpenLenses={onOpenLenses} />
              )}

              {/* Section navigation — the page grammar itself (Part XIX). */}
              <div ref={optionsRef}>
                <AilmentTabNav
                  innerTab={activeSection}
                  goToTab={setSection}
                  enriched={enriched}
                  hexToRgbNormalized={hexToRgbNormalized}
                  sections={enabledSections}
                />
              </div>

              <div className="min-h-[120px]">
                {isLoadingDetail && !detail ? (
                  <div className="space-y-4">
                    <div className="text-xs font-mono text-slate-500 uppercase tracking-widest animate-pulse">
                      Loading detailed analysis...
                    </div>
                    <div className="space-y-3">
                      <div className="h-4 bg-white/5 rounded w-3/4" />
                      <div className="h-4 bg-white/5 rounded w-1/2" />
                      <div className="h-4 bg-white/5 rounded w-2/3" />
                    </div>
                  </div>
                ) : (
                  <AnimatePresence mode="wait">
                    {activeSection === 'safety' && (
                      <motion.div key="safety" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
                        {/* Red flags stay visible without a click (Part XXI). */}
                        {alertLines.length > 0 && (
                          <div className="rounded-2xl border border-red-400/30 bg-red-950/25 p-4 space-y-2">
                            <div className="flex items-center gap-2 text-[10px] font-mono font-black uppercase tracking-widest text-red-200">
                              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                              Seek care promptly if you notice
                            </div>
                            <ul className="space-y-1">
                              {alertLines.map((line) => (
                                <li key={line} className="text-xs text-red-100/90 flex gap-2">
                                  <span aria-hidden="true" className="text-red-300">•</span>
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <AilmentSafetyPanel
                          enriched={enriched}
                          isDisclaimerExpanded={isDisclaimerExpanded}
                          setIsDisclaimerExpanded={setIsDisclaimerExpanded}
                        />
                      </motion.div>
                    )}

                    {activeSection === 'lenses' && activeLens && (
                      <motion.section
                        key="lenses"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        aria-label={`${enriched.name} reading lenses`}
                        className="space-y-0"
                      >
                        <StickyLensSelector
                          title="Read through a lens"
                          subject={enriched.name}
                          lenses={lenses.map((entry) => ({ id: entry.id, label: entry.label, hint: entry.hint, kind: entry.kind }))}
                          activeId={activeLens.id}
                          onChange={changeLens}
                          idPrefix={`ailment-lens-${enriched.id}`}
                        />
                        <div
                          ref={lensRef}
                          id={`ailment-lens-${enriched.id}-panel-${activeLens.id}`}
                          role="tabpanel"
                          aria-labelledby={`ailment-lens-${enriched.id}-tab-${activeLens.id}`}
                          className="pt-4"
                        >
                          {activeLens.id === 'clinical' && <ClinicalToneCard enriched={enriched} />}
                          {activeLens.id === 'witty' && <WittyToneCard enriched={enriched} />}
                          {activeLens.id === 'brutal' && <BrutalToneCard enriched={enriched} />}
                          {activeLens.id === 'influence' && (
                            <AilmentInfluencePanel enriched={enriched} onOpenLenses={onOpenLenses} />
                          )}
                          <p className="text-[10px] uppercase tracking-wider text-slate-500 pt-3">
                            {activeLens.kind === 'clinical'
                              ? 'Medical reading of this symptom.'
                              : 'A reflective lens — not a medical explanation.'}
                          </p>
                        </div>
                      </motion.section>
                    )}

                    {activeSection === 'tools' && (
                      <motion.div key="tools" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
                        {enriched.structuredContent?.reset && (
                          <AilmentResetPanel enriched={enriched} onJournalRedirect={onJournalRedirect} />
                        )}
                        <AilmentSupportPanel enriched={enriched} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
              </div>

              {/* CONNECTIONS (Parts XXVIII–XXIX): chips, never prose walls. */}
              <ConnectionChipRow
                title="Explore alongside this"
                reason="Why these: they come from this page's own typed crosswalk, not from a guess about your body. A related lens to explore — never a diagnosis."
                chips={connectionChips}
                onOpenChip={(chip) => {
                  if (chip.kind === 'pattern') openDoor({ type: 'pattern', id: chip.id, label: chip.label });
                }}
              />

              {/* OPTIONAL QUESTIONS (Parts VI, XXIX): never homework. */}
              <section
                aria-labelledby={`ailment-questions-${enriched.id}`}
                className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-5"
              >
                <h4
                  id={`ailment-questions-${enriched.id}`}
                  className="text-[10px] font-mono uppercase tracking-widest text-[#8A94A6] font-black"
                >
                  Optional — notice something?
                </h4>
                <QuickBodyCheck
                  source={{ type: 'symptom', id: enriched.id, titleSnapshot: enriched.name }}
                  prompt="What did you notice in your body while reading this, if anything?"
                />
              </section>

              <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-5 border-t border-white/5">
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => optionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                    className="px-4 py-3 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] text-slate-300 text-[10px] font-mono font-black uppercase tracking-widest transition-all cursor-pointer"
                  >
                    ↑ Back to options
                  </button>

                  {reflectionGroups.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowReflectionSheet((v) => !v)}
                      aria-expanded={showReflectionSheet}
                      className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-[10px] font-mono font-black uppercase tracking-widest transition-all cursor-pointer ${
                        showReflectionSheet
                          ? 'border-indigo-400/40 bg-indigo-950/40 text-indigo-200'
                          : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06] text-slate-300'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      {showReflectionSheet ? 'Hide Worksheet' : 'Reflection Worksheet'}
                    </button>
                  )}
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setSection(nextSection)}
                    className="px-4 py-3 rounded-xl border border-indigo-500/25 bg-indigo-950/25 hover:bg-indigo-900/35 text-indigo-200 text-[10px] font-mono font-black uppercase tracking-widest transition-all cursor-pointer"
                  >
                    Next: {sectionLabels[nextSection]} →
                  </button>

                  <button
                    type="button"
                    onClick={onSelect}
                    className="px-4 py-3 rounded-xl border border-slate-700/40 bg-black/40 hover:bg-slate-900/70 text-slate-300 text-[10px] font-mono font-black uppercase tracking-widest transition-all cursor-pointer"
                  >
                    Close symptom
                  </button>
                </div>
              </div>

              {showReflectionSheet && reflectionGroups.length > 0 && (
                <div className="pt-2">
                  <AilmentReflectionSheet
                    ailmentId={enriched.id}
                    ailmentTitle={enriched.name}
                    groups={reflectionGroups}
                  />
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// Helper to convert hex to normalized RGB for shaders
const hexToRgbNormalized = (hex: string, darken = 1.0): [number, number, number] => {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return [r * darken, g * darken, b * darken];
};

export default AilmentAccordionItem;
