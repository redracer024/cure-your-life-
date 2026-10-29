// Symptom-page lens registry (Connected Exploration Part XX).
//
// The lens chips on a symptom page are NOT invented: they map 1:1 to the
// ailment page's existing runtime reading surfaces — the three tone
// perspectives (Clinical / Witty / Brutal, rendered by AilmentTonePanel) and
// the influence layers (Eastern + symbolic map, rendered by
// AilmentInfluencePanel). A lens is offered ONLY when real content for it
// exists on the record; an empty lens is never rendered to fill a row, and no
// lens type exists here that the runtime does not already render.
//
// Clinical reality and red flags are deliberately NOT lenses: they live in
// the page header and the safety section (Parts XIX, XXI) and are never
// hidden behind a lens chip.

import {
  getStructuredBrutalText,
  getStructuredClinicalText,
  getStructuredWittyText,
} from './contentSelectors';

export const SYMPTOM_LENS_IDS = ['clinical', 'witty', 'brutal', 'influence'] as const;
export type SymptomLensId = (typeof SYMPTOM_LENS_IDS)[number];

export interface SymptomLens {
  id: SymptomLensId;
  /** Runtime label exactly as the tone card / influence panel badges it. */
  label: string;
  /** Small descriptor carried over from the existing runtime UI copy. */
  hint: string;
  /**
   * 'clinical' = biomedical/physiological explanation.
   * 'interpretive' = reflective/metaphorical lens that must never read as an
   * equal medical explanation (Part XXI).
   */
  kind: 'clinical' | 'interpretive';
}

const LENS_COPY: Record<SymptomLensId, Pick<SymptomLens, 'label' | 'hint' | 'kind'>> = {
  clinical: { label: 'Clinical', hint: 'Biology & science', kind: 'clinical' },
  witty: { label: 'Witty', hint: 'Chaos warehouse', kind: 'interpretive' },
  brutal: { label: 'Brutal', hint: 'The reality needed', kind: 'interpretive' },
  influence: { label: 'Influence', hint: 'Eastern + symbolic map', kind: 'interpretive' },
};

function hasText(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

/** True when the record carries real content for the given lens. */
export function symptomLensAvailable(enriched: any, id: SymptomLensId): boolean {
  switch (id) {
    case 'clinical':
      return (
        hasText(getStructuredClinicalText(enriched)) ||
        hasText(enriched?.tones?.clinical?.mechanism) ||
        hasText(enriched?.physiologicalDescription)
      );
    case 'witty':
      return (
        hasText(getStructuredWittyText(enriched)) ||
        hasText(enriched?.tones?.witty?.metaphorText) ||
        hasText(enriched?.metaphor)
      );
    case 'brutal':
      return (
        hasText(getStructuredBrutalText(enriched)) ||
        hasText(enriched?.tones?.brutal?.realityCheck) ||
        hasText(enriched?.sarcasticAdvice)
      );
    case 'influence': {
      const sc = enriched?.structuredContent;
      const shared = Array.isArray(sc?.influenceLayers) ? sc.influenceLayers.length : 0;
      const left = Array.isArray(sc?.influenceLaterality?.left) ? sc.influenceLaterality.left.length : 0;
      const right = Array.isArray(sc?.influenceLaterality?.right) ? sc.influenceLaterality.right.length : 0;
      return shared + left + right > 0;
    }
  }
}

/** Available lenses for one symptom, in canonical order. */
export function getSymptomLenses(enriched: any): SymptomLens[] {
  return SYMPTOM_LENS_IDS.filter((id) => symptomLensAvailable(enriched, id)).map((id) => ({
    id,
    ...LENS_COPY[id],
  }));
}

/**
 * Default lens: clinical first (Part XXI — medical reality leads), falling
 * back to the first available lens when a record carries no clinical copy.
 */
export function getInitialSymptomLens(lenses: SymptomLens[]): SymptomLensId | null {
  if (lenses.length === 0) return null;
  const clinical = lenses.find((lens) => lens.id === 'clinical');
  return (clinical ?? lenses[0]).id;
}
