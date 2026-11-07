// The manuscript's blocks, rendered once, in order.
//
// Both editions of the synthesis (the scrolling page and the facing-page book)
// print the chapter through this file, so a block cannot be set one way in one
// reader and another way in the other, and neither can quietly drop one. The
// skin prefix is the only thing the caller supplies; every class name is
// derived from it, so the two readers share markup and differ only in CSS.
//
// Nothing here invents text. A balloon contains the manuscript's own quoted
// line, character for character; the shape is the edition's.

import React from 'react';
import { isCue, isSpoken, type ChapterUnit } from './satireReader';
import { normalizeQuotes, type ChapterEdition } from './synthesisEdition';
import { ManuscriptTable } from './ManuscriptTable';

export interface NoteEntry {
  body: string;
  kind: string;
}

/**
 * The marginal note attached to a unit, by matched manuscript line.
 * First match wins and a unit takes at most one note, so two notes can never
 * stack on one passage and hide the prose.
 */
export function noteMap(units: readonly ChapterUnit[], edition: ChapterEdition | null): Map<number, NoteEntry> {
  const map = new Map<number, NoteEntry>();
  if (!edition) return map;
  for (const note of edition.notes) {
    const index = units.findIndex((unit, position) => !map.has(position) && note.after.test(unit.text));
    if (index >= 0) map.set(index, { body: note.body, kind: note.kind ?? 'Marginal note' });
  }
  return map;
}

/** Inserted artifacts, printed after the unit they answer. */
export function insertMap(
  units: readonly ChapterUnit[],
  edition: ChapterEdition | null,
): Map<number, React.ReactNode[]> {
  const map = new Map<number, React.ReactNode[]>();
  if (!edition) return map;
  for (const insert of edition.inserts) {
    const index = units.findIndex((unit) => insert.after.test(unit.text));
    if (index >= 0) {
      const existing = map.get(index) ?? [];
      map.set(index, [...existing, insert.node]);
    }
  }
  return map;
}

export function BalloonLine({
  skin,
  unit,
  side,
  terse,
}: {
  skin: string;
  unit: ChapterUnit;
  side: 'left' | 'right';
  terse: boolean;
}) {
  return (
    <div className={`${skin}__balloon-row`} data-side={side} data-terse={terse ? 'true' : undefined}>
      <p className={`${skin}__balloon`} data-ms-text={unit.text} data-section={unit.sectionId}>
        {unit.text}
      </p>
    </div>
  );
}

export function BodyUnit({
  skin,
  unit,
  balloon,
  side,
  terse,
  subheadLevel = 3,
}: {
  skin: string;
  unit: ChapterUnit;
  balloon: boolean;
  side: 'left' | 'right';
  terse: boolean;
  /**
   * The heading level a section head takes. A reader that prints the chapter
   * title as an h1 has no level between it and the sections, so it asks for 2;
   * the scrolling edition keeps 3. Skipping a level breaks the outline a screen
   * reader navigates by, so the level belongs to the reader, not the block.
   */
  subheadLevel?: 2 | 3;
}) {
  if (unit.kind === 'subhead') {
    return React.createElement(
      subheadLevel === 2 ? 'h2' : 'h3',
      { className: `${skin}__subhead`, 'data-ms-heading': unit.text },
      <React.Fragment>
        <span aria-hidden="true">§</span> {unit.text}
      </React.Fragment>,
    );
  }
  if (unit.kind === 'table') {
    const rows = unit.rows ?? [];
    return (
      <div className={`${skin}__table-block`} data-section={unit.sectionId}>
        <ManuscriptTable skin={skin} head={rows[0] ?? []} rows={rows.slice(1)} />
      </div>
    );
  }
  // A balloon may carry a quoted list item: the manuscript's own line is the
  // spoken line whether it was set as a paragraph or as a bullet, and the
  // edition decides the shape.
  if (balloon) {
    return <BalloonLine skin={skin} unit={unit} side={side} terse={terse} />;
  }
  if (unit.kind === 'bullet') {
    return (
      <p className={`${skin}__bullet`} data-ms-text={unit.text} data-section={unit.sectionId}>
        {unit.text}
      </p>
    );
  }
  if (isCue(unit.text)) {
    return (
      <p className={`${skin}__cue`} data-ms-text={unit.text} data-section={unit.sectionId}>
        {unit.text}
      </p>
    );
  }
  if (isSpoken(unit.text)) {
    return (
      <p className={`${skin}__spoken`} data-ms-text={unit.text} data-section={unit.sectionId}>
        {unit.text}
      </p>
    );
  }
  return (
    <p className={`${skin}__para`} data-ms-text={unit.text} data-section={unit.sectionId}>
      {unit.text}
    </p>
  );
}

/** The set of quoted lines the edition prints as balloons, normalised once. */
export function balloonSet(edition: ChapterEdition | null): Set<string> {
  return new Set((edition?.balloons ?? []).map((line) => normalizeQuotes(line)));
}
