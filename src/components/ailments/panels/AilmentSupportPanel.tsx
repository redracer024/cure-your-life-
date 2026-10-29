// AilmentSupportPanel — the TOOLS section's supportive-care half
// (Connected Exploration Part XIX grammar: practice / script / supportive
// care). Renders the record's existing `structuredContent.naturalSupport`
// data only; renders NOTHING when a record carries none (no fabricated
// generic advice).

import React from 'react';
import { Leaf } from 'lucide-react';
import { motion } from 'motion/react';
import { TruncatedText } from '../TruncatedText';

interface AilmentSupportPanelProps {
    enriched: any;
}

export function AilmentSupportPanel({ enriched }: AilmentSupportPanelProps) {
    const support = enriched?.structuredContent?.naturalSupport;
    const items: string[] = Array.isArray(support?.items) ? support.items : [];
    const avoid: string[] = Array.isArray(support?.avoid) ? support.avoid : [];

    if (!support || (items.length === 0 && avoid.length === 0)) return null;

    return (
        <motion.div
            key="support"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
        >
            <div className="bg-gradient-to-br from-emerald-950/25 via-black/80 to-[#05070B] border border-emerald-400/20 p-6 md:p-8 rounded-[2.2rem] space-y-5 relative overflow-hidden backdrop-blur-xl">
                <div className="absolute -right-12 -top-12 w-28 h-28 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
                <div className="flex items-center gap-2 border-b border-emerald-500/10 pb-3 relative z-10">
                    <Leaf className="w-5 h-5 text-emerald-400" />
                    <h4 className="text-sm font-black font-mono text-white uppercase tracking-widest">
                        {support.title || 'Supportive Care'}
                    </h4>
                </div>

                {items.length > 0 && (
                    <ul className="space-y-2 relative z-10">
                        {items.map((item: string, idx: number) => (
                            <li key={idx} className="flex gap-2 items-start text-sm text-[#E6ECF3] font-sans font-light leading-7">
                                <span className="text-emerald-400 font-bold mt-0.5">•</span>
                                <span className="flex-1"><TruncatedText text={item} maxLen={900} /></span>
                            </li>
                        ))}
                    </ul>
                )}

                {avoid.length > 0 && (
                    <div className="space-y-2 relative z-10">
                        <span className="text-[10px] font-mono text-amber-400 uppercase font-bold block">Often unhelpful here</span>
                        <ul className="space-y-2">
                            {avoid.map((item: string, idx: number) => (
                                <li key={idx} className="flex gap-2 items-start text-xs text-slate-300 font-sans font-light leading-7">
                                    <span className="text-amber-400/80 font-bold mt-0.5">×</span>
                                    <span className="flex-1"><TruncatedText text={item} maxLen={600} /></span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {typeof support.disclaimer === 'string' && support.disclaimer.trim().length > 0 && (
                    <p className="text-[11px] text-slate-500 font-mono border-t border-white/5 pt-4 relative z-10">
                        {support.disclaimer}
                    </p>
                )}
            </div>
        </motion.div>
    );
}
