# Importing assignments from Linux Video Studio

The studio owns editorial selection. The website owns delivery. This document is
the website's side of that hand-off, and it is deliberately explicit about what
is finished and what is blocked.

## Status

| Piece | State |
| --- | --- |
| Validation + merge engine (`src/lib/media/videoManifestImport.ts`) | **Done**, tested against the real handbook registry |
| Local CLI (`scripts/video-manifest-import.ts`) | **Done**, dry run by default |
| Import history ledger (`content-import/media/video-manifest-history.json`) | **Done**, written on apply |
| All-or-nothing apply (`src/lib/media/safeFileWrite.ts`) | **Done**, staged writes with rollback |
| Before/after assignment counts in the plan and the dry run | **Done** |
| Superseded-edition detection (`superseded-edition`) | **Done** |
| Adapter for the studio's own JSON (`bodysignal.video-manifest` v1) | **Blocked** — `docs/manifest.md` and `docs/samples/manifest-example.json` are not in this checkout |

`bodysignal.video-manifest` v1 is documented in the Linux project. That file is
not here, so the studio's field names, its checksum canonicalization, and its
chapter-id encoding are all unknown to this repository. Nothing below guesses
them: a raw studio export is refused with `contract-not-present`, and the
engine works on a website-side normalized shape that the adapter will produce.

Check the dependency at any time:

```bash
npx tsx scripts/video-manifest-import.ts --check-contract
```

It reports which of the two documents is present and prints the remaining work
in order. File presence alone never enables an import: a document on disk is not
an adapter compiled against it, so the refusal stands until the field mapping and
the exporter's canonicalization are implemented and tested against a real export.

**No claim is made that the two projects are synchronized.** No studio manifest
has been imported, because none can be read here yet.

## Two stages

**Stage A (done).** The importer owns everything after parsing: resolving a
record to a handbook and chapter, validating the object key, verifying the
checksum, planning new / updated / unchanged / conflict / removal, and writing
the curated overrides file plus history.

**Stage B (blocked at the contract, not at the engine).** One function —
`parseStudioManifest` — turns the studio's document into `NormalizedManifest`. It
also supplies the exact string the studio hashed, because the canonicalization is
the studio's rule, not ours. Everything Stage B needs on this side now exists:

* envelope validation (schema id, schema version, export mode) that blocks every
  record when the envelope is not understood;
* identity resolution through the authoritative handbook registry, including
declared primary editions and withheld earlier editions;
* object-key validation, duplicate detection, removal handling, manual-pin
  protection, scope restriction, idempotency and history;
* a transactional apply, and a report with before/after assignment counts.

What is missing is the studio's own document: the field names and the exact
payload its checksum is computed over. When `docs/manifest.md` lands, Stage B is
a translation layer plus a fixture captured from a real export; the engine does
not change.

## What the engine guarantees

* **Dry run first.** `planVideoManifestImport` computes a change set and writes
  nothing. `--apply` is a separate, explicit step.
* **Unknown references are refused, not guessed.** Unknown pattern, unknown
  handbook, a chapter the manuscript does not have, an object key that is not
  `video/handbooks/<folder>/<file>.mp4` — each is reported with its code, and
  the import does not apply while a blocking issue stands.
* **An unknown schema version blocks everything.** A v2 export is never read
  with v1 field assumptions; no records are evaluated at all.
* **The checksum is verified or the import fails.** Missing, mismatched, or an
  algorithm this importer does not implement (only `sha256`/`sha512`) all block.
  Verification hashes the payload the adapter supplies — this module never
  re-serializes the studio's data to check its own guess.
* **Duplicate assignments are contradictions.** Two records for one chapter are
  reported and *neither* is applied; picking the newer one here would silently
  overrule an editorial decision.
* **A delta's absence is not a deletion.** Omission never removes an assignment,
  in either mode. Only an explicit removal record removes one.
* **A human pin outranks an import.** `handbook-video-curate --pin` writes a
  plain entry; an import that would replace it becomes a reported conflict until
  the caller names that chapter in `--overwrite-manual`.
  Entries written *by* an import carry `source: "manifest"` and may be revised by
  a later manifest — that is why repeated imports stay idempotent.
* **Unrelated handbooks and chapters are untouched**, byte for byte.
* **History is append-only.** Every apply records schema, version, export id,
  checksum, verified flag, and the exact `from → to` per chapter. A repeat import
  is recorded as a repeat (`new: 0`, `unchanged: n`), not hidden.
* **A superseded edition is named, never re-mapped.** A record whose handbook id is
  a withheld earlier edition — or whose chapter exists only in one — is reported as
  `superseded-edition` and blocked. Falling back to `(pattern, type)` would attach
  a clip to prose this site does not serve.
* **The two artifacts are written together or not at all.** Overrides and history
  are staged as temporary siblings and renamed into place; a failure restores both
  to their previous bytes, so there is no state where one changed without the other.
* **Before/after counts are part of the plan.** `totals.assignedBefore` and
  `totals.assignedAfter` are computed from the overrides document, so a dry run
  states what the apply would do to the number of assigned chapters.

## The normalized shape (website-side)

This is the input to the engine. It is **not** the studio's schema.

```jsonc
{
  "schema": "bodysignal.video-manifest",
  "version": 1,
  "mode": "full",              // or "delta"
  "exportId": "export-2026-12-05",
  "checksum": {
    "algorithm": "sha256",
    "value": "…64 hex…",
    "payload": "…the exact string the studio hashed…"
  },
  "assignments": [
    {
      "patternId": "stonewaller",
      "handbookType": "brutal-guide",
      "handbookId": "brutal-stonewaller-house-with-no-door",
      "chapter": 1,
      "key": "video/handbooks/stonewaller/stonewaller-b01-v02.mp4",
      "version": 2,
      "approved": true
    }
  ],
  "removals": [
    { "patternId": "stonewaller", "handbookType": "brutal-guide",
      "handbookId": "brutal-stonewaller-house-with-no-door",
      "chapter": 2, "reason": "studio rejected the cut" }
  ],
  "skipped": [ { "handbookId": "brutal-martyr-ledger", "chapter": 3, "reason": "no approved cut" } ]
}
```

Resolution rules, so a shared naming convention is never assumed:

1. `handbookId` is matched against the guide id **and** the manuscript slug;
2. otherwise `(patternId, handbookType)` must identify exactly one handbook;
3. then the chapter must exist as `## Chapter N` in that manuscript;
4. `patternId` is compared case-insensitively with `-`/space equivalence and a
   leading `the-` ignored — the same rule the R2 folder matcher already uses.

## Using it

```bash
npx tsx scripts/video-manifest-import.ts --manifest /path/to/normalized.json          # dry run
npx tsx scripts/video-manifest-import.ts --manifest … --json                          # plan as JSON
npx tsx scripts/video-manifest-import.ts --manifest … --apply                         # write
npx tsx scripts/video-manifest-import.ts --manifest … --apply \
  --overwrite-manual brutal-stonewaller-house-with-no-door#4                          # replace a pin
npx tsx scripts/video-manifest-import.ts --check-contract                            # studio-side status
```

`--apply` writes only:

* `content-import/media/handbook-video-overrides.json` — the same curated
  decisions file `handbook-video-curate` writes, so there is no second source of
  truth and `--list` shows imported choices too;
* `content-import/media/video-manifest-history.json` — the append-only ledger.

Then, as always: `npx tsx scripts/sync-handbook-videos.ts --dry-run`, the sync,
and `npm run verify:handbook-videos`. The reader changes only when the map is
regenerated — the importer never edits the map directly.

## Safety boundaries

* No HTTP endpoint, no route, no server action: this is a local command.
* No credentials, no bucket access, no upload, no rename, no delete in R2.
* No public/unauthenticated path to any of it; nothing is exposed to visitors.
* Until Stage B lands there is no desktop-to-website synchronization, and none is
  claimed.

## Tests

`npm run verify:video-manifest` (`tests/video-manifest-import.ts`) proves, against
the 133 real handbooks in `content-import/pattern-handbooks`:

unknown pattern · unknown handbook · foreign id resolved by pattern+type ·
unknown chapter · invalid media keys (prefix, traversal, query, fragment, empty
segment, wrong extension, whitespace, backslash) · duplicate assignment ·
unsupported schema version · unsupported schema id · bad checksum · missing
checksum · unimplemented algorithm · no hasher available · clean apply ·
repeated import idempotency · history · manual-pin conflict and authorised
replacement · explicit removal · delta absence · repeated delta · removal of an
already-empty chapter · scope restriction · skipped records · superseded edition
by handbook id and by chapter · before/after counts · all-or-nothing writes
(success, failed second rename, file that did not exist before) · contract status
(missing document, partially present, present-but-no-adapter).

The studio's own file is **not** tested, because it cannot be known here. That is
the one remaining dependency between the two applications.
