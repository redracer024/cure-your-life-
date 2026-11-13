// One satire acknowledgment per manuscript, shared by both presentations.
//
// The satire notice exists for first exposure: it says what the exaggerated
// handbook is before anyone reads it. The paged book and the continuous reader
// are two settings of the SAME manuscript, and the Handbook Library and the
// pattern's Satire tab are two doors to the SAME reader, so acknowledgment has
// to follow the manuscript — not the component that happened to mount, and not
// the door somebody walked through.
//
// Scope and policy (unchanged from the previous per-reader state, just shared):
//   - per manuscript id. Acknowledging one handbook never acknowledges another,
//     and a collection-wide "I accept" is deliberately not offered;
//   - for this page load only. Nothing is written to storage, so a reload or a
//     direct link asks again — the gate is about what is on screen now, not a
//     permanent permission. This is the existing persistence policy; sharing it
//     across views does not extend how long it lasts.
//
// Recovery manuscripts never consult this: they have no satire label and no
// satire gate, and the readers check the manuscript's kind before rendering it.

type Listener = () => void;

const acknowledged = new Set<string>();
const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) listener();
}

/** True when this manuscript's satire notice has been acknowledged this session. */
export function hasSatireAcknowledgement(guideId: string | null | undefined): boolean {
  return Boolean(guideId) && acknowledged.has(guideId as string);
}

/** Records the acknowledgment for one manuscript and notifies every reader. */
export function acknowledgeSatire(guideId: string | null | undefined): void {
  if (!guideId || acknowledged.has(guideId)) return;
  acknowledged.add(guideId);
  emit();
}

/**
 * Testing/editorial helper: forgets the acknowledgment for one manuscript, or
 * for all of them. The readers never call this — it exists so a spec can prove
 * both the gated and the acknowledged path in one page load.
 */
export function resetSatireAcknowledgement(guideId?: string): void {
  if (guideId) acknowledged.delete(guideId);
  else acknowledged.clear();
  emit();
}

export function subscribeSatireAcknowledgement(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
