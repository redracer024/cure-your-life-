/**
 * Display-only text helpers for pattern prose.
 *
 * Some authored copy stores its own wrapping quotation marks (for example a
 * journal prompt written as `"What am I currently giving?"`). When a renderer
 * also supplies a visual quote treatment, the reader sees two quote layers.
 * `stripOuterDisplayQuotes` removes exactly one matching outer pair for
 * display, leaving the stored string untouched. It never removes an unmatched
 * quote, and it never touches internal quotation marks or apostrophes.
 */

const OUTER_QUOTE_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['"', '"'],
  ["'", "'"],
  ['\u201c', '\u201d'],
  ['\u2018', '\u2019'],
];

export const stripOuterDisplayQuotes = (text: string): string => {
  const trimmed = text.trim();
  if (trimmed.length <= 2) return trimmed;
  for (const [open, close] of OUTER_QUOTE_PAIRS) {
    if (trimmed.startsWith(open) && trimmed.endsWith(close)) {
      return trimmed.slice(open.length, trimmed.length - close.length);
    }
  }
  return trimmed;
};
