/**
 * Biology-pathway coverage manifest (test/governance side).
 *
 * `structuredContent.biologyPathway` is optional: not every record needs a
 * clinically grounded progression (see docs/content-authoring-rules.md §9).
 * This manifest makes the *absence* explicit and reviewable instead of silent,
 * and `tests/biology-pathway-contract.ts` fails if the live set of records
 * without a pathway ever drifts from this list.
 *
 * Statuses:
 *   SHOULD_AUTHOR   clear mechanism/progression exists and a pathway would add value
 *   OPTIONAL        a pathway could be authored but current content is sufficient
 *   NOT_APPLICABLE  pattern/umbrella/non-medical concept where a pathway would be artificial
 *   HUMAN_REVIEW    unclear; needs a human medical-content decision
 *
 * This is deliberately NOT a giant allowlist for missing data — it is an
 * authoring queue with a stated reason per record.
 */

export type PathwayCoverageStatus = 'SHOULD_AUTHOR' | 'OPTIONAL' | 'NOT_APPLICABLE' | 'HUMAN_REVIEW';

export interface PathwayCoverageEntry {
  id: string;
  name: string;
  category: string;
  status: PathwayCoverageStatus;
  /** Why this status, and what a future pathway would have to cover. */
  note: string;
}

export const PATHWAY_COVERAGE_MANIFEST: PathwayCoverageEntry[] = [
  // --- P0: high clinical value, clear mechanism or differential ---
  { id: 'pneumonia', name: 'Pneumonia', category: 'Chest & Breathing', status: 'SHOULD_AUTHOR', note: 'Infection -> air-sac inflammation -> impaired gas exchange. Screening/severity nodes apply.' },
  { id: 'lung-problems', name: 'Lung Problems', category: 'Chest & Breathing', status: 'SHOULD_AUTHOR', note: 'Broad respiratory differential; pathway must stay differential-oriented, not one diagnosis.' },
  { id: 'stomach-intestinal-problems', name: 'Stomach & Intestinal Problems', category: 'Stomach & Gut', status: 'SHOULD_AUTHOR', note: 'Broad GI umbrella; differential + red-flag/obstruction/bleeding screening nodes.' },
  { id: 'stroke', name: 'Stroke', category: 'General & Energy', status: 'SHOULD_AUTHOR', note: 'Vascular occlusion/haemorrhage -> focal deficit; time-critical screening node.' },
  { id: 'heart-palpitations', name: 'Somatic Heart Palpitations', category: 'Chest & Breathing', status: 'SHOULD_AUTHOR', note: 'Rhythm/conduction differential plus non-cardiac contributors.' },
  { id: 'shingles', name: 'Shingles', category: 'Skin & Sleep', status: 'SHOULD_AUTHOR', note: 'VZV reactivation -> dermatomal nerve inflammation -> rash/pain; early-treatment window matters.' },
  { id: 'appetite-loss', name: 'Appetite, Loss of', category: 'Metabolic & Endocrine', status: 'SHOULD_AUTHOR', note: 'Multifactorial; medical/systemic screening before psychological framing.' },
  { id: 'headache', name: 'Headache', category: 'Head & Neck', status: 'SHOULD_AUTHOR', note: 'Primary vs secondary differential with an explicit red-flag screen.' },
  { id: 'shoulder-tension', name: 'Frozen Shoulder & Tension', category: 'Back & Shoulders', status: 'SHOULD_AUTHOR', note: 'Capsular/rotator/mechanical contributors plus cardiac referral screening.' },
  { id: 'septic-arthritis', name: 'Septic Arthritis', category: 'Limbs & Joints', status: 'SHOULD_AUTHOR', note: 'Infection of the joint space; urgent-recognition node is the point of the pathway.' },

  // --- P1: useful enhancement ---
  { id: 'gout', name: 'Gout', category: 'Limbs & Joints', status: 'SHOULD_AUTHOR', note: 'Crystal deposition -> flare, with the infection look-alike screen.' },
  { id: 'psoriatic-arthritis', name: 'Psoriatic Arthritis', category: 'Limbs & Joints', status: 'SHOULD_AUTHOR', note: 'Immune-mediated enthesitis/arthritis progression.' },
  { id: 'post-traumatic-arthritis', name: 'Post-Traumatic Arthritis', category: 'Limbs & Joints', status: 'SHOULD_AUTHOR', note: 'Injury -> cartilage/joint change over time.' },
  { id: 'heartburn', name: 'Heartburn (Reflux)', category: 'Stomach & Gut', status: 'SHOULD_AUTHOR', note: 'Reflux mechanism plus the cardiac look-alike screen.' },
  { id: 'endometriosis', name: 'Endometriosis', category: 'Pelvic, Urinary & Reproductive', status: 'SHOULD_AUTHOR', note: 'Ectopic tissue -> inflammation/adhesions -> pain progression.' },
  { id: 'pcos-pmos', name: 'PMOS / PCOS', category: 'Pelvic, Urinary & Reproductive', status: 'SHOULD_AUTHOR', note: 'Endocrine/ovulatory axis progression.' },
  { id: 'prostate-problems-enlarged-prostate', name: 'Prostate Problems / Enlarged Prostate', category: 'Pelvic, Urinary & Reproductive', status: 'SHOULD_AUTHOR', note: 'Obstructive urinary progression with retention screening.' },
  { id: 'blood-in-urine-hematuria', name: 'Blood in Urine / Hematuria', category: 'Pelvic, Urinary & Reproductive', status: 'SHOULD_AUTHOR', note: 'Differential of source (kidney/stone/infection/malignancy) — pathway is a screen.' },
  { id: 'testicular-pain-problems', name: 'Testicular Pain & Problems', category: 'Pelvic, Urinary & Reproductive', status: 'SHOULD_AUTHOR', note: 'Torsion-first differential; time-critical.' },
  { id: 'pelvic-pain', name: 'Pelvic Pain', category: 'Pelvic, Urinary & Reproductive', status: 'SHOULD_AUTHOR', note: 'Broad pelvic differential across systems.' },
  { id: 'painful-sex-dyspareunia', name: 'Painful Sex / Dyspareunia', category: 'Pelvic, Urinary & Reproductive', status: 'SHOULD_AUTHOR', note: 'Multi-system differential (muscular, hormonal, structural, infectious).' },
  { id: 'menstrual-pain-dysmenorrhea', name: 'Menstrual Pain / Dysmenorrhea', category: 'Pelvic, Urinary & Reproductive', status: 'SHOULD_AUTHOR', note: 'Prostaglandin-driven primary vs secondary causes.' },
  { id: 'irregular-menstrual-cycles', name: 'Irregular Menstrual Cycles', category: 'Pelvic, Urinary & Reproductive', status: 'SHOULD_AUTHOR', note: 'Endocrine/ovulatory differential.' },

  // --- P2: optional ---
  { id: 'finger-thumb', name: 'Finger (Thumb)', category: 'Limbs & Joints', status: 'OPTIONAL', note: 'Mechanical/tendon thumb pain; a short 3-node pathway would work but the core description already covers the differential.' },
  { id: 'finger-index', name: 'Finger (Index)', category: 'Limbs & Joints', status: 'OPTIONAL', note: 'Stub record; a pathway should wait until the core description is re-authored (its current clinical text is a stress->tendon claim).' },
];

export const PATHWAY_COVERAGE_QUEUE = {
  P0: [
    'pneumonia', 'lung-problems', 'stomach-intestinal-problems', 'stroke',
    'heart-palpitations', 'shingles', 'appetite-loss', 'headache',
    'shoulder-tension', 'septic-arthritis',
  ],
  P1: [
    'gout', 'psoriatic-arthritis', 'post-traumatic-arthritis', 'heartburn',
    'endometriosis', 'pcos-pmos', 'prostate-problems-enlarged-prostate',
    'blood-in-urine-hematuria', 'testicular-pain-problems', 'pelvic-pain',
    'painful-sex-dyspareunia', 'menstrual-pain-dysmenorrhea', 'irregular-menstrual-cycles',
  ],
  P2: ['finger-thumb', 'finger-index'],
};
