import React from 'react';
import { Activity } from 'lucide-react';

export interface BiologyPathwayNode {
    title: string;
    description?: string;
    expandedDetails?: string;
}

interface BiologyPathwayProps {
    nodes: BiologyPathwayNode[];
}

/**
 * Compact "BIOLOGICAL PATHWAY" section for the Clinical medical surface.
 *
 * Renders the stored `structuredContent.biologyPathway` nodes in their stored
 * order. It never fabricates nodes and renders nothing when the pathway is
 * absent. Semantics are plain: an ordered list with an accessible label, so the
 * progression is understandable without any of the visual connector styling.
 */
export function BiologyPathway({ nodes }: BiologyPathwayProps) {
    if (!Array.isArray(nodes) || nodes.length === 0) return null;

    return (
        <section
            aria-label="Biological pathway"
            className="space-y-3"
        >
            <div className="flex items-center gap-2">
                <Activity className="w-3.5 h-3.5 text-[#00D2FF]" aria-hidden="true" />
                <span className="text-[10px] font-mono text-[#00D2FF] uppercase font-bold tracking-widest">
                    Biological Pathway
                </span>
            </div>

            <ol className="space-y-0 list-none m-0 p-0">
                {nodes.map((node, idx) => {
                    const body = node.expandedDetails || node.description || '';
                    const isLast = idx === nodes.length - 1;
                    return (
                        <li key={idx} className="relative flex gap-3 pb-4 last:pb-0">
                            {/* Progression cue: number badge + connector line */}
                            <div className="flex flex-col items-center shrink-0">
                                <span
                                    aria-hidden="true"
                                    className="flex items-center justify-center w-6 h-6 rounded-full border border-blue-500/30 bg-blue-950/50 text-[10px] font-mono font-black text-[#00D2FF]"
                                >
                                    {idx + 1}
                                </span>
                                {!isLast && (
                                    <span aria-hidden="true" className="flex-1 w-px bg-gradient-to-b from-blue-500/30 to-transparent mt-1" />
                                )}
                            </div>

                            <div className="flex-1 min-w-0 pt-0.5">
                                <h5 className="text-xs font-black text-white uppercase tracking-tight font-display">
                                    {node.title}
                                </h5>
                                {body && (
                                    <p className="mt-1 text-xs text-[#E6ECF3] font-sans font-light leading-6">
                                        {body}
                                    </p>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

export default BiologyPathway;
