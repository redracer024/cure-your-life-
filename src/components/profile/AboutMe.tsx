import React, { useMemo, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import type { TabType } from '../../hooks/useDictionaryNavigation';
import { notifyProfileUpdated, useProfile } from '../../hooks/useProfile';
import {
  COMMUNICATION_STYLES,
  DEFAULT_PREFERENCES,
  FOCUS_AREA_IDS,
  FOCUS_AREA_LABELS,
  GUIDE_TONE_PREFERENCES,
  ONBOARDING_GOAL_IDS,
  ONBOARDING_GOAL_LABELS,
  PRACTICE_LENGTH_PREFERENCES,
  PREFERRED_NAME_MAX_LENGTH,
  validatePreferredName,
} from '../../lib/profile/userProfile';
import {
  createAndSaveProfile,
  resetPersonalization,
  updateProfile,
} from '../../lib/profile/profileStorage';
import { HOME_ENTRIES, HOME_ENTRY_ORDER, HOME_FOCUS_AREAS, HOME_FOCUS_AREA_IDS, type HomeEntryId, type HomeFocusAreaId } from '../../lib/profile/homeLayout';
import { applyHomePersonalization, resolveHomePreferencesOrDefault } from '../../lib/profile/homePreferencesStorage';
import { requestAccountSync } from '../../lib/sync/syncSignal';
import {
  describeLatestSnapshotForProfile,
  listAssessmentSnapshots,
} from '../../lib/profile/assessmentSnapshots';
import type { BodySignalPersonalizationPermissions, BodySignalProfile } from '../../lib/profile/userProfile';
import type { StorageOwner } from '../../lib/storage/ownerScopedStorage';

// Labels for optional preferences (kept beside the view; ids live in the domain).
const PRACTICE_LENGTH_LABELS: Record<string, string> = { short: 'Short', medium: 'Medium', long: 'Long', 'no-preference': 'No preference' };
const COMMUNICATION_LABELS: Record<string, string> = { plain: 'Plain and practical', direct: 'Direct', gentle: 'Gentle', 'no-preference': 'No preference' };
const GUIDE_TONE_LABELS: Record<string, string> = { standard: 'Standard', direct: 'Direct', 'dark-humor': 'Dark humor (satire more visible)' };

const GOAL_OPTIONS = ONBOARDING_GOAL_IDS;
const FOCUS_OPTIONS = FOCUS_AREA_IDS;

export function AboutMe({ onNavigate }: { onNavigate: (tab: TabType) => void }) {
  const { owner, profileResult } = useProfile();
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const snapshots = useMemo(
    () => (owner ? listAssessmentSnapshots(owner) : { status: 'missing' as const, snapshots: [] }),
    [owner, profileResult],
  );

  if (!owner) {
    return (
      <main className="mx-auto w-full max-w-3xl p-4 sm:p-6 md:p-10">
        <p role="status" className="rounded-xl border border-white/10 p-4 text-sm text-slate-400">Loading…</p>
      </main>
    );
  }

  const profile = profileResult?.status === 'ok' ? profileResult.profile : null;

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 overflow-y-auto p-4 sm:p-6 md:p-10">
      <header className="space-y-2">
        <p className="text-xs font-mono uppercase tracking-widest text-emerald-300">Profile &amp; privacy</p>
        <h1 className="text-3xl font-black uppercase text-white sm:text-4xl">What BodySignal knows about me</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
          Only what you told BodySignal on purpose. Nothing is inferred from your journal, messages, timeline, or health entries, and nothing here is sent to an AI without a matching permission below.
        </p>
      </header>

      {!profile && (
        <section className="space-y-3 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-5">
          <h2 className="text-lg font-bold text-white">No profile yet</h2>
          <p className="text-sm text-slate-300">Your saved work stays yours. A short setup lets BodySignal order tools around what you are working on — and you can skip it entirely.</p>
          <button type="button" onClick={() => onNavigate('onboarding')} className="min-h-11 rounded-xl bg-cyan-800 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            Personalize BodySignal
          </button>
        </section>
      )}

      {profile && !editing && (
        <section aria-labelledby="about-you-heading" className="space-y-4 rounded-2xl border border-white/10 bg-black/25 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="about-you-heading" className="text-lg font-bold text-white">About you</h2>
            <button type="button" onClick={() => setEditing(true)} className="min-h-11 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold uppercase tracking-wider text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
              Edit profile
            </button>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div><dt className="text-xs uppercase tracking-wider text-slate-500">Name BodySignal uses</dt><dd className="text-sm text-white">{profile.preferredName ?? 'Not set'}</dd></div>
            <div><dt className="text-xs uppercase tracking-wider text-slate-500">Onboarding</dt><dd className="text-sm text-white">{profile.onboarding.completed ? 'Completed' : 'Not completed'}{profile.onboarding.onboardingVersion ? ` · ${profile.onboarding.onboardingVersion}` : ''}</dd></div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-slate-500">Goals you selected</dt>
              <dd className="text-sm text-white">{profile.onboarding.primaryGoals.length > 0 ? profile.onboarding.primaryGoals.map((goal) => ONBOARDING_GOAL_LABELS[goal]).join(', ') : 'None saved'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-slate-500">Current focus</dt>
              <dd className="text-sm text-white">{profile.onboarding.currentFocus.length > 0 ? profile.onboarding.currentFocus.map((entry) => FOCUS_AREA_LABELS[entry]).join(', ') : 'None saved'}</dd>
            </div>
          </dl>
          {status && <p role="status" className="text-xs text-slate-300">{status}</p>}
        </section>
      )}

      {profile && editing && (
        <div key={profile.updatedAt}>
          <ProfileEditForm
            profile={profile}
            owner={owner}
            onSaved={(message) => { setEditing(false); setStatus(message); notifyProfileUpdated(); }}
            onCancel={() => { setEditing(false); setStatus(null); }}
          />
        </div>
      )}

      {profile && (
        <PersonalizeHomeCard owner={owner} onChanged={(message) => { setStatus(message); notifyProfileUpdated(); }} />
      )}

      {profile && (
        <PermissionsCard owner={owner} profile={profile} onChanged={(message) => { setStatus(message); notifyProfileUpdated(); }} />
      )}

      <section aria-labelledby="snapshots-heading" className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="snapshots-heading" className="text-lg font-bold text-white">Assessment snapshots</h2>
          <button type="button" onClick={() => onNavigate('attachment')} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-cyan-300/20 px-4 text-xs font-bold text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            Open Attachment Journey <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
        <p className="text-xs text-slate-500">Completed assessments are kept as separate snapshots. A new completion never overwrites an earlier one.</p>
        {snapshots.snapshots.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-slate-400">No completed assessment snapshots yet. Attachment assessments you finish will be listed here.</p>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-slate-200">{describeLatestSnapshotForProfile(snapshots.snapshots[0] ?? null) ?? ''}</p>
            <p className="text-xs text-slate-500">{snapshots.snapshots.length} saved {snapshots.snapshots.length === 1 ? 'snapshot' : 'snapshots'} in total.</p>
            <ul className="space-y-1">
              {snapshots.snapshots.slice(0, 5).map((snapshot) => (
                <li key={snapshot.id} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">
                  <span className="font-semibold text-slate-200">Attachment</span> · {snapshot.scope ?? 'general'} scope · saved {new Date(snapshot.completedAt).toLocaleDateString()} · {snapshot.assessmentVersion}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="privacy-heading" className="space-y-3 rounded-2xl border border-emerald-300/15 bg-emerald-300/[0.03] p-5">
        <h2 id="privacy-heading" className="flex items-center gap-2 text-lg font-bold text-white"><ShieldCheck size={18} className="text-emerald-300" /> What stays where</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
          <li>This profile, your permissions, and your onboarding answers are stored only in this browser, under your signed-in namespace (or an anonymous one). They are not uploaded to a BodySignal database today.</li>
          <li>Assessment snapshots live in their own Attachment storage and are only referenced here — never copied or re-labeled as facts about you.</li>
          <li>AI features only receive what a feature explicitly allows and a permission below permits. Message Lab history and Timeline history stay out of AI context by default.</li>
          <li>Feedback you send never automatically includes journal text, messages, timeline records, assessment answers, or drafts.</li>
        </ul>
        <button type="button" onClick={() => onNavigate('feedback')} className="min-h-11 rounded-xl border border-white/15 px-4 text-xs font-bold uppercase tracking-wider text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          Feedback &amp; Ideas
        </button>
      </section>
    </main>
  );
}

type ResolvedOwner = NonNullable<StorageOwner>;

interface ProfileEditFormProps {
  profile: BodySignalProfile;
  owner: ResolvedOwner;
  onSaved: (message: string) => void;
  onCancel: () => void;
}

function ProfileEditForm({ profile, owner, onSaved, onCancel }: ProfileEditFormProps) {
  const [name, setName] = useState(profile.preferredName ?? '');
  const [goals, setGoals] = useState(profile.onboarding.primaryGoals);
  const [focus, setFocus] = useState(profile.onboarding.currentFocus);
  const [greetingEnabled, setGreetingEnabled] = useState(profile.preferences.greetingEnabled);
  const [practiceLength, setPracticeLength] = useState(profile.preferences.preferredPracticeLength ?? 'no-preference');
  const [communicationStyle, setCommunicationStyle] = useState(profile.preferences.communicationStyle ?? 'no-preference');
  const [guideTone, setGuideTone] = useState(profile.preferences.guideTone ?? 'standard');
  const [error, setError] = useState<string | null>(null);

  const toggle = <T,>(list: T[], value: T, setList: (next: T[]) => void, limit: number) => {
    if (list.includes(value)) setList(list.filter((entry) => entry !== value));
    else if (list.length < limit) setList([...list, value]);
  };

  const save = () => {
    const checked = validatePreferredName(name);
    if (checked.ok === false) {
      setError(checked.error);
      return;
    }
    const update = updateProfile(owner, {
      preferredName: checked.value,
      primaryGoals: goals,
      currentFocus: focus,
      preferences: {
        greetingEnabled,
        personalizationEnabled: profile.preferences.personalizationEnabled,
        preferredPracticeLength: practiceLength === 'no-preference' ? undefined : (practiceLength as never),
        communicationStyle: communicationStyle === 'no-preference' ? undefined : (communicationStyle as never),
        guideTone: guideTone === 'standard' ? undefined : (guideTone as never),
      },
    });
    if (update.status === 'ok') {
      onSaved('Profile updated.');
      return;
    }
    if (update.status === 'missing') {
      const created = createAndSaveProfile(owner, {
        preferredName: checked.value,
        primaryGoals: goals,
        currentFocus: focus,
        onboardingCompleted: false,
        preferences: {
          greetingEnabled,
          personalizationEnabled: profile.preferences.personalizationEnabled,
        },
      });
      if (created.status === 'ok') {
        onSaved('Profile saved.');
        return;
      }
    }
    setError(update.error ?? 'Could not save your profile.');
  };

  return (
    <section aria-labelledby="edit-profile-heading" className="space-y-5 rounded-2xl border border-cyan-300/20 bg-white/[0.03] p-5">
      <h2 id="edit-profile-heading" className="text-lg font-bold text-white">Edit profile</h2>
      <div className="space-y-1">
        <label htmlFor="edit-name" className="block text-sm font-semibold text-slate-200">Preferred name</label>
        <input
          id="edit-name"
          value={name}
          maxLength={PREFERRED_NAME_MAX_LENGTH}
          aria-describedby={error ? 'edit-name-error' : undefined}
          aria-invalid={error ? true : undefined}
          onChange={(event) => { setName(event.target.value); setError(null); }}
          className="min-h-11 w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        />
        {error && <p id="edit-name-error" role="alert" className="text-xs text-rose-300">{error}</p>}
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-slate-200">Goals</legend>
        <p className="text-xs text-slate-500">Up to 4. Changes affect Home ordering the next time it loads.</p>
        {GOAL_OPTIONS.map((goal) => (
          <label key={goal} className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 focus-within:ring-2 focus-within:ring-cyan-300">
            <input type="checkbox" checked={goals.includes(goal)} onChange={() => toggle(goals, goal, setGoals, 4)} className="h-4 w-4 accent-cyan-400" />
            <span>{ONBOARDING_GOAL_LABELS[goal]}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-slate-200">Current focus</legend>
        {FOCUS_OPTIONS.map((entry) => (
          <label key={entry} className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 focus-within:ring-2 focus-within:ring-cyan-300">
            <input type="checkbox" checked={focus.includes(entry)} onChange={() => toggle(focus, entry, setFocus, 4)} className="h-4 w-4 accent-cyan-400" />
            <span>{FOCUS_AREA_LABELS[entry]}</span>
          </label>
        ))}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm text-slate-200">
          <span className="block font-semibold">Greeting on Home</span>
          <select aria-label="Greeting preference" value={greetingEnabled ? 'on' : 'off'} onChange={(event) => setGreetingEnabled(event.target.value === 'on')} className="min-h-11 w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-white">
            <option value="on">Show “Good morning” style greeting</option>
            <option value="off">No greeting</option>
          </select>
        </label>
        <label className="space-y-1 text-sm text-slate-200">
          <span className="block font-semibold">Preferred practice length</span>
          <select aria-label="Preferred practice length" value={practiceLength} onChange={(event) => setPracticeLength(event.target.value)} className="min-h-11 w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-white">
            {PRACTICE_LENGTH_PREFERENCES.map((value) => <option key={value} value={value}>{PRACTICE_LENGTH_LABELS[value] ?? value}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm text-slate-200 sm:col-span-2">
          <span className="block font-semibold">Communication style (for tools that ask)</span>
          <select aria-label="Communication style" value={communicationStyle} onChange={(event) => setCommunicationStyle(event.target.value)} className="min-h-11 w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-white">
            {COMMUNICATION_STYLES.map((value) => <option key={value} value={value}>{COMMUNICATION_LABELS[value] ?? value}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm text-slate-200 sm:col-span-2">
          <span className="block font-semibold">Guide tone</span>
          <select aria-label="Guide tone" value={guideTone} onChange={(event) => setGuideTone(event.target.value)} className="min-h-11 w-full rounded-xl border border-white/15 bg-slate-950 px-3 text-white">
            {GUIDE_TONE_PREFERENCES.map((value) => <option key={value} value={value}>{GUIDE_TONE_LABELS[value] ?? value}</option>)}
          </select>
          <span className="block text-xs text-slate-500">Affects how prominently satirical guides are offered. Never inferred from your activity.</span>
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={save} className="min-h-11 rounded-xl bg-emerald-800 px-5 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">Save changes</button>
        <button type="button" onClick={onCancel} className="min-h-11 rounded-xl border border-white/15 px-4 text-sm text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Cancel</button>
      </div>
    </section>
  );
}

const PERMISSION_ROWS: Array<{ key: keyof BodySignalPersonalizationPermissions; label: string; detail: string }> = [
  { key: 'useAssessmentResults', label: 'Use my assessment results to personalize tools', detail: 'Latest and past Attachment snapshots can inform tool ordering and permitted AI context.' },
  { key: 'useRelationshipContext', label: 'Use my relationship context to personalize tools', detail: 'People you saved in Message Lab can be referenced by tools you use.' },
  { key: 'useMessageLabHistory', label: 'Use my Message Lab history to personalize AI tools', detail: 'Off by default. Saved message analyses are never used for AI context unless you switch this on.' },
  { key: 'usePracticeHistory', label: 'Use my practice history to personalize recommendations', detail: 'Practices you saved or opened can shape suggestions.' },
  { key: 'useTimelineHistory', label: 'Use my Timeline history for future longitudinal insights', detail: 'Off by default. Reserved for a future feature; nothing uses it today.' },
];

/**
 * "Personalize Home" — the short edit surface. Deliberately NOT the onboarding
 * flow again: two questions, saved immediately, reversible by re-opening this
 * card. Reordering only; nothing is ever hidden by a choice here.
 */
function PersonalizeHomeCard({ owner, onChanged }: { owner: ResolvedOwner; onChanged: (message: string) => void }) {
  const stored = useMemo(() => resolveHomePreferencesOrDefault(owner), [owner]);
  const [focusAreas, setFocusAreas] = useState<HomeFocusAreaId[]>(stored.focusAreas);
  const [preferredEntry, setPreferredEntry] = useState<HomeEntryId>(stored.preferredEntry);

  const toggle = (area: HomeFocusAreaId) => {
    const next = focusAreas.includes(area) ? focusAreas.filter((entry) => entry !== area) : [...focusAreas, area];
    setFocusAreas(next);
    const result = applyHomePersonalization(owner, { focusAreas: next, preferredEntry });
    if (result.status === 'ok') requestAccountSync();
    onChanged(result.status === 'ok' ? 'Home updated. Every section stays available.' : 'Could not save your Home preferences.');
  };

  const chooseEntry = (entry: HomeEntryId) => {
    setPreferredEntry(entry);
    const result = applyHomePersonalization(owner, { focusAreas, preferredEntry: entry });
    if (result.status === 'ok') requestAccountSync();
    onChanged(result.status === 'ok' ? 'Starting point updated.' : 'Could not save your starting point.');
  };

  return (
    <section aria-labelledby="personalize-home-heading" className="space-y-4 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.03] p-5">
      <div>
        <h2 id="personalize-home-heading" className="text-lg font-bold text-white">Personalize Home</h2>
        <p className="text-xs text-slate-500">Two questions, changeable any time. This only reorders Home — it never hides a tool, and nothing is inferred from your activity.</p>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-slate-200">What feels most important?</legend>
        {HOME_FOCUS_AREA_IDS.map((area) => (
          <label key={area} className="flex min-h-11 items-start gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 focus-within:ring-2 focus-within:ring-cyan-300">
            {/* aria-label keeps the control's name to the bucket label: the meaning
                copy below mentions other buckets' words. */}
            <input type="checkbox" aria-label={HOME_FOCUS_AREAS[area].label} checked={focusAreas.includes(area)} onChange={() => toggle(area)} className="mt-1 h-4 w-4 accent-cyan-400" />
            <span><strong className="block text-white">{HOME_FOCUS_AREAS[area].label}</strong><span className="text-xs text-slate-500">{HOME_FOCUS_AREAS[area].meaning}</span></span>
          </label>
        ))}
        {focusAreas.length === 0 && <p className="text-xs text-slate-500">Nothing selected — Home uses its default order.</p>}
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-slate-200">Where should BodySignal start?</legend>
        {HOME_ENTRY_ORDER.map((entry) => (
          <label key={entry} className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 focus-within:ring-2 focus-within:ring-cyan-300">
            <input type="radio" aria-label={HOME_ENTRIES[entry].label} name="personalize-entry" checked={preferredEntry === entry} onChange={() => chooseEntry(entry)} className="h-4 w-4 accent-cyan-400" />
            <span>{HOME_ENTRIES[entry].label}</span>
          </label>
        ))}
      </fieldset>
    </section>
  );
}

function PermissionsCard({ owner, profile, onChanged }: {
  owner: ResolvedOwner;
  profile: BodySignalProfile;
  onChanged: (message: string) => void;
}) {
  const [personalizationEnabled, setPersonalizationEnabled] = useState(profile.preferences.personalizationEnabled);
  const [permissions, setPermissions] = useState(profile.personalization);

  const commit = (nextEnabled: boolean, nextPermissions: typeof permissions) => {
    const result = updateProfile(owner, {
      preferences: { personalizationEnabled: nextEnabled, greetingEnabled: profile.preferences.greetingEnabled },
      personalization: nextPermissions,
    });
    if (result.status === 'ok') {
      onChanged(nextEnabled ? 'Personalization settings saved.' : 'Personalization is off. Home returns to its default order.');
    } else {
      setPersonalizationEnabled(profile.preferences.personalizationEnabled);
      setPermissions(profile.personalization);
    }
  };

  return (
    <section aria-labelledby="permissions-heading" className="space-y-4 rounded-2xl border border-white/10 bg-black/25 p-5">
      <div>
        <h2 id="permissions-heading" className="text-lg font-bold text-white">Personalization permissions</h2>
        <p className="text-xs text-slate-500">What BodySignal may use, and for what. Defaults are conservative.</p>
      </div>
      <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200">
        <span>Personalization on this device <span className="block text-xs text-slate-500">Master switch for ordering and AI context.</span></span>
        <input
          type="checkbox"
          checked={personalizationEnabled}
          onChange={(event) => {
            const next = event.target.checked;
            setPersonalizationEnabled(next);
            commit(next, permissions);
          }}
          className="h-5 w-5 accent-cyan-400"
        />
      </label>
      {PERMISSION_ROWS.map((row) => (
        <label key={row.key} className="flex min-h-11 items-start justify-between gap-3 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200">
          <span>{row.label} <span className="block text-xs text-slate-500">{row.detail}</span></span>
          <input
            type="checkbox"
            checked={permissions[row.key]}
            onChange={(event) => {
              const next = { ...permissions, [row.key]: event.target.checked };
              setPermissions(next);
              commit(personalizationEnabled, next);
            }}
            className="mt-1 h-5 w-5 accent-cyan-400"
          />
        </label>
      ))}
      <ResetPersonalizationButton owner={owner} onReset={(message) => { setPersonalizationEnabled(DEFAULT_PREFERENCES.personalizationEnabled); onChanged(message); }} />
    </section>
  );
}

function ResetPersonalizationButton({ owner, onReset }: {
  owner: ResolvedOwner;
  onReset: (message: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="min-h-11 self-start rounded-xl border border-rose-300/30 px-4 text-xs font-bold uppercase tracking-wider text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300">
        Reset personalization
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-xl border border-rose-300/30 p-3 text-sm text-slate-200">
      <p>Reset goals, focus, preferences, and permissions to defaults? Your name, assessment snapshots, journal, timeline, and saved messages are kept.</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            const result = resetPersonalization(owner);
            setConfirming(false);
            onReset(result.status === 'ok' ? 'Personalization reset. Your saved records were not touched.' : 'Could not reset personalization.');
          }}
          className="min-h-11 rounded-xl bg-rose-900 px-4 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
        >
          Reset
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="min-h-11 rounded-xl border border-white/15 px-4 text-xs text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          Cancel
        </button>
      </div>
    </div>
  );
}
