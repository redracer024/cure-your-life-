import React, { useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getAttachmentContentModule } from '../../data/attachment';
import { ATTACHMENT_PAIRINGS, canonicalizeAttachmentPairing } from '../../data/attachment/pairings';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { loadAttachmentResult } from '../../lib/storage/attachmentAssessmentStorage';
import { deriveDescriptiveOverlay, getScore } from '../../lib/attachment/scoring';
import type { AttachmentDimensionalPositionId, AttachmentPairingParticipantSource } from '../../types/attachment';
import { AttachmentProse } from './AttachmentAuthoredModule';

/**
 * Plain-language descriptions for the four dimensional regions, checked
 * against the assessment scoring model (`deriveDescriptiveOverlay`): each
 * maps 1:1 onto one anxiety/avoidance quadrant. The technical quadrant label
 * stays visible as supporting detail under each choice.
 */
const PLAIN_POSITIONS: {
  id: AttachmentDimensionalPositionId;
  plain: string;
  technical: string;
}[] = [
  { id: 'lower-anxiety-lower-avoidance', plain: 'Usually comfortable with closeness and space', technical: 'Lower anxiety + lower avoidance' },
  { id: 'higher-anxiety-lower-avoidance', plain: 'Often wants reassurance when closeness feels uncertain', technical: 'Higher anxiety + lower avoidance' },
  { id: 'lower-anxiety-higher-avoidance', plain: 'Often pulls back or handles things alone', technical: 'Lower anxiety + higher avoidance' },
  { id: 'higher-anxiety-higher-avoidance', plain: 'Sometimes wants closeness and distance at once', technical: 'Higher anxiety + higher avoidance' },
];

const PLAIN_BY_ID: Record<AttachmentDimensionalPositionId, string> = Object.fromEntries(
  PLAIN_POSITIONS.map((position) => [position.id, position.plain]),
) as Record<AttachmentDimensionalPositionId, string>;

const TECHNICAL_BY_ID: Record<AttachmentDimensionalPositionId, string> = Object.fromEntries(
  PLAIN_POSITIONS.map((position) => [position.id, position.technical]),
) as Record<AttachmentDimensionalPositionId, string>;

type EntryPath = 'example' | 'situation';

type PositionSelection = AttachmentDimensionalPositionId | '' | 'varies';

const A_SOURCES: Record<EntryPath, { id: AttachmentPairingParticipantSource; label: string; help: string }[]> = {
  example: [
    { id: 'hypothetical', label: 'Pick an example pattern', help: 'Nobody is being described — this is a hypothetical walkthrough.' },
    { id: 'unknown', label: "I don't know", help: 'Unknown is a valid state. Browse the examples or leave this unexplored.' },
  ],
  situation: [
    { id: 'own-assessment-result', label: 'Use my saved result', help: 'Uses the dimensional region from your saved BodySignal assessment answers.' },
    { id: 'hypothetical', label: 'Describe myself for this situation', help: 'Your words, your perspective — what tends to happen here, not a permanent identity.' },
    { id: 'unknown', label: "I don't know", help: 'Unknown is a valid state. See the examples below or skip this participant.' },
  ],
};

const B_SOURCES: Record<EntryPath, { id: AttachmentPairingParticipantSource; label: string; help: string }[]> = {
  example: [
    { id: 'hypothetical', label: 'Pick an example pattern', help: 'Nobody is being described — this is a hypothetical walkthrough.' },
    { id: 'unknown', label: "I don't know", help: 'Unknown is a valid state. Browse the examples or leave this unexplored.' },
  ],
  situation: [
    { id: 'independent-assessment-result', label: 'They shared their own result', help: 'Uses the region they chose to share from their own result. BodySignal has not assessed them here.' },      { id: 'manual-estimate', label: "I'm describing them from my perspective", help: 'Your estimate of the other person’s pattern — your view, not an assessment of them.' },
    { id: 'hypothetical', label: 'Explore an example instead', help: 'Switch this side to a hypothetical pattern for comparison.' },
    { id: 'unknown', label: "I don't know", help: 'Unknown is a valid state. See the examples below or skip this participant.' },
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

  const [entryPath, setEntryPath] = useState<EntryPath>('example');
  const [sourceA, setSourceA] = useState<AttachmentPairingParticipantSource>('hypothetical');
  const [sourceB, setSourceB] = useState<AttachmentPairingParticipantSource>('hypothetical');
  const [positionA, setPositionA] = useState<PositionSelection>('');
  const [positionB, setPositionB] = useState<PositionSelection>('');

  // Switching paths resets both participants to that path's first source so
  // no example-path selection leaks into a my-situation reading (or back).
  const choosePath = (path: EntryPath) => {
    setEntryPath(path);
    setSourceA(path === 'example' ? 'hypothetical' : 'own-assessment-result');
    setSourceB('hypothetical');
    setPositionA('');
    setPositionB('');
  };

  useEffect(() => {
    if (sourceA === 'own-assessment-result' && savedPosition) setPositionA(savedPosition);
  }, [sourceA, savedPosition]);

  const participantAResolved =
    ((sourceA === 'hypothetical' && positionA !== '' && positionA !== 'varies') ||
      (sourceA === 'own-assessment-result' && Boolean(savedPosition))) &&
    entryPath !== undefined;
  const participantBResolved =
    (sourceB === 'hypothetical' || sourceB === 'manual-estimate' || sourceB === 'independent-assessment-result') &&
    positionB !== '' && positionB !== 'varies';
  const canDisplayPairing = participantAResolved && participantBResolved;
  const fallbackPosition: AttachmentDimensionalPositionId = 'lower-anxiety-lower-avoidance';
  const resolvedPositionA = sourceA === 'own-assessment-result'
    ? savedPosition ?? fallbackPosition
    : (positionA as AttachmentDimensionalPositionId) || fallbackPosition;
  const resolvedPositionB = (positionB as AttachmentDimensionalPositionId) || fallbackPosition;
  const selectedPairing = useMemo(
    () => canonicalizeAttachmentPairing(resolvedPositionA, resolvedPositionB),
    [resolvedPositionA, resolvedPositionB],
  );
  const pairing = ATTACHMENT_PAIRINGS.find((item) => item.id === selectedPairing.id)!;
  const pairingCopy = getAttachmentContentModule('pairings')?.subsections?.find((subsection) => subsection.title === pairing.label);
  const estimatePresent = sourceA === 'manual-estimate' || sourceB === 'manual-estimate';
  const unknownPresent = sourceA === 'unknown' || sourceB === 'unknown';
  const variesPresent = positionA === 'varies' || positionB === 'varies';
  const hypothetical = sourceA === 'hypothetical' || sourceB === 'hypothetical' || entryPath === 'example';

  const updateSource = (participant: 'A' | 'B', value: AttachmentPairingParticipantSource) => {
    if (participant === 'A') {
      setSourceA(value);
      if (value !== 'own-assessment-result') setPositionA('');
    } else {
      setSourceB(value);
      setPositionB('');
    }
  };
  const updatePosition = (participant: 'A' | 'B', value: PositionSelection) => {
    if (participant === 'A') setPositionA(value);
    else setPositionB(value);
  };

  const renderParticipantCard = (participant: 'A' | 'B') => {
    const source = participant === 'A' ? sourceA : sourceB;
    const position = participant === 'A' ? positionA : positionB;
    const options = participant === 'A' ? A_SOURCES[entryPath] : B_SOURCES[entryPath];
    const activeHelp = options.find((option) => option.id === source)?.help;
    const showPicker = source === 'hypothetical' || source === 'manual-estimate' || source === 'independent-assessment-result';
    const pickerDisabled = participant === 'A' && source === 'own-assessment-result';
    const whoLabel = participant === 'A'
      ? entryPath === 'example' ? 'Example participant A' : 'Me, in this situation'
      : entryPath === 'example' ? 'Example participant B' : 'The other person, as I experience them';
    return (
      <div className="space-y-3 rounded-2xl border border-white/10 bg-black/40 p-4 md:p-5">
        <h3 className="text-sm font-bold text-slate-100">{whoLabel}</h3>
        <fieldset className="space-y-1.5">
          <legend className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
            {entryPath === 'example' ? 'What are you exploring?' : 'Whose perspective is this?'}
          </legend>
          <div className="space-y-1.5">
            {options.map((option) => (
              <label
                key={option.id}
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 text-sm transition-colors focus-within:outline-none focus-within:ring-2 focus-within:ring-cyan-300/60 ${
                  source === option.id ? 'border-cyan-300/50 bg-cyan-300/[0.07]' : 'border-white/10 hover:border-white/25'
                }`}
              >
                <input
                  type="radio"
                  name={`pairing-source-${participant}`}
                  value={option.id}
                  checked={source === option.id}
                  onChange={() => updateSource(participant, option.id)}
                  className="mt-1 accent-cyan-400"
                />
                <span>
                  <span className="block font-semibold text-slate-200">{option.label}</span>
                  <span className="block text-xs leading-relaxed text-slate-400">{option.help}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {showPicker && (
          <label className="block space-y-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Which pattern fits best?</span>
            <select
              aria-label={`${whoLabel} pattern`}
              value={position}
              disabled={pickerDisabled}
              onChange={(event) => updatePosition(participant, event.target.value as PositionSelection)}
              className="w-full rounded-lg border border-white/10 bg-[#07080d] px-3 py-2.5 text-sm text-slate-200 disabled:opacity-50"
            >
              <option value="">Choose a description</option>
              {PLAIN_POSITIONS.map((item) => (
                <option key={item.id} value={item.id}>{item.plain} — {item.technical}</option>
              ))}
              <option value="varies">It varies / I&apos;m unsure</option>
            </select>
          </label>
        )}
        {pickerDisabled && savedPosition && (
          <p className="text-xs leading-relaxed text-emerald-200">
            Using {PLAIN_BY_ID[savedPosition]} ({TECHNICAL_BY_ID[savedPosition]}) from your saved result. Shorthand, not a diagnosis.
          </p>
        )}
        {source === 'own-assessment-result' && participant === 'A' && !savedPosition && (
          <p className="text-xs leading-relaxed text-slate-400">
            No saved descriptive region is available. Choose “Describe myself for this situation” to pick a description without presenting it as your result.
          </p>
        )}
        {source === 'manual-estimate' && (                <p role="note" className="text-xs leading-relaxed text-amber-200">
            This reflects your estimate of the other person’s pattern, not an assessment of them.
          </p>
        )}
      </div>
    );
  };

  return (
    <section aria-labelledby="attachment-pairings-heading" className="space-y-5">
      <div className="space-y-3 rounded-3xl border border-white/10 bg-black/40 p-5 backdrop-blur-xl md:p-7">
        <div className="flex items-center gap-2 text-cyan-300"><Users size={16} /><span className="text-[10px] font-mono uppercase tracking-[0.22em]">Interaction-pattern lens</span></div>
        <h2 id="attachment-pairings-heading" className="font-display text-2xl font-black uppercase tracking-tight text-slate-100 md:text-3xl">How two patterns interact</h2>
        <p className="max-w-3xl text-[15px] leading-7 text-slate-200">
          These describe what can happen <em>between</em> two patterns in a particular situation. They do not rank compatibility, predict relationship success,
          or tell anyone whether to stay or leave — and they describe a dynamic you are exploring, not a permanent identity for either person.
        </p>
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">Choose what you want to explore</legend>
          {([
            { id: 'example' as EntryPath, title: 'Explore an example', body: 'Walk through a hypothetical pairing. Nobody is being described.' },
            { id: 'situation' as EntryPath, title: 'Explore my situation', body: 'Use my saved answers, or describe what happens — from my perspective, for one situation.' },
          ]).map((path) => (
            <label
              key={path.id}
              className={`cursor-pointer rounded-2xl border p-4 transition-colors focus-within:outline-none focus-within:ring-2 focus-within:ring-cyan-300/60 ${
                entryPath === path.id ? 'border-cyan-300/50 bg-cyan-300/[0.06]' : 'border-white/10 hover:border-white/25'
              }`}
            >
              <span className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="pairing-entry-path"
                  value={path.id}
                  checked={entryPath === path.id}
                  onChange={() => choosePath(path.id)}
                  className="mt-1 accent-cyan-400"
                />
                <span>
                  <span className="block text-[15px] font-bold text-slate-100">{path.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-slate-400">{path.body}</span>
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <details className="rounded-2xl border border-white/10 p-4">
          <summary className="cursor-pointer text-sm font-semibold text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60">
            What do these descriptions mean?
          </summary>
          <div className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-slate-400">
            <p>
              Each description is shorthand for two continuous dimensions: <strong className="text-slate-200">attachment anxiety</strong> (how
              sharply attention locks onto availability and signs of distance) and <strong className="text-slate-200">attachment avoidance</strong> (how
              strongly the pull runs toward self-reliance and handling things alone). Higher and lower are relative positions, not cut-offs or types.
            </p>
          </div>
        </details>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {renderParticipantCard('A')}
        {renderParticipantCard('B')}
      </div>

      {!canDisplayPairing ? (
        <div role="status" className="space-y-1.5 rounded-3xl border border-white/10 bg-black/40 p-5">
          <p className="text-sm leading-relaxed text-slate-300">              {variesPresent
              ? '“It varies” is expected — attachment can differ across relationships and moments. Pick the closest example above to explore, or leave this unexplored.'
              : unknownPresent
                ? 'A participant is unknown. Unknown is a valid input — pick an example description to compare against, or leave the pairing unexplored.'
                : 'Choose a description for each participant to see the pairing, or leave it unexplored.'}
          </p>
        </div>
      ) : (
        <>
          <article className="space-y-4 rounded-3xl border border-cyan-300/20 bg-black/40 p-5 backdrop-blur-xl md:p-7">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Selected dimensional interaction</p>
              <h3 className="mt-1 text-lg font-bold text-slate-100">{pairing.label}</h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(['A', 'B'] as const).map((participant) => {
                const resolved = participant === 'A' ? resolvedPositionA : resolvedPositionB;
                return (
                  <p key={participant} className="rounded-xl border border-white/10 p-3 text-sm text-slate-300">
                    <span className="mb-1 block text-[10px] font-mono uppercase text-slate-500">
                      {participant === 'A' ? 'Participant A' : 'Participant B'}
                    </span>
                    <span className="block font-semibold text-slate-100">{PLAIN_BY_ID[resolved]}</span>
                    <span className="mt-0.5 block text-xs text-slate-400">{TECHNICAL_BY_ID[resolved]}</span>
                  </p>
                );
              })}
            </div>
            {pairingCopy && (
              <div className="space-y-3.5 border-t border-white/10 pt-4">
                <AttachmentProse paragraphs={pairingCopy.paragraphs} keyPrefix={`pairing-${pairing.id}`} />
              </div>
            )}
            {estimatePresent && (
              <p role="note" className="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] p-3 text-[13px] leading-relaxed text-amber-100">
                A manually estimated participant remains an estimate from your perspective — your view, not an assessment of them. It is not stored as an independently assessed result.
              </p>
            )}
            {unknownPresent && (
              <p className="text-[13px] leading-relaxed text-slate-400">At least one participant is unknown; this is a hypothetical lens, not a reading of that person.</p>
            )}
            {hypothetical && (
              <p className="text-[13px] leading-relaxed text-slate-400">Hypothetical exploration only. No participant score or assessment result has been saved.</p>
            )}
            <p className="text-[13px] leading-relaxed text-slate-400">
              These descriptions are BodySignal synthesis of dimensional and dyadic interaction research, not ten separately validated pairing
              outcomes. Context, respect, boundaries, reliability, and repair matter; the same region combination can describe very different
              relationships.
            </p>
          </article>
          <p className="text-xs leading-relaxed text-slate-500">
            Pairing regions and selections stay in component state. They do not alter assessment results or write an estimated partner result into assessment storage.
          </p>
        </>
      )}
    </section>
  );
};
