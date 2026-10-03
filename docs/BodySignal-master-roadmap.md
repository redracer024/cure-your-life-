# BodySignal Master Product Roadmap

This is the primary product roadmap for BodySignal. Existing audit and architecture notes remain supporting references; this document consolidates product direction and implementation order.

## Product thesis

BodySignal supports two complementary modes: **lookup and learning** (symptom, pattern, attachment, body and nervous-system education) and **daily/in-the-moment support** (pausing, communicating, reflecting, and recognizing repeated patterns). It should be possible to browse useful educational material without onboarding, journaling, assessment, naming another person, or using AI.

Every interpretation must distinguish observed text/events from possible meaning. AI is an explicit action, user-authored data stays separate from generated interpretation, and safety is not reframed as an attachment problem.

## Home architecture

Home answers “Why did you open BodySignal right now?” with prominent global search and four compact modes: **Explore**, **Help Me Right Now**, **Relationship Lab**, and **My BodySignal**. Quick actions route into existing features where available. Continue/saved-data summaries must come from actual owner-scoped records; empty states are honest. Home is a doorway, not a second copy of each feature.

## Message Lab (current phase MVP)

Message Lab handles outgoing and incoming messages with a direction choice, optional context and relationship context. It analyzes explicit observable text, constructive qualities, communication friction, activation, pressure/conflict cues, contradiction/ambiguity and what cannot be known. Outgoing rewrites are optional, mode-specific suggestions; the source text is never overwritten. Analysis and local save are separate actions. Incoming analyses can be filtered by person and direction and opened from chronological local history.

The message cue taxonomy is explicit and evidence-bearing: guilt/shame leverage, responsibility reversal, denial, minimization, invalidation, blame shifting, threats/coercion, moving goalposts, contradiction, evasion, false dilemma, devaluation, idealization/devaluation shifts, DARVO-like sequences, gaslighting-like wording, boundary disregard, and absence of empathy/accountability; outgoing cues include direct request, activation, reassurance patterns, mind-reading, catastrophizing, protest, urgency, over-explaining, intensity, repair, accountability, and withdrawal pressure. Labels are optional and only used when the message supports them.

## Scripts

Safe Scripts MVP is implemented as a small local library of 24 editable templates across 12 categories: reassurance, space, clarity, feeling ignored, apology, repair, boundaries, saying no, overwhelm, pausing a conversation, returning after space, and ending contact. Six authored tones are available where provided; scripts never require AI, and explicit Message Lab handoff opens an editable outgoing draft without analyzing or sending it.

## Pause / No Contact

Pause / No Contact MVP supports purpose-specific pauses, optional PersonContext, owner-scoped persistent timer/review points, non-prescriptive presets and custom durations, optional intentions, active/completed/canceled statuses, and links to reflection/regulation tools. Presets are practical choices, not clinical guidance. It explains the distinction from silent treatment without classifying a relationship or making contact decisions.

## Speak to the Void

Speak to the Void MVP lets users write unsent text in component state; Release clears it without storage, AI, or sending. Separate explicit actions save a private journal reflection or move the original into an editable outgoing Message Lab draft without Analyze. A lightweight fragment dissolve honors reduced motion.

## Relationship Timeline (MVP implemented)

The Relationship Timeline MVP organizes saved messages, events, and reflections by person and time using observed records only. It summarizes user-recorded events without inventing causal patterns, clinical conclusions, intent, or relationship safety. Message history and person context are the foundation, not a generated timeline conclusion. Journal entries have no person linkage and are deliberately excluded. Attachment Event Reflections join a person's timeline only when their optional free-form relationship label matches the person's display name; they are always included in the all-relationships view. All interpretation stays self-report (outcome and activation labels) with no AI, no relationship score, and no causality. Future work: longitudinal interpretation remains deferred until governance is explicit.

## Relationship selector / PersonContext

A lightweight local context allows an owner to create private labels for people and choose a relationship type, or continue unnamed/hypothetical. These are not BodySignal accounts. Stored contexts are owner-scoped, versioned, archivable/deletable, and never synchronized in this phase. Current relationship types: dating, partner, spouse, situationship, long-distance, ex, friend, family, coworker, and other. Message records link optionally to a person id and relationship type.

## Onboarding, Profile & Personalization Context (implemented)

A structured, inspectable profile layer now exists alongside the existing owner-scoped stores. It stores only what a person explicitly told BodySignal — never inferred facts — and is local-first under the same hashed owner namespaces as every other personal record.

- **BodySignal profile**: preferred name (optional, trimmed, capped at 40 chars, never derived from email), explicit onboarding goals, current focus, initial destination, preferences (greeting, practice length, communication style, master personalization switch), and personalization permissions. Defaults are conservative; Message Lab history and Timeline history are OFF for AI context until the person allows them.
- **Onboarding**: five optional steps (welcome, name, goals, focus, explicit starting destination) reachable from a Home offer card — never a blocking modal. Skippable at every step ("Skip for now" keeps the app fully usable and is never auto-re-offered; "Not now" defers the gentle offer). Drafts persist after every step, so a closed browser resumes exactly where the person left off, with Start over available. Existing users with saved data but no profile receive a "Personalize BodySignal" offer rather than new-user treatment; no migration touches existing records. The flow version is stored; schema bumps do not force anyone through onboarding again.
- **Assessment snapshots**: a generic versioned snapshot reference model (id, ownerId, assessmentType, assessmentVersion, scoringVersion, completedAt, scope, targetId, factual summary, structuredResults). Attachment Journey snapshots remain the single source of truth and are adapted by reference — never copied into a second silo. New completions are new snapshots; history is never overwritten. Summaries describe the measurement ("Attachment self-report, general scope — enough context for a careful read"), never the person; identity labels are banned from this layer.
- **What BodySignal knows about me**: an About Me destination shows the name, goals, focus, onboarding status, permission toggles, latest/historical Attachment snapshots with source-labeled language ("Your latest Attachment assessment showed…"), inline editing, reset personalization (keeps the name, onboarding marker, and every assessment/journal/timeline record), and specific privacy copy about what stays on-device.
- **AI context foundation**: `resolvePersonalizationContext({ owner, feature, permissions })` returns only allow-listed, permission-gated entries with provenance (`profile` / `onboarding` / `assessment` / `preference`) and honest omission reasons. The symptom analyzer receives the preferred name only; Message Lab may receive name, explicit goals/focus, communication style, and the latest assessment reference; longitudinal analysis is defined but gated on the Timeline permission. Message Lab text, timeline records, journal entries, and assessment answers are not representable in resolver output at all. Resolving context never writes, so AI output can never become a profile fact through this layer.
- **Home personalization**: lightweight ordering of the Quick Tools strip from explicit goals/focus only (relationship-first or body-first orders, focus taking precedence over goals, combined order when both, exact default order with no profile). Same tools, only order and prominence change; the active ordering is labeled on Home and can be reset by editing the profile.
- **Greeting**: a restrained time-based greeting ("Good morning, Nick.", client clock only, fallback "Welcome back.") appears above the Home heading only when a name exists and the greeting preference is on.
- **Feedback & Ideas**: a My BodySignal (and footer/search) destination with seven categories, optional title/importance/contact permission, feature-idea extras (what it should do, what problem it solves, where to find it), and an explicit allow-listed technical context (route, device class, browser family, timestamp, auth state, app version). No backend submission endpoint exists in this build, so records are stored locally with a truthful "Saved locally — not submitted" status and the UI never claims "Feedback sent". Screenshots/file uploads are not offered. A reusable optional "Was this useful?" micro-feedback component exists and is integrated into one surface (the Guided Practices chooser); responses are one-per-surface and saved locally.
- **Account deletion** now clears the profile, onboarding state, and feedback/micro-feedback records alongside every existing store; other owners are preserved and malformed storage never blocks cleanup.

## Toolkit

The toolkit should connect immediate actions to existing breathing/regulation, Attachment Dynamics, Event Reflection, journal, and dictionary tools. New tools should be added only when they can do useful work, not as placeholder buttons.

## Deeper / root-pattern work

Any deeper pattern work should remain optional and carefully distinguished from validated clinical instruments or diagnosis. Preserve source/evidence boundaries, allow uncertainty and context, and avoid deterministic identity labels.

## Journal sessions

Future multi-question sessions can group authored responses into one cohesive session record with local draft persistence and explicit completion. Do not create a permanent journal entry per answer. Any AI analysis remains a separate opt-in action and separate metadata.

## Audio

Static guided reflections/explainers may be evaluated after the core daily tools. Reuse established project media hosting, offer transcripts and accessible controls, and avoid autoplay or promises of native background playback. No live voice AI in this roadmap phase.

## Satire dysregulation guide

Working title: **“How to fuck your life up and end up miserable alone with ten cats.”** Concept: a satirical emotional-dysregulation anti-guide, presented as **bad advice → reveal the healthier alternative**. It must not mock trauma, abuse, disability, medical danger, or a person in crisis; keep evidence and metaphor clearly separated. Roadmap only; not implemented.

## Trust and safety rules

- Explicitly disclose when user content is sent to an AI provider; typing alone never sends.
- Explicit save is required for message history; do not persist pasted text automatically.
- Never diagnose a sender with NPD or another disorder from a message.
- Do not claim certainty of truth, motive, or manipulation from text alone.
- Preserve direct language about threats/coercion and do not reduce danger to attachment dynamics.
- Do not infer that a relationship is safe from a message or assessment.
- Keep user text distinct from AI-generated analysis and optional rewrites.
- User-controlled local records are isolated by owner namespace; malformed data fails safely.
- Provide an unnamed/hypothetical path; avoid requiring personal identification.

## Current completed work (this phase)

- Home information architecture links Explore, Help Me Right Now, Relationship Lab, and My BodySignal while keeping local unified search prominent.
- PersonContext foundation supports owner-scoped people and shared selectors.
- Message Lab MVP includes structured outgoing/incoming analysis, explicit saves, local history, and an actual production-route HTTP integration test with a mocked provider.
- My BodySignal shows real people, saved message checks, truthful empty states and deep links into saved records.
- Calm My Body has a direct regulation destination, practical choices, optional paced breathing, and Event Reflection routing.
- Relationship Lab exposes Message Lab, Safe Scripts, Pause / No Contact, Speak to the Void, Attachment Dynamics, and Event Reflection.
- Unified Home search indexes existing local Medical Dictionary, Pattern Dictionary, authored Attachment content and section labels, relationship/regulation/reflection tools; it uses title-prioritized partial case-insensitive scoring, caps results, supports keyboard selection, and routes directly to destinations.
- Safe Scripts, Pause / No Contact, and Speak to the Void MVPs are implemented with local-first behavior and explicit actions.
- Relationship Timeline MVP is implemented with owner-scoped manual events, message/pause/reflection sources, person and source filters, self-reported outcome and activation labels, non-causal summaries, and account-deletion cleanup coverage.
- Guided Practice architecture is implemented: a structured practice/step domain model, a 53-practice authored library (333 structured steps), deterministic local recommendation (situation/context/duration/category), owner-scoped favorites/history/explicit reflections storage, a Guided Practices destination with a three-question chooser (strongest / need most / time) and a browse-all view, Read Mode and Guided Mode in a persistent practice player, an optional post-practice self-report with explicit save only, and contextual handoffs from Message Lab, Speak to the Void, Pause / No Contact, Relationship Timeline, and Attachment Event Reflection. Published practices are indexed in unified search and surfaced in My BodySignal. Practice data is included in account-deletion cleanup.
- Onboarding, user profile, personalization permissions, assessment snapshot access, the permission-gated AI context resolver, personalized Home ordering and greeting, the About Me destination, and the truthful Feedback & Ideas destination are implemented with owner-scoped local storage, focused domain suites (profile, onboarding, snapshots, context, feedback, home ordering), focused Chromium UI coverage, and account-deletion cleanup for all new stores. About Me and Feedback & Ideas are discoverable in unified search without indexing private profile values.
- **Initial practice copy implemented; editorial review pending.** The authored practice text is DRAFT and is treated as mechanical content only; passing tests do not certify the prose.
- Player architecture and the practice audio contract exist, but no production audio recordings exist. Only a development audio fixture (never published, never browsable, never searchable) exists to exercise player mechanics. Text-only practices render no audio affordances.
- Not built in this phase: PWA, production static audio, live voice AI, longitudinal timeline interpretation, and full analytics.
- Deliberately deferred from the profile phase: full My BodySignal 2.0 rebuild; broad AI context injection into every AI feature (only the resolver foundation exists; no prompt consumes it yet); cross-device profile migration and any server-side profile storage (documented as a future database migration need: a `profile`, `onboarding_state`, and `product_feedback` table or equivalent, with the same owner semantics as the browser stores); profile merge on anonymous→authenticated transition (signing in starts a separate owner namespace; nothing is silently merged); public feature voting/comments/community on feedback; screenshot/file attachments on feedback.

## Release gates (must remain open until independently verified)

- Resolve the assessment keyboard-clear flake.
- Re-run and obtain a conclusive full broad Playwright result.
- Complete audio player E2E.
- Perform physical iOS and Android device QA.
- Verify deployed CSP, RLS, rate limiting, and Stripe behavior.
- Make a deliberate PWA decision.

## Remaining phases and recommended order

1. Validate Message Lab provider output, access/rate-limit policy, safety cue precision, privacy copy, and local history cleanup; add dedicated endpoint/service tests.
2. Run responsive and accessibility QA across mobile/tablet/desktop, including screen readers, long content, focus, keyboard, and real-device keyboard behavior.
3. Add Message Lab save/edit/delete and person-specific history UI refinements only after storage contracts pass tests.
4. Define owner data export/deletion behavior for PersonContext and Message Lab records.
5. Build Safe Scripts as a bounded content/toolkit layer, with safety-aware variants.
6. Prototype private unsent reflection/Speak to the Void with no automatic sending or persistence.
7. Define no-contact/pause support with explicit consent and safety exceptions.
8. Timeline surfaces (event/message/reflection, observed records only) are complete in the Relationship Timeline MVP; defer any longitudinal interpretation until governance is explicit.
9. Decide whether static audio is a product requirement; then design storage, transcripts, playback, and deployment verification. The practice audio contract, persistent player, transcript access, and Media Session progressive enhancement already exist; production recordings do not.
10. Consider voice input only after privacy, transcription retention, consent, and correction controls. Real-time voice assistant requires a separate safety, cost, latency, moderation, and interruption design.

Supporting implementation/audit references: `web-mobile-release-matrix.md`, `static-audio-architecture.md`, `attachment-dynamics-architecture.md`, and `release-hardening-checklist.md`.
