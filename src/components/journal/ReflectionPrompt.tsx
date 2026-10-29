// ReflectionPrompt — renders one registry question with its journal behavior
// (Connected Exploration Parts VI/VII/VIII/XXXIII).
//
//  - save-on-answer: answering IS saving (one action) + "Saved to Journal"
//    notice with undo where safe.
//  - offer-save: answer first, then an explicit "Save to Journal" button.
//  - do-not-save: plain answer surface, no journal UI.
// After a save-on-answer answer lands, an optional QuickBodyCheck is offered
// in the same moment so both answers cluster into ONE observation (XXXIII–XXXIV).
//
// Accessibility (Part LVII): choice groups are real radio/checkbox inputs
// inside a fieldset with a legend; text answers use real labels; notices are
// aria-live status regions.

import { useEffect, useId, useMemo, useState } from 'react';
import type { FC } from 'react';
import type { ReflectionQuestionDefinition } from '../../lib/questions/registry';
import { getQuestionsForSource } from '../../lib/questions/registry';
import type { BodySignalObservation, JournalQuestionSnapshot, JournalSource } from '../../types/journal';
import { useQuestionJournalFeed } from '../../hooks/useQuestionJournalFeed';
import { JournalSaveIndicator } from './JournalSaveIndicator';
import { QuickBodyCheck } from './QuickBodyCheck';

const FREQUENCY_OPTIONS = ['Never', 'Rarely', 'Sometimes', 'Often', 'Almost always'] as const;
const BOOLEAN_OPTIONS = ['Yes', 'No', 'Not sure'] as const;

const chipBase =
  'min-h-10 rounded-full border px-3.5 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70';

interface ReflectionPromptProps {
  question: ReflectionQuestionDefinition;
  source: JournalSource;
  /** Offer the QuickBodyCheck follow-up after a save-on-answer save (default true). */
  offerBodyCheck?: boolean;
}

export const ReflectionPrompt: FC<ReflectionPromptProps> = ({ question, source, offerBodyCheck = true }) => {
  const feed = useQuestionJournalFeed();
  const groupId = useId();
  const [frequency, setFrequency] = useState<string | null>(null);
  const [booleanValue, setBooleanValue] = useState<string | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [savedSnapshot, setSavedSnapshot] = useState<JournalQuestionSnapshot | null>(null);
  const [showBodyCheck, setShowBodyCheck] = useState(false);

  const autoSave = question.journalBehavior === 'save-on-answer';

  const commit = (answer: unknown, responseType: JournalQuestionSnapshot['responseType']) => {
    const snapshot: JournalQuestionSnapshot = {
      id: question.id,
      version: question.version,
      textSnapshot: question.prompt,
      responseType,
      answer,
    };
    if (autoSave) {
      const res = feed.recordAnswer(snapshot, source);
      if (res.status === 'saved') {
        setSavedSnapshot(snapshot);
        setShowBodyCheck(true);
      }
    } else {
      setSavedSnapshot(snapshot);
    }
  };

  const saveOffered = () => {
    if (!savedSnapshot) return;
    const res = feed.recordAnswer(savedSnapshot, source);
    if (res.status === 'saved') setShowBodyCheck(true);
  };

  const answered =
    (question.responseType === 'frequency' && frequency !== null) ||
    (question.responseType === 'boolean' && booleanValue !== null) ||
    (['chips', 'single-choice', 'multi-choice', 'body-check'].includes(question.responseType) && choice !== null) ||
    (['short-text', 'long-text'].includes(question.responseType) && text.trim().length > 0);

  const options = useMemo(() => {
    if (question.responseType === 'frequency') return FREQUENCY_OPTIONS.map((label, i) => ({ id: `freq-${i}`, label }));
    if (question.responseType === 'boolean') return BOOLEAN_OPTIONS.map((label, i) => ({ id: `bool-${i}`, label }));
    return question.options ?? [];
  }, [question]);

  const legendId = `${groupId}-legend`;
  const isChoice = ['frequency', 'boolean', 'chips', 'single-choice', 'multi-choice', 'body-check'].includes(
    question.responseType,
  );
  const isMulti = question.responseType === 'multi-choice';

  return (
    <div className="space-y-3">
      {isChoice ? (
        <fieldset aria-labelledby={legendId} className="space-y-2">
          <legend id={legendId} className="text-sm font-semibold leading-relaxed text-slate-200">
            {question.prompt}
          </legend>
          <div className={question.responseType === 'frequency' || question.responseType === 'chips' || question.responseType === 'body-check' ? 'flex flex-wrap gap-2' : 'flex flex-col gap-1.5'}>
            {options.map((option) => {
              const checked =
                question.responseType === 'frequency'
                  ? frequency === option.id
                  : question.responseType === 'boolean'
                    ? booleanValue === option.id
                    : isMulti
                      ? (choice ?? '').split(',').includes(option.id)
                      : choice === option.id;
              const pill = question.responseType === 'frequency' || question.responseType === 'boolean' || question.responseType === 'chips' || question.responseType === 'body-check';
              return (
                <label
                  key={option.id}
                  className={
                    pill
                      ? `${chipBase} cursor-pointer ${checked ? 'border-cyan-300/60 bg-cyan-300/15 text-cyan-100' : 'border-white/15 bg-white/[0.03] text-slate-300 hover:bg-white/10'}`
                      : `cursor-pointer rounded-xl border px-3 py-2 text-sm ${checked ? 'border-cyan-300/60 bg-cyan-300/15 text-cyan-100' : 'border-white/15 bg-white/[0.03] text-slate-300 hover:bg-white/10'}`
                  }
                >
                  <input
                    type={isMulti ? 'checkbox' : 'radio'}
                    name={`${groupId}-choice`}
                    value={option.id}
                    checked={checked}
                    onChange={() => {
                      if (question.responseType === 'frequency') {
                        setFrequency(option.id);
                        commit(option.label, 'frequency');
                      } else if (question.responseType === 'boolean') {
                        setBooleanValue(option.id);
                        commit(option.label, 'boolean');
                      } else if (isMulti) {
                        setChoice((prev) => {
                          const set = new Set((prev ?? '').split(',').filter(Boolean));
                          if (set.has(option.id)) set.delete(option.id);
                          else set.add(option.id);
                          return Array.from(set).join(',');
                        });
                      } else {
                        setChoice(option.id);
                        commit(option.label, question.responseType);
                      }
                    }}
                    className="sr-only"
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
          {isMulti && (
            <button
              type="button"
              disabled={!choice}
              onClick={() => commit(choice, 'multi-choice')}
              className="min-h-10 rounded-xl border border-cyan-300/40 px-4 text-xs font-bold text-cyan-100 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
            >
              Save answer
            </button>
          )}
        </fieldset>
      ) : (
        <label className="block space-y-2">
          <span className="text-sm font-semibold leading-relaxed text-slate-200">{question.prompt}</span>
          {question.responseType === 'long-text' ? (
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={3}
              maxLength={2000}
              className="w-full resize-y rounded-xl border border-white/15 bg-black/30 p-3 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
              placeholder="A line or two is plenty."
            />
          ) : (
            <input
              type="text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={300}
              className="min-h-10 w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
            />
          )}
        </label>
      )}

      {!isChoice && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!answered}
            onClick={() => (autoSave ? commit(text.trim(), question.responseType) : commit(text.trim(), question.responseType))}
            className="min-h-10 rounded-xl border border-cyan-300/40 px-4 text-xs font-bold text-cyan-100 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
          >
            {autoSave ? 'Save answer' : 'Save answer'}
          </button>
          {!autoSave && savedSnapshot && question.journalBehavior === 'offer-save' && (
            <button
              type="button"
              onClick={saveOffered}
              className="min-h-10 rounded-xl border border-white/20 px-4 text-xs font-bold text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
            >
              Save to Journal
            </button>
          )}
        </div>
      )}

      {!autoSave && savedSnapshot && question.journalBehavior === 'offer-save' && isChoice && (
        <button
          type="button"
          onClick={saveOffered}
          className="min-h-10 rounded-xl border border-white/20 px-4 text-xs font-bold text-slate-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/60"
        >
          Save to Journal
        </button>
      )}

      <JournalSaveIndicator status={feed.status} canUndo={feed.undoTarget !== null} onUndo={feed.undoLast} />

      {question.journalBehavior !== 'do-not-save' && savedSnapshot && !autoSave && question.journalBehavior === 'offer-save' && (
        <p className="text-[10px] uppercase tracking-wider text-slate-500">Optional — nothing saves unless you choose to.</p>
      )}

      {showBodyCheck && offerBodyCheck && (
        <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
          <QuickBodyCheck source={source} />
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Placement slot — renders registry questions attached to a content source at
// a given page placement (Part XXVI: questions are placed in context, not
// dumped at the bottom).
// ---------------------------------------------------------------------------

export function ReflectionQuestionSlot({
  sourceType,
  sourceId,
  placement,
  title = 'A quick reflection',
  sourceTitle,
}: {
  sourceType: ReflectionQuestionDefinition['sourceType'];
  sourceId: string;
  placement: NonNullable<ReflectionQuestionDefinition['placement']>;
  title?: string;
  /** Human-visible title of the source content (shown on journal cards). */
  sourceTitle?: string;
}) {
  const questions = useMemo(
    () => getQuestionsForSource(sourceType, sourceId).filter((q) => q.placement === placement),
    [sourceType, sourceId, placement],
  );
  const journalSource = useMemo<JournalSource>(
    () => ({
      type: sourceType === 'shared' ? 'journal' : (sourceType as JournalSource['type']),
      id: sourceId,
      ...(sourceTitle ? { titleSnapshot: sourceTitle } : {}),
    }),
    [sourceType, sourceId, sourceTitle],
  );

  // Reveal the follow-up body check only after this slot's own question has
  // been answered at least once in this visit — the body check rides along
  // inside ReflectionPrompt after its save, so nothing extra is needed here.
  const [visible, setVisible] = useState(true);
  useEffect(() => setVisible(true), [sourceType, sourceId, placement]);

  if (!visible || questions.length === 0) return null;
  return (
    <section aria-label={title} className="space-y-4 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.03] p-5">
      <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-200/70">{title}</p>
      {questions.map((question) => (
        <ReflectionPrompt key={question.id} question={question} source={journalSource} />
      ))}
      <p className="text-[10px] uppercase tracking-wider text-slate-500">
        Optional. Skippable. Saved only where you choose.
      </p>
    </section>
  );
}
