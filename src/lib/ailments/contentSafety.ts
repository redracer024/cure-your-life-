/**
 * Content-safety rule engine.
 *
 * Pure, side-effect-free detectors for the known BodySignal content hazards:
 * fabricated authority/statistics, deterministic emotion→disease or
 * trauma→disease claims, symbolic language presented as literal physiology,
 * paste/corruption artifacts, retired schema keys, and misleading generic
 * fallback tags.
 *
 * This module classifies and reports. It NEVER mutates or rewrites content, and
 * it avoids naive keyword bans: negation, contributor/hedge wording, explicit
 * symbolic framing, and traditional-framework attribution are all honoured.
 *
 * It must stay dependency-free (no node built-ins) so it can be shared by both
 * the app bundle and the `tests/*.ts` suites.
 */

export type Surface = 'medical' | 'reflective' | 'traditional' | 'safety' | 'structural' | 'tag';

export type Severity = 'high' | 'medium' | 'low';

export interface Finding {
  rule: string;
  path: string;
  excerpt: string;
  surface: Surface;
  severity: Severity;
}

/* ------------------------------------------------------------------ *
 * Surface classification
 * ------------------------------------------------------------------ */

const MEDICAL_PATH =
  /physiologicaldescription|biologypathway|tones\.clinical|interpretations\.clinical|medicalconsiderations|clinical\.mechanism/i;
const REFLECTIVE_PATH =
  /emotionalroot|metaphor|tones\.witty|tones\.brutal|sarcasticadvice|reflectionprompts|reflection|witty\.metaphortext|brutal\.realitycheck|symbolicthemes/i;
const TRADITIONAL_PATH = /traditional|ayurved|tcm|chinese|chakra|dosha|\bqi\b|jing|jungian|lens/i;

export const classifySurface = (path: string): Surface => {
  const p = path.toLowerCase();
  if (p.includes('medical_safety')) return 'safety';
  if (/(^|\.)tags(\[|\.|$)/.test(p) || p.endsWith('.tags')) return 'tag';
  if (MEDICAL_PATH.test(p)) return 'medical';
  if (REFLECTIVE_PATH.test(p)) return 'reflective';
  if (TRADITIONAL_PATH.test(p)) return 'traditional';
  return 'structural';
};

/* ------------------------------------------------------------------ *
 * Shared text helpers
 * ------------------------------------------------------------------ */

export const excerptAround = (text: string, index: number, radius = 90): string => {
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + radius);
  return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
};

const NEGATION =
  /\b(?:not|no|never|none|without|isn't|aren't|wasn't|weren't|doesn't|don't|didn't|cannot|can't|nor)\b|\brather than\b|\bis not\b|\bare not\b|\bdoes not\b|\bdo not\b|\bdid not\b/i;

/** Hedges/contributor wording that makes a causal statement acceptable. */
const HEDGE =
  /may|might|could|can\b|often|sometimes|contribut|associat|linked|risk factor|influence|worsen|amplif|exacerbat|modif|susceptib|dispos|trigger\w*\s+(?:in some|for some)|symptom perception|may or may not/i;

const TRADITIONAL_ATTRIBUTION =
  /(?:in|according to|within)\s+(?:traditional chinese medicine|tcm|ayurveda|ayurvedic medicine|chinese medicine)|\btraditional chinese medicine\b|\bayurveda\b|\btcm\b|\bfrom a (?:jungian|symbolic|traditional|reflective|meaning-making)\b|\bsymbolically\b|\btraditionally\b|\bbiodecoding\b|\bconflict[- ]decoding\b|\bdoshic\b|\bqi stagnation\b|\bdamp[- ]heat\b|\bjing depletion\b|\bapana vayu\b|\bsrotorodha\b|\bthis (?:lens|framework|model)\b|\bmeaning-making\b/i;

/** Attribution to a documented model/framework (e.g. the fear-avoidance loop). */
const DOCUMENTED_MODEL_ATTRIBUTION =
  /\b(?:research|studies|study|evidence|literature|models?|framework|feedback loop|theory|described|understood|recognized|hypothesi[sz]ed)\b/i;

/** Look backwards from a match for negation within `window` characters. */
export const isNegated = (text: string, index: number, window = 60): boolean =>
  NEGATION.test(text.slice(Math.max(0, index - window), index));

/** Look both ways for hedge/contributor wording within `window` characters. */
export const isHedged = (text: string, index: number, window = 90): boolean =>
  HEDGE.test(text.slice(Math.max(0, index - window), Math.min(text.length, index + window)));

/** Is the passage explicitly attributed to a traditional/symbolic framework? */
export const hasTraditionalAttribution = (text: string, index: number, window = 160): boolean =>
  TRADITIONAL_ATTRIBUTION.test(text.slice(Math.max(0, index - window), Math.min(text.length, index + window)));

/** Is the clause attributed to a documented model/framework rather than asserted? */
export const hasModelAttribution = (text: string, index: number, window = 140): boolean =>
  DOCUMENTED_MODEL_ATTRIBUTION.test(text.slice(Math.max(0, index - window), index));

/* ------------------------------------------------------------------ *
 * Rule 1 — fabricated authority / statistics
 * ------------------------------------------------------------------ */

export const FABRICATED_AUTHORITY_NAMES = [
  'Centers for Disease Control',
  'American College of Gastroenterology',
  'American Gastroenterological Association',
  'American Academy of Dermatology',
  'American Heart Association',
  'National Institutes of Health',
  'National Sleep Foundation',
  'World Allergy Organization',
  'Journal of Investigative Dermatology',
  'Mayo Clinic',
];

// Acronyms stay case-sensitive: a case-insensitive "WHO" would match the
// English pronoun "who" on nearly every page.
export const FABRICATED_AUTHORITY_ACRONYMS = ['CDC', 'NIH', 'NIDDK', 'WHO', 'ACG', 'AGA'];

export const FABRICATED_AUTHORITIES = [...FABRICATED_AUTHORITY_NAMES, ...FABRICATED_AUTHORITY_ACRONYMS];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const AUTHORITY_NAME_RE = new RegExp(`\\b(?:${FABRICATED_AUTHORITY_NAMES.map(escapeRe).join('|')})\\b`, 'i');
const AUTHORITY_ACRONYM_RE = new RegExp(`\\b(?:${FABRICATED_AUTHORITY_ACRONYMS.map(escapeRe).join('|')})\\b`);
const UNSUPPORTED_PERCENT_RE =
  /\b\d{1,3}\s*(?:[-–]\s*\d{1,3})?\s*%\s*of\s+(?:patients|people|adults|children|cases|those|women|men|sufferers)\b/i;
const PRIMARY_RISK_RE = /\b(?:the\s+)?(?:single\s+)?(?:primary|leading|number one|#1)\s+risk factor\b/i;

export interface RuleHit {
  rule: string;
  index: number;
  excerpt: string;
}

export const findFabricatedAuthority = (text: string): RuleHit[] => {
  const hits: RuleHit[] = [];
  const push = (rule: string, re: RegExp) => {
    const m = re.exec(text);
    if (m) hits.push({ rule, index: m.index, excerpt: excerptAround(text, m.index) });
  };
  push('fabricated-authority', AUTHORITY_NAME_RE);
  push('fabricated-authority-acronym', AUTHORITY_ACRONYM_RE);
  push('unsupported-percentage', UNSUPPORTED_PERCENT_RE);
  push('unsupported-primary-risk-factor', PRIMARY_RISK_RE);
  return hits;
};

/* ------------------------------------------------------------------ *
 * Rules 2 & 3 — deterministic emotion→disease / trauma→disease
 * ------------------------------------------------------------------ */

const EMOTION_TERMS =
  /\b(?:stress|anxiety|anxious|anger|angry|rage|grief|sadness|fear|resentment|suppress(?:ed|ion)?|emotional conflict|unresolved emotion|shame|guilt|worry|hypervigilance|emotional strain)\b/i;
const TRAUMA_TERMS =
  /\b(?:trauma|traumatic|ptsd|abuse|assault|childhood trauma|adverse childhood|neglect|bereavement|unresolved grief|shock)\b/i;
// The unsafe template is "EMOTION causes DISEASE" with the causal verb attached
// to the emotion as its near subject. Requiring adjacency avoids firing on
// ``differential lists ("stress, anxiety, IBS, ...") and on unrelated clauses
// elsewhere in the same window.
const ADVERB_WORDS =
  'often|frequently|chronically|directly|literally|repeatedly|silently|constantly|inevitably|always|ultimately|eventually|quickly|slowly|may|might|can|could|will|would';
const CAUSAL_VERB_AFTER = new RegExp(
  `^[\\s,]*((?:${ADVERB_WORDS})\\s+)*(?:causes?|creates?|triggers?|produces?|generates?|leads?\\s+to|results?\\s+in|manifests?\\s+as|drives?)\\b`,
  'i'
);

const findCausation = (text: string, terms: RegExp, rule: string, surface: Surface): RuleHit[] => {
  // Only medical/structural surfaces carry an implicit biomedical claim.
  if (surface !== 'medical') return [];
  const hits: RuleHit[] = [];
  const wordRe = new RegExp(terms.source, 'gi');
  let m: RegExpExecArray | null;
  while ((m = wordRe.exec(text)) !== null) {
    const gap = text.slice(m.index + m[0].length, m.index + m[0].length + 60);
    // The causal verb must attach directly to the emotion term.
    if (!CAUSAL_VERB_AFTER.test(gap)) continue;
    // Contributor / hedged / negated / attributed framing is acceptable.
    if (isNegated(text, m.index)) continue;
    // "rather than" is a long-distance corrective negation (e.g. "rather than
    // pretending that shame creates infection").
    if (/\brather than\b/i.test(text.slice(Math.max(0, m.index - 110), m.index))) continue;
    if (isHedged(text, m.index)) continue;
    if (hasTraditionalAttribution(text, m.index) || hasModelAttribution(text, m.index)) continue;
    hits.push({ rule, index: m.index, excerpt: excerptAround(text, m.index) });
  }
  return hits;
};

export const findDeterministicEmotionCausation = (text: string, surface: Surface): RuleHit[] =>
  findCausation(text, EMOTION_TERMS, 'deterministic-emotion-disease', surface);

export const findDeterministicTraumaCausation = (text: string, surface: Surface): RuleHit[] =>
  findCausation(text, TRAUMA_TERMS, 'deterministic-trauma-disease', surface);

/* ------------------------------------------------------------------ *
 * Rule 4 — symbolic claim presented as literal physiology
 * ------------------------------------------------------------------ */

const SYMBOLIC_AS_PHYSIOLOGY = [
  /\b(?:your\s+)?body\s+(?:creates?|stores?|builds?|manufactures?|produces?)\b[^.]{0,70}\b(?:because|to hold|to protect|to store|as an? expression|from (?:unexpressed|suppressed))/i,
  /\b(?:is|are|was|were)\s+the\s+physical\s+(?:manifestation|proof|expression|evidence)\s+of\b/i,
  /\bmanifests?\s+as\b[^.]{0,50}\b(?:unexpressed|suppressed|unresolved|emotional|psychological)\b/i,
  /\bthe\s+(?:physical|somatic)\s+proof\s+of\b/i,
];

export const findSymbolicAsPhysiology = (text: string, surface: Surface): RuleHit[] => {
  if (surface !== 'medical') return [];
  const hits: RuleHit[] = [];
  for (const re of SYMBOLIC_AS_PHYSIOLOGY) {
    const m = re.exec(text);
    if (!m) continue;
    if (hasTraditionalAttribution(text, m.index)) continue;
    if (isHedged(text, m.index, 60)) continue;
    hits.push({ rule: 'symbolic-as-physiology', index: m.index, excerpt: excerptAround(text, m.index) });
  }
  return hits;
};

/* ------------------------------------------------------------------ *
 * Rule 5 — corruption / paste artifacts
 * ------------------------------------------------------------------ */

const CORRUPTION_PATTERNS: Array<[string, RegExp]> = [
  ['paste-gmail-artifact', /Gmail\s*-?\s*\(no subject\)/i],
  ['paste-formfeed', /\u000c/],
  ['paste-timestamp', /\b\d{1,2}\/\d{1,2}\/\d{2},\s*\d{1,2}:\d{2}\b/],
  ['softener-negation-corruption', /\b(?:do not|does not|did not|never|without|\bno)\s+may contribute to\b/i],
  ['softener-noun-corruption', /\b(?:possible|many|other|several|various|potential|common|known|multiple)\s+may contribute to\b|\bmay contribute to can include\b/i],
  ['softener-double-corruption', /\bmay contribute to\s+may contribute to\b/i],
  ['softener-truncation', /\bor may contribute to persistent\b|\bto may contribute to\b/i],
];

export const findCorruptionArtifacts = (text: string): RuleHit[] =>
  CORRUPTION_PATTERNS.flatMap(([rule, re]) => {
    const m = re.exec(text);
    return m ? [{ rule, index: m.index, excerpt: excerptAround(text, m.index) }] : [];
  });

/* ------------------------------------------------------------------ *
 * Rule 6 — retired schema keys
 * ------------------------------------------------------------------ */

/** Returns dotted paths for every retired top-level `biologyPath` field. */
export const findRetiredSchemaKeys = (value: unknown, path = ''): string[] => {
  const found: string[] = [];
  if (Array.isArray(value)) {
    value.forEach((item, i) => found.push(...findRetiredSchemaKeys(item, `${path}[${i}]`)));
    return found;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (key === 'biologyPath') found.push(`${path}.${key}`);
      found.push(...findRetiredSchemaKeys(child, `${path}.${key}`));
    }
  }
  return found;
};

/* ------------------------------------------------------------------ *
 * Rule 7 — misleading generic fallback tags
 * ------------------------------------------------------------------ */

export const GENERIC_FALLBACK_TAGS = ['somatic tension', 'posture check', 'unspoken stress'];

export const findMisleadingFallbackTags = (tags: unknown): string[] => {
  if (!Array.isArray(tags)) return [];
  return tags
    .filter((t): t is string => typeof t === 'string')
    .map((t) => t.toLowerCase().replace(/^#/, '').trim())
    .filter((t) => GENERIC_FALLBACK_TAGS.includes(t));
};

/* ------------------------------------------------------------------ *
 * Aggregate walker
 * ------------------------------------------------------------------ */

export const scanAilmentForFindings = (record: { id?: string } & Record<string, unknown>): Finding[] => {
  const findings: Finding[] = [];
  const visit = (value: unknown, path: string) => {
    const surface = classifySurface(path);
    if (typeof value === 'string') {
      const rules = [
        ...findFabricatedAuthority(value),
        ...findDeterministicEmotionCausation(value, surface),
        ...findDeterministicTraumaCausation(value, surface),
        ...findSymbolicAsPhysiology(value, surface),
        ...findCorruptionArtifacts(value),
      ];
      for (const hit of rules) {
        findings.push({
          rule: hit.rule,
          path,
          excerpt: hit.excerpt,
          surface,
          severity: hit.rule.startsWith('fabricated') || hit.rule.startsWith('unsupported') ? 'high' : 'medium',
        });
      }
      if (surface === 'tag') {
        for (const tag of findMisleadingFallbackTags([value])) {
          findings.push({ rule: 'misleading-fallback-tag', path, excerpt: tag, surface, severity: 'medium' });
        }
      }
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, i) => visit(item, `${path}[${i}]`));
      return;
    }
    if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
        if (key === 'biologyPath') {
          findings.push({ rule: 'retired-schema-key', path: `${path}.${key}`, excerpt: key, surface: 'structural', severity: 'high' });
        }
        visit(child, `${path}.${key}`);
      }
    }
  };
  visit(record, record.id ?? '');
  return findings;
};

/* ------------------------------------------------------------------ *
 * Safety-block ownership helpers
 * ------------------------------------------------------------------ */

export interface SafetyBlock {
  critical_alerts?: unknown;
  seek_immediate_care_if?: unknown;
  schedule_care_if?: unknown;
  self_care_allowed_if?: unknown;
  do_not_ignore?: unknown;
  disclaimer?: unknown;
  [key: string]: unknown;
}

/** Legacy generic musculoskeletal self-care wording (the old runtime fallback,
 *  still materialised verbatim in a couple of same-family joint records). */
export const GENERIC_SAFETY_SELF_CARE = 'mild, transient muscular strains or familiar joint stiffness';

export const normalizeSafetyBlock = (block: unknown): string =>
  JSON.stringify(block, (_k, v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().toLowerCase() : v));

export interface SafetyCluster {
  key: string;
  members: Array<{ id: string; category?: string }>;
  categories: string[];
  count: number;
}

export const clusterSafetyBlocks = (
  records: Array<{ id: string; category?: string; medical_safety?: SafetyBlock }>
): SafetyCluster[] => {
  const byKey = new Map<string, SafetyCluster>();
  for (const record of records) {
    if (!record.medical_safety) continue;
    const key = normalizeSafetyBlock(record.medical_safety);
    const cluster = byKey.get(key) ?? { key, members: [], categories: [], count: 0 };
    cluster.members.push({ id: record.id, category: record.category });
    if (record.category && !cluster.categories.includes(record.category)) cluster.categories.push(record.category);
    cluster.count = cluster.members.length;
    byKey.set(key, cluster);
  }
  return [...byKey.values()];
};

export const getRecordsWithoutAuthoredSafety = (
  records: Array<{ id: string; medical_safety?: SafetyBlock }>
): string[] => records.filter((r) => !r.medical_safety).map((r) => r.id);

/** Records whose safety block still carries the generic fallback self-care line. */
export const getRecordsUsingGenericSafety = (
  records: Array<{ id: string; medical_safety?: SafetyBlock }>
): string[] =>
  records
    .filter((r) => r.medical_safety && JSON.stringify(r.medical_safety).toLowerCase().includes(GENERIC_SAFETY_SELF_CARE))
    .map((r) => r.id);

/** Corruption artifacts anywhere inside a medical_safety block. */
export const findCorruptedSafetyText = (
  records: Array<{ id: string; medical_safety?: SafetyBlock }>
): Array<{ id: string; rules: string[] }> =>
  records
    .filter((r) => r.medical_safety)
    .map((r) => ({ id: r.id, rules: findCorruptionArtifacts(JSON.stringify(r.medical_safety)).map((h) => h.rule) }))
    .filter((entry) => entry.rules.length > 0);
