import type { Ailment } from '../../types';
import { resolveAilmentTones } from './contentSelectors';

export const getEnrichedAilment = (ailment: Ailment): Required<Ailment> => {
    const defaultMedicalSafety = {
        critical_alerts: [
            "Sudden, severe, or excruciating pain with no obvious cause",
            "Pain that begins after a major physical injury or trauma",
            "Pain accompanied by fever, chills, night sweats, or unexplained weight loss",
            "Pain with new neurological deficits like weakness, numbness, or loss of coordination",
            "Pain that steadily worsens despite rest, splinting, or gentle care",
            "New pain in a patient with a personal history of cancer"
        ],
        seek_immediate_care_if: [
            "You experience sudden, unbearable pain or pain following a major injury",
            "Your pain is accompanied by high fever, confusion, or a cold, pale limb",
            "You experience sudden weakness, numbness, or loss of bowel or bladder control"
        ],
        schedule_care_if: [
            "Your pain is persistent, gradually worsening, or lasts longer than 2-3 weeks",
            "You have pain with unexplained weight loss, night sweats, or a history of cancer",
            "Your joint or muscle pain is accompanied by persistent morning stiffness or visible swelling"
        ],
        self_care_allowed_if: "Self-care is only appropriate for mild, familiar symptoms without any red flags, and it should never delay medical evaluation when symptoms are new, persistent, or worsening.",
        do_not_ignore: "Chronic or severe pain should not be masked with analgesics without a professional diagnosis of the underlying physical cause.",
        disclaimer: "This app is for education and self-reflection only. It does not diagnose, treat, prevent, or cure disease. Seek professional medical care for diagnosis, treatment, medication decisions, or urgent symptoms."
    };

    return {
        ...ailment,
        structuredContent: ailment.structuredContent || null,
        // No invented tag fallback: a record with no authored tags renders with
        // no tags rather than inheriting generic psychosomatic labels (e.g.
        // "posture check" on pneumonia) that mislabel the condition.
        tags: ailment.tags ?? [],
        riskLevel: ailment.riskLevel || "Moderate",
        tones: resolveAilmentTones(ailment),
        medical_safety: ailment.medical_safety || defaultMedicalSafety
    };
};
