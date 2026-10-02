import { RELATIONSHIP_TYPES, type RelationshipType } from './personContext';
export type { RelationshipType } from './personContext';

export const MESSAGE_LAB_CONTRACT_VERSION = 'bodysignal-message-lab-v1' as const;
export const MESSAGE_MAX_LENGTH = 6000;
export const MESSAGE_CONTEXT_MAX_LENGTH = 1200;

export type MessageDirection = 'outgoing' | 'incoming';
export type RewriteMode = 'keep-voice' | 'softer' | 'more-direct' | 'shorter' | 'boundary-focused' | 'repair-focused' | 'vulnerable-clear' | 'lower-pressure' | 'none';
export const REWRITE_MODES: readonly RewriteMode[] = ['keep-voice', 'softer', 'more-direct', 'shorter', 'boundary-focused', 'repair-focused', 'vulnerable-clear', 'lower-pressure', 'none'];
export const MESSAGE_CUE_IDS = [
  'guilt-leverage', 'shame-leverage', 'responsibility-reversal', 'denial-of-stated-fact', 'minimization', 'invalidation',
  'blame-shifting', 'threat-or-punishment', 'coercive-demand', 'moving-goalposts', 'contradiction', 'evasion', 'false-dilemma',
  'devaluation', 'idealization-devaluation-shift', 'darvo-like-sequence', 'gaslighting-like-wording', 'boundary-disregard',
  'empathy-accountability-absence', 'mind-reading', 'catastrophizing', 'reassurance-seeking', 'repeated-reassurance-demand',
  'attachment-activation', 'over-explaining', 'protest-behavior', 'pressure-or-urgency', 'repair-attempt', 'accountability',
  'clear-request', 'directness', 'ambiguity', 'distancing', 'defensiveness', 'flooding-or-intensity', 'withdrawal-pressure',
] as const;
export type MessageCueId = typeof MESSAGE_CUE_IDS[number];

export interface MessageLabRequest {
  direction: MessageDirection;
  message: string;
  context?: string;
  personId?: string;
  relationshipType?: RelationshipType;
  rewriteMode?: RewriteMode;
}

export interface MessageCue {
  id: MessageCueId;
  evidence: string;
  note: string;
}

export interface MessageLabAnalysis {
  contractVersion: typeof MESSAGE_LAB_CONTRACT_VERSION;
  summary: string;
  observedCommunication: string[];
  possibleInterpretations: string[];
  clearOrConstructive: string[];
  communicationChallenges: string[];
  attachmentOrActivationCues: MessageCue[];
  pressureOrConflictCues: MessageCue[];
  ambiguityOrContradictions: string[];
  safetyContext: { present: boolean; note: string };
  cannotDetermine: string[];
  rewriteOptions: Array<{ mode: Exclude<RewriteMode, 'none'>; text: string }>;
}

export type MessageLabValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function boundedString(value: unknown, max: number, allowEmpty = false): value is string {
  return typeof value === 'string' && value.length <= max && (allowEmpty || value.trim().length > 0);
}

const PERSON_ID_RE = /^[a-zA-Z0-9_-]{8,80}$/;

export function validateMessageLabRequest(input: unknown): MessageLabValidationResult<MessageLabRequest> {
  if (!isPlainObject(input)) return { ok: false, error: 'Request must be an object.' };
  if (input.direction !== 'outgoing' && input.direction !== 'incoming') return { ok: false, error: 'Direction must be outgoing or incoming.' };
  if (!boundedString(input.message, MESSAGE_MAX_LENGTH) || input.message.trim().length === 0) return { ok: false, error: 'Message text is required and must be within the length limit.' };
  if (input.context !== undefined && !boundedString(input.context, MESSAGE_CONTEXT_MAX_LENGTH, true)) return { ok: false, error: 'Context must be a string within the length limit.' };
  if (input.personId !== undefined && (typeof input.personId !== 'string' || !PERSON_ID_RE.test(input.personId))) return { ok: false, error: 'Person id is invalid.' };
  if (input.relationshipType !== undefined && !(RELATIONSHIP_TYPES as readonly unknown[]).includes(input.relationshipType)) return { ok: false, error: 'Relationship type is invalid.' };
  if (input.rewriteMode !== undefined && !(REWRITE_MODES as readonly unknown[]).includes(input.rewriteMode)) return { ok: false, error: 'Rewrite mode is invalid.' };
  if (input.direction === 'incoming' && input.rewriteMode !== undefined && input.rewriteMode !== 'none') return { ok: false, error: 'Rewrite modes are only available for outgoing messages.' };
  return { ok: true, value: {
    direction: input.direction as MessageDirection,
    message: input.message,
    ...(typeof input.context === 'string' && input.context.trim() ? { context: input.context } : {}),
    ...(typeof input.personId === 'string' ? { personId: input.personId } : {}),
    ...(typeof input.relationshipType === 'string' ? { relationshipType: input.relationshipType as RelationshipType } : {}),
    ...(typeof input.rewriteMode === 'string' ? { rewriteMode: input.rewriteMode as RewriteMode } : {}),
  } };
}

function stringArray(value: unknown, maxItems = 12): value is string[] {
  return Array.isArray(value) && value.length <= maxItems && value.every((item) => boundedString(item, 900));
}

function cues(value: unknown): value is MessageCue[] {
  return Array.isArray(value) && value.length <= 16 && value.every((item) => isPlainObject(item) &&
    (MESSAGE_CUE_IDS as readonly unknown[]).includes(item.id) && boundedString(item.evidence, 500) && boundedString(item.note, 700));
}

export function validateMessageLabAnalysis(input: unknown, direction: MessageDirection): MessageLabValidationResult<MessageLabAnalysis> {
  if (!isPlainObject(input) || input.contractVersion !== MESSAGE_LAB_CONTRACT_VERSION) return { ok: false, error: 'Analysis version is invalid.' };
  const requiredArrays = ['observedCommunication', 'possibleInterpretations', 'clearOrConstructive', 'communicationChallenges', 'ambiguityOrContradictions', 'cannotDetermine'] as const;
  if (!boundedString(input.summary, 1400) || !requiredArrays.every((key) => stringArray(input[key])) || !cues(input.attachmentOrActivationCues) || !cues(input.pressureOrConflictCues)) return { ok: false, error: 'Analysis content is malformed.' };
  if (!isPlainObject(input.safetyContext) || typeof input.safetyContext.present !== 'boolean' || !boundedString(input.safetyContext.note, 700, true)) return { ok: false, error: 'Safety context is malformed.' };
  if (!Array.isArray(input.rewriteOptions) || input.rewriteOptions.length > 8 || !input.rewriteOptions.every((rewrite) => isPlainObject(rewrite) && REWRITE_MODES.includes(rewrite.mode as RewriteMode) && rewrite.mode !== 'none' && boundedString(rewrite.text, MESSAGE_MAX_LENGTH))) return { ok: false, error: 'Rewrite options are malformed.' };
  const rewrites = direction === 'outgoing' ? input.rewriteOptions : [];
  return { ok: true, value: {
    contractVersion: MESSAGE_LAB_CONTRACT_VERSION,
    summary: input.summary as string,
    observedCommunication: input.observedCommunication as string[],
    possibleInterpretations: input.possibleInterpretations as string[],
    clearOrConstructive: input.clearOrConstructive as string[],
    communicationChallenges: input.communicationChallenges as string[],
    attachmentOrActivationCues: input.attachmentOrActivationCues as MessageCue[],
    pressureOrConflictCues: input.pressureOrConflictCues as MessageCue[],
    ambiguityOrContradictions: input.ambiguityOrContradictions as string[],
    safetyContext: input.safetyContext as { present: boolean; note: string },
    cannotDetermine: input.cannotDetermine as string[],
    rewriteOptions: rewrites,
  } };
}

export function likelySafetyContext(message: string): { present: boolean; note: string } {
  const normalized = message.toLowerCase();
  const patterns: Array<[RegExp, string]> = [
    [/\b(kill you|hurt you|i will find you|you cannot leave|won't let you leave|blocked the door|locked you in|stalking you)\b/, 'The text includes a direct threat, restriction of movement, stalking, or violence cue. Prioritize immediate safety and local support; this text alone cannot verify what happened or the sender’s intent.'],
    [/\b(if you leave|if you don't come back|if you end this).{0,80}\b(kill myself|hurt myself|end my life)\b/, 'The text links self-harm language to compliance or staying. Treat the safety risk seriously and involve emergency or crisis support; you are not solely responsible for managing another person’s immediate risk.'],
    [/\b(too drunk to drive|passed out drunk|can't wake|overdose|took too many pills)\b/, 'The text may indicate immediate intoxication or overdose danger. Seek urgent local medical or emergency help rather than treating this as an attachment pattern.'],
  ];
  const found = patterns.find(([pattern]) => pattern.test(normalized));
  return found ? { present: true, note: found[1] } : { present: false, note: '' };
}

export function enforceMessageSafetyContext(analysis: MessageLabAnalysis, message: string): MessageLabAnalysis {
  const detected = likelySafetyContext(message);
  return detected.present ? { ...analysis, safetyContext: detected } : analysis;
}
