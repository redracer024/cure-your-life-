// Pure journal insight logic, separated from the view so it can be tested and
// reused. Every insight is split into:
//   observed     — what the user's own recorded entries literally show
//   interpreted  — one possible reading to explore, never a diagnosis or cause
//   tip          — an optional, gentle reflection prompt
// Nothing here asserts a physiological mechanism, diagnoses a hidden cause, or
// claims an emotional origin of a symptom.

export interface JournalInsightEntry {
  physicalSymptom: string;
  intensity?: number;
}

export type JournalRadarMode = 'profile' | 'progress';

export interface JournalInsight {
  title: string;
  observed: string;
  interpreted: string;
  tip: string;
}

export interface JournalRadarDomain {
  subject: string;
  description: string;
  frequency: number;
  averageSeverity: number;
  recentTension: number;
  baselineTension: number;
}

/** Neutral body-region groupings. Labels describe regions only; they do not
 *  assign emotions or causes to body parts. */
export const JOURNAL_SOMATIC_DOMAINS: ReadonlyArray<{ subject: string; description: string }> = [
  { subject: 'Head & Neck', description: 'Entries mentioning jaw, head, face, neck, teeth, or temples.' },
  { subject: 'Back & Shoulders', description: 'Entries mentioning shoulders, back, hips, joints, or muscle tension.' },
  { subject: 'Stomach & Gut', description: 'Entries mentioning stomach, gut, digestion, reflux, or abdomen.' },
  { subject: 'Chest & Breathing', description: 'Entries mentioning chest, breathing, heart, ribs, or throat.' },
  { subject: 'General & Energy', description: 'Entries about fatigue, energy, or general full-body symptoms.' },
];

export function categorizeJournalSymptom(symptom: string): string {
  const sym = symptom.toLowerCase();
  if (
    sym.includes('jaw') ||
    sym.includes('head') ||
    sym.includes('neck') ||
    sym.includes('face') ||
    sym.includes('tmj') ||
    sym.includes('migraine') ||
    sym.includes('teeth') ||
    sym.includes('tooth') ||
    sym.includes('ear') ||
    sym.includes('temple') ||
    sym.includes('clench')
  ) {
    return 'Head & Neck';
  }
  if (
    sym.includes('shoulder') ||
    sym.includes('back') ||
    sym.includes('trapezius') ||
    sym.includes('scapula') ||
    sym.includes('spine') ||
    sym.includes('hip') ||
    sym.includes('joint') ||
    sym.includes('arm') ||
    sym.includes('wrist') ||
    sym.includes('hand') ||
    sym.includes('leg') ||
    sym.includes('knee') ||
    sym.includes('foot') ||
    sym.includes('muscle') ||
    sym.includes('spasm') ||
    sym.includes('stiff')
  ) {
    return 'Back & Shoulders';
  }
  if (
    sym.includes('stomach') ||
    sym.includes('gut') ||
    sym.includes('digest') ||
    sym.includes('bowel') ||
    sym.includes('acid') ||
    sym.includes('reflux') ||
    sym.includes('bloat') ||
    sym.includes('ibs') ||
    sym.includes('gastro') ||
    sym.includes('abdomen') ||
    sym.includes('belly')
  ) {
    return 'Stomach & Gut';
  }
  if (
    sym.includes('chest') ||
    sym.includes('heart') ||
    sym.includes('breath') ||
    sym.includes('palpit') ||
    sym.includes('lung') ||
    sym.includes('rib') ||
    sym.includes('throat') ||
    sym.includes('cardiac')
  ) {
    return 'Chest & Breathing';
  }
  return 'General & Energy';
}

export function buildJournalRadarData(entries: ReadonlyArray<JournalInsightEntry>): JournalRadarDomain[] {
  return JOURNAL_SOMATIC_DOMAINS.map((domain) => {
    const domainEntries = entries.filter((e) => categorizeJournalSymptom(e.physicalSymptom) === domain.subject);
    const frequency = domainEntries.length;
    const avgIntensity = frequency > 0
      ? Number((domainEntries.reduce((sum, e) => sum + (e.intensity !== undefined ? e.intensity : 5), 0) / frequency).toFixed(1))
      : 0;

    // Newest-first ordering: the first four entries are "recent", the rest form
    // the comparison baseline. Purely descriptive arithmetic on user entries.
    const recentLogs = entries.slice(0, 4);
    const baselineLogs = entries.slice(4);

    const recentDomainEntries = recentLogs.filter((e) => categorizeJournalSymptom(e.physicalSymptom) === domain.subject);
    const baselineDomainEntries = baselineLogs.filter((e) => categorizeJournalSymptom(e.physicalSymptom) === domain.subject);

    const recentTension = recentDomainEntries.length > 0
      ? Number((recentDomainEntries.reduce((sum, e) => sum + (e.intensity !== undefined ? e.intensity : 5), 0) / recentDomainEntries.length).toFixed(1))
      : 0;
    const baselineTension = baselineDomainEntries.length > 0
      ? Number((baselineDomainEntries.reduce((sum, e) => sum + (e.intensity !== undefined ? e.intensity : 5), 0) / baselineDomainEntries.length).toFixed(1))
      : 0;

    return {
      subject: domain.subject,
      description: domain.description,
      frequency,
      averageSeverity: avgIntensity,
      recentTension,
      baselineTension,
    };
  });
}

export function getJournalInsight(
  entries: ReadonlyArray<JournalInsightEntry>,
  radarMode: JournalRadarMode,
  radarData: ReadonlyArray<JournalRadarDomain> = buildJournalRadarData(entries),
): JournalInsight {
  if (entries.length === 0) {
    return {
      title: 'Nothing logged yet',
      observed: 'Your journal is empty. Insights appear after you log entries.',
      interpreted: 'No interpretation is possible yet, because nothing has been recorded.',
      tip: 'When you are ready, log one physical symptom and what was happening that day.',
    };
  }

  if (radarMode === 'profile') {
    const activeData = [...radarData].sort((a, b) => b.averageSeverity - a.averageSeverity);
    const top = activeData[0];

    if (!top || top.averageSeverity === 0) {
      return {
        title: 'No high-intensity entries',
        observed: 'You have not logged any high-intensity physical discomfort so far.',
        interpreted: 'There is nothing to interpret from low-intensity entries alone.',
        tip: 'Enjoy the quieter stretch, and keep logging when something does stand out.',
      };
    }

    return {
      title: `Most logged region: ${top.subject}`,
      observed: `Your entries most often mention ${top.subject.toLowerCase()} — ${top.frequency} ${top.frequency === 1 ? 'entry' : 'entries'}, averaging ${top.averageSeverity}/10 intensity.`,
      interpreted: `One possible pattern to explore: what tends to be happening on the days this region shows up. You recorded it most often in this region; that does not establish any cause.`,
      tip: 'Consider whether these entries cluster around particular activities, times, or situations.',
    };
  }

  const totalBaseline = radarData.reduce((sum, d) => sum + d.baselineTension, 0);
  const totalRecent = radarData.reduce((sum, d) => sum + d.recentTension, 0);

  if (entries.length < 5) {
    return {
      title: 'Building a baseline',
      observed: `You have logged ${entries.length} of the 5 entries used for a rough recent-versus-earlier comparison.`,
      interpreted: 'A comparison needs more of your own entries before any trend is worth noting.',
      tip: 'Keep logging when something stands out; comparison stays descriptive only.',
    };
  }

  if (totalRecent < totalBaseline) {
    return {
      title: 'Recent entries are milder',
      observed: 'Your recent entries show lower average intensity than your earlier entries.',
      interpreted: 'Some people notice this pattern when circumstances shift. One possible reading is that things feel a little lighter lately; you recorded the change, and its meaning is yours to explore.',
      tip: 'What has been different in the days you logged recently?',
    };
  }

  if (totalRecent > totalBaseline) {
    return {
      title: 'Recent entries are stronger',
      observed: 'Your recent entries show higher average intensity than your earlier entries.',
      interpreted: 'One possible pattern to explore: something recent may be taking more of your attention. This does not establish a cause.',
      tip: 'Consider whether the last few days differed in stress, sleep, conflict, or demands.',
    };
  }

  return {
    title: 'Steady across your entries',
    observed: 'Your recent and earlier entries show similar average intensity.',
    interpreted: 'A steady pattern is worth noticing too; it does not mean nothing is changing.',
    tip: 'Stability is information. Keep noticing what stays the same and what shifts.',
  };
}

/** Words that assert a physiological or emotional cause from journal text.
 *  Used by regression tests to keep reflective copy from drifting into
 *  diagnostic or causal claims. */
export const JOURNAL_FORBIDDEN_CLAIM_PATTERNS: ReadonlyArray<string> = [
  'parasympathetic homeostasis',
  'somatic release detected',
  'diagnostics decoder',
  'primary emotional culprit',
  'structural emergency',
  'cortisol',
  'norepinephrine',
  'mast cell',
  'vagus nerve',
  'is causing',
  'caused by',
  'triggered by',
];
