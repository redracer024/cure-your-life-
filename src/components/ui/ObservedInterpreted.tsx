import React from 'react';

/**
 * Small reusable distinction between what a user's own records show (observed)
 * and a possible reading worth exploring (interpreted). Interpretations are
 * never diagnoses, causes, or physiological claims.
 */
export const ObservedInterpreted: React.FC<{
  observed: string;
  interpreted: string;
  tip?: string;
}> = ({ observed, interpreted, tip }) => (
  <div className="space-y-2">
    <div>
      <span className="block text-[9px] font-mono uppercase tracking-wider text-slate-500">Observed</span>
      <p className="text-[11px] text-slate-300 leading-relaxed font-sans">{observed}</p>
    </div>
    <div>
      <span className="block text-[9px] font-mono uppercase tracking-wider text-indigo-300">Interpretation · one possibility to explore</span>
      <p className="text-[11px] text-slate-400 leading-relaxed font-sans italic">{interpreted}</p>
    </div>
    {tip && (
      <div>
        <span className="block text-[9px] font-mono uppercase tracking-wider text-slate-500">To consider</span>
        <p className="text-[11px] text-slate-400 leading-relaxed font-sans">{tip}</p>
      </div>
    )}
  </div>
);
