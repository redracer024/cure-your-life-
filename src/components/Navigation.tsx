import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { usePremium } from '../context/PremiumContext';
import { PRODUCT_NAME } from '../lib/brand';
import { NAV_GROUPS } from '../lib/nav/destinations';
import type { TabType } from '../hooks/useDictionaryNavigation';

interface NavigationProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  openDecoder: () => void;
}

// Five top-level groups instead of twenty flat links, plus the unchanged compact
// strip. The destination map lives in lib/nav/destinations so the specs resolve
// group membership from the same source the app renders.
export const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab, openDecoder }) => {
  const premium = usePremium();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  // The compact strip owns its own disclosure sheets; a click inside either
  // navigation must count as "inside" or the sheet would close before the tap
  // lands on the destination.
  const sectionNavRef = useRef<HTMLElement | null>(null);

  const goTo = (tab: TabType, action?: 'decoder') => {
    setOpenGroup(null);
    if (action === 'decoder') openDecoder();
    else setActiveTab(tab);
  };

  // Close an open group on outside click or Escape.
  useEffect(() => {
    if (!openGroup) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (navRef.current?.contains(target) || sectionNavRef.current?.contains(target)) return;
      setOpenGroup(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenGroup(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openGroup]);

  return (
    <>
      {/* `relative z-[45]`: `backdrop-blur-xl` creates a stacking context, so without
          an explicit order the grouped menus paint UNDER the chrome below the
          header (the auth bar is `z-40`) and cannot be clicked. It stays under
          the real dialogs (z-50/z-60), which are no longer trapped by the
          content region — see App.tsx. */}
      <nav ref={navRef} aria-label="Primary navigation" className="relative z-[45] min-h-20 shrink-0 border-b border-white/10 bg-[#07080d]/60 px-4 py-3 backdrop-blur-xl md:px-10 md:py-0">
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

          {/* Grouped destinations. Only rendered at 2xl, where the compact strip
              is hidden — so >=1536px viewports always have a way in. */}
          <div className="hidden flex-1 justify-center gap-1 font-display text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 2xl:flex 2xl:gap-2">
            <button
              type="button"
              onClick={() => { setOpenGroup(null); setActiveTab('home'); }}
              aria-current={activeTab === 'home' ? 'page' : undefined}
              className={`min-h-11 rounded px-2 pb-1 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${activeTab === 'home' ? 'border-b-2 border-indigo-500 text-indigo-400' : ''}`}
            >
              Home
            </button>
            {NAV_GROUPS.map((group) => {
              const isActive = group.destinations.some((destination) => destination.tab === activeTab);
              const expanded = openGroup === group.id;
              return (
                <div key={group.id} className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenGroup(expanded ? null : group.id)}
                    aria-expanded={expanded}
                    aria-haspopup="true"
                    data-nav-group={group.id}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex min-h-11 items-center gap-1 rounded px-2 pb-1 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${isActive ? 'border-b-2 border-indigo-500 text-indigo-400' : ''}`}
                  >
                    {group.label}
                    <ChevronDown size={12} aria-hidden="true" className={expanded ? 'rotate-180 transition-transform' : 'transition-transform'} />
                  </button>
                  {expanded && (
                    <ul aria-label={`${group.label} destinations`} className="absolute left-0 top-full z-50 mt-1 min-w-56 rounded-xl border border-white/15 bg-slate-950 p-2 shadow-2xl">
                      {group.destinations.map((destination) => (
                        <li key={destination.tab}>
                          <button
                            type="button"
                            onClick={() => goTo(destination.tab, destination.action)}
                            aria-current={activeTab === destination.tab ? 'page' : undefined}
                            className={`block min-h-11 w-full rounded-lg px-3 text-left text-[11px] normal-case tracking-normal transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${activeTab === destination.tab ? 'text-indigo-300' : 'text-slate-200'}`}
                          >
                            {destination.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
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

      {/*
        Compact navigation below 2xl: five doors — Home plus the same four groups
        the desktop header uses. Each group opens a sheet listing its own
        destinations.

        The previous model was one horizontal scroller containing all twenty
        destinations (≈1300px of content at a 390px viewport): five were visible,
        fifteen were off-screen, and the grouping the desktop header establishes
        was invisible on the device most people use. Nothing became unreachable —
        every destination is one tap further, inside a labelled sheet.

        `relative z-[46]`: the sheet is absolutely positioned below the strip, so
        the nav itself must not be the scroll container, and it paints above the
        content region (and the auth bar at z-40) while staying under real dialogs.
      */}
      <nav
        ref={sectionNavRef}
        aria-label="Section navigation"
        className="relative z-[46] border-b border-white/10 bg-[#07080d]/80 backdrop-blur-xl 2xl:hidden"
      >
        {/* Five doors must fit a 360px viewport without scrolling, so the row is
            denser below sm. The scroller remains as a graceful fallback for
            narrower-than-360 viewports. */}
        <div className="flex snap-x items-center gap-0.5 overflow-x-auto whitespace-nowrap px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-wide text-slate-400 scrollbar-hide sm:gap-2 sm:px-4 sm:text-[11px] sm:tracking-wider">
          <button
            type="button"
            onClick={() => { setOpenGroup(null); setActiveTab('home'); }}
            aria-current={activeTab === 'home' ? 'page' : undefined}
            className={`min-h-11 shrink-0 snap-start rounded px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${activeTab === 'home' ? 'font-extrabold text-indigo-400' : ''}`}
          >
            Home
          </button>
          {NAV_GROUPS.map((group) => {
            const isActive = group.destinations.some((destination) => destination.tab === activeTab);
            const expanded = openGroup === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setOpenGroup(expanded ? null : group.id)}
                aria-expanded={expanded}
                aria-haspopup="true"
                aria-controls={`nav-sheet-${group.id}`}
                data-nav-group={group.id}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex min-h-11 shrink-0 snap-start items-center gap-1 rounded px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${isActive || expanded ? 'font-extrabold text-indigo-400' : ''}`}
              >
                {group.mobileLabel}
                <ChevronDown size={11} aria-hidden="true" className={expanded ? 'rotate-180 transition-transform' : 'transition-transform'} />
              </button>
            );
          })}
        </div>

        {(() => {
          const group = NAV_GROUPS.find((entry) => entry.id === openGroup);
          if (!group) return null;
          return (
            <div
              id={`nav-sheet-${group.id}`}
              aria-label={`${group.label} destinations`}
              className="absolute inset-x-0 top-full z-[46] max-h-[70vh] overflow-y-auto border-b border-white/10 bg-[#07080d]/98 p-3 shadow-2xl backdrop-blur-xl"
            >
              <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-indigo-300">{group.label}</p>
              <div className="flex flex-wrap gap-2">
                {group.destinations.map((destination) => (
                  <button
                    key={destination.tab}
                    type="button"
                    onClick={() => goTo(destination.tab, destination.action)}
                    aria-current={activeTab === destination.tab ? 'page' : undefined}
                    className={`min-h-11 rounded-xl border px-3 text-left font-display text-[11px] font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${activeTab === destination.tab ? 'border-indigo-400/40 text-indigo-300' : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/25 hover:text-white'}`}
                  >
                    {destination.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </nav>
    </>
  );
};
