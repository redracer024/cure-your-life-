import React, { useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getAttachmentContentModule } from '../../data/attachment';
import { ATTACHMENT_PAIRINGS, canonicalizeAttachmentPairing, getAttachmentPairingPositionLabel } from '../../data/attachment/pairings';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { loadAttachmentResult } from '../../lib/storage/attachmentAssessmentStorage';
import { deriveDescriptiveOverlay, getScore } from '../../lib/attachment/scoring';
import type { AttachmentDimensionalPositionId, AttachmentPairingParticipantSource } from '../../types/attachment';

const POSITIONS: readonly AttachmentDimensionalPositionId[] = [
  'lower-anxiety-lower-avoidance',
  'higher-anxiety-lower-avoidance',
  'lower-anxiety-higher-avoidance',
  'higher-anxiety-higher-avoidance',
];

const SOURCE_OPTIONS: Record<'A' | 'B', { id: AttachmentPairingParticipantSource; label: string }[]> = {
  A: [
    { id: 'own-assessment-result', label: 'My saved BodySignal result' },
    { id: 'unknown', label: "I don't know" },
    { id: 'hypothetical', label: 'Explore hypothetically' },
  ],
  B: [
    { id: 'independent-assessment-result', label: 'Their own result (they supplied the region)' },
    { id: 'manual-estimate', label: 'My estimate of their pattern' },
    { id: 'unknown', label: "I don't know" },
    { id: 'hypothetical', label: 'Explore hypothetically' },
  ],
};

export const AttachmentPairingsShell: React.FC = () => {
  const auth = useAuth();
  const owner = useMemo(() => resolveListOwner(auth.authResolved, auth.authUser), [auth.authResolved, auth.authUser]);
  const ownSavedResult = useMemo(() => owner ? loadAttachmentResult(owner) : null, [owner]);
  const savedPosition = useMemo(() => {
    if (ownSavedResult?.status !== 'loaded') return undefined;
    const scope = ownSavedResult.result.relationshipTarget.id === 'general' ? 'general' : 'current-relationship';
    const anxiety = getScore(ownSavedResult.result.scores, scope, 'anxiety');
    const avoidance = getScore(ownSavedResult.result.scores, scope, 'avoidance');
    if (!anxiety || !avoidance) return undefined;
    const position = deriveDescriptiveOverlay(anxiety, avoidance)?.position;
    return position && position !== 'indeterminate' ? position as AttachmentDimensionalPositionId : undefined;
  }, [ownSavedResult]);
  const [sourceA, setSourceA] = useState<AttachmentPairingParticipantSource>('unknown');
  const [sourceB, setSourceB] = useState<AttachmentPairingParticipantSource>('unknown');
  const [positionA, setPositionA] = useState<AttachmentDimensionalPositionId | ''>('');
  const [positionB, setPositionB] = useState<AttachmentDimensionalPositionId | ''>('');

  useEffect(() => {
    if (sourceA === 'own-assessment-result' && savedPosition) setPositionA(savedPosition);
  }, [sourceA, savedPosition]);

  const participantAResolved = (sourceA === 'hypothetical' && positionA !== '') || (sourceA === 'own-assessment-result' && Boolean(savedPosition));
  const participantBResolved = (sourceB === 'hypothetical' || sourceB === 'manual-estimate' || sourceB === 'independent-assessment-result') && positionB !== '';
  const canDisplayPairing = participantAResolved && participantBResolved;
  const resolvedPositionA = sourceA === 'own-assessment-result' ? savedPosition : positionA || POSITIONS[0];
  const resolvedPositionB = positionB || POSITIONS[0];
  const selectedPairing = useMemo(() => canonicalizeAttachmentPairing(resolvedPositionA, resolvedPositionB), [resolvedPositionA, resolvedPositionB]);
  const pairing = ATTACHMENT_PAIRINGS.find((item) => item.id === selectedPairing.id)!;
  const pairingCopy = getAttachmentContentModule('pairings')?.subsections?.find((subsection) => subsection.title === pairing.label);
  const estimatePresent = sourceA === 'manual-estimate' || sourceB === 'manual-estimate';
  const unknownPresent = sourceA === 'unknown' || sourceB === 'unknown';
  const hypothetical = sourceA === 'hypothetical' || sourceB === 'hypothetical';

  const updateSource = (participant: 'A' | 'B', value: AttachmentPairingParticipantSource) => {
    if (participant === 'A') setSourceA(value); else setSourceB(value);
  };
  const updatePosition = (participant: 'A' | 'B', value: AttachmentDimensionalPositionId | '') => {
    if (participant === 'A') setPositionA(value); else setPositionB(value);
  };

  return (
    <section aria-labelledby="attachment-pairings-heading" className="space-y-6">
      <div className="rounded-[2rem] border border-white/10 bg-black/40 p-6 backdrop-blur-xl md:p-8 space-y-4">
        <div className="flex items-center gap-2 text-cyan-300"><Users size={16} /><span className="text-[10px] font-mono uppercase tracking-[0.22em]">Interaction-pattern lens</span></div>
        <h2 id="attachment-pairings-heading" className="font-display text-2xl font-black uppercase tracking-tight text-slate-100 md:text-3xl">Explore two dimensional regions</h2>
        <p className="max-w-3xl text-sm font-light leading-relaxed text-slate-400">The regions describe possible interaction loops. They do not rank compatibility, predict relationship success, or tell anyone whether to stay or leave. Anxiety and avoidance remain dimensions; shorthand labels are secondary.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(['A', 'B'] as const).map((participant) => {
          const source = participant === 'A' ? sourceA : sourceB;
          const position = participant === 'A' ? positionA : positionB;
          const hasSaved = participant === 'A' && source === 'own-assessment-result' && savedPosition;
          return (
            <div key={participant} className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-4 md:p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Participant {participant}</h3>
              <label className="block space-y-1.5"><span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Where this input comes from</span><select aria-label={`Participant ${participant} input source`} value={source} onChange={(event) => updateSource(participant, event.target.value as AttachmentPairingParticipantSource)} className="w-full rounded-lg border border-white/10 bg-[#07080d] px-3 py-2.5 text-xs text-slate-200">{SOURCE_OPTIONS[participant].map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
              <label className="block space-y-1.5"><span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Dimensional region</span><select aria-label={`Participant ${participant} anxiety and avoidance region`} value={position} disabled={source === 'unknown' || (participant === 'A' && source === 'own-assessment-result')} onChange={(event) => updatePosition(participant, event.target.value as AttachmentDimensionalPositionId | '')} className="w-full rounded-lg border border-white/10 bg-[#07080d] px-3 py-2.5 text-xs text-slate-200 disabled:opacity-50"><option value="">Choose a region</option>{POSITIONS.map((item) => <option key={item} value={item}>{getAttachmentPairingPositionLabel(item)}</option>)}</select></label>
              {hasSaved && <p className="text-[11px] text-emerald-200">Using the dimensional region from the matching scope in your saved result. It is shorthand, not a diagnosis.</p>}
              {source === 'own-assessment-result' && participant === 'A' && !savedPosition && <p className="text-[11px] text-slate-500">No saved descriptive region is available. Choose “Explore hypothetically” to select a region without presenting it as your result.</p>}
              {source === 'independent-assessment-result' && <p className="text-[11px] leading-relaxed text-slate-400">This region is based on what the other person chose to share from their own result; BodySignal has not assessed them here.</p>}
              {source === 'manual-estimate' && <p role="note" className="text-[11px] leading-relaxed text-amber-200">This reflects your estimate of the other person’s pattern, not an assessment of them.</p>}
              {source === 'unknown' && <p className="text-[11px] text-slate-500">Choose a region only if you want to make a hypothetical comparison; unknown is a valid input.</p>}
            </div>
          );
        })}
      </div>

      {!canDisplayPairing ? <p role="status" className="rounded-2xl border border-white/10 bg-black/40 p-4 text-xs leading-relaxed text-slate-400">A participant is unknown. Choose “Explore hypothetically” before selecting a region, or leave the pairing unexplored.</p> : <>
      <article className="space-y-4 rounded-[2rem] border border-cyan-300/20 bg-black/40 p-6 backdrop-blur-xl md:p-8">
        <div><p className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Selected dimensional interaction</p><h3 className="mt-1 text-lg font-bold text-slate-100">{pairing.label}</h3></div>
        <div className="grid gap-3 sm:grid-cols-2"><p className="rounded-xl border border-white/10 p-3 text-xs text-slate-300"><span className="mb-1 block text-[10px] font-mono uppercase text-slate-500">Participant A</span>{getAttachmentPairingPositionLabel(resolvedPositionA)}</p><p className="rounded-xl border border-white/10 p-3 text-xs text-slate-300"><span className="mb-1 block text-[10px] font-mono uppercase text-slate-500">Participant B</span>{getAttachmentPairingPositionLabel(resolvedPositionB)}</p></div>
        {pairingCopy && <div className="space-y-3 border-t border-white/10 pt-4">{pairingCopy.paragraphs.map((paragraph, index) => <p key={`${pairing.id}-${index}`} className="break-words text-sm leading-relaxed text-slate-300">{paragraph}</p>)}</div>}
        {estimatePresent && <p role="note" className="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] p-3 text-xs leading-relaxed text-amber-100">A manually estimated participant remains an estimate; it is not stored as an independently assessed result.</p>}
        {unknownPresent && <p className="text-xs text-slate-400">At least one participant is unknown; this is a hypothetical lens, not a reading of that person.</p>}
        {hypothetical && <p className="text-xs text-slate-400">Hypothetical exploration only. No participant score or assessment result has been saved.</p>}
        <p className="text-xs leading-relaxed text-slate-400">These descriptions are BodySignal synthesis of dimensional and dyadic interaction research, not ten separately validated pairing outcomes. Context, respect, boundaries, reliability, and repair matter; the same region combination can describe very different relationships.</p>
      </article>
      <p className="text-[10px] leading-relaxed text-slate-500">Pairing regions and selections stay in component state. They do not alter assessment results or write an estimated partner result into assessment storage.</p>
      </>}
    </section>
  );
};
