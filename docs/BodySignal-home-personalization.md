# Home personalization

**Status:** implemented (this pass). Domain, storage, UI, specs and tests are in
the tree; the Supabase table is added by migration and has not been exercised
against a live project (see limitations at the end). Second-device continuity
(setup completion) is implemented and verified against a fake transport.

## The principle

BodySignal contains a lot of capability. The user should not see all of it at
equal priority, and Home should answer *"what would be useful to me right now?"*
rather than *"here is every route in the repository."*

Personalization therefore **reorders**. It never hides. A person who picks
Relationships can still reach the symptom dictionary; a person who picks Body can
still reach Message Lab. That rule is enforced in code and asserted by tests
(`tests/home-layout.ts`), not left to reviewer goodwill.

## Setup = two screens

Was five screens (`Welcome → Name → Goals → Focus → Destination`), with the same
categorisation asked twice (`What brought you here?` and `What feels most
important right now?`).

Now:

| Screen | Question | Choices |
| --- | --- | --- |
| 1 | **What feels most important to you?** | Body & symptoms · Relationships · Stress & emotions · My own patterns · Just let me explore |
| 2 | **Where should BodySignal start for you?** | Explore · Help me right now · Journal · Take me Home |

Screen 1 carries the person's (optional) preferred name, so no separate screen is
needed. Each bucket ships **supporting copy that teaches the concept** — pursuit
and withdrawal, attachment, conflict loops, boundaries, repair — because users do
not arrive knowing those words. The comment in `homeLayout.ts` states the
intent: onboarding explains opportunities, it does not test vocabulary.

Skip, resume-a-draft and start-over all still work; a draft written by the old
five-step flow resumes with the right buckets ticked (reverse mapping in
`OnboardingFlow.tsx`).

## State model

```ts
type HomePreferences = {
  version: number;                 // HOME_LAYOUT_VERSION
  focusAreas: HomeFocusAreaId[];   // body | relationships | stress-emotions | patterns
  preferredEntry: HomeEntryId;     // explore | help-now | journal | home
  updatedAt: string;
};
```

Stored owner-scoped and versioned in `src/lib/profile/homePreferencesStorage.ts`
(separate from the strictly-validated v1 profile, so profile consumers are
untouched and Home state can evolve on its own).

The v2 buckets map onto the existing v1 goal/focus catalogs
(`bucketsToProfileSelections`), so `resolveHomeOrdering` and everything that
already depended on `primaryGoals`/`currentFocus` keeps working.

## Ordering

Each Home section carries internal relevance for the four buckets:

```ts
{ id: 'relationship-lab', relevance: { body: 0, relationships: 10, stressEmotions: 3, patterns: 7 } }
```

`resolveHomeLayout()` sorts sections by summed relevance, with the **default
order as the stable tie-break**, so the layout never thrashes between renders.
Scores are internal ordering data and are never rendered; the UI is given a
human sentence instead:

> Ordered around relationships and patterns you keep repeating. Everything is
> still here — only the order changed.

`Continue` is pinned to the front whenever it has items, and omitted entirely
when it does not.

### Default order (no profile, no focus areas, or personalization off)

`What would help? → Help me right now → Relationship Lab → My BodySignal →
Quick tools → Explore`

## Edit flow

`Personalize Home` in **About me** is the short edit surface (two questions,
saved immediately). It is deliberately *not* the onboarding flow again — §34 of
the brief. Reset stays available and keeps the name, snapshots and saved work.

## A second device

Home personalization is account-level, so Device B hydrates the same layout. The
first-run offer is decided separately, from a small account-level setup record
(`src/lib/profile/setupState.ts`):

* Device A finishes setup → `completed` is uploaded with the preferences.
* Device B signs in → the layout and the setup fact hydrate together, so Home is
  personalized **and** the "Set up BodySignal" offer is absent. No contradictory
  state.
* "Skip for now" / "Not now" uploads `skipped`, which suppresses the offer the
  same way. A skip is a decision, not a missing answer.
* A v1 owner who completed or skipped the old flow is derived as settled on read
  and uploaded on the first sync — no backfill job.
* Editing Home, finishing setup again, "Start over", or "Reset personalization"
  never clears setup completion. Resetting choices is not becoming a new user.

The **preferred name stays device-local** because it is profile content, not a
setup fact; syncing it would mean syncing profile fields. Device B therefore
recognises that setup was done without showing a name it was never given. This
asymmetry is deliberate and documented in
[BodySignal-cross-device-state.md](./BodySignal-cross-device-state.md).

When setup happened while signed out, the next account that signs in claims the
anonymous setup record and anonymous Home choices once, so creating an account
does not force setup to be repeated.

## Density changes

* The oversized `Why did you open BodySignal right now?` hero is replaced by a
  compact `What do you want to explore?` header with the global search. It no
  longer occupies a viewport.
* "Help me right now" went from eight near-synonymous options to four broad,
  recognisable situations; the symptom-decoder entry moved under them.
* The 19-link desktop header became **five groups** (Home · Explore ·
  Relationships · Tools · My BodySignal) with disclosure menus. Destination
  accessible names are unchanged, so this is a navigation change rather than a
  rename. The compact strip stays ungrouped and scrollable, so nothing became
  harder to reach on a phone.

## Continues / recent

`src/lib/recent/recentContent.ts` records only **deliberate** opens (a search
selection or an explicit content open) — never hovers or incidental tab
switches. Capped at 12 records, Home shows at most 3, and a re-open moves an
item to the front instead of duplicating it.

## Limitations

* The Supabase table exists only as a migration; no live project was available
  to verify an actual cross-device round trip. The reconcile policy is fully
  tested against an injected transport.
* Personalization is not surfaced in search as a *destination* beyond the
existing `Personalize BodySignal` result.
* The preferred name, goals and focus are not carried to a second device. Only
the setup completion fact is. That is a deliberate scope boundary, not an
untested gap.
* A second device with no local profile shows the personalized Home without a
greeting; the greeting needs the device-local profile.
