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
      <nav ref={navRef} aria-label="Primary navigation" className="shell-nav relative z-[45] min-h-20 shrink-0 px-4 py-3 md:px-10 md:py-0">
        <div className="flex flex-wrap items-center justify-between gap-3 lg:flex-nowrap">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            aria-label={`${PRODUCT_NAME} home`}
            className="shell-wordmark flex min-h-11 items-center transition-opacity hover:opacity-95"
          >
            <span>
              Body<em>Signal</em>
            </span>
            <span aria-hidden="true" className="shell-wordmark-badge">+</span>
          </button>

          {/* Grouped destinations. Only rendered at 2xl, where the compact strip
              is hidden — so >=1536px viewports always have a way in. */}
          <div className="shell-nav-tabs hidden flex-1 justify-center gap-1 2xl:flex 2xl:gap-2">
            <button
              type="button"
              onClick={() => { setOpenGroup(null); setActiveTab('home'); }}
              aria-current={activeTab === 'home' ? 'page' : undefined}
              className="min-h-11 px-2 pb-1 transition-colors"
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
                    className="inline-flex min-h-11 items-center gap-1 px-2 pb-1 transition-colors"
                  >
                    {group.label}
                    <ChevronDown size={12} aria-hidden="true" className={expanded ? 'rotate-180 transition-transform' : 'transition-transform'} />
                  </button>
                  {expanded && (
                    <ul aria-label={`${group.label} destinations`} className="shell-menu absolute left-0 top-full z-50 mt-1 min-w-56">
                      {group.destinations.map((destination) => (
                        <li key={destination.tab}>
                          <button
                            type="button"
                            onClick={() => goTo(destination.tab, destination.action)}
                            aria-current={activeTab === destination.tab ? 'page' : undefined}
                            className="block min-h-11 w-full px-3 text-left transition-colors"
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
              data-shell-action="premium"
              data-active={premium.isPremium ? 'true' : 'false'}
              className="min-h-11 px-3 py-2 transition-colors md:px-4"
            >
              {premium.isPremium ? 'Premium Active' : 'Unlock Premium'}
            </button>
            <button
              type="button"
              onClick={openDecoder}
              data-shell-action="decoder"
              className="min-h-11 px-3 py-2 transition-colors md:px-4"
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
        className="shell-subnav relative z-[46] 2xl:hidden"
      >
        {/* Five doors must fit a 360px viewport without scrolling, so the row is
            denser below sm. The scroller remains as a graceful fallback for
            narrower-than-360 viewports. */}
        <div className="shell-nav-tabs flex snap-x items-center gap-0.5 overflow-x-auto whitespace-nowrap px-2 py-1.5 scrollbar-hide sm:gap-2 sm:px-4">
          <button
            type="button"
            onClick={() => { setOpenGroup(null); setActiveTab('home'); }}
            aria-current={activeTab === 'home' ? 'page' : undefined}
            className="min-h-11 shrink-0 snap-start px-1"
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
                className="inline-flex min-h-11 shrink-0 snap-start items-center gap-1 px-1"
              >
                {group.mobileLabel}
                {/* The chevron is an affordance, not a word: on a phone it is
                    dropped so all five doors fit without clipping a label. */}
                <ChevronDown
                  size={11}
                  aria-hidden="true"
                  className={`hidden sm:block ${expanded ? 'rotate-180 transition-transform' : 'transition-transform'}`}
                />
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
              className="shell-menu absolute inset-x-0 top-full z-[46] max-h-[70vh] overflow-y-auto"
            >
              <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-[var(--bs-brass-dim)]">{group.label}</p>
              <div className="flex flex-wrap gap-2">
                {group.destinations.map((destination) => (
                  <button
                    key={destination.tab}
                    type="button"
                    onClick={() => goTo(destination.tab, destination.action)}
                    aria-current={activeTab === destination.tab ? 'page' : undefined}
                    className="min-h-11 border border-[var(--bs-line-faint)] px-3 text-left transition-colors"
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
