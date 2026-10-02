import type { AttachmentSectionId, AttachmentSectionMeta } from '../../types/attachment';

/**
 * The section registry. This is the single source of truth for Attachment
 * Dynamics navigation; the UI renders from it rather than hard-coding tabs.
 */
export const ATTACHMENT_SECTIONS: readonly AttachmentSectionMeta[] = [
  { id: 'overview', label: 'Overview', blurb: 'What Attachment Dynamics describes', group: 'foundations', kind: 'content' },
  { id: 'origins', label: 'Development & Origins', blurb: 'How patterns form and how the dimensions work', group: 'foundations', kind: 'content' },
  // The authored relationship progression reads in exactly this order, and the
  // tab order matches it so the reading sequence and the navigation agree:
  //   Relationships → Reassurance → Space & Independence → Conflict →
  //   Communication (which also renders Digital Communication) → Sex & Intimacy
  //   → Receiving Care → Separation → Repair.
  { id: 'relationships', label: 'Relationships', blurb: 'Closeness, trust, and vulnerability', group: 'dynamics', kind: 'content' },
  { id: 'reassurance', label: 'Reassurance', blurb: 'Seeking, giving, and outrunning doubt', group: 'dynamics', kind: 'content' },
  { id: 'space-and-independence', label: 'Space & Independence', blurb: 'Autonomy without withdrawal', group: 'dynamics', kind: 'content' },
  { id: 'conflict', label: 'Conflict', blurb: 'What happens under strain', group: 'dynamics', kind: 'content' },
  { id: 'communication', label: 'Communication', blurb: 'Bids, signals, and digital ambiguity', group: 'dynamics', kind: 'content' },
  { id: 'sex-and-intimacy', label: 'Sex & Intimacy', blurb: 'Embodied closeness and its risks', group: 'dynamics', kind: 'content' },
  { id: 'receiving-care', label: 'Receiving Care', blurb: 'Letting support land', group: 'dynamics', kind: 'content' },
  { id: 'separation', label: 'Separation & Breakups', blurb: 'Endings, distance, and loss of contact', group: 'dynamics', kind: 'content' },
  { id: 'repair', label: 'Repair', blurb: 'Returning after rupture', group: 'dynamics', kind: 'content' },
  // The Body / State / Context cluster reads in exactly this order, and the tab
  // order matches it so the reading sequence and the navigation agree:
  //   Body & Nervous System → Context & Activation → Substances & State Effects
  //   → Attachment or Context?
  // These four modules exist to stop one specific error: mistaking general stress
  // physiology, intoxication/withdrawal, real relationship instability, or
  // reasonable self-protection for proof of an attachment style.
  { id: 'body-and-nervous-system', label: 'Body & Nervous System', blurb: 'How closeness shows up in the body', group: 'patterns', kind: 'content' },
  { id: 'context-and-activation', label: 'Context & Activation', blurb: 'State, circumstances, and the current relationship', group: 'patterns', kind: 'content' },
  { id: 'substances-and-state', label: 'Substances & State Effects', blurb: 'Intoxication, withdrawal, and state', group: 'patterns', kind: 'content' },
  { id: 'attachment-or-context', label: 'Attachment or Context?', blurb: 'When the alarm is about the past and when something is happening', group: 'patterns', kind: 'content' },
  // The Reflection / Change cluster reads in exactly this order, and the tab
  // order matches it so the reading sequence and the navigation agree:
  //   Security & Change (Secure Functioning → Toward Greater Security) →
  //   Event Reflection → Journal & Reflection → Perspectives.
  // `perspectives` was re-homed here from the Patterns & State group: it is a
  // set of reflective lenses, not a state/context module, so it belongs with the
  // reflection material rather than beside the body/state/context cluster.
  { id: 'toward-security', label: 'Security & Change', blurb: 'Security is flexibility, and it can grow', group: 'reflection', kind: 'content' },
  { id: 'attachment-event-reflection', label: 'Event Reflection', blurb: 'Slow one attachment event down', group: 'reflection', kind: 'content' },
  { id: 'journal', label: 'Journal & Reflection', blurb: 'Reflection prompts and entries', group: 'reflection', kind: 'tool' },
  { id: 'perspectives', label: 'Perspectives', blurb: 'Multiple lenses on the same dynamic', group: 'reflection', kind: 'content' },
  { id: 'pairings', label: 'Pairings', blurb: 'How two dimensional tendencies interact', group: 'reflection', kind: 'tool' },
  { id: 'journey-across-time', label: 'Journey Across Time', blurb: 'Review recorded snapshots and events', group: 'reflection', kind: 'tool' },
  { id: 'assessment', label: 'Assessment', blurb: 'Dimensional self-reflection', group: 'tools', kind: 'tool' },
];

export const ATTACHMENT_SECTION_GROUPS: { id: AttachmentSectionMeta['group']; label: string }[] = [
  { id: 'foundations', label: 'Foundations' },
  { id: 'dynamics', label: 'Dynamics' },
  { id: 'patterns', label: 'Patterns & State' },
  { id: 'reflection', label: 'Reflection' },
  { id: 'tools', label: 'Tools' },
];

export function getAttachmentSection(id: AttachmentSectionId): AttachmentSectionMeta | undefined {
  return ATTACHMENT_SECTIONS.find((section) => section.id === id);
}
