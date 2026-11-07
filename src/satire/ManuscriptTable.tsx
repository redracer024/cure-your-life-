// A manuscript table, printed as a table.
//
// The Martyr handbook's last appendix is a three-column comparison, and the
// columns are the argument: what you think they are thinking, what they are
// actually thinking, and what the cat is thinking. Setting those cells as prose
// would delete the joke, so the importer keeps `rows` and every reader that can
// show a table shows this one.
//
// Two rules the component keeps:
//   • the first row is the header row — it is marked up as `<th scope="col">`
//     so the columns are announced, and it is repeated when a long table is
//     continued on the next page;
//   • nothing is rewritten. Cells print exactly the strings the manuscript
//     carries, in their own order.
//
// `rows` on a piece is a *slice* of the body rows when the paginator had to
// continue the table on another page. `head` always comes from the source.

import React from 'react';

export interface ManuscriptTableProps {
  /** Skin prefix for the class names (`.sat-syn`, `.sat-book`, …). */
  skin: string;
  /** Header row, as printed by the manuscript. */
  head: readonly string[];
  /** Body rows, in manuscript order. */
  rows: readonly (readonly string[])[];
  /**
   * Rendered inside the measuring stage only: it lets the paginator measure
   * "the table with k rows" without building a second copy of the markup.
   */
  measureKey?: string;
}

export function ManuscriptTable({ skin, head, rows, measureKey }: ManuscriptTableProps) {
  return (
    <figure className={`${skin}__table`} data-ms-table={head.join(' · ')} data-measure-table={measureKey}>
      <div className={`${skin}__table-scroll`}>
        <table>
          <thead>
            <tr>
              {head.map((cell, index) => (
                <th key={index} scope="col">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} data-table-row={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** Plain-text serialization of a table, used where only text can be printed. */
export function tableText(rows: readonly (readonly string[])[]): string {
  return rows.map((row) => row.join(' · ')).join(' | ');
}
