// Identity for one journal prompt — the text, and nothing else.
//
// A prompt is saved as a question snapshot and its draft is mirrored to
// localStorage, so both need an id that survives a reload, a re-render, and any
// change to the order the prompts happen to be listed in. Deriving that id from
// the prompt's own text gives exactly that: the same sentence keeps its id if it
// moves from position 3 to position 9, and two different prompts in one pattern
// never share a draft or overwrite each other's answer.
//
// Deliberately not `crypto.randomUUID` (not available in every runtime and not
// reproducible) and not an array index (which is exactly what breaks on reorder).
// djb2 is enough here: the id is a local storage key and a question id, not a
// security boundary, and a collision would have to occur inside one pattern's
// own prompt list.

/** Stable short id for one prompt string (no crypto dependency). */
export function promptKey(text: string): string {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  return Math.abs(hash).toString(36);
}

/** The question id a saved pattern-prompt answer carries. */
export function patternPromptId(text: string): string {
  return `pattern-prompt-${promptKey(text)}`;
}
