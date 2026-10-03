import React from 'react';
import { usePremium } from '../context/PremiumContext';
import { PRODUCT_NAME } from '../lib/brand';
import type { TabType } from '../hooks/useDictionaryNavigation';

interface NavigationProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  openDecoder: () => void;
}

const DESTINATIONS: { tab: TabType; label: string; shortLabel: string; action?: 'decoder' }[] = [
  { tab: 'home', label: 'Home', shortLabel: 'Home' },
  { tab: 'dictionary', label: 'Psychosomatic Dictionary', shortLabel: 'Dictionary' },
  { tab: 'patterns', label: 'Pattern Dictionary', shortLabel: 'Patterns' },
  { tab: 'attachment', label: 'Attachment Dynamics', shortLabel: 'Attachment' },
  { tab: 'relationshipLab', label: 'Relationship Lab', shortLabel: 'Relationships' },
  { tab: 'messageLab', label: 'Message Lab', shortLabel: 'Messages' },
  { tab: 'relationshipTimeline', label: 'Relationship Timeline', shortLabel: 'Timeline' },
  { tab: 'myBodySignal', label: 'My BodySignal', shortLabel: 'My Space' },
  { tab: 'guidedPractices', label: 'Guided Practices', shortLabel: 'Practices' },
  { tab: 'regulation', label: 'Calm My Body', shortLabel: 'Reset' },
  { tab: 'safeScripts', label: 'Safe Scripts', shortLabel: 'Scripts' },
  { tab: 'pause', label: 'Pause / No Contact', shortLabel: 'Pause' },
  { tab: 'speakToVoid', label: 'Speak to the Void', shortLabel: 'Unsent' },
  { tab: 'lenses', label: 'Understanding the Lenses', shortLabel: 'Lenses' },
  { tab: 'decoder', label: 'AI Somatic Decoder', shortLabel: 'AI Decoder', action: 'decoder' },
  { tab: 'daily', label: 'Somatic Reflections', shortLabel: 'Reflections' },
  { tab: 'journal', label: 'Somatic Journal', shortLabel: 'Journal' },
];

export const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab, openDecoder }) => {
  const premium = usePremium();
  const goTo = (tab: TabType, action?: 'decoder') => action === 'decoder' ? openDecoder() : setActiveTab(tab);

  return (
    <>
      <nav aria-label="Primary navigation" className="min-h-20 shrink-0 border-b border-white/10 bg-[#07080d]/60 px-4 py-3 backdrop-blur-xl md:px-10 md:py-0">
        <div className="flex flex-wrap items-center justify-between gap-3 lg:flex-nowrap">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            aria-label={`${PRODUCT_NAME} home`}
            className="flex min-h-11 items-center gap-2 rounded font-display text-2xl font-black tracking-tighter transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
          >
            <span className="bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(99,102,241,0.5)]">{PRODUCT_NAME}</span>
            <span aria-hidden="true" className="rounded border border-red-400/30 bg-gradient-to-br from-red-500 to-rose-600 px-2 py-0.5 font-mono text-[11px] font-black uppercase tracking-widest text-white shadow-[0_0_15px_rgba(239,68,68,0.6)]">+</span>
          </button>

          <div className="hidden flex-1 justify-center gap-2 text-[9px] font-bold uppercase tracking-[0.08em] text-slate-400 font-display 2xl:gap-3 2xl:text-[10px]">
            {DESTINATIONS.map(({ tab, label, action }) => (
              <button
                key={tab}
                type="button"
                onClick={() => goTo(tab, action)}
                aria-current={activeTab === tab ? 'page' : undefined}
                className={`min-h-11 rounded px-1 pb-1 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${activeTab === tab ? 'border-b-2 border-indigo-500 text-indigo-400' : ''}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            <button
              type="button"
              onClick={() => premium.setShowPaywall(true)}
              className={`min-h-11 rounded-xl px-3 py-2 text-[10px] font-bold uppercase tracking-widest transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70 md:px-4 md:text-[11px] ${premium.isPremium
                ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)] hover:scale-105'
                : 'border border-amber-500/30 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.08)] backdrop-blur-md hover:border-amber-400 hover:bg-amber-500/10'}`}
            >
              {premium.isPremium ? '✦ Premium Active' : '✦ Unlock Premium'}
            </button>
            <button
              type="button"
              onClick={openDecoder}
              className="min-h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgba(99,102,241,0.25)] transition-all hover:from-indigo-500 hover:to-purple-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/70 md:px-4 md:text-[11px]"
            >
              Analyze Symptom
            </button>
          </div>
        </div>
      </nav>

      <nav aria-label="Section navigation" className="flex snap-x gap-4 overflow-x-auto whitespace-nowrap border-b border-white/10 bg-[#07080d]/80 px-4 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-slate-400 backdrop-blur-xl scrollbar-hide 2xl:hidden">
        {DESTINATIONS.map(({ tab, shortLabel, action }) => (
          <button
            key={tab}
            type="button"
            onClick={() => goTo(tab, action)}
            aria-current={activeTab === tab ? 'page' : undefined}
            className={`min-h-11 shrink-0 snap-start rounded px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${activeTab === tab ? 'font-extrabold text-indigo-400' : ''}`}
          >
            {shortLabel}
          </button>
        ))}
      </nav>
    </>
  );
};
