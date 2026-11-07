import type { MediaProgressPolicy } from '../lib/media/progressPolicy';

export interface PatternSubPattern {
  id?: string;
  name: string;
  description?: string;
  summary?: string;
  coreMechanism?: string;
  commonSigns?: string[];
  commonTriggers?: string[];
  protectivePurpose?: string;
  currentCost?: string;
  whatItIsNot?: string[];
  reflectionPrompts?: string[];
  relatedResponseIds?: string[];
  safetyNote?: string;
}

export interface PatternPairing {
  pairedPatternId: string;
  pairsWith: string;
  looksLike: string;
}

export interface PatternProfile {
  mainMetaphor?: string;
  narrativeAnalogy?: string;
  paragraphs: string[];
}

export interface PatternResetProtocol {
  title?: string;
  steps: string[];
}

export interface PatternBoundaryPractice {
  title?: string;
  items: string[];
}

export interface SomaticJungianArchetype {
  name: string;
  items: string[];
}

export interface SomaticContext {
  jungianArchetypes?: SomaticJungianArchetype[];
  additionalItems?: string[];
}

export interface MindMapBranchConfig {
  /** Key of the branch to customize */
  key: string;
  /** Custom label to display */
  label?: string;
  /** Whether to show this branch */
  show?: boolean;
}

export interface MindMapBranch {
  id: string;
  label: string;
  description?: string;
  children?: MindMapBranch[];
}

export interface MindMapConfig {
  /** Custom labels for branches */
  branchLabels?: {
    coreProfile?: string;
    coreBeliefs?: string;
    protectiveStrategies?: string;
    bodyThemes?: string;
    somaticManifestations?: string;
    emotionalSignature?: string;
    subPatterns?: string;
    behavioralSubPatterns?: string;
    origins?: string;
    relationshipPattern?: string;
    relationshipPatterns?: string;
    patternPairings?: string;
    resetProtocol?: string;
    somaticContext?: string;
    deeperContext?: string;
    linkedSymptoms?: string;
    [key: string]: string | undefined;
  };
  /** Custom ordering of branch keys (branches not listed appear at end in default order) */
  branchOrder?: string[];
  /** Branches to hide entirely */
  hideBranches?: string[];
  /** Custom nested branch structures */
  branches?: {
    [key: string]: {
      children: MindMapBranch[];
    };
  };
}

export interface PatternLoopStage {
  stage: string;
  label: string;
  value: string;
}

export interface DayInLifeEntry {
  timeLabel: string;
  title: string;
  narrative: string;
}

export interface RelationshipLens {
  context: string;
  title: string;
  description: string;
}

export interface NervousSystemProfile {
  defaultResponse: string;
  threatScan: string;
  activationSigns: string[];
  shutdownSigns: string[];
  bodyHoldingPatterns: string[];
  regulationNeeds: string[];
}

export interface WisdomPerspective {
  id: string;
  label: string;
  question: string;
  content: string;
  reflection: string;
}

export interface RecoveryStage {
  stage: number;
  title: string;
  goal: string;
  description: string;
  practice: string;
}

export interface PatternGenreEntryPoint {
  /** Genre id from the handbook genre projection (e.g. 'caretaking-approval'). */
  genreId: string;
  /** Editorial number shown on the card, as authored in the manuscript. */
  genreNumber: number;
  /** Human-readable genre title (e.g. 'Caretaking & Approval'). */
  genreTitle: string;
  /** Card heading (e.g. '2 · Caretaking & Approval'). */
  heading: string;
  /** Pointer copy naming the sections this genre should start with. */
  body: string;
  /**
   * Panel section this card opens and scrolls to. Must match a section key
   * in PatternDetailPanel; unknown values render nothing.
   */
  targetSection: string;
}

export interface PatternVisualAsset {
  src: string;
  title: string;
  description?: string;
}

export interface PatternAudioOverview {
  src: string;
  title?: string;
  /** Human-readable duration label, as authored (e.g. "22:45"). */
  duration?: string;
  /**
   * Machine-readable duration, when it is known ahead of time. Optional: the
   * player falls back to the audio element's own metadata.
   */
  durationSeconds?: number;
  /**
   * Explicit progress policy override. Narrated pattern overviews default to
   * `resume` (they are long-form teaching); set `restart` or `none` for a short
   * overview that should not accumulate resume state.
   */
  progressPolicy?: MediaProgressPolicy;
}

export type PatternAudioOverviews = PatternAudioOverview[];

export interface PatternEntry {
  id: string;
  name: string;
  quizKey?: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
  category: 'core' | 'sub';
  rootPatterns?: string[];
  shortDescription: string;
  coreBelief: string;
  coreBeliefs?: string[];
  protectiveStrategy: string;
  emotionalSignature: string[];
  relationshipPattern: string;
  bodyThemes: string;
  commonLinkedSymptoms: string[];
  subPatterns: PatternSubPattern[];
  whereItOftenStarts: string[];
  howItProtectsYou: string;
  howItHurtsYouNow: string;
  seriousProfile: string[];
  wittyProfile: PatternProfile;
  brutalProfile: string[];
  resetProtocol: PatternResetProtocol;
  resetProtocolLabel?: string;
  boundaryPractice: PatternBoundaryPractice;
  journalPrompts: string[];
  quizAnswerPhrases: string[];
  patternPairings: PatternPairing[];
  somaticContext?: SomaticContext;
  mindMapConfig?: MindMapConfig;
  safetyGuardrail: string;
  color: string;
  glowColor: string;
  // Extended prototype fields (Martyr first)
  patternLoop?: PatternLoopStage[];
  strengths?: string[];
  whatItIsNot?: string[];
  dayInTheLife?: DayInLifeEntry[];
  innerMonologue?: string[];
  patternVoice?: string[];
  relationshipLenses?: RelationshipLens[];
  nervousSystemProfile?: NervousSystemProfile;
  wisdomPerspectives?: WisdomPerspective[];
  recoveryRoadmap?: RecoveryStage[];
  originalQuotes?: string[];
  // Genre entry points ("Where this shows up"): cards on the article that open
  // and scroll to the matching section. Presence-gated in the renderer —
  // patterns without this field render exactly as before.
  genreEntryPoints?: PatternGenreEntryPoint[];
  // Body map split fields
  stressAndBody?: string[];
  symbolicBodyMap?: { area: string; meaning: string }[];
  // Visual assets (infographics, diagrams, etc.)
  visualAssets?: PatternVisualAsset[];
  // Audio overviews (narrated pattern summaries)
  audioOverviews?: PatternAudioOverviews;
}
