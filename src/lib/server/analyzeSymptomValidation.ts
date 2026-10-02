// Strict validation for the /api/analyze-symptom route.
//
// Request side: the body is untrusted. Every accepted field is type-checked,
// trimmed, length-capped, and shape-constrained before it reaches a prompt.
// Arrays/objects are rejected where a string is expected; unknown extra fields
// are ignored rather than forwarded.
//
// Response side: model output is untrusted too. JSON.parse success is not
// validation. Everything the UI can receive passes through
// validateAnalysisResponse first; malformed output becomes a safe application
// error, never plausible-looking medical content.

export const ANALYSIS_REQUEST_LIMITS = {
  symptomMaxLength: 2000,
  habitsMaxLength: 4000,
  sourceEnum: ['journal', 'decoder'] as const,
  contractVersions: ['bodysignal-analysis-v2'] as const,
} as const;

export const ANALYSIS_RESPONSE_LIMITS = {
  textFieldMaxLength: 4000,
  arrayFieldMaxItems: 12,
  arrayItemMaxLength: 600,
  boundaryItemMaxLength: 800,
  contractVersions: ['bodysignal-analysis-v2'] as const,
  evidenceLevels: [
    'established/well-supported',
    'plausible/indirect',
    'uncertain/emerging',
    'not supported',
  ] as const,
  traditionalEvidenceStatuses: [
    'symbolic/traditional only',
    'not included',
    'uncertain/emerging',
  ] as const,
} as const;

export type AnalysisRequestValidation =
  | { ok: true; value: ValidatedAnalysisRequest }
  | { ok: false; error: string };

export interface ValidatedAnalysisRequest {
  symptom: string;
  habits: string;
  source: 'journal' | 'decoder';
  analysisContractVersion: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateStringField(
  value: unknown,
  field: string,
  maxLength: number,
  required: boolean,
): { ok: true; value: string } | { ok: false; error: string } {
  if (value === undefined || value === null) {
    if (required) return { ok: false, error: `${field} is required.` };
    return { ok: true, value: '' };
  }
  if (typeof value !== 'string') {
    return { ok: false, error: `${field} must be a string.` };
  }
  const trimmed = value.trim();
  if (required && trimmed.length === 0) {
    return { ok: false, error: `${field} is required.` };
  }
  if (trimmed.length > maxLength) {
    return { ok: false, error: `${field} must be at most ${maxLength} characters.` };
  }
  return { ok: true, value: trimmed };
}

export function validateAnalysisRequest(body: unknown): AnalysisRequestValidation {
  if (!isPlainObject(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const symptom = validateStringField(body.symptom, 'symptom', ANALYSIS_REQUEST_LIMITS.symptomMaxLength, true);
  if (symptom.ok === false) return symptom;

  const habits = validateStringField(body.habits, 'habits', ANALYSIS_REQUEST_LIMITS.habitsMaxLength, false);
  if (habits.ok === false) return habits;

  let source: 'journal' | 'decoder' = 'decoder';
  if (body.source !== undefined) {
    if (typeof body.source !== 'string' || !(ANALYSIS_REQUEST_LIMITS.sourceEnum as readonly string[]).includes(body.source)) {
      return { ok: false, error: 'source must be "journal" or "decoder".' };
    }
    source = body.source as 'journal' | 'decoder';
  }

  let analysisContractVersion: string = ANALYSIS_REQUEST_LIMITS.contractVersions[0];
  if (body.analysisContractVersion !== undefined) {
    if (typeof body.analysisContractVersion !== 'string') {
      return { ok: false, error: 'analysisContractVersion must be a string.' };
    }
    if (!(ANALYSIS_REQUEST_LIMITS.contractVersions as readonly string[]).includes(body.analysisContractVersion)) {
      return { ok: false, error: 'Unsupported analysisContractVersion.' };
    }
    analysisContractVersion = body.analysisContractVersion;
  }

  // Optional legacy field: an allowlist of the input keys the client used.
  if (body.includedFields !== undefined) {
    if (!Array.isArray(body.includedFields)) {
      return { ok: false, error: 'includedFields must be an array.' };
    }
    const allowed = new Set(['physicalSymptom', 'emotionalState', 'descriptionOfDay']);
    if (
      body.includedFields.length > 8 ||
      !body.includedFields.every((entry) => typeof entry === 'string' && allowed.has(entry))
    ) {
      return { ok: false, error: 'includedFields contains unsupported entries.' };
    }
  }

  return {
    ok: true,
    value: {
      symptom: symptom.value,
      habits: habits.value,
      source,
      analysisContractVersion,
    },
  };
}

// ---------------------------------------------------------------------------
// Response boundary
// ---------------------------------------------------------------------------

export interface ValidatedAnalysisResponse {
  analysisContractVersion: string;
  medical: {
    possibleMedicalContext: string;
    redFlags: string[];
    whenToSeekCare: string;
    uncertainty: string;
  };
  mindBody: {
    evidenceLevel: string;
    possibleContributors: string[];
    symptomAmplifiers: string[];
    behavioralFactors: string[];
    noKnownEmotionalCause: boolean;
  };
  reflection: {
    somaticQuestions: string[];
    relationshipQuestions: string[];
    behavioralQuestions: string[];
    optionalPractices: string[];
  };
  traditional: {
    framework: string;
    proposedMeaningOrCause: string;
    attribution: string;
    evidenceStatus: string;
  };
  claimBoundaries: string[];
  emotionalRoot: string;
  physiologicalDescription: string;
  sarcasticReview: string;
  mindfulnessPrompts: string[];
  practicalTips: string[];
}

export type AnalysisResponseValidation =
  | { ok: true; value: ValidatedAnalysisResponse }
  | { ok: false; error: string };

function sanitizeText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function sanitizeTextArray(value: unknown, maxItems: number, itemMaxLength: number): string[] | null {
  if (!Array.isArray(value)) return null;
  if (value.length > maxItems) return null;
  const out: string[] = [];
  for (const entry of value) {
    const text = sanitizeText(entry, itemMaxLength);
    if (text === null) return null;
    out.push(text);
  }
  return out;
}

/**
 * Validates model output shape. Only known fields survive; anything missing or
 * mistyped fails validation outright rather than being coerced. The validated
 * value is a fresh object, so unknown provider extras never reach the UI.
 */
export function validateAnalysisResponse(input: unknown): AnalysisResponseValidation {
  let parsed: unknown = input;
  if (typeof input === 'string') {
    try {
      parsed = JSON.parse(input);
    } catch {
      return { ok: false, error: 'Model output was not valid JSON.' };
    }
  }
  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Model output was not a JSON object.' };
  }

  const limits = ANALYSIS_RESPONSE_LIMITS;

  if (
    typeof parsed.analysisContractVersion !== 'string' ||
    !(limits.contractVersions as readonly string[]).includes(parsed.analysisContractVersion)
  ) {
    return { ok: false, error: 'Model output has an unsupported analysisContractVersion.' };
  }

  const medical = parsed.medical;
  if (!isPlainObject(medical)) return { ok: false, error: 'Model output is missing medical.' };
  const possibleMedicalContext = sanitizeText(medical.possibleMedicalContext, limits.textFieldMaxLength);
  const redFlags = sanitizeTextArray(medical.redFlags, limits.arrayFieldMaxItems, limits.arrayItemMaxLength);
  const whenToSeekCare = sanitizeText(medical.whenToSeekCare, limits.textFieldMaxLength);
  const uncertainty = sanitizeText(medical.uncertainty, limits.textFieldMaxLength);
  if (!possibleMedicalContext || !redFlags || !whenToSeekCare || !uncertainty) {
    return { ok: false, error: 'Model output medical fields are malformed.' };
  }

  const mindBody = parsed.mindBody;
  if (!isPlainObject(mindBody)) return { ok: false, error: 'Model output is missing mindBody.' };
  const evidenceLevel = sanitizeText(mindBody.evidenceLevel, 200);
  const possibleContributors = sanitizeTextArray(mindBody.possibleContributors, limits.arrayFieldMaxItems, limits.arrayItemMaxLength);
  const symptomAmplifiers = sanitizeTextArray(mindBody.symptomAmplifiers, limits.arrayFieldMaxItems, limits.arrayItemMaxLength);
  const behavioralFactors = sanitizeTextArray(mindBody.behavioralFactors, limits.arrayFieldMaxItems, limits.arrayItemMaxLength);
  if (
    !evidenceLevel ||
    !(limits.evidenceLevels as readonly string[]).includes(evidenceLevel) ||
    !possibleContributors ||
    !symptomAmplifiers ||
    !behavioralFactors ||
    typeof mindBody.noKnownEmotionalCause !== 'boolean'
  ) {
    return { ok: false, error: 'Model output mindBody fields are malformed.' };
  }

  const reflection = parsed.reflection;
  if (!isPlainObject(reflection)) return { ok: false, error: 'Model output is missing reflection.' };
  const somaticQuestions = sanitizeTextArray(reflection.somaticQuestions, limits.arrayFieldMaxItems, limits.arrayItemMaxLength);
  const relationshipQuestions = sanitizeTextArray(reflection.relationshipQuestions, limits.arrayFieldMaxItems, limits.arrayItemMaxLength);
  const behavioralQuestions = sanitizeTextArray(reflection.behavioralQuestions, limits.arrayFieldMaxItems, limits.arrayItemMaxLength);
  const optionalPractices = sanitizeTextArray(reflection.optionalPractices, limits.arrayFieldMaxItems, limits.arrayItemMaxLength);
  if (!somaticQuestions || !relationshipQuestions || !behavioralQuestions || !optionalPractices) {
    return { ok: false, error: 'Model output reflection fields are malformed.' };
  }

  const traditional = parsed.traditional;
  if (!isPlainObject(traditional)) return { ok: false, error: 'Model output is missing traditional.' };
  const framework = sanitizeText(traditional.framework, limits.textFieldMaxLength);
  const proposedMeaningOrCause = sanitizeText(traditional.proposedMeaningOrCause, limits.textFieldMaxLength);
  const attribution = sanitizeText(traditional.attribution, limits.textFieldMaxLength);
  const evidenceStatus = sanitizeText(traditional.evidenceStatus, 200);
  if (
    !framework ||
    !proposedMeaningOrCause ||
    !attribution ||
    !evidenceStatus ||
    !(limits.traditionalEvidenceStatuses as readonly string[]).includes(evidenceStatus)
  ) {
    return { ok: false, error: 'Model output traditional fields are malformed.' };
  }

  const claimBoundaries = sanitizeTextArray(parsed.claimBoundaries, limits.arrayFieldMaxItems, limits.boundaryItemMaxLength);
  if (!claimBoundaries) return { ok: false, error: 'Model output claimBoundaries are malformed.' };

  const emotionalRoot = sanitizeText(parsed.emotionalRoot, limits.textFieldMaxLength);
  const physiologicalDescription = sanitizeText(parsed.physiologicalDescription, limits.textFieldMaxLength);
  const sarcasticReview = sanitizeText(parsed.sarcasticReview, limits.textFieldMaxLength);
  const mindfulnessPrompts = sanitizeTextArray(parsed.mindfulnessPrompts, limits.arrayFieldMaxItems, limits.arrayItemMaxLength);
  const practicalTips = sanitizeTextArray(parsed.practicalTips, limits.arrayFieldMaxItems, limits.arrayItemMaxLength);
  if (!emotionalRoot || !physiologicalDescription || !sarcasticReview || !mindfulnessPrompts || !practicalTips) {
    return { ok: false, error: 'Model output legacy summary fields are malformed.' };
  }

  // Rebuild explicitly: unknown top-level keys from the provider are dropped.
  return {
    ok: true,
    value: {
      analysisContractVersion: parsed.analysisContractVersion,
      medical: { possibleMedicalContext, redFlags, whenToSeekCare, uncertainty },
      mindBody: {
        evidenceLevel,
        possibleContributors,
        symptomAmplifiers,
        behavioralFactors,
        noKnownEmotionalCause: mindBody.noKnownEmotionalCause,
      },
      reflection: { somaticQuestions, relationshipQuestions, behavioralQuestions, optionalPractices },
      traditional: { framework, proposedMeaningOrCause, attribution, evidenceStatus },
      claimBoundaries,
      emotionalRoot,
      physiologicalDescription,
      sarcasticReview,
      mindfulnessPrompts,
      practicalTips,
    },
  };
}
