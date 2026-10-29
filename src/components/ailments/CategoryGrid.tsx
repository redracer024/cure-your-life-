import React from 'react';
import { Compass, ChevronRight, Sparkles } from 'lucide-react';
import { CATEGORY_META, renderCategoryIcon } from './ailmentCategoryMeta';
import { CategoryBackground } from '../CategoryBackground';
import type { AilmentCore } from '../../types/dictionary';

interface CategoryGridProps {
    categories: string[];
    selectedCategory: string | null;
    setSelectedCategory: (cat: string) => void;
    browsableAilments: AilmentCore[];
    allAilments: AilmentCore[];
    selectedAilment: AilmentCore | null;
    setSelectedAilment: (ailment: AilmentCore | null) => void;
    onOpenQuiz: () => void;
}

export const CategoryGrid: React.FC<CategoryGridProps> = ({
    categories,
    selectedCategory,
    setSelectedCategory,
    browsableAilments,
    allAilments,
    selectedAilment,
    setSelectedAilment,
    onOpenQuiz
}) => {
    const allCat = categories.includes('All') ? 'All' : null;
    // Display order lives here, where the data is. It used to be nine positional
    // `.category-card:nth-child(n) { order }` rules in CSS, which could not see
    // the compact "All" row and therefore pushed it below every category.
    const realCats = [...categories.filter(c => c !== 'All')].sort((a, b) => a.localeCompare(b));

    const countFor = (cat: string) => cat === 'All'
        ? allAilments.length
        : allAilments.filter(a => a.category === cat).length;

    const selectCategory = (cat: string) => {
        setSelectedCategory(cat);
        if (selectedAilment && cat !== 'All' && selectedAilment.category !== cat) {
            setSelectedAilment(null);
        }
    };

    /**
     * "All" is a way to skip the grouping step, not a destination of its own, so
     * it is a compact segmented control in the section header — the same visual
     * family as the category cards, but never a row of its own to scroll past or
     * a full-height brick. A standalone full-width row cost ~58px of the first
     * screen and pushed the first real category towards the fold.
     */
    const renderAllControl = (cat: string) => {
        const meta = CATEGORY_META[cat] || CATEGORY_META['All'];
        const isSelected = selectedCategory === cat;
        const count = countFor(cat);

        return (
            <button
                key={cat}
                data-category={cat}
                data-card="all"
                aria-pressed={isSelected}
                onClick={() => selectCategory(cat)}
                className={`category-card group relative flex shrink-0 items-center gap-2 overflow-hidden rounded-full border px-3 py-1.5 text-left transition-all duration-300 min-h-10 cursor-pointer ${isSelected
                    ? 'border-[var(--system-color)] bg-black/75 shadow-[0_0_30px_var(--system-glow)]'
                    : 'border-white/5 bg-black/40 hover:border-[var(--system-color)]/40 hover:bg-black/50'
                    }`}
                style={{
                    '--system-color': meta.color,
                    '--system-glow': meta.glowColor
                } as React.CSSProperties}
            >
                {/* `.icon-shell` is a fixed 56px tile; the control overrides it. */}
                <div
                    className="icon-shell relative z-10 flex shrink-0 items-center justify-center"
                    style={{ width: 26, height: 26, borderRadius: 9 }}
                >
                    {renderCategoryIcon(meta.iconName, "w-3.5 h-3.5", meta.color)}
                </div>
                <span className={`relative z-10 text-xs font-black uppercase tracking-tight font-display transition-colors ${isSelected ? 'text-[var(--system-color)]' : 'text-white group-hover:text-[var(--system-color)]'}`}>
                    All symptoms
                </span>
                <span className="relative z-10 shrink-0 text-[10px] font-mono font-bold tracking-wider text-slate-500 transition-colors group-hover:text-slate-400">
                    {count}
                </span>
                <ChevronRight className={`relative z-10 h-3 w-3 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 ${isSelected ? 'text-[var(--system-color)]' : 'text-slate-500'}`} />
            </button>
        );
    };

    const renderCard = (cat: string) => {
        const meta = CATEGORY_META[cat] || CATEGORY_META['All'];
        const isSelected = selectedCategory === cat;
        const count = countFor(cat);

        return (
            <button
                key={cat}
                data-category={cat}
                data-card="category"
                onClick={() => selectCategory(cat)}
                className={`category-card text-left p-3.5 rounded-[1.4rem] transition-all duration-500 relative overflow-hidden group cursor-pointer flex flex-col justify-between min-h-[9rem] md:min-h-[9.5rem] ${isSelected
                    ? '-translate-y-1.5 border-[var(--system-color)] bg-black/75 shadow-[0_0_50px_var(--system-glow),inset_0_0_20px_rgba(255,255,255,0.02)] scale-[1.03]'
                    : 'border-white/5 bg-black/40 hover:bg-black/50 hover:-translate-y-1 hover:border-[var(--system-color)]/40'
                    }`}
                style={{
                    '--system-color': meta.color,
                    '--system-glow': meta.glowColor
                } as React.CSSProperties}
            >
                <CategoryBackground category={cat} isSelected={isSelected} color={meta.color} />

                <div className="flex items-start justify-between w-full relative z-10">
                    <div
                        className="icon-shell flex items-center justify-center shrink-0"
                        style={{ width: 44, height: 44, borderRadius: 14 }}
                    >
                        {renderCategoryIcon(meta.iconName, "w-5 h-5", meta.color)}
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 font-bold tracking-wider group-hover:text-slate-400 transition-colors">
                        {count} {count === 1 ? 'SYMPTOM' : 'SYMPTOMS'}
                    </span>
                </div>

                <div className="space-y-1.5 relative z-10 w-full mt-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className={`text-[15px] font-black uppercase tracking-tight font-display transition-colors ${isSelected ? 'text-[var(--system-color)]' : 'text-white group-hover:text-[var(--system-color)]'}`}>
                            {cat}
                        </h3>
                        {/* One affordance, not two: the chevron used to have its own
                            bordered footer row under the description. */}
                        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${isSelected ? 'bg-[var(--system-color)]/20 text-[var(--system-color)] border border-[var(--system-color)]/30 shadow-[0_0_12px_var(--system-glow)]' : 'bg-white/5 border border-white/5 text-slate-500 group-hover:text-white group-hover:bg-[var(--system-color)]/20 group-hover:border-[var(--system-color)]/40 group-hover:shadow-[0_0_12px_var(--system-glow)] group-hover:translate-x-0.5'}`}>
                            <ChevronRight className="w-3 h-3" />
                        </span>
                    </div>
                    <p className="text-[11px] text-[#8A94A6] line-clamp-2 leading-5 font-sans font-light group-hover:text-slate-300 transition-colors">
                        {meta.desc}
                    </p>
                </div>
            </button>
        );
    };

    return (
        <div className="space-y-3 relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-indigo-400 uppercase tracking-wider font-black">
                    <Compass className="w-4 h-4 text-indigo-400 animate-pulse shrink-0" />
                    <span>1. Choose Somatic Region Grouping</span>
                </div>
                {allCat && renderAllControl('All')}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
                {realCats.map(renderCard)}
            </div>

            <button
                onClick={onOpenQuiz}
                className="w-full p-4 rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-pink-950/20 hover:from-indigo-900/40 hover:via-purple-900/30 hover:to-pink-900/20 hover:border-indigo-500/40 transition-all cursor-pointer group flex items-center justify-between gap-3"
            >
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-indigo-500/10 border border-indigo-500/20 group-hover:bg-indigo-500/20 transition-colors shrink-0">
                        <Sparkles className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div className="text-left">
                        <h3 className="text-sm font-black uppercase tracking-tight text-white group-hover:text-indigo-300 transition-colors font-display">
                            Personality Pattern Quiz
                        </h3>
                        <p className="text-[11px] text-slate-500 font-sans font-light">
                            Which hidden pattern is your body living?
                        </p>
                    </div>
                </div>
                <div className="w-7 h-7 rounded-full flex items-center justify-center bg-indigo-500/10 border border-indigo-500/20 group-hover:bg-indigo-500/20 group-hover:border-indigo-500/40 transition-all shrink-0">
                    <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />
                </div>
            </button>
        </div>
    );
};