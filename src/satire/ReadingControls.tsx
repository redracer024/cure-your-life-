// The controls every book reader keeps, and the honest states for a book that
// failed to load.
//
// Ported from the experimental worktree's satire round. The only adaptation:
// the reading-size / page-light types live here instead of importing the Atlas
// preference module — same three sizes, same three lights, same labels, so a
// control cannot quietly disappear. Values are compatible with the Atlas
// `READING_SCALE` numbers (0.94 / 1 / 1.12).

import React from 'react';
import { LAMP_LABEL, type LampLevel, type ReadingSize } from './bookPrefs';

interface ReadingControlsProps {
  /** Contender class prefix, e.g. 'sat-book'. */
  skin: string;
  size: ReadingSize;
  lamp: LampLevel;
  onSize: (size: ReadingSize) => void;
  onLamp: (lamp: LampLevel) => void;
}

const SIZE_NAME: Record<ReadingSize, string> = { 0: 'small', 1: 'standard', 2: 'large' };

export function ReadingControls({ skin, size, lamp, onSize, onLamp }: ReadingControlsProps) {
  return (
    <div className={`${skin}__controls`} role="group" aria-label="Reading preferences">
      <div className={`${skin}__seg`} role="group" aria-label="Text size">
        {([0, 1, 2] as ReadingSize[]).map((level) => (
          <button
            key={level}
            type="button"
            className={`${skin}__seg-btn`}
            aria-pressed={size === level}
            aria-label={`Text size ${SIZE_NAME[level]}`}
            onClick={() => onSize(level)}
          >
            <span aria-hidden="true" style={{ fontSize: 10 + level * 2.5 }}>
              A
            </span>
          </button>
        ))}
      </div>
      <div className={`${skin}__seg`} role="group" aria-label="Page light">
        {(['full', 'dim', 'lamp'] as LampLevel[]).map((level) => (
          <button
            key={level}
            type="button"
            className={`${skin}__seg-btn`}
            aria-pressed={lamp === level}
            onClick={() => onLamp(level)}
          >
            {LAMP_LABEL[level]}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * A book that will not load is shown as a missing book, never filled with prose
 * from somewhere else. The message comes from the loader, not from the design.
 */
export function ReaderState({
  skin,
  title,
  message,
  back,
  onBack,
  kicker,
}: {
  skin: string;
  title: string;
  message: string;
  back: string;
  onBack?: () => void;
  kicker?: string;
}) {
  return (
    <div className={`${skin}__state`} role="status">
      <p className={`${skin}__state-kicker`}>{kicker ?? 'Draft manuscript · development only'}</p>
      <h2>{title}</h2>
      <p>{message}</p>
      {onBack ? (
        <button type="button" className={`${skin}__state-back`} onClick={onBack}>
          ← Back
        </button>
      ) : (
        <a className={`${skin}__state-back`} href={back}>
          ← Back to the comparison
        </a>
      )}
    </div>
  );
}
