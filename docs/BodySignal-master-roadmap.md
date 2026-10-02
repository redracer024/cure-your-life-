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

## Relationship Timeline

Future longitudinal views can organize saved messages, events, and reflections by person and time. They should summarize user-recorded events without inventing causal patterns, clinical conclusions, intent, or relationship safety. Message history and person context are the foundation, not a generated timeline conclusion.

## Relationship selector / PersonContext

A lightweight local context allows an owner to create private labels for people and choose a relationship type, or continue unnamed/hypothetical. These are not BodySignal accounts. Stored contexts are owner-scoped, versioned, archivable/deletable, and never synchronized in this phase. Current relationship types: dating, partner, spouse, situationship, long-distance, ex, friend, family, coworker, and other. Message records link optionally to a person id and relationship type.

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
- Not built in this phase: PWA, static audio, live voice AI, Relationship Timeline, and full analytics.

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
8. Add event/message/journal timeline surfaces using observed records only; defer any longitudinal interpretation until governance is explicit.
9. Decide whether static audio is a product requirement; then design storage, transcripts, playback, and deployment verification.
10. Consider voice input only after privacy, transcription retention, consent, and correction controls. Real-time voice assistant requires a separate safety, cost, latency, moderation, and interruption design.

Supporting implementation/audit references: `web-mobile-release-matrix.md`, `static-audio-architecture.md`, `attachment-dynamics-architecture.md`, and `release-hardening-checklist.md`.
