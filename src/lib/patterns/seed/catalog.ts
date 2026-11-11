// SEED catalog for Pattern Dynamics — architecture fixtures, not final copy.
//
// Editorial status: seed records are DRAFT / EDITORIAL REVIEW PENDING. The copy
// is deliberately short; it exists to prove the canonical model, dimensions,
// pairings, and UI — not to certify psychology content. The one exception is
// `martyr`: the first REAL canonical record (status needs-review, unpublished)
// backed by an approved editorial handbook, pending full editorial review.
//
// Canonical rule: one record per pattern. Multi-family membership never
// duplicates a record.

import type { PatternAnimal, PatternDefinition } from '../canonicalPattern';

export const SEED_PATTERN_ANIMALS: PatternAnimal[] = [
  {
    id: 'animal-chameleon',
    name: 'The Chameleon',
    species: 'chameleon',
    displayName: 'The Chameleon',
    description: 'Changes color to match whatever surface it rests on. Optional imagery for patterns organized around adapting to others.',
    status: 'draft',
    provenance: 'bodysignal-framework',
  },
  {
    id: 'animal-hedgehog',
    name: 'The Hedgehog',
    species: 'hedgehog',
    displayName: 'The Hedgehog',
    description: 'Soft inside, quills out when approached too fast. Optional imagery for distance-keeping patterns.',
    status: 'draft',
    provenance: 'bodysignal-framework',
  },
  {
    id: 'animal-retriever',
    name: 'The Golden Retriever',
    species: 'dog',
    displayName: 'The Golden Retriever',
    description: 'Loyal, warm, and anxious about being a bother. Optional imagery for closeness-seeking patterns.',
    status: 'draft',
    provenance: 'bodysignal-framework',
  },
  {
    // Waffles: fictional recurring metaphor for the People-Pleaser editorial
    // pair — boundaries, preferences, and saying what you actually want. The
    // guide explicitly rejects mystical breed-selection causation; no claim
    // here (or in the guide) that all Border Collies behave like Waffles.
    id: 'waffles-border-collie',
    name: 'Waffles',
    species: 'dog (Border Collie)',
    displayName: 'Waffles the Border Collie',
    description: 'An intensely observant fictional Border Collie who keeps herding lingering houseguests toward the kitchen because somebody in this relationship has to end the evening. Recurring metaphor for boundaries, preferences, and saying what you actually want.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Echo: fictional recurring metaphor for the Chronic Liar editorial pair —
    // contradiction, accountability, and the relief of having only one version
    // to keep straight. The guide explicitly treats Echo as a comedy device;
    // no claim here (or in the guide) that parrots archive household speech,
    // understand truth, or detect lies.
    id: 'echo-parrot',
    name: 'Echo',
    species: 'parrot',
    displayName: 'Echo the Parrot',
    description: 'A fictional parrot who inconveniently repeats old versions of the Chronic Liar’s stories at exactly the wrong time. Recurring metaphor for contradiction, accountability, and the relief of no longer maintaining multiple versions.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Claude: fictional recurring metaphor for The Invisible One editorial
    // pair — preferences, presence, and occupying space without apology. The
    // guide explicitly rejects the children's-book camouflage story and any
    // idea that Claude understands humans; no claim here (or in the guide)
    // that chameleons diagnose, detect, or model human psychology.
    id: 'claude-chameleon',
    name: 'Claude',
    species: 'chameleon',
    displayName: 'Claude the Chameleon',
    description: 'A fictional chameleon who adapts to his branch without ever concluding that he should stop existing. Recurring metaphor for having preferences, adjusting to context, and remaining unmistakably yourself while doing it.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // No breed field exists on PatternAnimal; "Sphynx" lives in species,
    // displayName, and description per the existing design.
    id: 'ledger-sphynx',
    name: 'Ledger',
    species: 'cat (Sphynx)',
    // displayName deliberately stays just "Ledger": the full phrase matches a
    // chapter heading inside the unpublished handbook, and unpublished
    // editorial strings must not ride into the production bundle through
    // canonical metadata. Species carries the breed.
    displayName: 'Ledger',
    description: 'A hairless, frequently cold, chronically unimpressed cat who becomes the Martyr guide’s unwilling beneficiary and living metaphor for unnecessary sacrifice, invisible contracts, and learning that care does not require suffering.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  }  ,
  {
    // Evasion: fictional recurring metaphor for the definitive Avoider
    // editorial pair (the-phantom-exit.md + the-door-you-can-choose.md) —
    // escape routes, managed closeness, and conversations avoided by
    // pretending to be deceased. The text treats Evasion as a comedy device;
    // no claim here (or in the guides) that real opossums behave this way,
    // that wildlife behavior models human psychology, or that any of this is
    // advice about animals.
    id: 'evasion-opossum',
    name: 'Evasion',
    species: 'opossum (Virginia)',
    displayName: 'Evasion the Opossum',
    description: 'A fictional opossum who stages a dramatic funeral whenever a conversation becomes inconvenient, then reappears five minutes later eating a grape. Narrative metaphor for the recurring relational-distancing pattern the Avoider guide satirizes: keeping every escape route open and borrowing the right to leave to avoid every conversation about what was agreed.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  // Distance/Withdrawal batch guide mascots (§19): guide-level fictional
  // narrative animals carried by the imported manuscripts' animalId, never
  // canonical-animal overwrites (all six canonicals keep animals: []). No
  // animal psychology, no husbandry claims, no wildlife facts — the guides
  // themselves label these characters as fiction.
  {
    // Cipher: fictional recurring metaphor for the definitive Silenced One
    // editorial pair (the-art-of-the-void.md + a-voice-with-choices.md) — the
    // only recipient of the unedited draft. A ball python kept as a comedy
    // device; no claim that real snakes behave this way or that reptile care
    // models anything about people.
    id: 'cipher-ball-python',
    name: 'Cipher',
    species: 'ball python',
    displayName: 'Cipher the Ball Python',
    description: 'A fictional ball python who receives every sentence their owner edits out of every conversation, uncensored, because a snake asks no follow-up questions. Narrative metaphor for the recurring self-silencing pattern the Silenced One guides satirize: withholding, minimizing, and retracting what wants representation.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Buffering: fictional recurring metaphor for the definitive Withdrawn One
    // editorial pair (the-human-ghost.md + a-way-back-that-fits.md) — life on
    // hold music. A two-toed sloth kept as a comedy device; no claim that real
    // sloths model human participation or rest.
    id: 'buffering-sloth',
    name: 'Buffering',
    species: 'two-toed sloth',
    displayName: 'Buffering the Two-Toed Sloth',
    description: 'A fictional two-toed sloth who responds to every plan, message, and commitment at sloth speed while the loading circle spins. Narrative metaphor for the recurring reduced-participation pattern the Withdrawn One guides satirize: life contracting until the hold music becomes the whole soundtrack.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Peace: fictional recurring metaphor for the definitive Conflict-Avoidant
    // editorial pair (the-hard-conversation-that-never-happens.md +
    // peace-with-room-for-disagreement.md) — every difficult sentence declared
    // a threat to world peace. A dove kept as a comedy device; no claim about
    // real doves.
    id: 'peace-dove',
    name: 'Peace',
    species: 'dove',
    displayName: 'Peace the Dove',
    description: 'A fictional dove who coos over every delicate topic and declares each difficult sentence a threat to world peace. Narrative metaphor for the recurring sidestepping pattern the Conflict-Avoidant guides satirize: neutralizing disagreement until the concern remains but the conversation never happens.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Boulder: fictional recurring metaphor for the definitive Stonewaller
    // editorial pair (the-house-with-no-door.md + a-door-a-pause-a-way-back.md)
    // — a house with no door and a wall with an admission price. A tortoise
    // kept as a comedy device; no claim about real tortoises.
    id: 'boulder-tortoise',
    name: 'Boulder',
    species: 'tortoise',
    displayName: 'Boulder the Tortoise',
    description: 'A fictional tortoise who bricks up the doorway whenever a discussion gets close, then handles public relations from inside the shell. Narrative metaphor for the recurring blocked-exchange pattern the Stonewaller guides satirize: reciprocal engagement discontinued without a workable route forward.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Sheldon: fictional recurring metaphor for the definitive Chronic
    // Withholder editorial pair (the-door-that-never-opens.md +
    // make-your-participation-real.md) — warm responses in storage. A clam
    // kept as a comedy device; no claim about real clams.
    id: 'sheldon-clam',
    name: 'Sheldon',
    species: 'clam',
    displayName: 'Sheldon the Clam',
    description: 'A fictional clam who reviews the release forms on every warm response while the door stays closed. Narrative metaphor for the recurring responsiveness pattern the Chronic Withholder guides satirize: professed involvement without the acknowledgment, appreciation, or offered care actually made available.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Pearl: fictional recurring metaphor for the definitive Undersharer
    // editorial pair (the-vault-with-no-visitor-policy.md +
    // choose-what-they-need-to-know.md) — a redacted biography under guard. An
    // oyster kept as a comedy device; no claim about real oysters.
    id: 'pearl-oyster',
    name: 'Pearl',
    species: 'oyster',
    displayName: 'Pearl the Oyster',
    description: 'A fictional oyster who guards the files of a redacted biography and reminds everyone that curiosity is not a warrant. Narrative metaphor for the recurring disclosure pattern the Undersharer guides satirize: expecting understanding from an abstract while the relevant personal information stays locked in the vault.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  // Genre 1 final batch guide mascots (§24): guide-level fictional narrative
  // animals carried by the imported manuscripts' animalId. The three existing
  // canonicals keep animals: [] — no canonical overwrite, and the newly
  // promoted commitment-phobe canonical registers no canonical animal (the
  // raw #28 source animal is a superseded raw-intake row, not repository
  // truth). No animal psychology, no husbandry, no wildlife facts: the guides
  // themselves label each character as fiction.
  {
    // Cutt: fictional recurring metaphor for the definitive Deflector
    // editorial pair (every-question-except-the-one-asked.md +
    // answer-decline-or-name-what-you-dont-know.md) — conversational weather
    // and a forecast badge. A cuttlefish kept as a comedy device; no claim
    // about real cuttlefish biology or cognition.
    id: 'cutt-cuttlefish',
    name: 'Cutt',
    species: 'cuttlefish',
    displayName: 'Cutt the Cuttlefish',
    description: 'A fictional cuttlefish who answers every question by releasing ink — jokes, tangents, speeches — until the original question is somewhere under the weather. Narrative metaphor for the recurring redirection pattern the Deflector guides satirize: a beautifully accurate tangent that is still a tangent.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Gazelle: fictional recurring metaphor for the definitive
    // Commitment-Phobe editorial pair (the-next-clearing.md +
    // choose-it-negotiate-it-or-end-it.md) — commissioned routes to the next
    // clearing before any decision. No claim that real gazelles behave this
    // way, and no predator/safe-clearing psychology: the guides label the
    // shadow as uncertain and the animal as fiction.
    id: 'gazelle-gazelle',
    name: 'Gazelle',
    species: 'gazelle',
    displayName: 'Gazelle',
    description: 'A fictional gazelle who enjoys each promising clearing while already commissioning a route to the next one — one hundred and forty-seven clearings so far, each briefly the answer. Narrative metaphor for the recurring commitment pattern the Commitment-Phobe guides satirize: promising a future and relocating before it arrives.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Scuttle: fictional recurring metaphor for the definitive Chronic
    // Escapist editorial pair (how-to-leave-every-room-youre-standing-in.md
    // + finish-the-decision-before-you-change-the-scenery.md) — lateral
    // hallways of doors and a treadmill on a boat. No claim about real crab
    // locomotion or crab psychology.
    id: 'scuttle-crab',
    name: 'Scuttle',
    species: 'crab',
    displayName: 'Scuttle the Crab',
    description: 'A fictional crab who handles difficult rooms by moving sideways into a magnificent new hallway of doors, relief included. Narrative metaphor for the recurring substitution pattern the Chronic Escapist guides satirize: the new thing never settling the old thing.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Hummer: fictional recurring metaphor for the definitive Pendulum
    // editorial pair (forever-until-the-flicker.md +
    // stop-promising-from-the-top-of-the-swing.md) — a speech about forever
    // printed on paper labeled SUBJECT TO NEXT FLICKER. No claim about real
    // hummingbird energy, flight, or behavior; the impossible hover is a
    // narrative invention.
    id: 'hummer-hummingbird',
    name: 'Hummer',
    species: 'hummingbird',
    displayName: 'Hummer the Hummingbird',
    description: 'A fictional hummingbird who declares each flower her permanent address, then needs a perch elsewhere — both announcements sincere, neither one settled. Narrative metaphor for the recurring swing pattern the Pendulum guides satirize: both ends of the arc sounding like a final decision.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  // Genre 2 guide mascots (§19): guide-level fictional narrative animals
  // carried by the imported manuscripts' animalId. Existing canonicals keep
  // their reviewed animals (people-pleaser keeps Waffles, martyr keeps
  // Ledger, self-abandoner keeps the chameleon) — no canonical overwrite.
  // No animal psychology, no husbandry, no wildlife facts: the guides label
  // each character as fiction.
  {
    // Genre 2 definitive packages' guide mascots. Liability the Beaver is
    // the Over-Responsible One's dam-and-sign infrastructure comedy.
    id: 'liability-beaver',
    name: 'Liability',
    species: 'North American beaver',
    displayName: 'Liability the Beaver',
    description: 'A fictional beaver who compulsively dam-ifies every loose end, extra safety-net work, and the unasked ownership of other people\'s outcomes. Narrative metaphor for the recurring responsibility pattern the Over-Responsible One guides satirize: making every loose end a personal emergency.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Patient Zero is the Compulsive Caretaker's unrequested-management comedy.
    id: 'patient-zero-guinea-pig',
    name: 'Patient Zero',
    species: 'hairless guinea pig',
    displayName: 'Patient Zero the Guinea Pig',
    description: 'A fictional hairless guinea pig whose every ordinary inconvenience is treated as a critical intake at an emergency department that nobody asked for. Narrative metaphor for the recurring takeover pattern the Compulsive Caretaker guides satirize: care that becomes an unrequested management service.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Band-Aid is the Enabler's consequence-absorbing comedy. No veterinary
    // or substance-treatment claims in either direction.
    id: 'band-aid-sugar-glider',
    name: 'Band-Aid',
    species: 'sugar glider',
    displayName: 'Band-Aid the Sugar Glider',
    description: 'A fictional sugar glider who glides in to patch every crash, hide every broken glass, and explain every warning as a misunderstanding. Narrative metaphor for the recurring consequence-absorbing pattern the Enabler guides satirize: supporting the continuation instead of the repair.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Savior is the White Knight's rescue-operation comedy. No species-
    // behavior claims; the pig is cartoon fiction.
    id: 'savior-rescue-pig',
    name: 'Savior',
    species: 'rescue pig',
    displayName: 'Savior the Rescue Pig',
    description: 'A fictional pig who arrives at every difficulty with a rehabilitated life plan the occupant never requested. Narrative metaphor for the recurring rescue-role pattern the White Knight guides satirize: a relationship that only ever runs through the rescue operation.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Barnaby is the Boundary-Less One's everything-is-permitted comedy.
    id: 'barnaby-golden-retriever',
    name: 'Barnaby',
    species: 'golden retriever',
    displayName: 'Barnaby the Golden Retriever',
    description: 'A fictional golden retriever who greets every request as an automatic yes and treats every objection as an appeal to reconsider. Narrative metaphor for the recurring access pattern the Boundary-Less One guides satirize: turning every request into permission.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Deadline is the Overloaded One's overcommitted-calendar comedy.
    id: 'deadline-fancy-rat',
    name: 'Deadline',
    species: 'fancy rat',
    displayName: 'Deadline the Fancy Rat',
    description: 'A fictional fancy rat whose calendar books more life than can actually be lived, and whose answer to overload is another meeting. Narrative metaphor for the recurring capacity pattern the Overloaded One guides satirize: persisting beyond workable capacity instead of changing the promise.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Abandon is the Self-Abandoner's empty-shell comedy.
    id: 'abandon-hermit-crab',
    name: 'Abandon',
    species: 'hermit crab',
    displayName: 'Abandon the Hermit Crab',
    description: 'A fictional hermit crab who keeps moving out of the shell that actually fits, letting other people decide the furniture. Narrative metaphor for the recurring self-override pattern the Self-Abandoner guides satirize: consulting everyone except the person who lives there.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Applause is the Approval Seeker's audition comedy. No primate-cognition
    // or training claims; the monkey is cartoon fiction.
    id: 'applause-capuchin',
    name: 'Applause',
    species: 'capuchin monkey',
    displayName: 'Applause the Capuchin',
    description: 'A fictional capuchin who runs the performance reviews for a life rendered as a nonstop audition, clapping for whoever agrees with him. Narrative metaphor for the recurring evaluation pattern the Approval Seeker guides satirize: clapping for your own captivity.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Pip is the Chronic Apologizer's preemptive-regret comedy.
    id: 'pip-mouse',
    name: 'Pip',
    species: 'mouse',
    displayName: 'Pip the Mouse',
    description: 'A fictional mouse who apologizes for the apology, the apology\'s timing, the apology\'s tone, and the general inconvenience of existing. Narrative metaphor for the recurring premature-repair pattern the Chronic Apologizer guides satirize: taking the blame before anyone has identified the problem.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Manny is the Serial Fixer's renovation-comedy mantis shrimp.
    id: 'manny-mantis-shrimp',
    name: 'Manny',
    species: 'mantis shrimp',
    displayName: 'Manny the Mantis Shrimp',
    description: 'A fictional mantis shrimp who dates the blueprint and resents the person who keeps failing to be renovated. Narrative metaphor for the recurring blueprint pattern the Serial Fixer guides satirize: relating to a preferred revision instead of the person.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Dispatch is the generic Chronic Rescuer's overdeployment comedy. The
    // puffin's equipment and decisions are invented fiction; no animal
    // cognition, welfare, husbandry, or pet-advice claims, and no relation
    // to real rescue operations or animals.
    id: 'dispatch-puffin',
    name: 'Dispatch',
    species: 'puffin',
    displayName: 'Dispatch the Puffin',
    description: 'A fictional puffin in an orange flotation vest with a radio, an incident clipboard, and a rescue basket sized for an adult, who deploys an enormous emergency operation for every minor complication. Narrative metaphor for the recurring intervention pattern the Chronic Rescuer guides satirize: launching the entire emergency response team for buildings that are not on fire.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Triage is the Chronic Rescuer of Strays' capacity comedy. No welfare
    // advice, colony management, or surrender instructions: the package
    // itself grounds welfare in qualified real-world support.
    id: 'triage-barn-cat',
    name: 'Triage',
    species: 'barn cat',
    displayName: 'Triage the Barn Cat',
    description: 'A fictional barn cat who keeps just-one-more-ing the intake list and treats every capacity question as another form of affection. Narrative metaphor for the recurring intake pattern the Chronic Rescuer of Strays guides satirize: adding another rescue instead of making an actual capacity decision.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  // Genre 3 batch mascots (pursuit / reassurance / fear of disconnection).
  // One narrative metaphor per package; no animal-behavior, breed, care, or
  // acquisition claims anywhere (the packages removed that material).
  {
    // Tether is the Anxious Clinger's connection-service comedy. No breed
    // separation-threshold or loyalty claims: her clipboard and proximity are
    // invented.
    id: 'tether-vizsla',
    name: 'Tether',
    species: 'Hungarian Vizsla',
    displayName: 'Tether the Vizsla',
    description: 'A fictional Hungarian Vizsla who appoints herself director of a connection service that never closes and reviews who blinks when. Narrative metaphor for the recurring pursuit pattern the Anxious Clinger guides satirize: turning every pause into a relationship emergency.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Boundary is the Unheld One's admissions comedy. The name deliberately
    // does NOT imply boundaries are pathology; no species-care or nocturnal
    // advice remains (the package removed it).
    id: 'boundary-pygmy-hedgehog',
    name: 'Boundary',
    species: 'African pygmy hedgehog',
    displayName: 'Boundary the Hedgehog',
    description: 'A fictional African pygmy hedgehog with a small desk beside a gate whose admissions rules do not match what the occupant actually wants. Narrative metaphor for the receiving pattern the Unheld One guides satirize: rejecting the delivery and complaining nothing arrived.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Metric is the Chronic Comparer's scoreboard comedy. His vanity and
    // reflection feud are invented fiction; no bird-behavior claims.
    id: 'metric-peacock',
    name: 'Metric',
    species: 'peacock',
    displayName: 'Metric the Peacock',
    description: 'A fictional peacock who keeps a leaderboard nobody else signed up for and files complaints against his own reflection. Narrative metaphor for the ranking pattern the Chronic Comparer guides satirize: auditing everyone else\'s life and missing your own.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Margot is the Jealous One's closed-verdict comedy. No shiny-object or
    // possession science; the case file is imaginary.
    id: 'margot-magpie',
    name: 'Margot',
    species: 'magpie',
    displayName: 'Margot the Magpie',
    description: 'A fictional magpie prosecutor with a desk, a stamp, and an imaginary case file whose verdict is ready before the evidence arrives. Narrative metaphor for the surveillance pattern the Jealous One guides satirize: calling an interrogation a check-in.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Corvina is the Envious One's next-nest comedy. No corvid cognition or
    // collecting claims; "I'll be satisfied when" is a fictional running
    // sentence.
    id: 'corvina-crow',
    name: 'Corvina',
    species: 'crow',
    displayName: 'Corvina the Crow',
    description: 'A fictional crow with a remarkable collection of shiny objects and absolutely no interest in the object she acquired yesterday, patron saint of "I\'ll be satisfied when." Narrative metaphor for the coveting pattern the Envious One guides satirize: wanting what someone else has until your own life becomes a waiting room.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Bruno is the Resentful One's museum comedy. The archive and the person
    // suggesting fewer drawers are invented; no badger-behavior claims.
    id: 'bruno-badger',
    name: 'Bruno',
    species: 'badger',
    displayName: 'Bruno the Badger',
    description: 'A fictional badger who runs a museum of grievances from a desk made of obsolete apologies, with a drawer for everything and a drawer for people who suggest fewer drawers. Narrative metaphor for the grievance pattern the Resentful One guides satirize: keeping the past open for business.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Riptide is the Emotional Flooder's water-feature comedy. No otter or
    // wildlife facts; the flood, the faucet, and the missing drain are images.
    id: 'riptide-otter',
    name: 'Riptide',
    species: 'otter',
    displayName: 'Riptide the Otter',
    description: 'A fictional otter operating the world\'s least suitable indoor water feature, who hears the carpet is damp and adds more water so the carpet will understand how serious this is. Narrative metaphor for the escalation pattern the Emotional Flooder guides satirize: making overwhelm harder to handle by adding more of it.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Quill is the Fearful-Avoidant Dynamics doorway comedy. Quill's mixed
    // signals are invented; the teaching lens stays attachment-informed, and
    // no touch or hedgehog-care advice remains (the package removed it).
    id: 'quill-hedgehog',
    name: 'Quill',
    species: 'hedgehog',
    displayName: 'Quill the Hedgehog',
    description: 'A fictional hedgehog beside a door with a retractable welcome mat, who sends an engraved invitation and then appears surprised that someone approached the house. Narrative metaphor for the competing-concerns pattern the Fearful-Avoidant Dynamics guides teach: a welcome that keeps announcing the guest is already leaving.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  // Genre 4 batch mascots (anger / defense / control). One narrative
  // metaphor per package; no animal-behavior, biology, care, or acquisition
  // claims anywhere (the packages removed that material). Victor and
  // Cassandra are BOTH fictional vultures on purpose — species overlap is
  // intentional and does not merge the Cynic and Negative Nelly lenses.
  {
    // Wrath is the Angry One's escalation comedy. Gunther the goose is an
    // acknowledged retired source character, not a second canonical mascot.
    id: 'wrath-honey-badger',
    name: 'Wrath',
    species: 'honey badger',
    displayName: 'Wrath the Honey Badger',
    description: 'A fictional honey badger who files a complaint about the smoke from bridges he burned and blames the appliance. Narrative metaphor for the escalation pattern the Angry One guides satirize: anger that displaces proportionate expression and workable action.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Sheldon is the Defensive One's drawbridge comedy (distinct from
    // Sheldon the fictional clam in Chronic Withholder: shared name, not a
    // merged pattern).
    id: 'sheldon-turtle',
    name: 'Sheldon',
    species: 'turtle',
    displayName: 'Sheldon the Turtle',
    description: 'A fictional turtle whose drawbridge rises before the sentence ends, rebutting from inside a shell that serves as an imaginary review office. Narrative metaphor for the premature-defense pattern the Defensive One guides satirize: protecting a position before examining the claim.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Fine is the Passive-Aggressive One's smiling-standoff comedy. Marigold
    // the cat is an acknowledged retired source character.
    id: 'fine-shiba-inu',
    name: 'Fine',
    species: 'Shiba Inu',
    displayName: 'Fine the Shiba Inu',
    description: 'A fictional Shiba Inu who agrees out loud, obstructs quietly, and keeps a hidden trial running behind a smiling denial. Narrative metaphor for the indirect-resistance pattern the Passive-Aggressive One guides satirize: grievance expressed while the terms stay denied or obscured.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Fume is the "I'm Not Angry" One's thermostat comedy. Gunther the goose
    // is an acknowledged retired source character.
    id: 'fume-cane-toad',
    name: 'Fume',
    species: 'cane toad',
    displayName: 'Fume the Cane Toad',
    description: 'A fictional cane toad whose thermostat reads fine in every season of denial while a file of relabels grows beside it. Narrative metaphor for the anger-denial pattern the "I\'m Not Angry" One guides satirize: denial or relabeling of one\'s own anger obstructing the actual concern.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Chaos is the Controller's department-management comedy, including the
    // attempted self-chosen rename to Reginald.
    id: 'chaos-ferret',
    name: 'Chaos',
    species: 'ferret',
    displayName: 'Chaos the Ferret',
    description: 'A fictional ferret who turns every shared space into a department he manages, with a label maker, a re-do list, and an itinerary nobody co-signed, and who has definitely not renamed himself Reginald. Narrative metaphor for the imposed-authority pattern the Controller guides satirize: governing choices that were never his to govern.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Klaxon is the Hypervigilant One's alarm-sweep comedy. Gerald the
    // parrot is an acknowledged retired source character.
    id: 'klaxon-meerkat',
    name: 'Klaxon',
    species: 'meerkat',
    displayName: 'Klaxon the Meerkat',
    description: 'A fictional meerkat whose repeated alarm announces every delivery notification as an incident command center. Narrative metaphor for the persistent-monitoring pattern the Hypervigilant One guides satirize: scanning that can exceed current evidence without ever being an accusation.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Guinevere is the Guilt-Tripper's subscription-favor comedy.
    id: 'guinevere-cat',
    name: 'Guinevere',
    species: 'cat',
    displayName: 'Guinevere the Cat',
    description: 'A fictional cat who converts a favor into a subscription, turns a no into a character defect, and rates every independent choice as an unpaid invoice. Narrative metaphor for the guilt-leverage pattern the Guilt-Tripper guides satirize: using moral debt as the collection method.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Talon is the Persecutor's courtroom-field comedy; the identification
    // of a target precedes inquiry.
    id: 'talon-hawk',
    name: 'Talon',
    species: 'hawk',
    displayName: 'Talon the Hawk',
    description: 'A fictional hawk case officer who circles the field with a verdict already stamped in the folder she is still filling in. Narrative metaphor for the punitive-blame pattern the Persecutor guides satirize: assigning a culprit before learning what happened.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Percy is the Self-Righteous One's certificate display comedy,
    // deliberately distinct from Metric the Chronic Comparer peacock.
    id: 'percy-peacock',
    name: 'Percy',
    species: 'peacock',
    displayName: 'Percy the Peacock',
    description: 'A fictional peacock who displays certificates he awarded himself and presides over review ceremonies at which he is, by definition, above review. Narrative metaphor for the claimed-superiority pattern the Self-Righteous One guides satirize: correctness or virtue used as exemption from scrutiny.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Cassandra is Negative Nelly's circling-forecast comedy. She is a
    // fictional vulture ON PURPOSE alongside Victor the Cynic's fictional
    // vulture: shared species, different lenses, no merged pattern.
    id: 'cassandra-vulture',
    name: 'Cassandra',
    species: 'vulture',
    displayName: 'Cassandra the Vulture',
    description: 'A fictional vulture who circles the same still-standing tree every morning with a forecast desk and flight logs that rate the day terrible regardless of the weather. Narrative metaphor for the negative-weighting pattern the Negative Nelly guides satirize: presenting pessimistic forecasts as settled facts.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Victor is the Cynic's sincerity-inspection comedy. He is a fictional
    // vulture ON PURPOSE alongside Cassandra: shared species, different
    // lenses (motive distrust vs outcome forecast), no merged pattern.
    id: 'victor-vulture',
    name: 'Victor',
    species: 'vulture',
    displayName: 'Victor the Vulture',
    description: 'A fictional vulture who directs an imaginary office of sincerity inspection, where every kindness must withdraw its application and every catch must be supplied even if none arrives. Narrative metaphor for the motive-distrust pattern the Cynic guides satirize: defaulting to corrupt-motive explanations and dismissing contrary evidence.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Chatter is the Chronic Interrupter's shared-stack comedy.
    id: 'chatter-squirrel',
    name: 'Chatter',
    species: 'squirrel',
    displayName: 'Chatter the Squirrel',
    description: 'A fictional squirrel who finishes everyone\'s acorn sentence and keeps a growing pile of wonderfully incomplete beginnings, each started on someone else\'s turn. Narrative metaphor for the interruption pattern the Chronic Interrupter guides satirize: replacing another person\'s contribution with enthusiasm before their point lands.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Professor is the Over-Explainer's syllabus comedy.
    id: 'professor-owl',
    name: 'Professor',
    species: 'owl',
    displayName: 'Professor the Owl',
    description: 'A fictional owl who lectures a patient tree with full syllabus, footnotes, an appendix, and office hours, then asks if anyone has questions about what he already answered. Narrative metaphor for the explanatory-expansion pattern the Over-Explainer guides satirize: burial of a usable statement beneath its own supporting documents.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    id: 'redline-parrot',
    name: 'Redline',
    species: 'African grey parrot',
    displayName: 'Redline the Parrot',
    description: 'A fictional African grey parrot with an inexhaustible supply of the words "Not quite" and a disturbing talent for timing them. Narrative metaphor for the Perfectionist: the internal reviewer that keeps relocating the finish line, converting preferences into universal standards, and confusing preparation with the work itself. No claim here or in the guides that real parrots audit human standards, understand correctness, or should be acquired for self-improvement.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    id: 'stain-frog',
    name: 'Stain',
    species: 'Pacman frog',
    displayName: 'Stain the Frog',
    description: 'A fictional Pacman frog sitting on an imaginary bench in an imaginary courtroom, supplying silence that the Shame Bearer narrates as agreement. Narrative metaphor for the Shame Bearer: the internal prosecution service that turns every incident into a permanent character reference. His name is an ironic label the narrator supplied, not a statement about frogs, ponds, or anyone else\'s worth. No claim here or in the guides that real frogs judge, keep courts, or feel shame.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    id: 'cutta-cuttlefish',
    name: 'Cutta',
    species: 'cuttlefish',
    displayName: 'Cutta the Cuttlefish',
    description: 'A fictional cuttlefish operating a theatrical wardrobe and cue desk with several thousand costumes and a clipboard for every audience. Narrative metaphor for The Performer: the casting department that keeps writing the room\'s answer for the person being asked. Distinct from the Deflector\'s fictional cuttlefish; species overlap does not establish pattern equivalence. No claim here or in the guides that cuttlefish costume themselves for approval or should be acquired for social coaching.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    id: 'veil-octopus',
    name: 'Veil',
    species: 'octopus',
    displayName: 'Veil the Octopus',
    description: 'A newly invented fictional octopus managing a theatrical cupboard labeled FINE, CAPABLE, UNBOTHERED, and NO HELP NEEDED. Narrative metaphor for The Mask companion guide: the convenience of looking beautifully unaffected while the useful information waits in the drawer. Veil is an editorial invention for this companion and is not a recovered source animal. No claim here or in the guides that octopuses conceal distress, should be acquired for emotional coaching, or model human coping.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  // Genre 6 batch mascots (escape / regulation). One narrative metaphor per
  // package; no animal-behavior, biology, care, or acquisition claims
  // anywhere. Intentional overlaps: Hammers and Bucky are NOT the Liability
  // beaver; Sid is NOT Buffering the sloth; Bandit is NOT Controller's Chaos
  // the ferret; Ollie is NOT Professor the Owl; Opossum is NOT Evasion in the
  // Avoider package (the package itself states that distinction); Thistle is
  // registered for the Doom-Spiraler guides here, separate from the classic
  // dictionary's own Thistle entry.
  {
    // Bucky is the Workaholic's dam-office comedy. The endless extension,
    // the ALMOST DONE sign, and the twig are invented fiction; no beaver
    // biology, dam-engineering, or wildlife claims.
    id: 'bucky-beaver',
    name: 'Bucky',
    species: 'beaver',
    displayName: 'Bucky the Beaver',
    description: 'A fictional beaver supervising a cartoon dam office whose sign reads ALMOST DONE, adding one more twig while the swim he scheduled waits as a rumor. Narrative metaphor for the stopping difficulty the Workaholic guides satirize: work extended past every feasible ending.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Sid is the Chronic Procrastinator's branch-planning-office comedy.
    // The forms, permits, and departure dates are invented fiction; no
    // claims about sloth metabolism, activity, or temperament.
    id: 'sid-sloth',
    name: 'Sid',
    species: 'sloth',
    displayName: 'Sid the Sloth',
    description: 'A fictional sloth running a branch-planning office where every departure date keeps being rescheduled by his own paperwork. Narrative metaphor for the task-delay pattern the Chronic Procrastinator guides satirize: preparation used as a permanent substitute for the next action.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Locust is the Chronic Binger's consumption-department comedy. The
    // receipts, episode logs, and continuation forms are invented fiction;
    // no swarm, hunger, or feeding biology.
    id: 'session-locust',
    name: 'Locust',
    species: 'locust',
    displayName: 'Locust the Locust',
    description: 'A fictional locust managing a cartoon consumption department that files one more continuation form instead of closing the session. Narrative metaphor for the episode pattern the Chronic Binger guides satirize: one choice quietly authorizing the next while tomorrow pays the bill.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Thistle is the Doom-Spiraler's projector-and-alert-desk comedy. The
    // forecast reels and sequels are invented fiction; no claims about
    // rabbit senses, sleep, or danger detection.
    id: 'thistle-rabbit',
    name: 'Thistle',
    species: 'rabbit',
    displayName: 'Thistle the Rabbit',
    description: 'A fictional rabbit operating a cartoon projector and alert desk that turns one incomplete frame into an unfinished catastrophe sequel. Narrative metaphor for the elaboration chain the Doom-Spiraler guides satirize: imagined consequences treated as established evidence.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Spider is the Restrictor's unnamed rule-inspection comedy (the package
    // keeps the character deliberately unnamed). The forms and approval
    // gates are invented fiction; no web, species, or handling claims.
    id: 'rule-spider',
    name: 'Spider',
    species: 'spider',
    displayName: 'Spider the Fictional Spider',
    description: 'A fictional, deliberately unnamed spider who inspects what each self-imposed rule is actually for and keeps finding the purpose field empty. Narrative metaphor for the rigid-denial pattern the Restrictor guides satirize: permissions tightened past the point of their own stated purpose.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Hammers is the Over-Exerciser's wheel-inspection-office comedy. The
    // schedule, forms, and inspection desk are invented fiction; no claims
    // about real wheel running, exertion, or animal welfare.
    id: 'hammers-hamster',
    name: 'Hammers',
    species: 'hamster',
    displayName: 'Hammers the Hamster',
    description: 'A fictional hamster running a cartoon wheel-inspection office where recovery days are rescheduled by the same schedule they are supposed to protect. Narrative metaphor for the movement-rigidity pattern the Over-Exerciser guides satirize: discipline that cannot hear its own health and recovery requirements.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Bandit is the Saboteur's key-theft comedy (retained from the later
    // consolidated source). Intentional species overlap with Controller's
    // Chaos the ferret — shared species, not a merged lens. The theft and
    // commentary are invented scenes, not ferret behavior.
    id: 'bandit-ferret',
    name: 'Bandit',
    species: 'ferret',
    displayName: 'Bandit the Ferret',
    description: 'A fictional ferret who pockets the key to something that was going well and then declines to explain which lock it was for. Narrative metaphor for the undermine-and-avoid pattern The Saboteur guides satirize: damage to a wanted outcome followed by an exemption story.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Opossum is the Self-Saboteur's explanation-auditor comedy. The package
    // itself states he is distinct from Evasion in the Avoider package;
    // office closures and commentary are invented fiction, not opossum
    // behavior.
    id: 'audit-opossum',
    name: 'Opossum',
    species: 'opossum',
    displayName: 'Opossum the Opossum',
    description: 'A fictional opossum who audits explanations for stalled intentions and keeps stamping them VERY GOOD REASON while the finished action remains missing. Narrative metaphor for the chosen-goal conflict the Self-Saboteur guides satirize: feasible steps deferred behind a well-argued obstacle.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Ollie is the Chronic Insomniac's overnight review-board comedy.
    // Intentional species overlap with Professor the Owl — shared species,
    // not a merged lens. The courtroom, forms, and film are invented
    // fiction; no claims about real sleep, owl activity, or biology.
    id: 'ollie-owl',
    name: 'Ollie',
    species: 'owl',
    displayName: 'Ollie the Owl',
    description: 'A fictional owl chairing an overnight review board that prosecutes every night before it has happened, then charges the clock with the verdict. Narrative metaphor for the sleep-pressure pattern the Chronic Insomniac guides satirize: monitoring that turns difficulty sleeping into a nightly performance review.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Fawna is the Naive One's visitor-desk gate comedy (Genre 7 editorial
    // package). The desk, the SEEMS NICE stamp, the shoe references, the
    // archive, and the commentary are invented scenes — no claims about real
    // deer behavior, human trauma responses, or the separate clinical term
    // "fawn response". The package explicitly forbids animal care, habitat,
    // or release guidance, and none is supplied here.
    id: 'fawna-fawn',
    name: 'Fawna',
    species: 'fawn',
    displayName: 'Fawna the Fawn',
    description: 'A fictional fawn running a cartoon visitor desk whose approval stamp reads SEEMS NICE and which files shoes as verified references. Narrative metaphor for the trust-before-evidence pattern The Naive One guides satirize: consequential access granted on a pleasant introduction before any check exists.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Uma is the Fantasy-Prone One's studio-and-script comedy (Genre 7
    // editorial package, companion format). Her studio, casting, director's
    // chair, invoices, and dialogue are invented scenes — no claims about
    // real unicorn behavior, cognition, or care. Deliberately distinct from
    // Una in the Living-by-the-Story companion (separate character, separate
    // record); the package itself records that distinction.
    id: 'uma-unicorn',
    name: 'Uma',
    species: 'unicorn',
    displayName: 'Uma the Unicorn',
    description: 'A fictional unicorn running a studio that casts real people into imagined roles, invoices for trips nobody booked, and waits for a script only she has read. Narrative metaphor for the rehearsal-and-casting pattern The Fantasy-Prone One guides satirize: an imagined exchange displacing the available one.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Meta/Intellectualization batch (Genre 8 editorial packages).
    // Ophelia is the Intellectualizer pair's research-desk comedy: cartoon
    // lab, jars, procedures, and thoughts are invented scenes — no claims
    // about real octopus cognition, anatomy, care, or knowledge of readers'
    // hidden motives. Deliberately distinct from Veil the Octopus (Mask
    // companion — separate character, separate record, recorded as such in
    // the package). Cross-registry lineage: the SOURCE_ANIMALS registry keeps
    // 'animal-ophelia-octopus' (raw #103 normalization) assigned to
    // the-observer — same source-author character, different registry and id
    // namespace; the intellectualizer and the-observer canonicals are NOT
    // merged and the expansion sourceNote records why (observer is the
    // position; intellectualizer substitutes explanation for the response).
    id: 'ophelia-octopus',
    name: 'Ophelia',
    species: 'octopus',
    displayName: 'Ophelia the Octopus',
    description: 'A fictional octopus running a cartoon research desk whose labeled jars hold feelings referred elsewhere for further study. Narrative metaphor for the explanation-for-response substitution The Intellectualizer guides satirize: an impressive answer supplied to a question nobody asked.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Appendix is the Handbook Collector pair's stamp-and-desk comedy (Genre
    // 8 editorial package): stamp, editorial desk, and table commentary are
    // inventions — no tarantula husbandry, feeding, handling, humidity, or
    // species claims, and no animal is used as a practice experiment. The
    // package retires the unnamed hamster from the consolidated attachments;
    // the SOURCE_ANIMALS registry keeps 'animal-hamster' (raw #98/101) as the
    // raw-inventory metaphor — separate registry, separate id, no merge.
    id: 'appendix-tarantula',
    name: 'Appendix',
    species: 'tarantula (Chilean Rose Hair)',
    displayName: 'Appendix the Tarantula',
    description: 'A fictional Chilean Rose Hair tarantula who stamps unfinished plans NOT YET DONE and reviews the growing shelf of manuals from the edge of the desk. Narrative metaphor for preparation-counted-as-implementation The Handbook Collector guides satirize: instruction accumulated in place of one chosen step.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Serenity is the Spiritual Bypasser pair's landing-strip comedy (Genre 8
    // editorial package): an explicit metaphor — not a pet recommendation,
    // butterfly-feelings claim, or animal-care advice. Cross-registry
    // lineage mirrors the Fawna/'animal-fawn-deer precedent: SOURCE_ANIMALS
    // keeps 'animal-serenity-butterfly' (raw #71) for the same pattern's raw
    // metaphor; this entry is the named narrative character carried by the
    // imported manuscripts' animalId.
    id: 'serenity-butterfly',
    name: 'Serenity',
    species: 'butterfly',
    displayName: 'Serenity the Butterfly',
    description: 'A fictional butterfly who declines appointment as Director of Cosmic Explanations and lands on the point the conversation was avoiding. Narrative metaphor for meaning-making routed past the concrete response The Spiritual Bypasser guides satirize: a higher vibration raised over an ordinary complaint.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Dating/Commitment batch (Genre 9 editorial packages). Buzz is the
    // Chronic Dater pair's dating-desk comedy: landing cards, the calendar,
    // the recruitment bell, and PERFECT stamps are invented scenes — no claims
    // about real bee psychology, feeding, rest, pair bonds, or care. The raw
    // source-animal metaphor (raw #29, Buzz the bee) is the same character
    // name; this entry is the named narrative character carried by the
    // imported manuscripts' animalId.
    id: 'buzz-bee',
    name: 'Buzz',
    species: 'bee',
    displayName: 'Buzz the Bee',
    description: 'A fictional bee running a cartoon dating desk whose calendar has no empty boxes and whose landing cards all read PROMISING. Narrative metaphor for the occupied-calendar search The Chronic Dater guides satirize: connection selected before fit was ever asked.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // The Serial Monogamist pair keeps the source's UNNAMED hermit crab (the
    // package explicitly forbids silently renaming her Hector or Abandon,
    // who belong to other source histories): relocation desk, brochure
    // slogans, and inspection forms are invented scenes — no real crab
    // biology, shell-care, or captivity claims, and shell-changing is not
    // wrongdoing. Deliberately distinct from Abandon the Hermit Crab (the
    // Self-Abandoner companion — separate character, separate record).
    id: 'unnamed-hermit-crab',
    name: 'Hermit Crab',
    species: 'hermit-crab',
    displayName: 'Hermit Crab',
    description: 'A fictional unnamed hermit crab running a cartoon relocation office whose brochures promise a perfect fit while the inspection form stays blank. Narrative metaphor for rapid merger and replacement The Serial Monogamist guides satirize: a new life launched before the old decision is finished.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Bandit is the Chaotic One pair's disruption-desk comedy (Genre 9
    // editorial package): refrigerator rearrangement and trash displays are
    // invented scenes — no real raccoon entry, keeping, handling, biological
    // explanations, starvation, or bodily contact. Deliberately distinct from
    // Houdini the Raccoon (Deflector companion — separate character, separate
    // record); the package records that Band-Aid (Enabler) is a separate
    // character too, and Mayhem the raccoon is only a raw source-animal
    // metaphor (raw #81) in the separate SOURCE_ANIMALS registry.
    id: 'bandit-raccoon',
    name: 'Bandit',
    species: 'raccoon',
    displayName: 'Bandit the Raccoon',
    description: 'A fictional raccoon running a cartoon disruption desk who opens the refrigerator to rearrange nothing and calls the resulting mess creativity. Narrative metaphor for avoidable disruption with unaddressed effects The Chaotic One guides satirize: an urgent situation that did not need to exist.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Genre 11 retained-title batch: the Hypochondriac package's own unnamed
    // fictional meerkat (distinct from Klaxon, the Hypervigilant One's alarm
    // sweep — the package states this explicitly). Clipboard/inspection-comedy
    // scenes only: no species psychology, no medical or husbandry claims.
    id: 'unnamed-meerkat',
    name: 'Meerkat',
    species: 'meerkat',
    displayName: 'Meerkat',
    description: 'A fictional meerkat inspector carrying a clipboard and an impossible certificate of permanent certainty. Narrative metaphor for the health-anxiety checking–reassurance loop the Hypochondriac guides satirize: temporary relief that schedules the next inspection. Distinct from Klaxon (Hypervigilant One).',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Genre 11 retained-title batch: the Emotional Manipulator package's
    // fictional cuckoo at a complaints desk. No species claims (brood
    // parasitism, acquisition, nesting) — the bird is a narrative device for
    // the returned-complaint comedy only.
    id: 'cuckoo-complaints-desk',
    name: 'Cuckoo',
    species: 'cuckoo',
    displayName: 'Cuckoo',
    description: 'A fictional cuckoo running a complaints desk that returns every complaint as an apology form. Narrative metaphor for the concealed-pressure maneuvers The Emotional Manipulator guides satirize: a raised concern converted into an obligation to reassure. Not a species claim, not a motive claim.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Genre 11 retained-title batch: the Energy Vampire package's fictional
    // tick helpline. No feeding, biology, or parasitism claims about real
    // ticks; the metaphor is assumed access and ignored limits, never a
    // literal energy transfer.
    id: 'tessa-tick',
    name: 'Tessa',
    species: 'tick',
    displayName: 'Tessa the Tick',
    description: 'A fictional tick operating an all-hours helpline whose only listed caller is herself. Narrative metaphor for assumed access and ignored limits the Energy Vampire guides satirize — a title used as metaphor, never a literal energy or biological claim.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Genre 11 retained-title batch: the User package's fictional cuckoo wasp
    // procurement office. No insect biology, nesting, or care claims — the
    // invoice/procurement comedy is the whole metaphor.
    id: 'wasper-wasp',
    name: 'Wasper',
    species: 'wasp',
    displayName: 'Wasper the Wasp',
    description: 'A fictional cuckoo wasp running a procurement office whose invoices are marked PAID IN COMPLIMENTS. Narrative metaphor for obtaining resources under terms not honestly represented, which The User guides satirize: not insect biology, not a claim that need equals use.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Genre 11 safety-construct batch: the Trauma Bonder companion package's
    // fictional clerk in the Promise Review Office. Registering the character
    // here does NOT make the construct a person pattern — Moth is referenced
    // by the safety-construct record's characterId only. No moth biology, no
    // light-attraction or wing-damage claims: the package itself removes that
    // material, and Moth is expressly not the person causing harm and not
    // proof that the reader wanted harm.
    id: 'moth-promise-clerk',
    name: 'Moth',
    species: 'moth (fictional)',
    displayName: 'Moth',
    description: 'A fictional moth who clerks in an absurd bureaucracy that keeps recording a kind message as though the underlying complaint had been resolved, and who insists the record stay accurate. Narrative metaphor for the paperwork problem the Trauma Bonder safety construct teaches: relief and affection are real and are still not evidence that harmful conduct stopped. No moth biology, no claim about attachment, and a character who is explicitly neither the person causing harm nor proof that the reader wanted it.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  },
  {
    // Genre 11 safety-construct batch: the Predator companion package's
    // fictional anglerfish at the luxury welcome desk. Registered for the
    // safety-construct character reference only. No anglerfish biology,
    // feeding, luring, or ownership claims: Angler's joke is that his
    // welcome light has terms and conditions, and the satire diminishes his
    // pretensions rather than admiring his power.
    id: 'angler-welcome-desk',
    name: 'Angler',
    species: 'anglerfish (fictional)',
    displayName: 'Angler',
    description: 'A fictional anglerfish who runs a luxurious relationship welcome desk whose advertised terms quietly omit any way to leave. Narrative metaphor for the deceptive-representation and leverage conduct the Predator safety construct teaches: help that turns into a claim on the person, and a refusal renamed as something else. No anglerfish biology or feeding claims, no motive-reading device, and no statement that any person is a predator.',
    status: 'needs-review',
    provenance: 'bodysignal-framework',
  }];

// Second REAL canonical record, backed by an imported editorial handbook pair
// (sure-whatever-you-want.md + waffles-guide-to-having-a-damn-preference.md).
// Unpublished + needs-review: excluded from production browse/search until
// editorial review completes. Deliberately DISTINCT from martyr: the
// People-Pleaser centers approval/harmony/self-adjustment; the Martyr centers
// over-giving with hidden scorekeeping and resentment. They may overlap; they
// are not aliases.
export const SEED_PATTERN_DEFINITIONS: PatternDefinition[] = [
  {
    // Second REAL canonical record backed by an imported editorial handbook
    // pair (content-import/pattern-handbooks/sure-whatever-you-want.md +
    // waffles-guide-to-having-a-damn-preference.md). Unpublished +
    // needs-review: excluded from production browse/search until editorial
    // review completes. Distinct from martyr by design (see header comment).
    // The pattern -> guide pairing backlink is established through the
    // promotion tool at needs-review (never hand-wired while unpublished).
    id: 'people-pleaser',
    slug: 'people-pleaser',
    title: 'The People-Pleaser',
    shortTitle: 'People-Pleaser',
    aliases: ['approval-seeker', 'chronic-accommodator', 'compulsive-agreer', 'self-silencer'],
    status: 'needs-review',
    editorialReviewRequired: true,
    description: 'A repeated tendency to prioritize approval, harmony, or another person’s comfort over your own preferences, limits, disagreement, or authentic self-expression — automatic agreement, excessive accommodation, difficulty saying no, hiding preferences, or taking unusual responsibility for how other people feel.',
    primaryFamily: 'fawn-appeasement-self-erasure',
    families: ['fawn-appeasement-self-erasure', 'identity', 'relationship-dynamics'],
    survivalStrategies: ['fawn'],
    attachmentContexts: ['attachment-anxiety', 'mixed', 'unknown'],
    directions: ['toward', 'within'],
    expressions: ['relational', 'behavioral', 'cognitive', 'internal'],
    themes: ['approval', 'self-worth', 'communication', 'responsibility'],
    animals: ['waffles-border-collie'],
    // Same concept, same name in both registries (never merged): the classic
    // people-pleaser entry is this record's rich authored source.
    legacyPatternId: 'people-pleaser',
    observed: {
      looksLike: [
        'Saying yes before checking capacity',
        'Saying “I don’t mind” when you do mind',
        'Hiding preferences to avoid disagreement',
        'Changing opinions around different people',
        'Apologizing excessively',
        'Guilt around saying no',
        'Taking responsibility for other people’s emotional comfort',
        'Resentment after agreeing',
        'Difficulty knowing what you actually want',
      ],
      possibleFunction: 'For some people, accommodation becomes a way to reduce conflict, preserve connection, avoid disapproval, or feel safer in relationships. Others may learn it through reinforcement, social expectations, anxiety about rejection, habit, or environments where being “easy” was rewarded.',
      commonContexts: [
        'Friendship',
        'Romantic relationships',
        'Family',
        'Work',
        'Caregiving',
        'Social situations',
        'Group decisions',
        'Conflict avoidance',
      ],
    },
    notAutomatically: [
      'Kindness',
      'Ordinary compromise',
      'Healthy flexibility',
    ],
    contextNotes: [
      'Accommodating others under real pressure or obligation may be carefulness, not the pattern.',
      'Neurodevelopmental differences can change how preferences are expressed.',
    ],
    reflectionPrompts: [
      'What does saying no usually cost you, in your own estimate?',
      'Where did you learn that your preferences were optional?',
    ],
    relatedPatternIds: ['self-abandoner', 'chronic-comparer', 'martyr'],
    relatedPracticeIds: [
      'practice-what-is-my-boundary',
      'practice-say-no-without-a-court-brief',
      'practice-receive-help-without-immediately-repaying',
      'practice-let-the-nice-thing-land',
      'practice-ask-directly-instead-of-testing',
    ],
    relatedToolIds: ['guided-practices', 'message-lab', 'event-reflection', 'journal', 'relationship-timeline'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    // sourceNote deliberately omits the unpublished guides’ titles/slugs: the
    // attribution lives in the handbook frontmatter and the editorial ledger,
    // not in runtime metadata that ships inside the bundle.
    sourceNote: 'Second real handbook pair import (People-Pleaser brutal + recovery guides); canonical record pending editorial review.',
    version: '1',
    published: false,
  },
  {
    // Third REAL canonical record backed by an imported editorial handbook
    // pair (content-import/pattern-handbooks/the-version-you-told-last-time.md
    // + echos-guide-to-having-only-one-version.md). Unpublished +
    // needs-review: excluded from production browse/search until editorial
    // review completes. Deliberately DISTINCT from people-pleaser
    // (self-editing for approval/harmony) and martyr (over-giving with hidden
    // scorekeeping): the Chronic Liar centers repeated misrepresentation and
    // story-management. Behavioral/reflection pattern, NOT a diagnosis;
    // lying ≠ gaslighting, ≠ privacy, ≠ memory discrepancy by default (the
    // guides carry the distinctions; relatedPattern links only, no aliases).
    // Dimensions stay deliberately sparse/mixed: motives vary per lie and the
    // canonical model must not assert one universal survival strategy or
    // attachment story.
    id: 'chronic-liar',
    slug: 'chronic-liar',
    title: 'The Chronic Liar',
    shortTitle: 'Chronic Liar',
    aliases: ['habitual-liar', 'compulsive-liar', 'chronic-dishonesty', 'story-manager', 'serial-fabricator'],
    status: 'needs-review',
    editorialReviewRequired: true,
    description: 'A repeated pattern of dishonesty, concealment, fabrication, distortion, or story-management that may become habitual or relationally costly. Different lies can serve different purposes, including avoiding consequences, protecting an image, reducing shame or conflict, gaining advantage, or hiding another behavior.',
    primaryFamily: 'relationship-dynamics',
    families: ['relationship-dynamics', 'identity'],
    survivalStrategies: ['mixed', 'unknown'],
    attachmentContexts: ['mixed', 'unknown'],
    directions: ['mixed'],
    expressions: ['behavioral', 'relational', 'cognitive'],
    themes: ['control', 'communication', 'self-worth'],
    animals: ['echo-parrot'],
    // Same concept, same name in both registries (never merged): the classic
    // chronic-liar entry is this record's rich authored source.
    legacyPatternId: 'chronic-liar',
    observed: {
      looksLike: [
        'Changing details depending on the audience',
        'Denying something known to have happened',
        'Exaggerating achievements or experiences',
        'Inventing explanations to avoid consequences',
        'Maintaining different versions of events',
        'Hiding information while offering a false alternative',
        'Correcting stories only when evidence appears',
        'Lying reflexively about low-stakes things',
        'Becoming preoccupied with keeping stories consistent',
      ],
      possibleFunction: 'For some people, dishonesty may reduce immediate discomfort, protect an image, avoid consequences, preserve connection, or create a sense of control. In other situations it may be strategic, reinforced by prior success, or become an automatic habit. Similar-looking lies do not necessarily have the same motive.',
      commonContexts: [
        'Friendship',
        'Romantic relationships',
        'Family',
        'Work',
        'Social image',
        'Conflict avoidance',
      ],
    },
    relatedPatternIds: ['people-pleaser', 'martyr', 'avoider'],
    relatedPracticeIds: [
      'practice-stop-before-replying',
      'practice-what-is-my-boundary',
      'practice-repair-without-self-erasure',
      'practice-what-actually-needs-an-apology',
      'practice-own-my-part-without-owning-everything',
    ],
    relatedToolIds: ['guided-practices', 'message-lab', 'event-reflection', 'journal', 'relationship-timeline'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    // sourceNote deliberately omits the unpublished guides’ titles/slugs: the
    // attribution lives in the handbook frontmatter and the editorial ledger,
    // not in runtime metadata that ships inside the bundle.
    sourceNote: 'Third real handbook pair import (Chronic Liar brutal + recovery guides); canonical record pending editorial review.',
    version: '1',
    published: false,
  },
  {
    id: 'self-abandoner',
    slug: 'self-abandoner',
    title: 'The Self-Abandoner',
    shortTitle: 'Self-Abandoner',
    aliases: ['self-erasing', 'override-your-own-no'],
    status: 'draft',
    editorialReviewRequired: true,
    description: 'A recurring pattern of discounting or overriding one\'s own relevant needs, preferences, values, or judgment in decisions and relationships, often representing unwanted arrangements as acceptable and neglecting feasible self-directed action.',
    primaryFamily: 'fawn-appeasement-self-erasure',
    families: ['fawn-appeasement-self-erasure', 'identity'],
    survivalStrategies: ['fawn', 'mixed'],
    attachmentContexts: ['attachment-anxiety', 'mixed'],
    directions: ['within'],
    expressions: ['internal', 'relational'],
    themes: ['self-worth', 'approval'],
    animals: ['animal-chameleon'],
    // Same concept, same name in both registries (never merged): the classic
    // self-abandoner entry is this record's rich authored source. The classic
    // record is needs-review draft prose — it ships behind honest Draft
    // badges — while this canonical seed stays published on the seed handbook pair.
    legacyPatternId: 'self-abandoner',
    brutalGuideId: 'brutal-self-abandoner',
    recoveryGuideId: 'recovery-self-abandoner',
    observed: {
      looksLike: [
        'Dropping your plan the moment someone hints at another',
        'Talking yourself out of a need before anyone else can',
        'Feeling guilty for having preferences at all',
      ],
      possibleFunction: 'Erasing needs first may have felt safer than risking them being refused.',
      commonContexts: ['Close relationships', 'Decisions about time and energy'],
    },
    relatedPatternIds: ['people-pleaser', 'avoider'],
    relatedPracticeIds: ['practice-repair-without-self-erasure', 'practice-own-my-part-without-owning-everything'],
    relatedToolIds: ['guided-practices', 'journal'],
    notAutomatically: [
      'The People-Pleaser — self-modifies for harmony; the Self-Abandoner drops their own side of the decision',
      'The Martyr — overgives with a ledger and expected return; self-override here drops one\'s own needs silently',
      'Approval Seeker — organizes around favorable evaluation; self-override can occur without any audience',
      'Chosen sacrifice — a costly choice made after considering needs, duties, and limits is not the pattern',
      'Coerced accommodation — acting within threat or restricted options is a separate situation',
    ],
    contextNotes: [
      'Assess actual options, obligations, pressure, costs, and participation before applying the lens.',
      'Possible functions include maintaining peace, preserving connection, habit, or obtaining approval.',
      'No identity or capacity claim is implied; the person does not lack worth or choice.',
    ],
    reflectionPrompts: [
      'What of mine has been excluded from this decision?',
      'What am I representing as acceptable that is not?',
      'What is imposed, what is habit, and what is chosen?',
      'What feasible self-directed action is available now?',
      'What would honestly naming the cost look like?',
    ],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'avoider',
    slug: 'avoider',
    title: 'The Avoider',
    shortTitle: 'Avoider',
    aliases: ['distancer', 'keep-it-light'],
    status: 'draft',
    editorialReviewRequired: true,
    description: 'Some people use this strategy when closeness starts to feel like pressure: going busy, flat, or pleasantly vague.',
    primaryFamily: 'flight-escape-avoidance',
    families: ['flight-escape-avoidance', 'relationship-dynamics'],
    survivalStrategies: ['flight', 'freeze'],
    attachmentContexts: ['attachment-avoidance'],
    directions: ['away'],
    expressions: ['relational', 'behavioral'],
    themes: ['distance', 'communication'],
    animals: ['animal-hedgehog'],
    legacyPatternId: 'avoidant-one',
    // Definitive editorial pair (Phantom Exit / Door You Can Choose): the
    // canonical backlinks now point at the definitive guides. The seed-era
    // fixture guides (brutal-avoider / recovery-avoider) remain published
    // catalog records but no longer own the canonical pairing slots. The
    // editorial authority for the new pair lives in
    // content-import/pattern-handbooks/editorial-status.json.
    // SourceNote deliberately omits the unpublished guides' titles/slugs so
    // unpublished editorial strings never ride into the production bundle
    // through canonical metadata.
    observed: {
      looksLike: [
        'Changing the subject when things get warm',
        'Being extremely busy exactly when someone needs you',
        'Needing a lot of space and never quite asking for it',
        'Initiating less and keeping updates shorter as closeness increases',
        'Avoiding decisions about increasing commitment without saying what changed',
        'Asking for space in ambiguous terms and leaving others to guess what it means',
      ],
      possibleFunction: 'Distance may lower a threat level that closeness once raised.',
      commonContexts: ['Growing intimacy', 'Conflict'],
    },
    notAutomatically: [
      'Healthy independence',
      'A communicated need for space',
      'Leaving coercive or abusive situations',
      'Ordinary solitude or privacy',
      'Ending an unsuitable relationship',
      'Protective withdrawal from threat or repeated boundary violations',
    ],
    contextNotes: [
      'Leaving a relationship that is coercive or unsafe is protective, not avoidant.',
      'Privacy preferences alone are not this pattern.',
      'Actual danger changes the interpretation: distance can be protection.',
      'Incompatibility, sensory or capacity limits, exhaustion, and medical or medication factors may each matter.',
      'Substances, cultural or family communication norms, and ordinary preferences may also matter.',
      'These notes do not explain every instance of withdrawn behavior.',
    ],
    relatedPatternIds: ['self-abandoner', 'stonewaller'],
    relatedPracticeIds: ['practice-ask-for-space-clearly', 'practice-step-back-without-vanishing'],
    relatedToolIds: ['guided-practices', 'relationship-timeline'],
    // Unscored reflection prompts, mapped selectively from the approved
    // unscored appendix of the definitive Avoider brutal guide (no score, no
    // severity band, never an assessment).
    reflectionPrompts: [
      'What connection did I actually want, and what had I agreed to offer?',
      'What happened before I withdrew?',
      'Was there a real threat, violation, mismatch, or limit I needed to respect?',
      'What might the distance have helped me avoid or obtain? What else might explain it?',
      'Did I say what the pause or departure meant, when it was safe to do so?',
      'What could I choose more clearly next time?',
    ],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    // SourceNote deliberately omits the unpublished guides' titles/slugs so
    // unpublished editorial strings never ride into the production bundle
    // through canonical metadata.
    sourceNote: 'Fifth handbook pair import (Avoider definitive editorial package, brutal + recovery guides); pending editorial review.',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'shame-bearer',
    slug: 'shame-bearer',
    title: 'Shame Bearer',
    shortTitle: 'Shame Bearer',
    aliases: ['inner critic target', 'not-good-enough'],
    status: 'draft',
    editorialReviewRequired: true,
    description: 'Interpreting mistakes, criticism, needs, exposure, or personal differences as evidence of broad personal defectiveness, then organizing choices around that global verdict. Hiding, apologizing, dismissing praise, or accepting poor treatment can accompany it; none of these alone establishes the pattern, and no diagnosis or claim about origins is implied.',
    primaryFamily: 'identity',
    families: ['identity', 'freeze-shutdown-withdrawal'],
    survivalStrategies: ['freeze', 'fawn'],
    attachmentContexts: ['attachment-anxiety', 'mixed'],
    directions: ['within'],
    expressions: ['internal', 'cognitive'],
    themes: ['self-worth'],
    animals: [],
    legacyPatternId: 'shame-bearer',
    observed: {
      looksLike: [
        'Replaying small moments as evidence against yourself',
        'Deflecting compliments before they land',
        'Feeling exposed in ordinary situations',
      ],
      possibleFunction: 'Judging yourself first may have felt safer than being judged by others.',
      commonContexts: ['After mistakes', 'Around being seen'],
    },
    notAutomatically: [
      'Not the Chronic Apologizer — repeated or misplaced apology; a defectiveness verdict can stand with no apology',
      'Not the Perfectionist — rigid standards and intolerance of deviation; shame may be involved but is not presumed',
      'Not the Self-Abandoner — excluding relevant needs or judgment from decisions; a verdict is one possible influence',
      'Not the Approval Seeker — organizing conduct around favorable evaluation; global shame can persist without an audience',
      'Not the Resentful One — grievance stays active; this lens turns the accusatory verdict toward the self',
      'Not the Over-Explainer — explanation beyond contextual need; shame may fuel that expansion but does not define it',
    ],
    sourceNote: 'Seed record reconciled to the definitive Shame Bearer editorial package (Genre 5 batch): canonical center + neighbor distinctions; imported pair registered needs-review, unpublished.',
    relatedPatternIds: ['perfectionist', 'chronic-comparer'],
    relatedPracticeIds: ['practice-notice-the-urge-to-minimise', 'practice-let-the-nice-thing-land'],
    relatedToolIds: ['journal', 'guided-practices'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'intellectualizer',
    slug: 'intellectualizer',
    title: 'The Intellectualizer',
    shortTitle: 'Intellectualizer',
    aliases: ['observer mode', 'theory-first'],
    status: 'draft',
    editorialReviewRequired: true,
    description: 'This can show up as understanding everything about a feeling while noticing none of it in your body.',
    primaryFamily: 'meta-intellectualization-observer',
    families: ['meta-intellectualization-observer', 'flight-escape-avoidance'],
    survivalStrategies: ['flight', 'freeze'],
    attachmentContexts: ['attachment-avoidance', 'not-applicable'],
    directions: ['within', 'away'],
    expressions: ['cognitive', 'internal'],
    themes: ['overwhelm', 'communication'],
    animals: [],
    observed: {
      looksLike: [
        'Explaining the pattern instead of being in the moment',
        'Turning every conversation into a framework',
        'Feeling most competent when analyzing, least competent when feeling',
      ],
      possibleFunction: 'Analysis can keep overwhelming material at a workable distance.',
      commonContexts: ['Emotional conversations', 'Your own history'],
    },
    notAutomatically: [
      'Over-Explainer — adds more explanation than the context needs and may still answer the actual question',
      'Undersharer / Mask — conceals relevant info; intellectualizing shows theory while bypassing the experience',
      'Deflector — redirects a difficult question through several means; abstraction is one possible route',
      'Handbook Collector — accumulates instruction without implementing; the Intellectualizer keeps material conceptual',
      'Handbook Writer — commentary about others used as exemption; writing is one possible form of this substitution',
      'Useful analysis — it clarifies the matter, supports an appropriate decision, and can be revised when facts change',
      'Quiet expression, difficulty identifying feelings, communication differences, privacy, and analysis are not avoidance',
    ],
    contextNotes: [
      'The function in the specific interaction matters more than vocabulary, length, education, or visible emotion.',
      'Analysis can support understanding and action; the recovery builds a bridge from understanding to action.',
      'Some clinical conditions can overlap with this pattern; similar behavior is not the same cause, diagnosis, or severity.',
    ],
    reflectionPrompts: [
      'What was the actual question, and did my answer address it?',
      'What did my interpretation assume that I have not observed?',
      'What remained unaddressed while my explanation was impressive?',
      'What one relevant next move follows from what I actually know?',
    ],
    relatedPatternIds: ['avoider', 'perfectionist'],
    relatedPracticeIds: ['practice-observe-without-interpreting-yet', 'practice-stay-present-with-affection'],
    relatedToolIds: ['journal', 'event-reflection'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'perfectionist',
    slug: 'perfectionist',
    title: 'Perfectionist',
    shortTitle: 'Perfectionist',
    aliases: ['high-standards-loop', 'never-finished'],
    status: 'draft',
    editorialReviewRequired: true,
    description: 'Rigid or continually escalating standards, combined with difficulty accepting tolerable deviation or completion, so that checking, preparation, revision, self-evaluation, or demands on others become disproportionate to the task and its real stakes. Assess flexibility, relevant requirements, marginal benefit, costs, and whether the endpoint remains stable; a required safety check or a high-stakes professional standard does not establish it.',
    primaryFamily: 'identity',
    families: ['identity', 'fight-power-control', 'self-regulation'],
    survivalStrategies: ['fight', 'mixed'],
    attachmentContexts: ['mixed', 'not-applicable'],
    directions: ['against', 'within'],
    expressions: ['behavioral', 'cognitive'],
    themes: ['responsibility', 'self-worth'],
    animals: [],
    legacyPatternId: 'perfectionist',
    observed: {
      looksLike: [
        'Reworking things long after they are fine',
        'Hearing praise but keeping the error list',
        'Feeling like rest must be earned',
      ],
      possibleFunction: 'Very high standards may once have been the surest shield against criticism.',
      commonContexts: ['Work and output', 'Being evaluated'],
    },
    notAutomatically: [
      'Not the Shame Bearer — a global defectiveness verdict; perfectionism centers standards and the response to deviation',
      'Not the Overloaded One — commitments exceeding capacity; here a single commitment can consume excessive capacity',
      'Not the Controller — authority imposed beyond an agreed role or consent; a preference is not a permit',
      'Not the Chronic Comparer — relative standing; demanding standards can persist without comparing to anyone',
      'Not the Over-Explainer — explanation beyond contextual need; perfectionism also affects objects, work, and routines',
      'Not the Self-Righteous One — claimed virtue as superiority; a perfectionist may judge their own work harshly',
    ],
    sourceNote: 'Seed record reconciled to the definitive Perfectionist editorial package (Genre 5 batch): canonical center + neighbor distinctions; imported pair registered needs-review, unpublished.',
    relatedPatternIds: ['shame-bearer', 'intellectualizer'],
    relatedPracticeIds: ['practice-own-my-part-without-owning-everything', 'practice-let-the-nice-thing-land'],
    relatedToolIds: ['journal', 'guided-practices'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'chronic-procrastinator',
    slug: 'chronic-procrastinator',
    title: 'Chronic Procrastinator',
    shortTitle: 'Procrastinator',
    aliases: ['deadline-dancer', 'last-minute'],
    status: 'draft',
    editorialReviewRequired: true,
    description: 'A recurring pattern of repeatedly delaying an intended or necessary task despite anticipating meaningful costs when some feasible action is available, often replacing task progress with preparation, diversion, or repeated promises to begin later.',
    primaryFamily: 'flight-escape-avoidance',
    families: ['flight-escape-avoidance', 'self-regulation'],
    survivalStrategies: ['flight', 'freeze'],
    attachmentContexts: ['not-applicable', 'mixed'],
    directions: ['away'],
    expressions: ['behavioral', 'internal'],
    themes: ['time-and-avoidance', 'overwhelm'],
    animals: [],
    // Same concept, same name in both registries (never merged): the DEV
    // preview classic chronic-procrastinator remains the rich authored source
    // and resolves only where the preview registry includes it.
    legacyPatternId: 'chronic-procrastinator',
    observed: {
      looksLike: [
        'Cleaning instead of starting',
        'A task feeling heavier the longer it sits',
        'Relief and shame arriving together',
      ],
      possibleFunction: 'Delay can protect you from starting something you fear doing badly.',
      commonContexts: ['Tasks tied to judgment', 'Big beginnings'],
    },
    notAutomatically: [
      'Perfectionist — rigid standards make beginning or finishing unacceptable; delay can occur without them',
      'Withdrawn One — broad reduction in engagement; procrastination can be selective while the person stays active',
      'Overloaded One — commitments exceed capacity; the requested work may genuinely not fit',
      'Chronic Escapist — diverts from a relevant experience; procrastination specifically concerns delayed task progress',
      'Screen Addict — screen use overruns intention; it may be a diversion without being the only reason for delay',
      'Deliberate postponement — an accurate decision to wait, risk-reduce, or decline openly is not covert failure to act',
    ],
    contextNotes: [
      '“Just start” cannot supply money, instruction, equipment, permission, medical capacity, or safety.',
      'Small steps can include obtaining resources, requesting support, revising scope, or honestly declining.',
      'Completion matters alongside initiation; arbitrary bad work is not the recovery goal.',
      'Persistent task difficulty deserves appropriate assessment or practical support without assigning a cause.',
      'Similar-looking behavior does not mean the same cause, diagnosis, or severity.',
    ],
    relatedPatternIds: ['perfectionist', 'avoider'],
    relatedPracticeIds: ['practice-two-minute-downshift', 'practice-return-attention-to-myself'],
    relatedToolIds: ['guided-practices', 'journal'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'emotional-flooder',
    slug: 'emotional-flooder',
    title: 'Emotional Flooder',
    shortTitle: 'Flooder',
    aliases: ['flooded', 'overwhelmed-spikes'],
    status: 'draft',
    editorialReviewRequired: true,
    description: 'A recurring pattern of episodes in which emotional overwhelm substantially disrupts an exchange or decision, with escalation, rapid accumulation of issues, urgent demands, or continued engagement beyond available capacity making resolution harder. An editorial behavioral lens, not a diagnosis; overwhelm and conduct are assessed separately, and one episode, crying, strong feeling, or difficulty speaking does not establish the pattern.',
    primaryFamily: 'self-regulation',
    families: ['self-regulation', 'fight-power-control', 'relationship-dynamics'],
    survivalStrategies: ['fight', 'mixed'],
    attachmentContexts: ['attachment-anxiety', 'mixed'],
    directions: ['toward', 'against'],
    expressions: ['somatic', 'relational'],
    themes: ['overwhelm', 'communication'],
    animals: [],
    observed: {
      looksLike: [
        'Everything feels urgent at once',
        'Saying things at volume 10 that you mean at volume 3',
        'Needing an hour to come back down',
      ],
      possibleFunction: 'Flooding may be the fastest route a nervous system knows to make distress visible.',
      commonContexts: ['Conflict', 'Feeling unheard'],
    },
    notAutomatically: [
      'The Anxious Clinger — escalates contact or reassurance; flooding disrupts participation around many emotions',
      'The Jealous One — centers a threat to a valued bond; flooding is about disrupted participation',
      'The Silenced One — inhibited articulation; overwhelm can impede speech without proving self-silencing',
      'The Stonewaller — blocks an exchange; a clearly communicated pause can preserve it instead of blocking it',
      'The Chronic Rescuer — takes over another person\'s difficulty; flooding obliges no one to manage it entirely',
      'Ordinary distress — tears, anger, volume, or expressive style coexists with consent and workable limits',
      'Coercion or abuse — threats, intimidation, blocked exits, or imposed contact need a distinct response',
    ],
    contextNotes: [
      'Overwhelm and conduct are assessed separately; the lens concerns what escalation does to a shared decision.',
      'One episode, tears, anger, expressive style, or difficulty speaking does not establish the pattern.',
      'Threats, intimidation, blocked exits, or imposed contact remain separate conduct requiring a distinct response.',
    ],
    reflectionPrompts: [
      'What exchange or decision was actually being disrupted?',
      'What did escalation, accumulation, or urgency add to the moment?',
      'Where was a clear pause possible, and what would have preserved the issue?',
      'What part of the conduct was mine to change, and what part was the feeling itself?',
      'What would make the next difficult conversation workable without removing its seriousness?',
    ],
    sourceMaterialStatus: 'written',
    sourceNote: 'Seed record reconciled to the definitive Emotional Flooder editorial package (Genre 3 closeout; MANDATORY — the earlier pass omitted this member); pair imported needs-review.',
    relatedPatternIds: ['stonewaller', 'anxious-clinger'],
    relatedPracticeIds: ['practice-too-activated-to-talk', 'practice-two-minute-downshift', 'practice-paced-breathing-with-an-exit'],
    relatedToolIds: ['guided-practices', 'message-lab'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'anxious-clinger',
    slug: 'anxious-clinger',
    title: 'Anxious Clinger',
    shortTitle: 'Anxious Clinger',
    aliases: ['protest-pursuer', 'reassurance-seeking'],
    status: 'draft',
    editorialReviewRequired: true,
    description: 'A recurring pattern in which connection uncertainty triggers intensified pursuit — increased checking, contact attempts, reassurance requests, and proximity seeking — where pursuit continues after reassurance lands and escalates when it does not. An editorial behavioral lens, not a diagnosis or attachment-style determination; assess actual uncertainty, conduct, communication agreements, available choices, and the response to refusal. A reasonable request for clarity or help is not sufficient evidence.',
    primaryFamily: 'attachment-pursuit',
    families: ['attachment-pursuit', 'relationship-dynamics'],
    survivalStrategies: ['flock', 'fawn'],
    attachmentContexts: ['attachment-anxiety'],
    directions: ['toward'],
    expressions: ['relational', 'behavioral'],
    themes: ['closeness', 'approval'],
    animals: ['animal-retriever'],
    observed: {
      looksLike: [
        'Reading a two-word reply for an hour',
        'Asking "are we okay" before anything happened',
        'Feeling calmer only with proof of contact',
      ],
      possibleFunction: 'Pursuit may be an attempt to restore a connection that once went missing.',
      commonContexts: ['Slow replies', 'Ambiguity in a relationship'],
    },
    notAutomatically: [
      'The Approval Seeker — organizes behavior around favorable evaluation; a review and connection are different asks',
      'The Unheld One — wants support yet turns usable offers away; escalated pursuit is a different gap',
      'The Avoidant/Anxious Pendulum — reverses the offer; escalated pursuit alone is not the reversal sequence',
      'The Self-Abandoner — silently overrides own needs; pursuit aims at the bond, not at dropping a life',
      'Reasonable requests for clarity — asking what the relationship is can be necessary and is not evidence',
      'Controlling conduct — restricting choices, access, or privacy is distinct escalation beyond checking',
      'Actual relational instability — real uncertainty or harm calls for assessing conduct, not more pursuit',
    ],
    contextNotes: [
      'Assess actual uncertainty, conduct, agreements, available choices, and the response to refusal.',
      'Wanting closeness is ordinary; the pattern needs repeated escalation after reassurance lands or limits are pressured.',
    ],
    reflectionPrompts: [
      'What uncertainty was I responding to, and what did I actually observe?',
      'Am I addressing new information or demanding another answer to the same uncertainty?',
      'What happened after reassurance landed — temporary relief, or escalation?',
      'Which requests respected a limit, and which kept going after a no?',
      'What contact or communication agreement would make this workable without compulsory certainty?',
    ],
    sourceMaterialStatus: 'written',
    sourceNote: 'Seed record reconciled to the definitive Anxious Clinger editorial package (Genre 3 closeout); pair imported verbatim needs-review; center + distinctions from the package.',
    relatedPatternIds: ['fearful-avoidant', 'emotional-flooder', 'the-avoidant-anxious-pendulum', 'the-unheld-one', 'approval-seeker'],
    relatedPracticeIds: ['practice-one-reassurance-is-allowed-to-count', 'practice-stop-checking-for-the-next-signal'],
    relatedToolIds: ['message-lab', 'guided-practices'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'fearful-avoidant',
    slug: 'fearful-avoidant',
    title: 'Fearful-Avoidant',
    shortTitle: 'Fearful-Avoidant',
    aliases: ['anxious-avoidant', 'high anxiety + high avoidance', 'push-pull'],
    status: 'draft',
    editorialReviewRequired: true,
    description: 'A recurring difficulty negotiating wanted closeness alongside reported apprehension about closeness, reliance, rejection, or distance, where those competing concerns interfere with clear requests, pace, or participation. An attachment-informed teaching lens, not an additional diagnosis or a proven new catalog slot; concerns are not inferred from bodily sensations, touch refusal, or another person\'s account alone.',
    primaryFamily: 'attachment-push-pull',
    families: ['attachment-push-pull', 'relationship-dynamics', 'trauma-response-related'],
    survivalStrategies: ['mixed'],
    attachmentContexts: ['high-anxiety-high-avoidance', 'mixed'],
    directions: ['toward', 'away'],
    expressions: ['relational', 'mixed'],
    themes: ['closeness', 'distance'],
    animals: ['animal-hedgehog'],
    observed: {
      looksLike: [
        'Moving closer, then needing air',
        'Two honest needs fighting out loud',
        'Trusting and doubting in the same hour',
      ],
      possibleFunction: 'Approaching and retreating may both have protected you at different times.',
      commonContexts: ['Intimacy that deepens', 'Relying on someone'],
    },
    notAutomatically: [
      'The Avoidant/Anxious Pendulum — repeated contradictory offers; here the reported concerns center, reversal optional',
      'The Avoider — distances where choices exist; a wish for distance alone establishes no closeness-related concern',
      'The Anxious Clinger — escalates pursuit or reassurance; this lens also weighs apprehension about receiving closeness',
      'The Unheld One — making wanted support usable; this lens can reach reliance and intimacy beyond a request',
      'The Commitment-Phobe — sustained agreements; mixed feelings need not concern formal commitment',
      'Ordinary ambivalence — mixed wishes and consent updates are reasonable, not automatically a cost pattern',
      'Unsafe or mismatched situations — real conduct can explain reluctance; fear is not always an outdated alarm',
    ],
    contextNotes: [
      'Both teaching perspectives stand: the Pendulum sequence and this reported-conflict lens are not rival registries.',
      'Attachment terminology stays distinct from behavioral examples; scenes illustrate and never settle orientation.',
      'Coercive pursuit by a partner is that partner\'s behavior, not the reader\'s pattern.',
    ],
    reflectionPrompts: [
      'What do I want here, and what concerns me about getting it?',
      'What are the two concerns actually competing, in my own sentences?',
      'Is the reluctance about this situation, or being recast as a fixed identity?',
      'What honest offer could both my wish for closeness and my caution survive?',
      'Where would pause, pacing, or a smaller dose of exposure be a clearer choice than a reversal?',
    ],
    sourceMaterialStatus: 'written',
    sourceNote: 'Seed record reconciled to the completed Fearful-Avoidant Dynamics package (Genre 3 closeout): teaching center, coexistence with the Pendulum, pair imported needs-review with candidate backlinks; the attachment-lens-only recommendation is superseded by the completed books.',
    relatedPatternIds: ['anxious-clinger', 'avoider', 'the-avoidant-anxious-pendulum', 'the-unheld-one', 'commitment-phobe'],
    relatedPracticeIds: ['practice-two-opposing-needs-can-both-be-real', 'practice-vulnerability-in-small-doses'],
    relatedToolIds: ['attachment-dynamics', 'guided-practices'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'stonewaller',
    slug: 'stonewaller',
    title: 'Stonewaller',
    shortTitle: 'Stonewaller',
    aliases: ['shutdown', 'the-wall'],
    status: 'draft',
    editorialReviewRequired: true,
    description: 'A recurring pattern of blocking or discontinuing reciprocal engagement with a shared concern, leaving discussion or decisions without a workable route forward when some form of participation, clarification, or alternative arrangement is feasible.',
    primaryFamily: 'freeze-shutdown-withdrawal',
    families: ['freeze-shutdown-withdrawal', 'relationship-dynamics'],
    survivalStrategies: ['freeze'],
    attachmentContexts: ['attachment-avoidance', 'mixed'],
    directions: ['away'],
    expressions: ['relational', 'somatic'],
    themes: ['communication', 'overwhelm'],
    animals: [],
    // Same concept, same name in both registries (never merged): the classic
    // stonewaller entry is this record's rich authored source. The classic
    // record is needs-review draft prose — it ships behind honest Draft
    // badges, never marked approved or published.
    legacyPatternId: 'stonewaller',
    observed: {
      looksLike: [
        'Nodding while nothing is coming in',
        'A wall that looks like indifference from outside',
        'Coming back online long after the argument ended',
        'A discussion ended without an answer, decision, or route forward',
        'Ordinary life resumed as if the exchange had resolved itself',
        'Participation offered only at the price of agreement',
      ],
      possibleFunction: 'Shutdown may be what an overloaded system does when fighting or leaving both feel impossible.',
      commonContexts: ['Escalating conflict', 'Feeling accused'],
    },
    notAutomatically: [
      'The Conflict-Avoidant — sidestepping happens before an exchange begins; stonewalling blocks one already active',
      'The Silenced One — withheld personal expression; self-silencing can occur while listening and participating',
      'The Withdrawn One — broader reduced participation; stonewalling may be specific to conflict',
      'The Avoider — managed distance from closeness, not a blocked shared concern',
      'Punitive withholding — using access or contact to force compliance is a separate behavior',
      'Ordinary composure — staying calm while answering, declining, or negotiating is participation',
    ],
    contextNotes: [
      'A pause with a stated purpose differs from a wall; safety and respectful conduct matter before any exchange continues.',
      'A refusal can be complete and legitimate; a pause in an unsafe situation need not include a promised return.',
      'Overload and shutdown are possible experiences; the center is the blocked exchange, not any internal state.',
    ],
    reflectionPrompts: [
      'What shared concern was raised, and was it actually mine to address?',
      'Was the exchange safe and respectful enough to continue?',
      'What could I genuinely process or communicate at the time, and what did I make clear about a pause or refusal?',
      'What was left unresolved, and what happened afterward?',
      'Did I impose agreement as the price of engagement?',
      'What could I repair or clarify now, and what support or format would make a future exchange workable?',
    ],
    sourceMaterialStatus: 'written',
    sourceNote: 'Seed record; definitive Stonewaller editorial pair imported verbatim (needs-review); canonical center + distinctions from the approved package.',
    relatedPatternIds: ['emotional-flooder', 'avoider'],
    relatedPracticeIds: ['practice-break-without-disappearing', 'practice-name-the-need-before-leaving'],
    relatedToolIds: ['guided-practices', 'relationship-timeline'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    version: 'seed-1',
    published: true,
  },
  {
    id: 'chronic-comparer',
    slug: 'chronic-comparer',
    title: 'Chronic Comparer',
    shortTitle: 'Comparer',
    aliases: ['measuring-stick', 'behind-in-life'],
    status: 'draft',
    editorialReviewRequired: true,
    description: 'A recurring pattern of evaluating self-worth, progress, possessions, relationships, or life satisfaction through other people’s apparent standing, so that ranking repeatedly overrides personal values, relevant context, and direct experience. Its center is dependence on relative standing: relative standing repeatedly determines how you judge yourself, not envy alone; feeling inferior or superior, private distress, or interpersonal competition can all appear. A single comparison does not establish it.',
    primaryFamily: 'identity',
    families: ['identity', 'meta-intellectualization-observer'],
    survivalStrategies: ['fight', 'freeze'],
    attachmentContexts: ['not-applicable', 'mixed'],
    directions: ['within'],
    expressions: ['cognitive', 'internal'],
    themes: ['comparison', 'self-worth'],
    animals: [],
    observed: {
      looksLike: [
        'Measuring your day 3 against someone else’s highlight reel',
        'A win that stops counting the moment someone else has one',
        'Rest that feels like falling behind',
      ],
      possibleFunction: 'Comparing may once have been a way to find where you stood and stay safe in the ranks.',
      commonContexts: ['Social feeds', 'Peer groups'],
    },
    notAutomatically: [
      'The Approval Seeker — favorable evaluation matters; the Comparer ranks position even unwatched',
      'The Perfectionist — fixed standards; the Comparer’s standard shifts when a new reference person appears',
      'The Envious One — centers a specific advantage someone has; the Comparer evaluates relative standing',
      'The Jealous One — reacts to a threat against a held bond; the Comparer judges worth through standing',
      'The Shame Bearer — broad self-judgment; comparison may feed shame without another person’s standing',
      'One-upping or overachievement — conversational wins or heavy striving do not establish ranking-based evaluation',
      'The People-Pleaser — accommodation at the cost of preferences; fitting in is not automatically ranking',
      'Fairness assessment or benchmarking — comparison answering a specific question is fine; a verdict is not',
    ],
    contextNotes: [
      'The center is dependence on relative standing, not envy alone; inferior or superior feelings both qualify.',
      'Real inequality is not an attitude problem; the lens targets ranking that overrides values and context.',
    ],
    reflectionPrompts: [
      'What was I comparing against whose standing, and for what question?',
      'Did the comparison answer a specific call or expand into a verdict on my whole life?',
      'What personal value or direct experience did the ranking override?',
      'What reference persons keep appearing, and what does the record shift each time one does?',
      'What measure would a week spent on my own terms be evaluated by?',
    ],
    sourceMaterialStatus: 'written',
    sourceNote: 'Seed record reconciled to the definitive Chronic Comparer editorial package (Genre 3 closeout); pair imported verbatim needs-review; center + distinctions from the package. Distinct from the-envious-one (measuring vs deficit) and the-jealous-one (ranking vs threat).',
    relatedPatternIds: ['shame-bearer', 'people-pleaser', 'perfectionist', 'approval-seeker', 'the-envious-one', 'the-jealous-one'],
    relatedPracticeIds: ['practice-return-attention-to-myself', 'practice-let-the-nice-thing-land'],
    relatedToolIds: ['journal', 'guided-practices'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    version: 'seed-1',
    published: true,
  },
  {
    // First REAL canonical record backed by an approved editorial handbook
    // (content-import/pattern-handbooks/look-what-i-did-for-you.md).
    // Unpublished + needs-review: excluded from production browse/search until
    // editorial review completes. The pattern -> guide pairing backlink is set
    // during editorial review (see the importer's pairing-backlink warning).
    id: 'martyr',
    slug: 'martyr',
    title: 'The Martyr',
    shortTitle: 'Martyr',
    aliases: ['over-giver', 'sacrificial caretaker', 'resentment-based giving', 'invisible-contract giver'],
    status: 'needs-review',
    editorialReviewRequired: true,
    description: 'A pattern of repeated over-giving or over-functioning in which personal limits and needs may go unspoken, while resentment, scorekeeping, indirect expectations, or guilt can build around the sacrifice.',
    primaryFamily: 'fawn-appeasement-self-erasure',
    families: ['fawn-appeasement-self-erasure', 'relationship-dynamics', 'fight-power-control'],
    survivalStrategies: ['fawn', 'fight'],
    attachmentContexts: ['attachment-anxiety', 'mixed', 'unknown'],
    directions: ['toward', 'against'],
    expressions: ['relational', 'behavioral', 'cognitive', 'internal'],
    themes: ['approval', 'responsibility', 'self-worth', 'communication'],
    animals: ['ledger-sphynx'],
    legacyPatternId: 'martyr',
    observed: {
      looksLike: [
        'Saying yes while wanting to say no',
        'Volunteering for responsibilities beyond capacity',
        'Refusing help while feeling unsupported',
        'Expecting others to notice unspoken needs',
        'Keeping mental track of favors or sacrifices',
        'Bringing old sacrifices into unrelated conflict',
        'Feeling safer or more valuable when needed',
      ],
      possibleFunction: 'For some people, being useful, indispensable, self-sacrificing, or needed may feel safer than directly asking for care, setting limits, risking disappointment, or receiving without immediately giving back.',
      commonContexts: [
        'Relationships',
        'Family caretaking',
        'Work',
        'Friendship',
        'Caregiving',
        'Shared household responsibilities',
        'Situations where responsibility or appreciation feels uneven',
      ],
    },
    notAutomatically: [
      'Generosity',
      'Freely chosen sacrifice',
      'Helping during a genuine crisis',
      'The People-Pleaser — self-modifies for harmony without a sacrifice ledger or owed return',
      'Over-Responsible One — claims outcome ownership; the Martyr keeps receipts and invokes sacrifice',
      'Compulsive Caretaker — takes over another\'s care; the Martyr overgives while tracking the cost',
      'The Enabler — absorbs consequences of another\'s conduct; the Martyr bills for their own giving',
    ],
    contextNotes: [
      'Helping during a genuine crisis or one-off need is ordinary care, not scorekeeping.',
      'Exploitation, unequal labor, caregiving, coercion, or dependency change the reading; the setup may itself be unfair.',
    ],
    relatedPatternIds: ['people-pleaser', 'self-abandoner'],
    relatedPracticeIds: [
      'practice-what-is-my-boundary',
      'practice-say-no-without-a-court-brief',
      'practice-receive-help-without-immediately-repaying',
      'practice-let-the-nice-thing-land',
      'practice-ask-directly-instead-of-testing',
      'practice-own-my-part-without-owning-everything',
    ],
    relatedToolIds: ['guided-practices', 'message-lab', 'event-reflection', 'journal', 'relationship-timeline'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    // sourceNote deliberately omits the unpublished guide's title/slug: the
    // attribution lives in the handbook frontmatter and the editorial ledger,
    // not in runtime metadata that ships inside the bundle.
    sourceNote: 'First real handbook import (Martyr brutal guide); canonical record pending editorial review.',
    version: '1',
    published: false,
  },
  {
    // Fourth REAL canonical record backed by an imported editorial handbook
    // pair (content-import/pattern-handbooks/sorry-did-you-say-something.md +
    // claudes-guide-to-taking-up-a-little-space.md). Unpublished +
    // needs-review: excluded from production browse/search until editorial
    // review completes. Deliberately DISTINCT from people-pleaser (active
    // self-adjustment for approval/harmony), martyr (over-giving with hidden
    // scorekeeping), and avoider (distance/exit from connection): the
    // Invisible One centers reducing one's own perceptible presence and
    // personal signal — often while remaining present. Behavioral/reflection
    // pattern, NOT a diagnosis; quiet ≠ invisible, privacy ≠ erasure, and
    // unsafe-context silence ≠ self-erasure by default (the guides carry the
    // distinctions; relatedPattern links only, no aliases). Dimensions stay
    // deliberately sparse/mixed: no universal origin story is asserted, and
    // fawn/freeze are lens options, never declared identity or universal cause.
    id: 'invisible-one',
    slug: 'invisible-one',
    title: 'The Invisible One',
    shortTitle: 'Invisible One',
    aliases: ['self-eraser', 'backgrounder', 'chronic-self-minimizer', 'social-chameleon'],
    status: 'needs-review',
    editorialReviewRequired: true,
    description: 'A pattern of minimizing visibility, preferences, needs, expression, participation, or social presence in ways that can make the self harder for others to know. Similar-looking quiet, privacy, introversion, or caution is not automatically this pattern and can have very different causes.',
    primaryFamily: 'fawn-appeasement-self-erasure',
    families: ['fawn-appeasement-self-erasure', 'identity', 'relationship-dynamics'],
    survivalStrategies: ['fawn', 'freeze', 'mixed', 'unknown'],
    attachmentContexts: ['mixed', 'unknown'],
    directions: ['within', 'away'],
    expressions: ['relational', 'behavioral', 'cognitive', 'internal'],
    themes: ['communication', 'closeness', 'self-worth', 'approval'],
    animals: ['claude-chameleon'],
    // Same concept, same name in both registries (never merged): the classic
    // invisible-one entry is this record's rich authored source.
    legacyPatternId: 'invisible-one',
    observed: {
      looksLike: [
        'Saying “I don’t care” when you have a preference',
        'Waiting for direct invitations instead of joining conversations',
        'Knowing what you wanted only after someone else decided',
        'Becoming more expressive once you are alone',
        'Avoiding disagreement even when it would be safe',
        'Minimizing disappointment instead of expressing it',
        'Resenting people for not noticing needs you never communicated',
        'Adapting so completely that you lose track of what you wanted',
        'Being surrounded by relationships that know little about you',
      ],
      possibleFunction: 'For some people, reducing their visible preferences, needs, or participation may lower the chance of disagreement, rejection, scrutiny, conflict, or unwanted attention. Others may learn it through temperament, habit, social environments, or something else entirely. Similar-looking behavior does not have one universal origin.',
      commonContexts: [
        'Friendship',
        'Romantic relationships',
        'Family',
        'Work',
        'Group decisions',
        'Social situations',
        'Speaking up or asking for something',
      ],
    },
    notAutomatically: [
      'Introversion',
      'Healthy privacy',
      'Silence because a situation is unsafe',
    ],
    contextNotes: [
      'In contexts where speaking is genuinely unsafe, staying quiet can be protection, not self-erasure.',
      'Introversion and cultural norms about speaking up can resemble this pattern without being it.',
    ],
    reflectionPrompts: [
      'When did you last state a preference out loud — and what happened next?',
      'Who sees the version of you that has preferences?',
    ],
    relatedPatternIds: ['people-pleaser', 'martyr', 'avoider'],
    relatedPracticeIds: [
      'practice-what-is-my-boundary',
      'practice-say-no-without-a-court-brief',
      'practice-ask-directly-instead-of-testing',
      'practice-repair-without-self-erasure',
      'practice-own-my-part-without-owning-everything',
    ],
    relatedToolIds: ['guided-practices', 'message-lab', 'event-reflection', 'journal', 'relationship-timeline'],
    clinicalOverlapIds: [],
    provenance: 'bodysignal-framework',
    // sourceNote deliberately omits the unpublished guides’ titles/slugs: the
    // attribution lives in the handbook frontmatter and the editorial ledger,
    // not in runtime metadata that ships inside the bundle.
    sourceNote: 'Fourth real handbook pair import (Invisible One brutal + recovery guides); canonical record pending editorial review.',
    version: '1',
    published: false,
  },
];
