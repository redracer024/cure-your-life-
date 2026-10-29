import type {
  BodySignalObservation,
  JournalConnectionSnapshot,
  JournalEntryContext,
  JournalEntryType,
  JournalQuestionSnapshot,
  JournalSource,
} from './types/journal';

export type {
  BodySignalObservation,
  ConnectionCandidate,
  ConnectionCertainty,
  ConnectionTargetType,
  JournalConnectionSnapshot,
  JournalEntryContext,
  JournalEntryType,
  JournalQuestionSnapshot,
  JournalResponseType,
  JournalSource,
  JournalSourceType,
} from './types/journal';

export interface MedicalSafety {
  critical_alerts: string[];
  seek_immediate_care_if: string[];
  schedule_care_if: string[];
  self_care_allowed_if: string;
  do_not_ignore: string;
  disclaimer: string;
}

export interface Ailment {
  structuredContent?: any;
  id: string;
  name: string;
  category: string;
  emotionalRoot: string;
  metaphor: string;
  physiologicalDescription: string;
  sarcasticAdvice: string;
  mindfulnessPrompts: string[];
  physicalTherapyTip: string;
  // Expanded Premium Fields
  tags?: string[];
  riskLevel?: 'Low' | 'Moderate' | 'Medical monitoring recommended';
  tones?: {
    clinical: {
      mechanism: string;
      protocol: string[];
      citations: string[];
    };
    witty: {
      metaphorTitle: string;
      metaphorText: string;
      wittyAdvice: string;
      visualWarehouseDescription?: string;
    };
    brutal: {
      realityCheck: string;
      protocolTitle: string;
      protocolSteps: string[];
    };
  };
  medical_safety?: MedicalSafety;
}

export interface SymptomAnalysisResponse {
  analysisContractVersion?: string;
  medical?: {
    possibleMedicalContext: string;
    redFlags: string[];
    whenToSeekCare: string;
    uncertainty: string;
  };
  mindBody?: {
    evidenceLevel: string;
    possibleContributors: string[];
    symptomAmplifiers: string[];
    behavioralFactors: string[];
    noKnownEmotionalCause: boolean;
  };
  reflection?: {
    somaticQuestions: string[];
    relationshipQuestions: string[];
    behavioralQuestions: string[];
    optionalPractices: string[];
  };
  traditional?: {
    framework: string;
    proposedMeaningOrCause: string;
    attribution: string;
    evidenceStatus: string;
  };
  claimBoundaries?: string[];
  emotionalRoot: string;
  physiologicalDescription: string;
  sarcasticReview: string;
  mindfulnessPrompts: string[];
  practicalTips: string[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isAnalysis?: boolean;
  analysisData?: SymptomAnalysisResponse;
}

export interface DailyPrompt {
  id: string;
  prompt: string;
  category: string;
  reflectionQuestion: string;
  sarcasticQuote: string;
}

export interface SomaticJournalEntry {
  id: string;
  date: string;
  physicalSymptom: string;
  emotionalState: string;
  descriptionOfDay: string;
  potentialConnection?: string;
  sarcasticReview?: string;
  intensity: number;
  reflectionPrompt?: string;
  reflectionResponse?: string;
  sourcePatternId?: string;
  sourcePatternName?: string;

  // ── Connected Exploration observation model (Parts IV–V, XI, XXXIV) ───────
  // All optional: entries written before this model behave as legacy somatic
  // check-ins. See src/types/journal.ts for the canonical types and the
  // no-causal-claim invariant on BodySignalObservation.
  /** Absent on legacy entries (treated as 'somatic-checkin'). */
  entryType?: JournalEntryType;
  /** Stable ISO creation time (used for observation clustering windows). */
  createdAt?: string;
  /** Stable ISO last update time when an observation is extended. */
  updatedAt?: string;
  /** Free text / note belonging to this observation (freeform entries, cluster notes). */
  text?: string;
  /** Where the user was when this observation was saved (the door they entered through). */
  source?: JournalSource;
  /** One or more question answers captured in this observation cluster. */
  questions?: JournalQuestionSnapshot[];
  /** Optional context tags for the moment. */
  context?: JournalEntryContext;
  /** Body observations attached to this entry — observations only, never causal claims. */
  bodySignals?: BodySignalObservation[];
  /** Versioned AI connection candidates (optional; saving never requires AI). */
  aiConnections?: JournalConnectionSnapshot[];
  /** Connection target ids the user marked "Not relevant". Dismissal is feedback, never denial. */
  dismissedConnections?: string[];
  /** Groups answers/notices captured in one user moment into a single observation card. */
  clusterId?: string;
}

export type { CurrentSignal, CurrentSignalPatch, SignalStatus, CreateCurrentSignalInput } from './types/currentSignal';
