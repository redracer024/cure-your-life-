// SOURCE ANIMAL registry (Phase 3 §21).
//
// Where the raw Pattern Library inventory assigned a concept an animal
// metaphor and the assignment is UNAMBIGUOUS (one source row, or a repeated
// row with the SAME animal), the animal is registered here as fictional
// narrative metadata. Conflicting variant rows (e.g. Chronic Binger across
// Flight and Self-Regulation with different animals) are NOT registered —
// they stay pending editorial review per the expansion rules.
//
// Rules honored:
//   - animals are fictional metaphors; descriptions claim nothing about
//     human psychology, causes, or treatment
//   - ids are kebab-case and unique
//   - source ordinals preserve traceability to the raw inventory
//
// Entities intentionally consulted with existing body: Waffles, Echo, Claude,
// Ledger live in SEED_PATTERN_ANIMALS (handbook-pair characters) and are not
// duplicated here; their canonical records keep using the mature registry.

import type { PatternSourceAnimal, PatternSourceAnimalAssignment } from '../canonicalPattern';

function animal(id: string, displayName: string, description: string, sourceOrdinals: number[]): PatternSourceAnimal {
  return { id, displayName, description, sourceOrdinals };
}

export const SOURCE_ANIMALS: PatternSourceAnimal[] = [
  animal('animal-gunther-goose', 'Gunther the Goose', 'A fictional goose who answers first and honks loudest — recurring metaphor for anger arriving before the conversation can finish.', [10, 18]),
  animal('animal-sheldon-turtle', 'Sheldon the Turtle', 'A fictional turtle who pulls fully inside at the first shadow — recurring metaphor for meeting every observation as an attack.', [17]),
  animal('animal-marigold-cat', 'Marigold the Cat', 'A fictional cat whose purr and batted cup contradict each other — recurring metaphor for agreement in words and obstruction in behavior.', [19]),
  animal('animal-chatter-squirrel', 'Chatter the Squirrel', 'A fictional squirrel who buries other people\u2019s acorns by chattering over them — recurring metaphor for interrupting and steering every exchange.', [20, 31]),
  animal('animal-professor-owl', 'Professor the Owl', 'A fictional owl who answers a yes/no question with a syllabus — recurring metaphor for answering simple questions with escalating context.', [21]),
  animal('animal-bucky-beaver', 'Bucky the Beaver', 'A fictional beaver who keeps building past the pond\u2019s edge — recurring metaphor for work expanding into every rest.', [34]),
  animal('animal-jellyfish', 'The Jellyfish', 'A drifting creature that has no fixed shape to hold — recurring metaphor for attention relocating away from discomfort.', [36]),
  animal('animal-magpie', 'The Magpie', 'A bird known for gathering and displaying shiny things — recurring metaphor for disclosure outrunning the container.', [42]),
  animal('animal-clam', 'The Clam', 'Shut tight with the interior invisible — recurring metaphor for reporting life in headlines.', [43]),
  animal('animal-thistle-rabbit', 'Thistle the Rabbit', 'A fictional rabbit who startles at every rustle and then imagines worse ones — recurring metaphor for ambiguous signals resolving into worst cases.', [45]),
  animal('animal-bartholomew-tortoise', 'Bartholomew the Tortoise', 'A fictional tortoise who retreats a little further each season — recurring metaphor for participation steadily contracting.', [46]),
  animal('animal-opal-rabbit', 'Opal the Rabbit', 'A fictional rabbit who freezes mid-phrase and lets the moment pass — recurring metaphor for formed responses that die before spoken.', [48]),
  animal('animal-stonewall-cat', 'Stonewall the Cat', 'A fictional cat who selects exactly which doors stay closed — recurring metaphor for withholding what others concretely need.', [50]),
  animal('animal-houdini-raccoon', 'Houdini the Raccoon', 'A fictional raccoon who escapes every attention trap — recurring metaphor for converting direct attention into something adjacent.', [53]),
  animal('animal-barnaby-golden-retriever', 'Barnaby the Golden Retriever', 'A warm fictional dog who says yes with his whole body before the question lands — recurring metaphor for limits discovered only after they are crossed.', [59, 62]),
  animal('animal-henrietta-hen', 'Henrietta the Hen', 'A fictional hen who senses everyone\u2019s egg before her own — recurring metaphor for absorbing others\u2019 unmet needs automatically.', [60, 61]),
  animal('animal-duchess-greyhound', 'Duchess the Greyhound', 'A fictional greyhound who arrives suited up for races nobody entered — recurring metaphor for armor arriving before battles are asked for.', [63]),
  animal('animal-pip-mouse', 'Pip the Mouse', 'A small fictional mouse who squeaks sorry before crossing a room — recurring metaphor for apologies that precede their object.', [68]),
  animal('animal-peace-dove', 'Peace the Dove', 'A fictional dove who smooths every branch until the nest is gone — recurring metaphor for engineering around friction.', [69]),
  animal('animal-joy-hummingbird', 'Joy the Hummingbird', 'A fictional hummingbird who visits only the brightest flowers — recurring metaphor for positive reframing outrunning the negative.', [70]),
  animal('animal-serenity-butterfly', 'Serenity the Butterfly', 'A fictional butterfly who floats above every puddle — recurring metaphor for routing around ordinary pain through meaning systems.', [71]),
  animal('animal-earl-rooster', 'Earl the Rooster', 'A fictional rooster who crows early, certain the sun will not come up on its own — recurring metaphor for expecting support to disappear.', [75]),
  animal('animal-boomerang-cat', 'Boomerang the Cat', 'A fictional cat who approaches the hand and swats it when it arrives — recurring metaphor for moving toward and away in alternation.', [82]),
  animal('animal-sparrow-hummingbird', 'Sparrow the Hummingbird', 'A tiny fictional bird rationing its sips to the drop — recurring metaphor for tightening intake to feel safe.', [86]),
  animal('animal-dash-rabbit', 'Dash the Rabbit', 'A fictional rabbit who cannot stop running even inside the burrow — recurring metaphor for movement crossing into obligation.', [87]),
  animal('animal-moth', 'The Moth', 'Drawn straight into the flame it circles — recurring metaphor for disrupting one\u2019s own progress at the finish line.', [92]),
  animal('animal-hamster', 'The Hamster', 'Runs a wheel yet stockpiles endlessly around it — recurring metaphor for gathering frameworks while action is postponed.', [98, 101]),
  animal('animal-cat-on-keyboard', 'The Cat on the Keyboard', 'Sits down decisively on the work in progress — recurring metaphor for processing by drafting analysis onto every experience.', [102]),
  animal('animal-badger', 'The Badger', 'Keeps a set, remembers every slight to the sett — recurring metaphor for grievances kept warm long after their incidents.', [24, 79]),
  animal('animal-crow', 'The Crow', 'Notices everyone else\u2019s shiny gathering — recurring metaphor for others\u2019 fortunes registering as personal deficit.', [25, 78]),
  animal('animal-cat-ordinary', 'The Cat', 'Scans the room for intruders into its territory — recurring metaphor for relationships scanned repeatedly for third-party threats.', [26, 77]),
  animal('animal-ophelia-octopus', 'Ophelia the Octopus', 'Watches her own tank from just outside it — recurring metaphor for living from a watching position during one\u2019s own experience.', [103]),
];

export const SOURCE_ANIMAL_IDS: ReadonlySet<string> = new Set(SOURCE_ANIMALS.map((a) => a.id));

/**
 * Unambiguous pattern->source-animal assignments. Ambiguous multi-row
 * clusters (conflicting animals across variants) are deliberately absent —
 * those seed only after an editorial decision resolves them.
 */
export const SOURCE_ANIMAL_ASSIGNMENTS: PatternSourceAnimalAssignment[] = [
  { patternId: 'the-angry-one', animalId: 'animal-gunther-goose' },
  { patternId: 'the-defensive-one', animalId: 'animal-sheldon-turtle' },
  { patternId: 'the-passive-aggressive-one', animalId: 'animal-marigold-cat' },
  { patternId: 'the-chronic-interrupter', animalId: 'animal-chatter-squirrel' },
  { patternId: 'the-over-explainer', animalId: 'animal-professor-owl' },
  { patternId: 'the-workaholic', animalId: 'animal-bucky-beaver' },
  { patternId: 'the-chronic-escapist', animalId: 'animal-jellyfish' },
  { patternId: 'the-oversharer', animalId: 'animal-magpie' },
  { patternId: 'the-undersharer', animalId: 'animal-clam' },
  { patternId: 'the-doom-spiraler', animalId: 'animal-thistle-rabbit' },
  { patternId: 'the-withdrawn-one', animalId: 'animal-bartholomew-tortoise' },
  { patternId: 'the-self-silencer', animalId: 'animal-opal-rabbit' },
  { patternId: 'the-chronic-withholder', animalId: 'animal-stonewall-cat' },
  { patternId: 'the-deflector', animalId: 'animal-houdini-raccoon' },
  { patternId: 'the-boundary-less-one', animalId: 'animal-barnaby-golden-retriever' },
  { patternId: 'the-compulsive-caretaker', animalId: 'animal-henrietta-hen' },
  { patternId: 'the-white-knight', animalId: 'animal-duchess-greyhound' },
  { patternId: 'the-chronic-apologizer', animalId: 'animal-pip-mouse' },
  { patternId: 'the-conflict-avoidant', animalId: 'animal-peace-dove' },
  { patternId: 'the-pollyanna', animalId: 'animal-joy-hummingbird' },
  { patternId: 'the-spiritual-bypasser', animalId: 'animal-serenity-butterfly' },
  { patternId: 'the-unheld-one', animalId: 'animal-earl-rooster' },
  { patternId: 'the-avoidant-anxious-pendulum', animalId: 'animal-boomerang-cat' },
  { patternId: 'the-restrictor', animalId: 'animal-sparrow-hummingbird' },
  { patternId: 'the-over-exerciser', animalId: 'animal-dash-rabbit' },
  { patternId: 'the-saboteur', animalId: 'animal-moth' },
  { patternId: 'the-handbook-collector', animalId: 'animal-hamster' },
  { patternId: 'the-handbook-writer', animalId: 'animal-cat-on-keyboard' },
  { patternId: 'the-naive-one', animalId: 'animal-fawn-deer' },
  { patternId: 'the-fantasy-prone-one', animalId: 'animal-unicorn' },
  { patternId: 'the-resentful-one', animalId: 'animal-badger' },
  { patternId: 'the-envious-one', animalId: 'animal-crow' },
  { patternId: 'the-jealous-one', animalId: 'animal-cat-ordinary' },
  { patternId: 'the-observer', animalId: 'animal-ophelia-octopus' },
];

// Two extra animals referenced by unambiguous single-row assignments above.
const EXTRA_ANIMALS: PatternSourceAnimal[] = [
  animal('animal-fawn-deer', 'The Fawn', 'Alert, generous, and easily overlooked — recurring metaphor for extending trust well past the evidence.', [99]),
  animal('animal-unicorn', 'The Unicorn', 'Imaginary, vivid, and more furnished than the forest around it — recurring metaphor for inhabiting imagined lives.', [100]),
];

export const ALL_SOURCE_ANIMALS: PatternSourceAnimal[] = [...SOURCE_ANIMALS, ...EXTRA_ANIMALS];

export function getSourceAnimalById(id: string): PatternSourceAnimal | null {
  return ALL_SOURCE_ANIMALS.find((a) => a.id === id) ?? null;
}

/** Resolve the pattern's source animal, honest-null when none is registered. */
export function resolveSourceAnimalForPattern(patternId: string): PatternSourceAnimal | null {
  const assignment = SOURCE_ANIMAL_ASSIGNMENTS.find((a) => a.patternId === patternId);
  if (!assignment) return null;
  return getSourceAnimalById(assignment.animalId);
}
