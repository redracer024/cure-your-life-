// Home's "Help me right now" choices — pure data, no React.
//
// Kept out of the component for the same reason `nav/destinations.ts` is: the
// node-side information-architecture suite asserts the list Home actually
// renders instead of keeping a second, drifting copy of the labels.

import type { TabType } from '../../hooks/useDictionaryNavigation';

export type HelpNowGroupId = 'calm' | 'conflict' | 'message' | 'pattern';

export interface HelpNowGroup {
  id: HelpNowGroupId;
  /** What the person recognises about their situation. */
  label: string;
  /** One line about what opening this gives them. */
  detail: string;
  /** Destination this choice opens. */
  tab: TabType;
}

/**
 * Four broad, recognisable situations — deliberately not eight near-synonyms
 * (Part E: fewer, clearer choices beat a longer list).
 */
export const HELP_NOW_GROUPS: HelpNowGroup[] = [
  { id: 'calm', label: 'I need to calm down or get grounded', detail: 'Regulation tools for right now.', tab: 'guidedPractices' },
  { id: 'conflict', label: 'I’m dealing with a conflict or another person', detail: 'Relationship Lab and workplace-safe scripts.', tab: 'relationshipLab' },
  { id: 'message', label: 'I need help with a message or what to say', detail: 'Check what you send, or what arrived.', tab: 'messageLab' },
  { id: 'pattern', label: 'Something keeps happening and I want to make sense of it', detail: 'Patterns, attachment, and one event at a time.', tab: 'attachment' },
];
