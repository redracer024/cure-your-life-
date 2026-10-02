import type {
  AttachmentConfigurationId,
  AttachmentDimensionalPositionId,
  AttachmentPairingProfile,
} from '../../types/attachment';

const POSITIONS: readonly AttachmentDimensionalPositionId[] = [
  'lower-anxiety-lower-avoidance',
  'higher-anxiety-lower-avoidance',
  'lower-anxiety-higher-avoidance',
  'higher-anxiety-higher-avoidance',
];

const PAIRING_TITLES: Partial<Record<AttachmentConfigurationId, string>> = {
  'lower-anxiety-lower-avoidance--lower-anxiety-lower-avoidance': 'Two relatively secure patterns',
  'lower-anxiety-lower-avoidance--higher-anxiety-lower-avoidance': 'Relative security with stronger reassurance needs',
  'lower-anxiety-lower-avoidance--lower-anxiety-higher-avoidance': 'Relative security with stronger independence needs',
  'lower-anxiety-lower-avoidance--higher-anxiety-higher-avoidance': 'Relative security with approach-distance tension',
  'higher-anxiety-lower-avoidance--higher-anxiety-lower-avoidance': 'Two reassurance-sensitive patterns',
  'higher-anxiety-lower-avoidance--lower-anxiety-higher-avoidance': 'The classic pursue-withdraw risk',
  'higher-anxiety-lower-avoidance--higher-anxiety-higher-avoidance': 'Strong reassurance needs meeting approach-distance tension',
  'lower-anxiety-higher-avoidance--lower-anxiety-higher-avoidance': 'Two highly independent patterns',
  'lower-anxiety-higher-avoidance--higher-anxiety-higher-avoidance': 'Distance meeting approach-distance tension',
  'higher-anxiety-higher-avoidance--higher-anxiety-higher-avoidance': 'Two approach-distance patterns',
};

const POSITION_LABELS: Record<AttachmentDimensionalPositionId, string> = {
  'lower-anxiety-lower-avoidance': 'Lower anxiety + lower avoidance',
  'higher-anxiety-lower-avoidance': 'Higher anxiety + lower avoidance',
  'lower-anxiety-higher-avoidance': 'Lower anxiety + higher avoidance',
  'higher-anxiety-higher-avoidance': 'Higher anxiety + higher avoidance',
};

const POSITION_SHORTHAND: Record<AttachmentDimensionalPositionId, string> = {
  'lower-anxiety-lower-avoidance': 'Relatively secure',
  'higher-anxiety-lower-avoidance': 'Anxious / preoccupied shorthand',
  'lower-anxiety-higher-avoidance': 'Avoidant / dismissive shorthand',
  'higher-anxiety-higher-avoidance': 'Higher-anxiety + higher-avoidance',
};

/** Canonicalize dimension regions without losing which entered participant is which. */
export function canonicalizeAttachmentPairing(
  participantAPosition: AttachmentDimensionalPositionId,
  participantBPosition: AttachmentDimensionalPositionId,
): {
  id: AttachmentConfigurationId;
  participantAPosition: AttachmentDimensionalPositionId;
  participantBPosition: AttachmentDimensionalPositionId;
  participantAIsCanonicalA: boolean;
} {
  const aRank = POSITIONS.indexOf(participantAPosition);
  const bRank = POSITIONS.indexOf(participantBPosition);
  const participantAIsCanonicalA = aRank <= bRank;
  const first = participantAIsCanonicalA ? participantAPosition : participantBPosition;
  const second = participantAIsCanonicalA ? participantBPosition : participantAPosition;
  return {
    id: `${first}--${second}`,
    participantAPosition,
    participantBPosition,
    participantAIsCanonicalA,
  };
}

export const ATTACHMENT_PAIRINGS: readonly AttachmentPairingProfile[] = POSITIONS.flatMap((first, index) =>
  POSITIONS.slice(index).map((second) => {
    const id = `${first}--${second}` as AttachmentConfigurationId;
    const familiarLabels = Array.from(new Set([POSITION_SHORTHAND[first], POSITION_SHORTHAND[second]]));
    return {
      id,
      label: PAIRING_TITLES[id]!,
      participantAPosition: first,
      participantBPosition: second,
      familiarLabels,
      development: false,
    };
  }),
);

export function getAttachmentPairing(id: AttachmentConfigurationId): AttachmentPairingProfile | undefined {
  return ATTACHMENT_PAIRINGS.find((pairing) => pairing.id === id);
}

export function getAttachmentPairingPositionLabel(position: AttachmentDimensionalPositionId): string {
  return POSITION_LABELS[position];
}

export function getAttachmentPairingTitle(id: AttachmentConfigurationId): string {
  return PAIRING_TITLES[id] ?? id.replace(/--/g, ' + ').replace(/-/g, ' ');
}
