export type ScriptTone = 'soft' | 'direct' | 'vulnerable' | 'boundaried' | 'low-pressure' | 'repair-focused';
export type ScriptLength = 'quick' | 'full';
export interface SafeScriptTemplate { id: string; category: string; label: string; length: ScriptLength; tone: ScriptTone; text: string }
/** Optional follow-up for when a boundary is pushed back on. One per situation at most. */
export interface SafeScriptFollowUp { category: string; label: string; text: string }

interface SituationDef {
  id: string;
  label: string;
  tones: [ScriptTone, ScriptTone];
  quick: [string, string];
  full: [string, string];
  pushback?: string;
}

const SITUATIONS: SituationDef[] = [
  {
    id: 'reassurance', label: 'I need reassurance', tones: ['soft', 'direct'],
    quick: ['Quick check-in: are we okay?', 'Are we okay? I need a straight answer.'],
    full: ['Could you remind me where we stand? A little clarity would help.', 'I need reassurance about where we stand. Can we talk about it?'],
  },
  {
    id: 'space', label: 'I need space', tones: ['soft', 'boundaried'],
    quick: ['I need a little time. I’ll come back to this.', 'I’m taking space. I’ll reach out tomorrow if I’m ready.'],
    full: ['I care about this conversation, and I need some time to settle before I continue.', 'I’m taking space now. I’ll reach out tomorrow if I’m ready to continue.'],
  },
  {
    id: 'clarity', label: 'I need clarity', tones: ['direct', 'low-pressure'],
    quick: ['What do you mean by that?', 'When you have a moment — what did you mean?'],
    full: ['I’m not sure I understand. What do you mean by that?', 'When you have a moment, could you clarify what you meant?'],
  },
  {
    id: 'ignored', label: 'I feel ignored', tones: ['vulnerable', 'direct'],
    quick: ['I’ve been feeling disconnected. Can we talk?', 'I felt ignored when I didn’t hear back.'],
    full: ['I’ve been feeling disconnected and would like to talk about it without blaming either of us.', 'I felt ignored when I didn’t hear back. Can we agree on what to expect next time?'],
  },
  {
    id: 'apologize', label: 'I want to apologize', tones: ['repair-focused', 'direct'],
    quick: ['I’m sorry for ____.', 'I was wrong to ____. I’m sorry.'],
    full: ['I’m sorry for ____. I can see how it affected you. I want to understand and do differently.', 'I was wrong to ____. I’m sorry. I’ll ____ going forward.'],
  },
  {
    id: 'repair', label: 'I want to repair', tones: ['repair-focused', 'low-pressure'],
    quick: ['I want to repair this. Are you open to talking?', 'I’m open to repairing this when you are.'],
    full: ['I want to understand what hurt and see whether we can repair it together.', 'I’m open to talking about repair when we both have space for it.'],
  },
  {
    id: 'boundary', label: 'I need to set a boundary', tones: ['boundaried', 'direct'],
    quick: ['I’m not okay with that.', 'No. That doesn’t work for me.'],
    full: ['I’m not okay with ____. If it continues, I’m going to ____.', 'I care about us, and I need ____ to feel okay continuing this conversation.'],
    pushback: 'I’ve said what I need. I’m not debating it further.',
  },
  {
    id: 'say-no', label: 'I need to say no', tones: ['soft', 'direct'],
    quick: ['Thanks for asking — I can’t.', 'No, I’m not available for that.'],
    full: ['Thank you for asking. I’m not able to do that.', 'No, I’m not available for that.'],
    pushback: 'My answer is still no. I’m not going to explain it further.',
  },
  {
    id: 'overwhelmed', label: 'I’m overwhelmed', tones: ['vulnerable', 'low-pressure'],
    quick: ['I’m overloaded. I need to slow down.', 'I need a short pause. Let’s come back later.'],
    full: ['I’m overloaded right now and need to slow this conversation down.', 'I need a short pause. We can come back to this later.'],
  },
  {
    id: 'stop-conversation', label: 'I want to stop this conversation for now', tones: ['boundaried', 'direct'],
    quick: ['I’m stopping here for tonight.', 'I’m ending this conversation for now.'],
    full: ['I’m stopping this conversation now. I’m willing to revisit it when we can both speak respectfully.', 'I’m ending this conversation for now. Please don’t keep messaging me about it tonight.'],
    pushback: 'I’m pausing now. We can come back to the issue later.',
  },
  {
    id: 'return', label: 'I’m ready to return after space', tones: ['repair-focused', 'low-pressure'],
    quick: ['I’m ready to reconnect. How are you?', 'I’m available to talk again. Now or later?'],
    full: ['I’m ready to reconnect. I’d like to hear how that pause felt for you too.', 'I’m available to talk again. Would now or another time work better?'],
  },
  {
    id: 'end-contact', label: 'I want to end contact', tones: ['boundaried', 'direct'],
    quick: ['Please don’t contact me anymore.', 'Do not contact me again.'],
    full: ['I’m ending contact. Please don’t call, message, or visit me.', 'I do not want further contact. Please respect that.'],
    pushback: 'I’ve asked for no contact. Further messages will not get a reply.',
  },
  {
    id: 'interrupt', label: 'Stop interrupting me', tones: ['boundaried', 'direct'],
    quick: ['Please let me finish — then I’ll hear you out.', 'Stop. Let me finish what I’m saying.'],
    full: [
      'I want to hear what’s bothering you, and I need enough time to finish a thought too. If we keep interrupting each other, I’m going to pause the conversation. I can try again later tonight if we can each finish what we’re saying.',
      'I need to finish this thought before you respond. If interruptions keep happening, I’m pausing this conversation.',
    ],
    pushback: 'I’m pausing now. We can come back to the issue later.',
  },
  {
    id: 'sober-talk', label: 'I’ll talk when we’re both sober', tones: ['boundaried', 'direct'],
    quick: ['Not while we’ve been drinking. Tomorrow.', 'We’re not doing this drunk. We’ll talk sober.'],
    full: ['I’m not talking about this while either of us has been drinking. I’ll talk tomorrow when we’re both sober.', 'This conversation needs both of us sober. I’m stopping here, and we can revisit it tomorrow.'],
    pushback: 'I’m not changing my mind — sober, tomorrow, or not at all.',
  },
  {
    id: 'specific-time', label: 'I need a specific time to come back to this', tones: ['direct', 'low-pressure'],
    quick: ['Can we pick this up at 7?', 'I need a set time to revisit this — what about tomorrow evening?'],
    full: ['I need a specific time to come back to this. Does 7 tonight work, or is tomorrow evening better?', 'I can’t keep this open-ended. Let’s agree on a time to revisit it — I’m suggesting tomorrow at 7.'],
  },
  {
    id: 'own-part', label: 'I’m sorry for my part', tones: ['repair-focused', 'vulnerable'],
    quick: ['I’m sorry for my part in this.', 'I can see my part in this, and I’m sorry for it.'],
    full: ['I’m sorry for my part: ____. I can see how it landed, and I want to do differently with ____.', 'Looking back, my part was ____, and I’m sorry for the impact. I’d like to hear how it affected you.'],
  },
  {
    id: 'cant-take-on', label: 'I can’t take this on', tones: ['boundaried', 'direct'],
    quick: ['I can’t take that on right now.', 'That’s not something I can carry for you.'],
    full: ['I can’t take this on. I care about you, and I don’t have the capacity to carry this one.', 'I need to be honest: I can’t take that on. Here’s what I can do instead: ____.'],
    pushback: 'I’ve told you what I can and can’t do. Asking again won’t change my capacity.',
  },
  {
    id: 'follow-through', label: 'I need you to follow through', tones: ['direct', 'boundaried'],
    quick: ['I need you to do what you said you’d do.', 'You said you’d ____. I need that to happen.'],
    full: ['I need you to follow through on what you agreed to. Can you tell me when ____ will be done?', 'You agreed to ____, and it hasn’t happened. I need a clear plan, not another promise — what will you do, and by when?'],
    pushback: 'I’m not reopening what was agreed. I need the plan kept, or a new one we both say yes to.',
  },
  {
    id: 'logistics-only', label: 'Logistics only for now', tones: ['boundaried', 'low-pressure'],
    quick: ['Let’s keep this to logistics for now.', 'For now, I’m only available for practical matters.'],
    full: ['For now, I need us to keep this to logistics only — schedules, money, practical arrangements. I’ll let you know if that changes.', 'I’m limiting contact to logistics while I get steady: practical topics only, by message. Anything else can wait.'],
    pushback: 'I’m keeping this to logistics, as I said. I won’t be responding to anything outside that.',
  },
];

export const SAFE_SCRIPT_CATEGORIES = SITUATIONS.map(({ id, label }) => ({ id, label }));
export const SAFE_SCRIPT_TONES: ScriptTone[] = ['soft', 'direct', 'vulnerable', 'boundaried', 'low-pressure', 'repair-focused'];
export const SAFE_SCRIPT_LENGTHS: ScriptLength[] = ['quick', 'full'];
export const SAFE_SCRIPTS: SafeScriptTemplate[] = SITUATIONS.flatMap((s) =>
  (['quick', 'full'] as const).flatMap((length) =>
    s.tones.map((tone, i) => ({
      id: `${s.id}-${length}-${tone}`,
      category: s.id,
      label: s.label,
      length,
      tone,
      text: s[length][i],
    })),
  ),
);
export const SAFE_SCRIPT_FOLLOW_UPS: SafeScriptFollowUp[] = SITUATIONS.filter((s) => s.pushback).map((s) => ({
  category: s.id,
  label: `If they push back on “${s.label}”`,
  text: s.pushback as string,
}));

export function getSafeScript(category: string, tone: ScriptTone, length: ScriptLength = 'full'): SafeScriptTemplate | undefined {
  return SAFE_SCRIPTS.find((item) => item.category === category && item.tone === tone && item.length === length)
    ?? SAFE_SCRIPTS.find((item) => item.category === category && item.tone === tone);
}
export function getSafeScriptFollowUp(category: string): SafeScriptFollowUp | undefined {
  return SAFE_SCRIPT_FOLLOW_UPS.find((item) => item.category === category);
}
export function getTonesForCategory(category: string): ScriptTone[] {
  const tones = SAFE_SCRIPTS.filter((item) => item.category === category).map((item) => item.tone);
  return [...new Set(tones)];
}
