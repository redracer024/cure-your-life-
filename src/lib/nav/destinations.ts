// Navigation destination map — plain data, no React.
//
// Kept out of the component so the Playwright specs can resolve
// "long label → which top-level group" from the SAME source of truth the app
// renders, instead of duplicating the nav structure in test helpers.

import type { TabType } from '../../hooks/useDictionaryNavigation';

export interface NavDestination {
  tab: TabType;
  /** Accessible name. Unchanged from before grouping, so nothing is renamed. */
  label: string;
  /** Short label used by the compact section strip. */
  shortLabel: string;
  action?: 'decoder';
}

export interface NavGroup {
  id: string;
  label: string;
  /**
   * Label of this group's door in the compact mobile strip. Deliberately not
   * always identical to `label`: the door and the destinations inside the group
   * must not share an accessible name, or a click on one is ambiguous.
   */
  mobileLabel: string;
  destinations: NavDestination[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'explore',
    label: 'Explore',
    mobileLabel: 'Explore',
    destinations: [
      { tab: 'dictionary', label: 'Psychosomatic Dictionary', shortLabel: 'Dictionary' },
      { tab: 'patterns', label: 'Pattern Dictionary', shortLabel: 'Patterns' },
      { tab: 'patternDynamics', label: 'Pattern Dynamics', shortLabel: 'Dynamics' },
      { tab: 'attachment', label: 'Attachment Dynamics', shortLabel: 'Attachment' },
      { tab: 'assessments', label: 'Assessments', shortLabel: 'Assessments' },
      { tab: 'lenses', label: 'Understanding the Lenses', shortLabel: 'Lenses' },
      { tab: 'daily', label: 'Somatic Reflections', shortLabel: 'Reflections' },
      { tab: 'library', label: 'Handbook Library', shortLabel: 'Library' },
      { tab: 'mediaCenter', label: 'Media Center', shortLabel: 'Media' },
      // The public event-comedy library. Listed beside the Media Center because
      // both are things you watch; the sketches themselves are a separate
      // series with separate publication, never a shelf of the media registry.
      { tab: 'events', label: 'Event Comedy', shortLabel: 'Events' },
    ],
  },
  {
    id: 'relationships',
    label: 'Relationships',
    mobileLabel: 'Relationships',
    destinations: [
      { tab: 'relationshipLab', label: 'Relationship Lab', shortLabel: 'Relationships' },
      { tab: 'messageLab', label: 'Message Lab', shortLabel: 'Messages' },
      { tab: 'relationshipTimeline', label: 'Relationship Timeline', shortLabel: 'Timeline' },
      { tab: 'relationshipDynamics', label: 'Relationship Dynamics', shortLabel: 'Dynamics+' },
      { tab: 'safetyConstructs', label: 'Safety Constructs', shortLabel: 'Safety' },
    ],
  },
  {
    id: 'tools',
    label: 'Tools',
    mobileLabel: 'Tools',
    destinations: [
      { tab: 'regulation', label: 'Calm My Body', shortLabel: 'Reset' },
      { tab: 'guidedPractices', label: 'Guided Practices', shortLabel: 'Practices' },
      { tab: 'safeScripts', label: 'Safe Scripts', shortLabel: 'Scripts' },
      { tab: 'pause', label: 'Pause / No Contact', shortLabel: 'Pause' },
      { tab: 'speakToVoid', label: 'Speak to the Void', shortLabel: 'Unsent' },
      { tab: 'decoder', label: 'AI Somatic Decoder', shortLabel: 'AI Decoder', action: 'decoder' },
    ],
  },
  {
    id: 'my-space',
    label: 'My BodySignal',
    // Matches the destination's existing short label, so the vocabulary the app
    // already used for this door is unchanged.
    mobileLabel: 'My Space',
    destinations: [
      { tab: 'myBodySignal', label: 'My BodySignal', shortLabel: 'My Space' },
      { tab: 'journal', label: 'Somatic Journal', shortLabel: 'Journal' },
    ],
  },
];

/**
 * Every destination, in one flat list. Used for search/lookup and by specs; the
 * compact navigation no longer renders it as a single scrolling row.
 */
export const ALL_DESTINATIONS: NavDestination[] = [
  { tab: 'dictionary', label: 'Psychosomatic Dictionary', shortLabel: 'Dictionary' },
  { tab: 'patterns', label: 'Pattern Dictionary', shortLabel: 'Patterns' },
  { tab: 'attachment', label: 'Attachment Dynamics', shortLabel: 'Attachment' },
  { tab: 'assessments', label: 'Assessments', shortLabel: 'Assessments' },
  { tab: 'patternDynamics', label: 'Pattern Dynamics', shortLabel: 'Dynamics' },
  { tab: 'relationshipLab', label: 'Relationship Lab', shortLabel: 'Relationships' },
  { tab: 'messageLab', label: 'Message Lab', shortLabel: 'Messages' },
  { tab: 'relationshipTimeline', label: 'Relationship Timeline', shortLabel: 'Timeline' },
  { tab: 'relationshipDynamics', label: 'Relationship Dynamics', shortLabel: 'Dynamics+' },
  { tab: 'safetyConstructs', label: 'Safety Constructs', shortLabel: 'Safety' },
  { tab: 'myBodySignal', label: 'My BodySignal', shortLabel: 'My Space' },
  { tab: 'guidedPractices', label: 'Guided Practices', shortLabel: 'Practices' },
  { tab: 'regulation', label: 'Calm My Body', shortLabel: 'Reset' },
  { tab: 'safeScripts', label: 'Safe Scripts', shortLabel: 'Scripts' },
  { tab: 'pause', label: 'Pause / No Contact', shortLabel: 'Pause' },
  { tab: 'speakToVoid', label: 'Speak to the Void', shortLabel: 'Unsent' },
  { tab: 'lenses', label: 'Understanding the Lenses', shortLabel: 'Lenses' },
  { tab: 'decoder', label: 'AI Somatic Decoder', shortLabel: 'AI Decoder', action: 'decoder' },
  { tab: 'daily', label: 'Somatic Reflections', shortLabel: 'Reflections' },
  { tab: 'journal', label: 'Somatic Journal', shortLabel: 'Journal' },
  { tab: 'library', label: 'Handbook Library', shortLabel: 'Library' },
  { tab: 'mediaCenter', label: 'Media Center', shortLabel: 'Media' },
  { tab: 'events', label: 'Event Comedy', shortLabel: 'Events' },
];

/** The group that owns a long label, or null. Used by specs to open a menu. */
export function groupLabelForDestination(label: string): string | null {
  return NAV_GROUPS.find((group) => group.destinations.some((destination) => destination.label === label))?.label ?? null;
}

/** The mobile strip's door label for the group that owns a destination. */
export function mobileDoorLabelForDestination(label: string): string | null {
  return NAV_GROUPS.find((group) => group.destinations.some((destination) => destination.label === label))?.mobileLabel ?? null;
}

/** Long label for a destination's compact short label, or null. */
export function destinationLabelForShort(shortLabel: string): string | null {
  return ALL_DESTINATIONS.find((destination) => destination.shortLabel === shortLabel)?.label ?? null;
}
