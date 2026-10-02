import type { MedicalSafety } from '../types';

export interface AilmentCore {
  id: string;
  name: string;
  category: string;
  emotionalRoot?: string;
  metaphor?: string;
  physiologicalDescription?: string;
  sarcasticAdvice?: string;
  mindfulnessPrompts?: string[];
  physicalTherapyTip?: string;
  riskLevel?: 'Low' | 'Moderate' | 'Medical monitoring recommended';
  tags?: string[];
}

export interface LateralSide {
  heading?: string;
  medical?: string[];
  symbolicThemes?: string[];
  prompts?: string[];
}

export interface LateralitySection {
  sharedOverview?: string;
  sharedSafetyNote?: string;
  left?: LateralSide;
  right?: LateralSide;
}

/** Optional side-specific content inside an interpretation tone card. */
export interface ToneSideContent {
  title?: string;
  sections?: Array<{ heading: string; body: string[] }>;
  paragraphs?: string[];
}

export interface ToneLaterality {
  left?: ToneSideContent;
  right?: ToneSideContent;
}

/** Optional side-specific variant of a reset protocol. */
export interface ResetSideContent {
  title?: string;
  modality?: string;
  steps?: string[];
  safetyNote?: string;
}

export interface ResetLaterality {
  left?: ResetSideContent;
  right?: ResetSideContent;
}

export interface InfluenceLayer {
  layer?: number;
  title?: string;
  tag?: string;
  paragraphs?: string[];
  body?: string[];
  text?: string;
  description?: string;
}

/** Optional side-specific influence layers, separate from the shared array. */
export interface InfluenceLaterality {
  left?: InfluenceLayer[];
  right?: InfluenceLayer[];
}

export interface LocationSection {
  key: string;
  label: string;
  medicalConsiderations?: string[];
  symbolicThemes?: string[];
  reflectionPrompts?: string[];
}

export interface LocationSections {
  overview?: string;
  sections: LocationSection[];
}

export interface Subsection {
  key: string;
  label: string;
  medicalConsiderations?: string[];
  symbolicThemes?: string[];
  reflectionPrompts?: string[];
}

export interface Subsections {
  overview?: string;
  label?: string;
  sections: Subsection[];
}

export interface AilmentDetail {
  id: string;
  structuredContent?: {
    version?: number;
    laterality?: LateralitySection;
    locationSections?: LocationSections;
    subsections?: Subsections;
    hardware?: {
      hapticProfile?: string;
      hapticPattern?: number[];
      uiBackgroundAccent?: string;
    };
    hero?: {
      primaryPattern?: string;
      cascade?: string[];
      tags?: string[];
      safetyPreview?: string;
    };
    biologyPathway?: Array<{
      title: string;
      short?: string;
      detail?: string;
      description?: string;
      expandedDetails?: string;
    }>;
    interpretations?: {
      clinical?: {
        label?: string;
        title?: string;
        sections?: Array<{
          heading: string;
          body: string[];
        }>;
        paragraphs?: string[];
        laterality?: ToneLaterality;
      };
      witty?: {
        label?: string;
        title?: string;
        paragraphs?: string[];
        laterality?: ToneLaterality;
      };
      brutal?: {
        label?: string;
        title?: string;
        paragraphs?: string[];
        laterality?: ToneLaterality;
      };
    };
    reset?: {
      title?: string;
      modality?: string;
      steps?: string[];
      safetyNote?: string;
      laterality?: ResetLaterality;
    };
    naturalSupport?: {
      title?: string;
      disclaimer?: string;
      items?: Array<{
        label: string;
        detail: string;
      }>;
      avoid?: string[];
    };
    brutalActions?: string[];
    influenceLayers?: InfluenceLayer[];
    influenceLaterality?: InfluenceLaterality;
  };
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
