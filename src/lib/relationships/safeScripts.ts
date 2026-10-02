export type ScriptTone = 'soft' | 'direct' | 'vulnerable' | 'boundaried' | 'low-pressure' | 'repair-focused';
export interface SafeScriptTemplate { id: string; category: string; label: string; tone: ScriptTone; text: string }
const entries: Array<[string,string,string,string,string,string]> = [
['reassurance','I need reassurance','soft','Could you remind me where we stand? A little clarity would help.','direct','I need reassurance about where we stand. Can we talk about it?'],
['space','I need space','soft','I care about this conversation, and I need some time to settle before I continue.','boundaried','I’m taking space now. I’ll reach out tomorrow if I’m ready to continue.'],
['clarity','I need clarity','direct','I’m not sure I understand. What do you mean by that?','low-pressure','When you have a moment, could you clarify what you meant?'],
['ignored','I feel ignored','vulnerable','I’ve been feeling disconnected and would like to talk about it without blaming either of us.','direct','I felt ignored when I didn’t hear back. Can we agree on what to expect next time?'],
['apologize','I want to apologize','repair-focused','I’m sorry for ____. I can see how it affected you. I want to understand and do differently.','direct','I was wrong to ____. I’m sorry. I’ll ____ going forward.'],
['repair','I want to repair','repair-focused','I want to understand what hurt and see whether we can repair it together.','low-pressure','I’m open to talking about repair when we both have space for it.'],
['boundary','I need to set a boundary','boundaried','I’m not okay with ____. If it continues, I’m going to ____.','soft','I care about us, and I need ____ to feel okay continuing this conversation.'],
['say-no','I need to say no','soft','Thank you for asking. I’m not able to do that.','direct','No, I’m not available for that.'],
['overwhelmed','I’m overwhelmed','vulnerable','I’m overloaded right now and need to slow this conversation down.','low-pressure','I need a short pause. We can come back to this later.'],
['stop-conversation','I want to stop this conversation for now','boundaried','I’m stopping this conversation now. I’m willing to revisit it when we can both speak respectfully.','direct','I’m ending this conversation for now. Please don’t keep messaging me about it tonight.'],
['return','I’m ready to return after space','repair-focused','I’m ready to reconnect. I’d like to hear how that pause felt for you too.','low-pressure','I’m available to talk again. Would now or another time work better?'],
['end-contact','I want to end contact','boundaried','I’m ending contact. Please don’t call, message, or visit me.','direct','I do not want further contact. Please respect that.'],
];
export const SAFE_SCRIPT_CATEGORIES = entries.map(([id,label])=>({id,label}));
export const SAFE_SCRIPT_TONES: ScriptTone[] = ['soft','direct','vulnerable','boundaried','low-pressure','repair-focused'];
export const SAFE_SCRIPTS: SafeScriptTemplate[] = entries.flatMap(([id,label,toneA,textA,toneB,textB])=>[{id:`${id}-${toneA}`,category:id,label,tone:toneA as ScriptTone,text:textA},{id:`${id}-${toneB}`,category:id,label,tone:toneB as ScriptTone,text:textB}]);
export function getSafeScript(category: string,tone: ScriptTone): SafeScriptTemplate | undefined {return SAFE_SCRIPTS.find((item)=>item.category===category&&item.tone===tone);}
