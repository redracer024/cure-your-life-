# Release Hardening Checklist — 2026-10-02

> **Product:** BodySignal
> **Branch:** `feature/ux-overhaul-v3`
> **Scope:** Trust, privacy, safety-language, and release-hardening pass
> (Attachment Dynamics product work intentionally out of scope).
>
> **Label scheme** — every item carries exactly one:
> - `VERIFIED IN CODE` — enforced by source structure or an automated test.
> - `TESTED LOCALLY` — the command below was run green in this checkout.
> - `REQUIRES DEPLOYED VERIFICATION` — cannot be completed without the
>   production environment (or a real browser against it).
>
> This checklist supersedes the status labels in
> `docs/release-readiness-2026-08.md`. External deployment prerequisites
> (Supabase key rotation, APP_URL, Stripe webhook, SMTP, domain redirects)
> remain as recorded there and are unchanged.

---

## 1. Honesty of language (observation vs interpretation)

- [x] `VERIFIED IN CODE` Journal insights separate what was **recorded** from
  **one possible interpretation** (`src/lib/analysis/journalInsights.ts`,
  `src/components/ui/ObservedInterpreted.tsx`).
- [x] `VERIFIED IN CODE` No diagnostic labels, causal physiology claims
  (cortisol, norepinephrine, mast cell, vagus nerve), "hidden emotional
  causes", "stored trauma", or certainty language in user-facing copy
  (breathing regulator, journal panel, Attachment panels).
- [x] `VERIFIED IN CODE` Joke/entertainment copy no longer issues verdicts
  ("Doctor Sarcasticus Verdict" → "A Dry Aside · not medical advice").
- [x] `TESTED LOCALLY` `npx tsx tests/tone-resolution.ts` and copy-integrity
  suites pass (`npm run verify:attachment-copy`).

## 2. Privacy & local data

- [x] `VERIFIED IN CODE` No demo/seed journal content is ever created: an
  anonymous owner starts with an empty journal and nothing is persisted for it
  (`src/components/SomaticJournalPanel.tsx`).
- [x] `TESTED LOCALLY` Account deletion clears **all** owner-scoped stores —
  journal, reflections, ailment reflections + drafts, attachment events,
  snapshots, assessment result, and the current signal — and leaves other
  accounts untouched (`npx tsx tests/account-deletion.ts`, 32/32;
  `npx tsx tests/attachment-journey.ts`).
- [x] `VERIFIED IN CODE` Privacy/Security copy states plainly that local data
  is ordinary browser storage, **not encrypted by the app**, and readable by
  software running in the same browser (`src/lib/legal/legalDocs.ts`;
  `npx tsx tests/ai-boundary-privacy.ts`).

## 3. AI boundary (untrusted input, untrusted output)

- [x] `VERIFIED IN CODE` `/api/analyze-symptom` validates the request body
  (types, trims, length caps, enums, contract version, includedFields
  allowlist; arrays/objects rejected where strings are expected) and rejects
  with `400` before anything reaches a prompt
  (`src/lib/server/analyzeSymptomValidation.ts`).
- [x] `VERIFIED IN CODE` Model output is re-validated at the trust boundary:
  shape, enums, text/array caps; unknown fields are dropped; failure discards
  the response with `502` instead of rendering plausible medical content.
- [x] `TESTED LOCALLY` `npx tsx tests/ai-analyzer-validation.ts` (43/43,
  including HTTP-level negatives: auth, premium gate, malformed JSON, wrong
  content type, oversized body, invalid/partial model output).

## 4. Authentication intent

- [x] `VERIFIED IN CODE` Sign-in and account creation are **separate intents**;
  a failed sign-in never falls through into account creation
  (`src/hooks/useAuthState.ts`, `src/components/AuthSection.tsx`).
- [x] `TESTED LOCALLY` `npx tsx tests/login-signup-intent.ts` (15/15).

## 5. Attachment Dynamics release hygiene (no new product features)

- [x] `VERIFIED IN CODE` No development-scaffold chrome reaches users: hero,
  reference panels, and example cards carry production labels; the
  `[Dev placeholder]` tag survives only in test-governed, never-rendered data
  fields (`src/data/attachment/*`, `src/components/attachment/*`).
- [x] `VERIFIED IN CODE` "Start a new reflection" returns to the Quick/Deep
  chooser instead of forcing Quick, and never touches saved Journey snapshots
  (`npx tsx tests/attachment-shell-interaction.ts`).
- [x] `TESTED LOCALLY` All Attachment suites green (`attachment-contracts`,
  `attachment-content-system`, `attachment-authored-content`,
  `attachment-security-change-content`, `attachment-state-context-content`,
  `attachment-source-governance`, `attachment-shell-interaction`,
  `attachment-assessment-*`, `attachment-journey`, `attachment-pairings`,
  `attachment-results-journey-flow`, `attachment-navigation`,
  `attachment-scoring`, `attachment-event-storage`, `attachment-copy-integrity`).
- [x] `TESTED LOCALLY` `npm run verify:attachment-copy`,
  `npm run verify:attachment-items`, `npx tsx tests/pattern-depth-contract.ts`.

## 6. Client rendering lifecycle

- [x] `VERIFIED IN CODE` Shader canvas uses a cancellable render loop with
  `autoRender: false`, pauses when off-screen (IntersectionObserver), caps DPR
  at 2, releases the WebGL context on unmount, and falls back to a static
  gradient under `prefers-reduced-motion` (live-tracked)
  (`src/components/SomaticShaderCanvas.tsx`).
- [ ] `REQUIRES DEPLOYED VERIFICATION` Reduced-motion and offscreen-pause
  behaviour observed in a real browser on desktop and mobile.

## 7. Security headers (server)

Verified present in `server.ts` + `src/lib/server/securityHeaders.ts`
(`VERIFIED IN CODE` — one middleware sets every header on all responses;
response-level spot checks `TESTED LOCALLY` during this pass):

- [x] `Content-Security-Policy` — `default-src 'self'`, `base-uri 'self'`,
  `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`,
  `script-src 'self'` in production (`'unsafe-eval'` only when
  `NODE_ENV=development`), scoped `img/font/style/media/connect-src`.
- [x] `X-Content-Type-Options: nosniff`
- [x] `X-Frame-Options: DENY` (aligned with `frame-ancestors 'none'`)
- [x] `Referrer-Policy: strict-origin-when-cross-origin`
- [x] `Permissions-Policy` — camera, microphone, geolocation, payment, usb,
  accelerometer, gyroscope all disabled.
- [x] `Cross-Origin-Opener-Policy: same-origin`
- [x] `Strict-Transport-Security` (`max-age=15552000; includeSubDomains`) set
  only in production when `APP_URL` is HTTPS; no `preload` (deliberate — do not
  add without an operator decision).
- [ ] `REQUIRES DEPLOYED VERIFICATION` Header set confirmed on the production
  response (including over the live TLS domain) after deploy.

## 8. Rate limiting

- [x] `VERIFIED IN CODE` All state-changing API routes are limited
  (`checkout`, `portal`, `reconcile`, `account/delete`, `analyze-symptom`),
  keyed by verified user id (IP fallback; the `demo-user` id never counts as an
  authenticated identity), with `429` + `Retry-After`
  (`src/lib/server/inMemoryRateLimit.ts`, `src/lib/server/rateLimitKey.ts`).
- [x] `VERIFIED IN CODE` Known limitation documented: in-process memory,
  single-instance, resets on restart; multi-instance deployments need a shared
  store (`docs/hosting-requirements.md`, security checklist §4.3).
- [ ] `REQUIRES DEPLOYED VERIFICATION` Live 429 behaviour checked against the
  deployed instance (and any proxy/WAF limits noted).

## 9. Validation matrix (run before every release)

| Command | Label | State |
|---|---|---|
| `npm run lint` | `TESTED LOCALLY` | green |
| `npm run verify:attachment-copy` | `TESTED LOCALLY` | green |
| `npm run verify:attachment-items` | `TESTED LOCALLY` | green |
| `npm run build` | `TESTED LOCALLY` | green |
| `npx tsx tests/*.ts` (all suites) | `TESTED LOCALLY` | green |
| Desktop + mobile browser QA | `TESTED LOCALLY` | see §10 |
| Production smoke on live domain | `REQUIRES DEPLOYED VERIFICATION` | pending |

## 10. Browser QA (this checkout)

- [x] `TESTED LOCALLY` Desktop (1440×900): journal empty state, insights
  obs/interp split, sign-in vs create-account, Attachment hero + panels,
  assessment restart → chooser (Journey snapshots preserved), Pairings
  (no-ranking disclaimer + unknown gating), Event (clean header, create/save
  branches), Journey (snapshot counts intact), breathing regulator softened
  copy with zero forbidden terms, shader canvas mounting.
- [x] `TESTED LOCALLY` Mobile (390×844): same surfaces verified (journal empty
  state, obs/interp, auth intents, Attachment hero), no horizontal overflow.
- [ ] `REQUIRES DEPLOYED VERIFICATION` `prefers-reduced-motion` static fallback
  and offscreen render-pause observed in a real browser (not emulatable from
  this QA tooling).

## 11. Known limitations / accepted risks

1. Local data is **not encrypted** at rest; the privacy copy says so plainly.
2. Rate limits are per-process and reset on restart (documented above).
3. CSP keeps `style-src 'unsafe-inline'` (required by the component stack) and
   development-only `'unsafe-eval'`; tightening these is a separate, careful
   change.
4. `media-src` allows the R2 asset origin used for pattern audio.
5. The historical Batch 35 report (`docs/release-readiness-2026-08.md`) keeps
   its original facts; only its status labels were stamped.

---

## 12. Release gate (operator)

1. All `TESTED LOCALLY` items above green on the release commit.
2. External prerequisites from `docs/release-readiness-2026-08.md` §3 completed
   (Supabase service-role rotation, APP_URL, Site URL + redirect allowlist,
   SMTP, Stripe webhook + live price IDs).
3. All `REQUIRES DEPLOYED VERIFICATION` items checked on the live domain.
4. No new claim-language regressions: rerun `npx tsx tests/tone-resolution.ts`
   and `npm run verify:attachment-copy` on the deployed tag.
