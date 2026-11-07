// Substantive manuscript assessment — quality, not just parse-validity.
//
// A 798-word draft must never score like a complete 4,000-word manuscript.
// This module derives deterministic, evidence-linked findings from parsed
// guide sections so the editorial workspace can triage dozens of manuscripts.
// It never rewrites prose and never approves or publishes anything.

import type { BrutalGuide, RecoveryGuide } from './canonicalPattern';

export type ReadinessTier =
  | 'ready-for-approval'
  | 'minor-revisions'
  | 'substantial-revisions'
  | 'incomplete'
  | 'blocked';

export interface AssessmentFinding {
  severity: 'strength' | 'concern' | 'blocker';
  category: string;
  detail: string;
  /** First supporting excerpt (truncated) — links the finding to source. */
  evidence?: string;
}

export interface ManuscriptAssessment {
  guideId: string;
  contentType: 'brutal-guide' | 'recovery-guide';
  wordCount: number;
  chapterCount: number;
  avgWordsPerChapter: number;
  tier: ReadinessTier;
  findings: AssessmentFinding[];
  readinessReasons: string[];
}

function sectionText(guide: BrutalGuide | RecoveryGuide): { heading: string; text: string }[] {
  return (guide.sections ?? []).map((s) => ({
    heading: s.heading,
    text: [...(s.paragraphs ?? []), ...(s.bullets ?? []), ...((s.blocks ?? []).map((b) => b.text))].join('\n'),
  }));
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

const CLINICAL_CLAIM_RE = /\b(you have (?:a |an )?(?:chemical imbalance|disorder|diagnosable)|you are clinically|chemical imbalance|this will cure|will cure your|diagnosed you|you meet criteria for)\b/i;
const EXERCISE_RE = /\b(try this|exercise|practice:|step \d|write down|journal|rehearse|role-?play|homework|this week,|for the next \d+ days)\b/i;
const SATIRE_MARKERS = ['satire', 'caricature', 'every martyr', 'ledger', 'war crimes', 'trophy'];
const GENERIC_FILLER_RE = /\b(in today's (?:fast-paced|modern) world|at the end of the day|it is important to note|needless to say)\b/i;

function repetitionFindings(fullText: string): AssessmentFinding[] {
  // Naïve but honest: flag a sentence repeated 3+ times verbatim.
  const sentences = fullText.split(/(?<=[.!?])\s+/).map((s) => s.trim().toLowerCase()).filter((s) => s.length > 40);
  const counts = new Map<string, number>();
  for (const s of sentences) counts.set(s, (counts.get(s) ?? 0) + 1);
  const repeated = [...counts.entries()].filter(([, n]) => n >= 3).slice(0, 3);
  return repeated.map(([s]) => ({
    severity: 'concern' as const,
    category: 'repetition',
    detail: `A passage repeats verbatim ${counts.get(s)}× — condense or vary it.`,
    evidence: s.slice(0, 160),
  }));
}

export function assessManuscript(guide: BrutalGuide | RecoveryGuide, contentType: 'brutal-guide' | 'recovery-guide'): ManuscriptAssessment {
  const sections = sectionText(guide);
  const fullText = sections.map((s) => `${s.heading}\n${s.text}`).join('\n\n');
  const wordCount = countWords(fullText);
  const chapterCount = sections.length;
  const avg = chapterCount > 0 ? Math.round(wordCount / chapterCount) : 0;
  const findings: AssessmentFinding[] = [];
  const isRecovery = contentType === 'recovery-guide';

  // --- Structural ---
  if (chapterCount === 0) {
    findings.push({ severity: 'blocker', category: 'structure', detail: 'No chapters/sections — manuscript has no navigable structure.' });
  } else if (chapterCount === 1) {
    findings.push({ severity: 'concern', category: 'structure', detail: 'Single-section manuscript — no chapter progression yet.', evidence: sections[0]?.heading });
  } else if (chapterCount >= 4) {
    findings.push({ severity: 'strength', category: 'structure', detail: `Clear chapter progression across ${chapterCount} sections.` });
  }
  if (wordCount < 1000) {
    findings.push({ severity: 'blocker', category: 'completeness', detail: `Fragment-length draft (${wordCount} words) — not a complete manuscript.`, evidence: fullText.slice(0, 160) });
  } else if (wordCount < 2000) {
    findings.push({ severity: 'concern', category: 'completeness', detail: `Thin draft (${wordCount} words) — well below the ~3,000+ word complete-manuscript band.` });
  } else if (wordCount >= 3000) {
    findings.push({ severity: 'strength', category: 'completeness', detail: `Complete-manuscript length (${wordCount} words).` });
  }
  if (avg > 0 && avg < 150 && chapterCount > 2) {
    findings.push({ severity: 'concern', category: 'structure', detail: `Chapters average ${avg} words — likely underdeveloped sections.` });
  }

  // --- Voice-specific ---
  if (!isRecovery) {
    const lower = fullText.toLowerCase();
    const markers = SATIRE_MARKERS.filter((m) => lower.includes(m));
    if (markers.length >= 2) {
      findings.push({ severity: 'strength', category: 'satirical-voice', detail: `Sustained satirical voice (markers: ${markers.slice(0, 3).join(', ')}).` });
    } else {
      findings.push({ severity: 'concern', category: 'satirical-voice', detail: 'Satirical voice is faint — few sustained comedy devices; reads earnest in places.', evidence: fullText.slice(0, 160) });
    }
    const names = (fullText.match(/\b[A-Z][a-z]+ (?:the|of|von) [A-Z][a-z]+\b/g) ?? []).length;
    if (names >= 2 || /look what|war crimes|ledger/i.test(fullText)) {
      findings.push({ severity: 'strength', category: 'behavioral-examples', detail: 'Concrete behavioral set-pieces present (named scenes/ledger-style specifics).' });
    } else {
      findings.push({ severity: 'concern', category: 'behavioral-examples', detail: 'Behavioral examples are generic — few named, specific scenes that pin the pattern down.' });
    }
  } else {
    if (EXERCISE_RE.test(fullText)) {
      findings.push({ severity: 'strength', category: 'practical-guidance', detail: 'Contains concrete exercises / behavioral practices.' });
    } else {
      findings.push({ severity: 'concern', category: 'practical-guidance', detail: 'No clear behavioral exercise found — Recovery needs actionable practice, not just insight.', evidence: fullText.slice(0, 160) });
    }
    if (/boundary|boundaries|limit/i.test(fullText) && /not yours|not your (job|responsibility)|context/i.test(fullText)) {
      findings.push({ severity: 'strength', category: 'boundaries', detail: 'States boundaries and what is NOT the reader\u2019s responsibility.' });
    } else {
      findings.push({ severity: 'concern', category: 'boundaries', detail: 'Boundary framing is weak — Recovery should name what is and is not the reader\u2019s part.' });
    }
  }

  // --- Shared safety/quality ---
  const clinicalHit = fullText.match(CLINICAL_CLAIM_RE);
  if (clinicalHit) {
    findings.push({ severity: 'blocker', category: 'clinical-claims', detail: 'Possible unsupported clinical/diagnostic claim — requires human review before any approval.', evidence: clinicalHit[0] });
  }
  if (GENERIC_FILLER_RE.test(fullText)) {
    findings.push({ severity: 'concern', category: 'originality', detail: 'Generic filler phrasing detected — replace with specific, observed behavior.' });
  }
  findings.push(...repetitionFindings(fullText));

  // Recovery vs satire distinction: recovery must not read as a second satire.
  if (isRecovery && SATIRE_MARKERS.filter((m) => fullText.toLowerCase().includes(m)).length >= 3 && !EXERCISE_RE.test(fullText)) {
    findings.push({ severity: 'concern', category: 'voice-distinction', detail: 'Reads like satire without Recovery practices — the two books must differ in kind, not just tone.' });
  }

  // --- Tier (deterministic; human-gated, never auto-publishes) ---
  const blockers = findings.filter((f) => f.severity === 'blocker').length;
  const concerns = findings.filter((f) => f.severity === 'concern').length;
  let tier: ReadinessTier;
  const readinessReasons: string[] = [];
  if (blockers > 0 || wordCount < 1000 || chapterCount <= 1) {
    tier = wordCount < 1000 || chapterCount <= 1 ? 'incomplete' : 'blocked';
    readinessReasons.push(blockers > 0 ? `${blockers} blocker(s) need resolution` : 'Manuscript is a fragment — needs substantial writing');
  } else if (wordCount < 2000 || concerns >= 4) {
    tier = 'substantial-revisions';
    readinessReasons.push(`${concerns} concerns; ${wordCount < 2000 ? 'below complete length; ' : ''}needs a revision pass`);
  } else if (concerns >= 1) {
    tier = concerns <= 2 && wordCount >= 2800 ? 'ready-for-approval' : 'minor-revisions';
    readinessReasons.push(concerns <= 2 && wordCount >= 2800 ? 'Meets length + structure; remaining concerns are reviewable by a human' : `${concerns} concern(s) for a focused polish pass`);
  } else {
    tier = 'ready-for-approval';
    readinessReasons.push('Meets length, structure, and voice bars — candidate for human approval review');
  }

  return { guideId: guide.id, contentType, wordCount, chapterCount, avgWordsPerChapter: avg, tier, findings, readinessReasons };
}

export const READINESS_TIER_LABELS: Record<ReadinessTier, string> = {
  'ready-for-approval': 'Ready for human approval',
  'minor-revisions': 'Minor revisions',
  'substantial-revisions': 'Substantial revisions',
  incomplete: 'Incomplete',
  blocked: 'Blocked',
};
