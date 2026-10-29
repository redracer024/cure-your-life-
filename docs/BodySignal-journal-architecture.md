# BodySignal Journal Architecture

Connected Exploration Part LVIII. The Journal is the single place everything a
reader answers accumulates. It is not a blank text screen that other features
happen to link to — it is the shared destination of guided questions, body
checks, freeform writing, Field Notes and AI connection snapshots.

---

## 1. Storage

One store, owner-scoped, unchanged in shape:

- Key: `somatic_journal_logs` via `src/lib/storage/journalStorage.ts`
  (`ownerListKey` → `ownerScopedStorage`, namespace `v2`).
- Owner comes from the auth session (`resolveListOwner(auth.authResolved,
  auth.authUser)`), never from a client-supplied id. Signed-in users never
  inherit legacy single-key data; legacy data migrates to the anonymous
  namespace.
- No parallel store exists. **Field Notes now write here too** (Part XXXVIII):
  `src/lib/guideMode/fieldNotesStorage.ts` delegates to
  `saveFreeformObservation` and tags the observation, so a guide note IS a
  journal observation with source metadata. The old
  `bodysignal-guide-field-notes` key is read-only (migration) and never written.
- Ailment reflection worksheets keep their own dedicated schema
  (`bodysignal-ailment-reflections`) because they are a grouped session, not a
  single observation.

## 2. Entry model

`SomaticJournalEntry` (`src/types.ts`) keeps every legacy field and adds optional
observation fields, so entries written before this model behave as legacy somatic
check-ins:

| Field | Meaning |
|---|---|
| `entryType` | `somatic-checkin` \| `freeform` \| `guided-question` \| `assessment-reflection` \| `practice-reflection` \| `symptom-observation` |
| `createdAt` / `updatedAt` | stable ISO times (cluster windows; never a display string) |
| `text` | freeform body / note belonging to the observation |
| `source` | the **door** the reader came through: `{ type, id, titleSnapshot?, sectionId?, lensId? }` |
| `questions` | `JournalQuestionSnapshot[]` — `{ id, version, textSnapshot, responseType, answer, answeredAt? }` |
| `bodySignals` | `BodySignalObservation[]` — `{ symptomId?, label, location?, intensity?, noticedAt?, source }` |
| `context` | optional `{ relationshipContext?, situation?, userTags? }` |
| `aiConnections` | `JournalConnectionSnapshot[]` — versioned AI output, never an overwrite |
| `dismissedConnections` | target ids marked "Not relevant" (feedback only) |
| `clusterId` | groups everything captured in one moment into one card |

**Invariant (Part V).** `BodySignalObservation` records *"I noticed X in my
body."* It has no field that can express causation — no `causedBy`, `because`,
`derivedFromPattern`. Pinned by `tests/connected-exploration-integrity.ts`.

## 3. Save paths

| Writer | Function | Notes |
|---|---|---|
| guided question answer | `saveQuestionObservation` | save-on-answer, one action |
| body check / chips | `upsertBodyObservation` | attaches to the current moment's observation |
| freeform entry | `saveFreeformObservation` | Journal → today |
| guide Field Note | `saveFieldNote` → `saveFreeformObservation` | tagged `guide-field-note`, source = pattern + guide + section |
| AI candidates | `attachConnectionSnapshot` | appends a versioned snapshot |
| dismiss a candidate | `dismissConnectionCandidate` | appends the target id to `dismissedConnections` |
| undo a chip | `removeBodyObservationSignal` | deletes the observation if nothing is left |
| undo a fresh save | `removeObservation` | full-entry undo |

## 4. Observation clusters (Part XXXIV)

Six quick answers in one moment must not become six journal cards.
`findRecentObservationCluster` reuses an existing `guided-question` /
`symptom-observation` entry when it:

- shares the same `source.type` **and** `source.id` (a different door is a
  different observation), and
- was created within `OBSERVATION_CLUSTER_WINDOW_MS` (15 minutes), and
- still has room for another question (`OBSERVATION_MAX_QUESTIONS` = 8).

The cluster keeps `clusterId`; answers replace an earlier answer with the same
question id rather than duplicating it. Caps: 8 questions, 12 body signals,
4000 characters of text per observation.

## 5. Field Notes (Part XXXVIII)

Audited and integrated. A Field Note stores *where the thought happened*:

```
source = { type: 'pattern', id: <patternId>, lensId: 'brutal' | 'recovery', sectionId? }
context.userTags = ['guide-field-note']
```

`listFieldNotes(owner, { patternId, guideMode })` reads them back from the shared
store (plus any legacy note from the retired key, so nothing is lost). Reading a
guide still writes nothing; only the explicit save does — and there are no
scores, streaks, or badges (Part XLII / §69).

## 6. AI connections (Parts XI–XV, XXXV–XXXVII)

- **Optional.** Saving never requires AI; an entry can live with no links at all.
- **Validated.** `validateConnectionSnapshot` discards unknown target ids,
  malformed candidates, and prohibited causal copy
  (`PROHIBITED_CONNECTION_PHRASES`) before anything can render.
- **Versioned.** Each snapshot records `schemaVersion`, `model`,
  `generatedAt`, and the resolved candidates; attaching one never edits the
  reader's own text.
- **May return nothing.** An empty candidate list is a first-class, valid
  result.
- **Correctable.** "Not relevant" records a dismissal; dismissal is feedback,
  never read as denial.
- **Live status.** There is no live provider wired yet: the router returns
  `null` in production and a deterministic DEV fixture
  (`model: "dev-fixture"`) drives tests and editorial preview. Nothing in the UI
  claims an AI produced something it did not.

## 7. Owner isolation and leak gates

- Owner isolation is expressed entirely by the storage key; entries never carry
  an owner id. `tests/journal-observation-model.ts` asserts two owners cannot
  see each other's entries.
- Draft questions never reach production: `src/lib/questions/registry.ts`
  statically holds only approved/published questions, and the draft/source
  wording lives in `content-import/reflection-questions/editorial-review-manifest.json`,
  which is content-import data the browser graph must never import.
