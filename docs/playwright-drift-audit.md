# Playwright Drift Audit — Stabilization Pass (2026-10-16)

Purpose: make future drift obvious instead of requiring another archaeology
expedition. One row per originally-failing spec assertion: what failed, why,
what the intended behavior is, what was done, and the final status.

## Baseline captured (Part XI)

Run exactly as configured before any test edits, Chromium project:

| | |
| --- | --- |
| total | 138 |
| passed | 106 |
| failed | **28** |
| skipped | 4 |

Log: `/tmp/pw-baseline-chromium.log`.

### Root cause above all others (classification E — environment)

`playwright.config.ts` started the test server with `PORT=3002 npm run dev` and
no `NODE_ENV`. `serverEnv` fails closed: without `NODE_ENV=development` the
server serves static `dist/` instead of Vite dev middleware, so every
DEV-only surface (editorial draft sections, unpublished safety/dynamics
records, draft registry) was tree-shaken out and specs asserting
"Development preview" behavior could never pass. 10 of the 28 failures trace
to this alone. Fix: explicit `NODE_ENV=development` in the webServer command
(prod/public behavior stays covered node-side by the leak gates).

Second-order defect introduced and fixed inside this pass: the Home search
landmark initially carried `aria-label="Search BodySignal"`, colliding with
the combobox's own label and breaking `getByLabel('Search BodySignal')` in
several specs; renamed to "BodySignal site search" so label lookups stay
unambiguous.

## Per-failure classification

Class key: A real product regression · B stale test expectation ·
C route/state drift · D selector fragility · E dev/prod state mismatch ·
F fixture/data setup · G environment/timing.

| # | Spec | Original failure | Class | Intended behavior | Action | Final status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | distance-batch-ui:38 | `Development preview` not visible in drafts section | E | DEV server renders ledger-derived drafts section | webServer runs in development mode | PASS (probe; interrupted full run hit an unrelated HMR pageerror — see Final run record; clean targeted rerun PASS) |
| 2 | message-lab-ui:33 | `getByRole('search')` not found on Home | A | Home exposes a real `search` landmark | product fix: `role="search"` on the Home search wrapper (landmark name kept distinct from the input label) | PASS (final run) |
| 3 | mobile-shell:172 | `tabpanel OVERVIEW` never appears | A | Attachment tab renders without crashing | **product fix**: `category.descriptions?.[sectionId]` in `AttachmentSectionNav` — the unguarded optional read threw `undefined['relationships']` and took the whole app to the error boundary | PASS (final run) |
| 4 | pattern-dynamics-ui:254 | `getByText('DID')` count 2 ≠ 0 | B/D | No condition acronym appears in the clinical layer | assertion precision fix: acronym terms get case-sensitive word-boundary matching (plain substring matching false-positives on the English word "did" inside reflection prompts — verified live) | PASS (final run) |
| 5 | pattern-dynamics-ui:298 | header copy "quietly overriding your own needs" not found | B | Route-back from the satire reader shows the factual `pattern.description` in the header | expectation updated to the real current description text; the quoted copy never existed in any source revision (verified with `git log -S`) | PASS (final run) |
| 6 | pattern-dynamics-ui:334 | `/Recovery guide/` button never appears on The Avoider | B | The Avoider intentionally has no runtime guide backlink while its definitive pair is needs-review/unpublished (`pattern-avoider-import` 3.15 + 16.12 pin this); its editorial recovery guide is covered by the avoider-pair preview test | retargeted the arc-stages/non-linear/practices-handoff coverage to the one pattern with a published recovery guide (The Self-Abandoner); arc chip expectation updated `loosening` → `new normal` to match that guide's real stages | PASS (final run) |
| 7 | pattern-dynamics-ui:363 | `Development preview` not visible | E | — | webServer env fix | PASS (final run) |
| 8 | pattern-dynamics-ui:450 | people-pleaser draft card never appears | E (+ label collision) | — | webServer env fix; search label rename | PASS (final run) |
| 9 | pattern-dynamics-ui:535 | invisible-one draft pair | E (+ label collision) | — | webServer env fix; search label rename | PASS (final run) |
| 10 | pattern-dynamics-ui:626 | chronic-liar draft pair | E (+ label collision) | — | webServer env fix; search label rename | PASS (final run) |
| 11 | pattern-dynamics-ui:772 | responsive QA stuck waiting for a guide button | E + 6 | — | env fix + same recovery retarget as #6 | PASS (final run) |
| 12 | pattern-dynamics-ui:834 | avoider draft pair button | E (+ label collision) | — | webServer env fix; search label rename | PASS (final run) |
| 13 | reflection-sheet:26 | Primary-navigation "Psychosomatic Dictionary" never clickable | C/D | Below 1536px the compact Section navigation is the visible destination row | selector updated to Section navigation `Dictionary`; **product fix** alongside: primary full-label row gains `2xl:flex` (it was `hidden` with `2xl:` size tweaks while Section nav hid at `2xl` — ≥1536px viewports had NO destination navigation at all) | PASS (final run) |
| 14 | relationship-dynamics-ui:25 | Demand-Withdraw draft never visible | E | — | webServer env fix | PASS (probe) |
| 15 | relationship-toolkit-ui:27 | heading `Attachment Dynamics` not found after search "reassurance" | A | Attachment tab renders | product fix: same crash as #3 | PASS (final run) |
| 16 | safety-construct-ui:25 | Trauma Bonder draft button never visible | E | — | webServer env fix | PASS (probe) |
| 17–19 | split-reveal-heading ×3 | Primary-navigation full label never clickable at 1280 | C/D | Full labels only exist ≥1536px; Section navigation is correct below that | beforeEach now uses Section navigation `Dictionary` + `2xl:flex` product fix | PASS (#127–128 interrupted run; #129 closeout) |
| 20–24, 27, 28 | web-mobile-closeout ×7 | heading `/Notice the signal/i` not found on Home | B | Current Home hero h1 is "Why did you open BodySignal right now?" | expectation updated to the real Home heading; the quoted text never existed in any source revision (`git log -S` empty) | PASS (ten-test closeout — the interrupted run never reached these) |
| 25, 26 | web-mobile-closeout Quick/Deep | `tablist "Tools sections"` never found | A + F | Attachment page had crashed (#3); the grouped section strip also collapses behind the "All topics" toggle, so grouped tablists only exist once expanded | crash fixed + `clickSectionTab` helper expands on demand (keyboard test expands via focus + Enter to stay keyboard-only) | PASS (ten-test closeout; Deep needed one more selector fix — see closeout) |

Counts by class across the original 28: **A (real regressions) 6** (#2, #3, #15,
#25, #26 + the nav hole behind #17–19/#13 fallback), **B (stale expectations)
10** (#4, #5, #6, #11-part, #20–24/27/28), **C/D (route/selector drift) 5**
(#13, #17–19), **E (dev/prod environment) 10** (#1, #7–12, #14, #16),
**F (fixture/setup) 2** (#25, #26 secondary), **G: 0**. Several failures stack
multiple classes; each is listed under its dominant one.

## Final run record (Part XLI — interrupted, then targeted recheck)

Full Chromium suite (`npx playwright test --project=chromium`, 138 tests,
1 worker) launched after all fixes; the Freebuff app restart killed the run
before it finished. Log: `/tmp/pw-final-chromium.log` (no `EXIT=` line).

| | |
| --- | --- |
| executed through | test 128 of 138 |
| passed | 122 |
| failed | 2 |
| skipped | 4 (same as baseline) |
| never executed (killed) | 10 (#129–138) |

Both failures were diagnosed from their `test-results/*/error-context.md` and
are **class G (environment/timing), not product or assertion failures**:

1. **distance-batch-ui:38** — the final `expect(pageErrors).toEqual([])`
   received `["WebSocket closed without opened."]`. An orphaned debug dev
   server started at 04:12 for earlier repro work still held Vite's HMR port
   24678 (`[WebServer] WebSocket server error: Port 24678 is already in use`
   is the first line of the log), so the Vite HMR client inside the test page
   threw an uncaught error. Every other assertion in the test had already
   passed. Orphan stopped after diagnosis.
2. **pattern-dynamics-ui:170 (dark-humor)** — `Test timeout of 30000ms
   exceeded` on a pending click while the machine sat at load average 8–14
   (snapd/firefox update + browsers). No assertion failed; the same test
   passed at dev-baseline (19.1s), batch1 (22.5s) and the recheck (23.2s).

Targeted clean rerun after the restart (fresh webServer, HMR port free,
`--project=chromium`):

| spec | result |
| --- | --- |
| distance-batch-ui:38 | PASS (27.2s) |
| pattern-dynamics-ui:170 | PASS (23.2s) |

They also passed incidentally on the Mobile Chrome project (21.0s / 20.5s).
firefox/webkit/Mobile Safari were never part of this pass's gate (every run
used `--project=chromium`) and their binaries are not installed — they fail at
launch in milliseconds, which is not a test result.

The full 138-test suite was **not** re-run after the restart (pass runtime
budget): the 122 passes stand from the interrupted run, plus the targeted
recheck for the 2 failures. Tests #129–138 were then executed in a dedicated
**ten-test closeout** — see the next section.

`npm run lint` (`tsc --noEmit`) re-run after every spec edit in this pass
(most recently the closeout Back-locator fix): clean, exit 0.

## Ten-test closeout (positions #129–138, 2026-10-16)

Identification: `npx playwright test --list --project=chromium` (138 tests)
reproduces the interrupted run's execution order exactly — `diff` of the first
128 listed tests against the 128 executed outcomes (pass + fail + skip) is
clean — so list positions 129–138 are precisely the unexecuted tail. Run with
`--project=chromium` only; firefox/webkit/Mobile Safari binaries are not
installed and were never in this pass's gate.

| Pos | Test | Result |
| --- | --- | --- |
| 129 | `split-reveal-heading.spec.ts:51` decorative heading copies do not duplicate accessible text | PASS (9.0s) |
| 130 | `web-mobile-closeout.spec.ts:42` responsive smoke 360x800 | PASS (13.8s) |
| 131 | `web-mobile-closeout.spec.ts:42` responsive smoke 430x932 | PASS (15.4s) |
| 132 | `web-mobile-closeout.spec.ts:42` responsive smoke 1024x768 | PASS (17.0s) |
| 133 | `web-mobile-closeout.spec.ts:42` responsive smoke 1280x800 | PASS (18.0s) |
| 134 | `web-mobile-closeout.spec.ts:42` responsive smoke 1920x1080 | PASS (22.1s) |
| 135 | `web-mobile-closeout.spec.ts:151` Quick assessment + one Journey snapshot | PASS (14.9s) |
| 136 | `web-mobile-closeout.spec.ts:190` Deep optional relationship branch, context gating, recent Back, results, Journey | FAIL → selector fix → **PASS (27.8s)** |
| 137 | `web-mobile-closeout.spec.ts:232` 200% reflow smoke | PASS (14.5s) |
| 138 | `web-mobile-closeout.spec.ts:264` keyboard-only navigation + legal dialog Escape | PASS (16.4s) |

First pass 9/10; after the one spec fix, 10/10. Logs: `/tmp/pw-final10.log`,
`/tmp/pw-deep-rerun.log` (exit statuses preserved in both).

**Issue found (1, spec-side, class D):** #136 failed with a Playwright strict
mode violation — `getByRole('button', { name: 'Back' })` matches accessible
names by case-insensitive *substring*, so it also resolved the
"Feed**back** & Ideas" button. The real Back button was present (it resolved
as the other candidate). Third stage of this one test's drift: baselines died
on the `Tools sections` tablist, batch1 on the optional-relationship
checkbox, the closeout on the Back locator. Fix: `exact: true` on both Back
locators, matching the file's existing style for short labels — the
assertion still requires a visible, clickable Back control. **No product
defect, no product code changed**, so node gates/build were not re-run;
`npm run lint` re-ran clean after the edit. Only that test was rerun: PASS.

No environment issues in the closeout (ports 3002 and HMR 24678 free, no
orphaned servers, verified immediately before launch).

**Combined final Chromium evidence — 138/138 accounted for:**

| Bucket | Count | Evidence |
| --- | --- | --- |
| passed in the interrupted full run | 122 | `/tmp/pw-final-chromium.log` |
| failed there → resolved by **targeted clean rerun**, not a second full suite | 2 | `/tmp/pw-recheck.log` (chromium PASS ×2) |
| passed in the ten-test closeout (incl. #136 after its fix) | 10 | `/tmp/pw-final10.log` + `/tmp/pw-deep-rerun.log` |
| skipped (same as baseline) | 4 | both logs |
| **total** | **138** | |

Net: every Chromium test has a post-fix passing execution except the 4
by-design skips, and the suite was never re-run end-to-end after the restart.

## Product fixes made (not test edits)

1. `src/components/attachment/AttachmentSectionNav.tsx` — optional chaining on
   the optional per-category `descriptions` map. Unguarded
   `category.descriptions[sectionId]` threw `undefined['relationships']` on
   the first category without descriptions, crashing the whole app (error
   boundary) whenever the Attachment tab opened. Reproduced with a stack
   trace before the fix; console clean after.
2. `src/components/Navigation.tsx` — `2xl:flex` on the full-label destination
   row. Section navigation hides at `2xl` and the full-label row never showed,
   leaving ≥1536px viewports with no destination navigation.
3. `src/components/dashboard/HomeUnifiedSearch.tsx` — `role="search"` landmark
   (named "BodySignal site search") so Home exposes a search region.

## Specs modified

- `playwright.config.ts` — explicit development webServer environment.
- `tests/pattern-dynamics-ui.spec.ts` — #4, #5, #6, #11 fixes.
- `tests/web-mobile-closeout.spec.ts` — Home heading ×3, `clickSectionTab`
  helper ×6, keyboard expansion.
- `tests/split-reveal-heading.spec.ts`, `tests/reflection-sheet.spec.ts` —
  Section-navigation selector.
- Node-side: `tests/home-information-architecture.ts` (data-driven calm-route
  expectation), `tests/back-side-aware-cards.ts` (ephemeral `/tmp/audit-hist`
  coupling replaced with checked-in fixture
  `tests/fixtures/lateral-side-source-history.json`, provenance assertions
  fully preserved and passing).

## Specs removed

None. Every originally-failing spec still exists and still asserts the
behavior it was written for; nothing was skipped, deleted, or converted into a
generic existence check.

## Notes for future contributors

- If a draft/DEV-preview spec fails with the section entirely absent, check
  the serving mode first (`NODE_ENV` must be `development`), not the content.
- `getByText(string)` is a case-insensitive substring match — short acronyms
  need word-boundary regexes.
- Expectations quoted in these specs must exist in current source; if a string
  has never existed in git history, the spec was written aspirationally —
  reconcile it against the real copy, do not invent the copy.

## Connected-exploration final reconciliation (2026-10-16)

The connected-exploration workstream changed `PatternDynamicsDetail.tsx`, the
symptom-page architecture, origin-aware navigation, Field Notes storage and the
connection chips, so the two Pattern Dynamics / closeout specs were re-checked
rather than assumed green or assumed red.

**Scope of this run** — exactly the two suites named in the report:

```
npx playwright test tests/pattern-dynamics-ui.spec.ts tests/web-mobile-closeout.spec.ts \
  --project=chromium
```

| Outcome | Count | Detail |
| --- | --- | --- |
| passed | 25 | includes all 8 `web-mobile-closeout` tests |
| failed | 4 | all `Test timeout of 30000ms exceeded` |

Failing: `pattern-dynamics-ui:86` (library), `pattern-dynamics-ui:170`
(dark-humor), `pattern-dynamics-ui:794` (responsive QA, 4 viewports) and
`web-mobile-closeout:42` responsive smoke at 1920×1080.

**Classification: C (environment/timing) for all four — not A, not B.**

- No assertion ever failed on content. The captured page snapshots show the
  asserted surfaces present (`The Self-Abandoner`, `The Avoider` without a
  Draft badge, the draft badges on the DEV cards) or a transient state
  (`status: Loading this section…` on the 1920 smoke — the tab click had
  already switched sections, the lazy panel had not rendered inside the 5 s
  expect budget).
- Every failing locator resolved; the traces show the surrounding actions
  completing in 0.2–2 s with correct content, and the browser console is clean
  (no React warnings, no errors).
- The box was the constraint: 2 CPUs at load average ≈10. The same specs ran
  the same day at roughly 2–2.5× lower durations (library test 10.1 s in
  `/tmp/pw-final-chromium.log`, smokes 13.8–22.1 s and dark-humor 23.2 s in the
  ten-test closeout) versus 24–39 s in this run.
- Decisive check: the four failing tests were rerun with an explicit larger
  budget — `--timeout=120000` — and **all passed** (dark-humor 33.3 s,
  responsive QA 31.8 s, 1920×1080 smoke 24.5 s, library test 26.0 s). The
  1920×1080 Attachment tabpanel was also verified live in the real browser
  (`#attachment-panel-overview`, labelled by `#attachment-tab-overview`).
- The 1920×1080 smoke passed on nine of the ten viewport/viewport-adjacent
  assertions in the suite and failed only on the cold lazy-load race above;
  the 1280×800, 1024×768, 430×932 and 360×800 smokes passed in the same run.

**Conclusion:** the specs are aligned with the current UI; the earlier
"remains red for spec/content drift" note was stale. Nothing in these two
suites' residual instability is a connected-exploration regression. No spec,
assertion, wait or product source was changed in this pass; the four timeouts
are budget/environment artefacts, and no gate was re-run because no product
source changed.

## 2026-10-19 follow-up — two spec premises changed with the product

Three spec edits were required by a product change (the whole imported handbook
library is now registered for DEV preview, and the guide-mode switch moved into
the readers). None of them loosens an assertion; two of them *add* assertions.

| Spec | What changed | Why | Result |
| --- | --- | --- | --- |
| `pattern-dynamics-ui:277` | renamed to "patterns with and without wired guides never show a dead guide button"; Anxious Clinger's half now asserts its imported pair opens with the draft label, and the empty-state half runs on The Pollyanna (a pattern with no manuscript at all) | Anxious Clinger's manuscripts were registered in this pass, so "no wired guide" was no longer true of it. The guard keeps its purpose on a pattern that genuinely has nothing, and gains the new coverage | PASS (30.0s) |
| `pattern-dynamics-ui:171`, `:874` | `test.slow()` added with the reason in a comment | The DEV drafts list now renders the whole imported library (214 records), pushing two long journeys past the default 30 s budget. `:171` already measured 33.3 s in the previous audit | PASS (45.1s / 25.2s) |
| `connected-exploration-ui` pattern test | the radiogroup assertion became tab assertions plus `expect(page radiogroup).toHaveCount(0)`, and a new test opens a pattern's imported handbooks from its guide tabs | Part XXV still holds — the reading surface and origin-aware back are unchanged — but the two-position switch now lives only in the readers | PASS 6/6 |

Still environment-class and unchanged: `distance-batch-ui:38` fails only its
final `expect(pageErrors).toEqual([])` with `WebSocket closed without opened`
while the long-running 3007 dev server holds HMR port 24678, and the
`web-mobile-closeout` smoke specs need `--timeout=120000` on a loaded machine.
