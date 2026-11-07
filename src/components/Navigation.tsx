import React from 'react';
import { usePremium } from '../context/PremiumContext';
import { PRODUCT_NAME } from '../lib/brand';

interface NavigationProps {
    activeTab: 'home' | 'dictionary' | 'decoder' | 'daily' | 'journal' | 'patterns' | 'lenses';
    setActiveTab: (tab: 'home' | 'dictionary' | 'decoder' | 'daily' | 'journal' | 'patterns' | 'lenses') => void;
    openDecoder: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
    activeTab,
    setActiveTab,
    openDecoder,
}) => {
    const premium = usePremium();

    return (
        <>
            <nav aria-label="Primary navigation" className="shell-nav h-20 flex items-center justify-between px-6 md:px-10 flex-shrink-0 sticky top-0 z-50 relative">
                <div
                    onClick={() => setActiveTab('dictionary')}
                    className="shell-wordmark flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-95"
                >
                    <span>
                        Body<em>Signal</em>
                    </span>
                    <span aria-hidden="true" className="shell-wordmark-badge">+
                    </span>
                </div>

                <div className="shell-nav-tabs hidden md:flex space-x-8">
                    <button
                        onClick={() => setActiveTab('home')}
                        aria-current={activeTab === 'home' ? 'page' : undefined}
                        className="cursor-pointer transition-colors pb-1"
                    >
                        Home
                    </button>
                    <button
                        onClick={() => setActiveTab('dictionary')}
                        aria-current={activeTab === 'dictionary' ? 'page' : undefined}
                        className="cursor-pointer transition-colors pb-1"
                    >
                        Psychosomatic Dictionary
                    </button>
                    <button
                        onClick={() => setActiveTab('patterns')}
                        aria-current={activeTab === 'patterns' ? 'page' : undefined}
                        className="cursor-pointer transition-colors pb-1"
                    >
                        Pattern Dictionary
                    </button>
                    <button
                        onClick={() => setActiveTab('lenses')}
                        aria-current={activeTab === 'lenses' ? 'page' : undefined}
                        className="cursor-pointer transition-colors pb-1"
                    >
                        Understanding the Lenses
                    </button>
                    <button
                        onClick={openDecoder}
                        aria-current={activeTab === 'decoder' ? 'page' : undefined}
                        className="cursor-pointer transition-colors pb-1"
                    >
                        AI Somatic Decoder
                    </button>
                    <button
                        onClick={() => setActiveTab('daily')}
                        aria-current={activeTab === 'daily' ? 'page' : undefined}
                        className="cursor-pointer transition-colors pb-1"
                    >
                        Somatic Reflections
                    </button>
                    <button
                        onClick={() => setActiveTab('journal')}
                        aria-current={activeTab === 'journal' ? 'page' : undefined}
                        className="cursor-pointer transition-colors pb-1"
                    >
                        Somatic Journal
                    </button>
                </div>

                <div className="flex items-center space-x-3">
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
            </nav>

            <div className="shell-subnav shell-nav-tabs md:hidden flex overflow-x-auto scrollbar-hide gap-4 px-4 py-3.5 relative z-40 whitespace-nowrap">
                <button
                    onClick={() => setActiveTab('home')}
                    aria-current={activeTab === 'home' ? 'page' : undefined}
                >
                    Home
                </button>
                <button
                    onClick={() => setActiveTab('dictionary')}
                    aria-current={activeTab === 'dictionary' ? 'page' : undefined}
                >
                    Dictionary
                </button>
                <button
                    onClick={() => setActiveTab('patterns')}
                    aria-current={activeTab === 'patterns' ? 'page' : undefined}
                >
                    Patterns
                </button>
                <button
                    onClick={() => setActiveTab('lenses')}
                    aria-current={activeTab === 'lenses' ? 'page' : undefined}
                >
                    Lenses
                </button>
                <button
                    onClick={openDecoder}
                    aria-current={activeTab === 'decoder' ? 'page' : undefined}
                >
                    AI Decoder
                </button>
                <button
                    onClick={() => setActiveTab('daily')}
                    aria-current={activeTab === 'daily' ? 'page' : undefined}
                >
                    Reflections
                </button>
                <button
                    onClick={() => setActiveTab('journal')}
                    aria-current={activeTab === 'journal' ? 'page' : undefined}
                >
                    Journal
                </button>
            </div>
        </>
    );
};
