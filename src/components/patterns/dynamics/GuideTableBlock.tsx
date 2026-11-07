// A manuscript table block, printed as a table.
//
// The importer keeps a pipe table's cells (`rows`); the first row is the
// header row and is marked up as `<th scope="col">`. Cells print exactly the
// strings the manuscript carries. Used by both handbook section readers so a
// comparison table never collapses into prose.

import React from 'react';

export function GuideTableBlock({ rows }: { rows: readonly (readonly string[])[] }) {
  if (rows.length === 0) return null;
  const [head, ...body] = rows;
  return (
    <figure className="overflow-x-auto rounded-xl border border-white/10">
      <table className="w-full border-collapse text-left text-sm leading-relaxed text-slate-300">
        <thead>
          <tr className="bg-white/[0.04]">
            {head.map((cell, index) => (
              <th key={index} scope="col" className="border-b border-white/10 px-3 py-2 text-xs font-bold uppercase tracking-wider text-white">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, rowIndex) => (
            <tr key={rowIndex} className="odd:bg-transparent even:bg-white/[0.02]">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="border-b border-white/[0.06] px-3 py-2 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
