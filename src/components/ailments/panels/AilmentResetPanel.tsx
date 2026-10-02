import React from 'react';
import { Feather } from 'lucide-react';
import { motion } from 'motion/react';
import SomaticBreathingRegulator from '../../breathing/SomaticBreathingRegulator';
import { TruncatedText } from '../TruncatedText';
import { getStructuredResetText } from '../../../lib/ailmentHelpers';
import type { ResetSideContent } from '../../../types/dictionary';

const RESET_SIDE_ACCENT = { left: '#6B5B8B', right: '#8B5B4C' } as const;

function ResetSideBlock({ label, content }: { label: string; content: ResetSideContent }) {
    const accent = label === 'LEFT SIDE RESET' ? RESET_SIDE_ACCENT.left : RESET_SIDE_ACCENT.right;
    const steps = Array.isArray(content.steps) ? content.steps : [];
    return (
        <div className="space-y-2 relative z-10">
            <div className="flex items-baseline gap-2">
                <span className="text-[9px] font-mono uppercase tracking-widest font-black" style={{ color: accent }}>
                    {label}
                </span>
                {content.title && (
                    <span className="text-[10px] font-mono uppercase tracking-tight text-white/80">— {content.title}</span>
                )}
            </div>
            <ol className="space-y-2">
                {steps.map((step, idx) => (
                    <li key={idx} className="flex gap-2 items-start bg-black/40 p-2.5 border border-white/10 rounded-xl">
                        <span className="flex items-center justify-center shrink-0 w-4 h-4 rounded bg-black border border-white/15 text-[8px] font-mono font-bold font-display" style={{ color: accent }}>
                            {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="text-xs text-[#E6ECF3] leading-7 font-sans font-light flex-1">{step}</div>
                    </li>
                ))}
            </ol>
        </div>
    );
}

interface AilmentResetPanelProps {
    enriched: any;
    onJournalRedirect: () => void;
}

export function AilmentResetPanel({ enriched, onJournalRedirect }: AilmentResetPanelProps) {
    return (
        <motion.div
            key="reset"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
        >
            <SomaticBreathingRegulator />

            <div className="bg-gradient-to-br from-emerald-950/35 via-black/80 to-[#05070B] border border-white/10 hover:border-white/30 p-6 md:p-8 rounded-[2.2rem] flex flex-col justify-between space-y-6 shadow-[0_0_45px_rgba(0,0,0,0.3)] transition-all duration-500 premium-3d-card hover:scale-[1.018] group relative overflow-hidden backdrop-blur-xl">
                <div className="absolute -right-12 -top-12 w-28 h-28 bg-emerald-500/10 rounded-full blur-xl pointer-events-none" />
                <div className="flex items-center gap-2 border-b border-white/10 pb-4 relative z-10">
                    <Feather className="w-5 h-5 text-emerald-400" />
                    <h4 className="text-sm font-black font-mono text-white uppercase tracking-widest">Additional Reset Protocols</h4>
                </div>
                <div className="text-sm text-[#E6ECF3] bg-black/40 border border-white/5 p-6 rounded-[1.5rem] font-sans font-light leading-7 shadow-[inset_0_0_22px_rgba(255,255,255,0.02)] backdrop-blur-sm relative z-10">
                    <TruncatedText text={getStructuredResetText(enriched)} maxLen={1200} />
                </div>

                {enriched.structuredContent?.reset?.laterality?.left && (
                    <ResetSideBlock label="LEFT SIDE RESET" content={enriched.structuredContent.reset.laterality.left} />
                )}
                {enriched.structuredContent?.reset?.laterality?.right && (
                    <ResetSideBlock label="RIGHT SIDE RESET" content={enriched.structuredContent.reset.laterality.right} />
                )}

                {enriched.structuredContent?.reset?.safetyNote ? (
                    <p className="text-[11px] font-sans leading-6 text-slate-400 border-t border-white/5 pt-4">
                        {enriched.structuredContent.reset.safetyNote}
                    </p>
                ) : null}
            </div>

            {/* Expanded Card Footer Action Bar */}
            <div className="pt-6 border-t border-[#1E2430] flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs">
                <button
                    type="button"
                    onClick={onJournalRedirect}
                    className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold uppercase tracking-widest text-[11px] rounded-2xl shadow-lg shadow-indigo-500/10 flex items-center gap-2 transition-all cursor-pointer"
                >
                    <Feather className="w-4 h-4 text-amber-300" />
                    <span>Log in Somatic Journal Ledger</span>
                </button>

                <span className="text-slate-500 text-[11px]">Active Calibration: CYL-{enriched.id} | System Homeostasis Ok</span>
            </div>
        </motion.div>
    );
}
