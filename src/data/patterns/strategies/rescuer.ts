import type { PatternEntry } from '../../../types/patterns';

export const rescuerPattern: PatternEntry =   {
    id: 'rescuer',
    name: 'The Rescuer / White Knight',
    category: 'sub',
    shortDescription: 'A pattern in which fixing, saving, guiding, protecting, or carrying another person\u2019s problems becomes a primary way to create safety, closeness, usefulness, identity, or control.',
    coreBelief: '"If I can fix, save, guide, protect, or carry this person, I may prevent harm, preserve the relationship, remain needed, or avoid facing my own needs and limits."',
    protectiveStrategy: 'Offering solutions, taking over decisions, managing crises, preventing consequences, becoming indispensable, helping beyond capacity, monitoring another adult\u2019s choices, or organizing relationships around being the capable protector.',
    emotionalSignature: [
      'Urgency when another person struggles, hesitates, suffers, or makes a risky choice.',
      'Relief after intervening or taking responsibility.',
      'Discomfort when help is declined or advice is ignored.',
      'Fear that stepping back will lead to harm, abandonment, failure, or moral guilt.',
      'Resentment when extensive help is not recognized, reciprocated, or followed.',
      'Emptiness or uncertainty when no one needs assistance.',
      'Difficulty distinguishing compassion from responsibility.',
      'Guilt when setting limits, resting, or allowing another competent adult to decide differently.',
      'Pride in being dependable alongside exhaustion from being continually available.',
      'Anxiety that becoming unnecessary may also mean becoming unwanted.',
    ],
    relationshipPattern: 'The person may become the organizer, fixer, advocate, financial backup, emotional emergency contact, transportation provider, crisis manager, or decision-maker. Help may be sincere and useful, but relationships can become unequal when one person is consistently positioned as capable and the other as someone to manage, protect, correct, or save.',
    bodyThemes: 'Some people notice changes in attention, speech, movement, planning, or restlessness when another person appears distressed or at risk. These observations do not establish one psychological cause and should not be used to explain medical symptoms.',
    commonLinkedSymptoms: [
      'Giving advice before asking whether advice is wanted',
      'Taking over tasks, decisions, appointments, finances, communication, or planning',
      'Repeatedly preventing another person from experiencing the results of their choices',
      'Feeling responsible for another adult\u2019s stability, recovery, emotions, or success',
      'Becoming resentful after helping beyond stated capacity',
      'Difficulty receiving support without repaying, minimizing, or redirecting attention',
      'Choosing relationships in which usefulness becomes the main source of closeness',
      'Persistent or concerning physical or mental-health symptoms should be evaluated by a qualified healthcare professional',
    ],
    stressAndBody: [
      'Some people notice attention shifting rapidly toward another person\u2019s distress, problem, or possible consequence.',
      'Speech may become more directive, solution-focused, persuasive, or urgent.',
      'Movement may shift toward organizing, calling, driving, paying, cleaning, arranging, checking, or intervening.',
      'Personal needs may receive less attention while the other person\u2019s situation becomes the immediate priority.',
      'These observations do not establish one cause, diagnosis, or history.',
      'Persistent, severe, or concerning symptoms should be evaluated by a qualified healthcare professional.',
    ],
    symbolicBodyMap: [
      { area: 'Hands', meaning: 'Symbolically, the hands may represent fixing, carrying, arranging, protecting, paying, cleaning, or reaching for a problem before help has been requested.' },
      { area: 'Arms', meaning: 'As a metaphor, the arms may represent holding another person up, shielding them, or carrying responsibility that may not fully belong to the helper.' },
      { area: 'Voice', meaning: 'Symbolically, the voice may represent advising, persuading, explaining, defending, speaking for others, or directing the rescue plan.' },
      { area: 'Feet', meaning: 'As a reflective image, the feet may represent rushing toward a crisis, remaining in situations out of duty, or stepping back when intervention is no longer useful.' },
      { area: 'Armor', meaning: 'Metaphorically, armor may represent competence, protection, emotional distance, and the identity of being the person who must remain strong.' },
    ],
        subPatterns: [
      {
        id: 'rescuer-fixer',
        name: 'The Fixer',
        summary:
          'Moves quickly from hearing a problem to proposing or implementing solutions before the desired form of help is clear. The proposed solution may be useful, skilled, or urgently needed. The pattern appears when solution speed replaces enough understanding, consent, or participation from the person affected.',
        coreMechanism:
          'Rapid problem-solving can create clarity and reduce practical harm. It is often appropriate in technical work, emergencies, caregiving, management, and professional consultation. The concern is whether the helper has established what problem is being solved, what authority they have, and how the other person wants to participate.',
        commonSigns: [
          'Offering several solutions before the situation has been fully described',
          'Beginning practical intervention before asking what help is wanted',
          'Moving from listening directly into planning',
          'Feeling frustrated when a proposed solution is declined',
          'Treating hesitation as evidence that more explanation is needed',
          'Taking over a task that could have been collaborative',
          'Focusing on what should happen before clarifying what has already been tried',
          'Assuming practical help is preferable to emotional acknowledgment',
        ],
        commonTriggers: [
          'Someone describing a problem, delay, conflict, or uncertainty',
          'A situation where the helper has relevant expertise',
          'A person appearing overwhelmed or unable to choose a next step',
          'An emergency, safety issue, or time-sensitive failure',
          'A role that rewards rapid solutions',
          'Past situations where quick intervention prevented harm',
        ],
        protectivePurpose:
          'Fixing can prevent damage, restore function, and provide useful structure. It may be exactly what the situation requires. The reflective issue is whether speed and competence are supporting the other person\u2019s goals or replacing their participation without necessity.',
        currentCost:
          'The solution may address the wrong problem or overlook important context. The person receiving help may feel managed rather than included. The helper may also assume responsibility for implementation and outcomes that were never actually assigned.',
        whatItIsNot: [
          'It is not emergency action, technical troubleshooting, parenting, caregiving, or management',
          'It is not requested advice or collaborative problem-solving',
          'It is not wrong to solve a problem quickly when urgency requires it',
          'It is not proof that listening is always preferable to action',
          'It is not evidence that the person receiving help is incapable',
        ],
        reflectionPrompts: [
          'What form of help is actually wanted?',
          'What needs immediate action, and what can be clarified first?',
          'What role should the other person have in choosing or implementing the solution?',
          'Am I solving the stated problem or the problem I assumed?',
        ],
        relatedResponseIds: [
          'protective-derailment',
          'critical-evaluation',
          'over-explaining',
        ],
        safetyNote:
          'Immediate danger, medical emergencies, child endangerment, overdose, fire, violence, or public-safety risks may require action before a full discussion is possible.',
      },

      {
        id: 'rescuer-crisis-rescuer',
        name: 'The Crisis Rescuer',
        summary:
          'Becomes central during emergencies, instability, breakdowns, or high-stakes problems and assumes responsibility for restoring safety or function. This may reflect skill, necessity, professional duty, or lack of available support. The pattern becomes limiting when emergency authority continues after the immediate crisis has changed.',
        coreMechanism:
          'Crisis conditions create clear priorities and may require one person to act decisively. The rescuer may have knowledge, access, transportation, money, authority, or emotional steadiness that others lack. The concern is whether temporary crisis responsibility becomes an indefinite role without reassessing consent, capacity, and available systems.',
        commonSigns: [
          'Taking coordination responsibility when no clear leader is available',
          'Becoming the central contact during emergencies',
          'Continuing to manage the situation after immediate danger has passed',
          'Handling transport, communication, money, children, animals, or logistics alone',
          'Remaining responsible because formal services are absent or unreliable',
          'Being repeatedly called when other people experience crisis',
          'Having difficulty transferring responsibility after stabilization',
          'Continuing crisis-level involvement during ordinary follow-up',
        ],
        commonTriggers: [
          'Medical emergencies, overdose, violence, disaster, breakdown, or sudden loss',
          'A person without transportation, money, housing, care, or advocacy',
          'Children, animals, disabled people, or vulnerable adults at risk',
          'Professional or volunteer crisis roles',
          'Failure of family, institutional, legal, medical, or social-service systems',
          'A situation with unclear authority and immediate consequences',
        ],
        protectivePurpose:
          'Crisis rescue can be lifesaving and may restore essential safety, communication, housing, or care. Decisive action is often necessary when delay would cause harm. The reflective issue is when the emergency role should narrow, transfer, or end.',
        currentCost:
          'Temporary responsibility may become permanent by default. Other services or capable participants may remain uninvolved because the rescuer continues carrying coordination. The helper\u2019s money, work, housing, and private life may become tied to crises they cannot resolve alone.',
        whatItIsNot: [
          'It is not proof that the person seeks, creates, or enjoys chaos',
          'It is not emergency response, first aid, caregiving, or professional crisis work',
          'It is not wrong to become central when no safer alternative exists',
          'It is not evidence that ordinary life is unsatisfying',
          'It is not necessary to withdraw before safe handoff is available',
        ],
        reflectionPrompts: [
          'What immediate danger or failure required my involvement?',
          'Which responsibilities still require crisis-level action?',
          'Who has the authority and capacity to take over next?',
          'What support system is missing that keeps returning this role to me?',
        ],
        relatedResponseIds: [
          'protective-derailment',
          'emotional-escalation',
        ],
        safetyNote:
          'Do not withdraw from an active medical emergency, overdose, child danger, violence, fire, or disaster without an appropriate handoff. Emergency services or qualified professionals may be necessary.',
      },

      {
        id: 'rescuer-overfunctioner',
        name: 'The Overfunctioner',
        summary:
          'Performs planning, remembering, communication, organizing, decisions, and tasks that another person could reasonably share or complete with appropriate support. Capacity may be unequal and support may be genuinely necessary. The pattern concerns taking over a usable share of functioning, not merely doing more.',
        coreMechanism:
          'Taking over can improve speed, quality, and reliability. It may be required where disability, illness, language access, skill differences, caregiving, or structural barriers are present. The concern is whether responsibility matches actual capacity and agreement or whether the helper automatically replaces another person\u2019s available participation.',
        commonSigns: [
          'Managing another adult\u2019s schedule, reminders, communication, and decisions',
          'Redoing tasks because another person\u2019s method differs',
          'Taking over before support or instruction has been attempted',
          'Becoming the default planner for shared responsibilities',
          'Completing another person\u2019s portion because waiting feels costly',
          'Holding information or access needed for others to participate',
          'Feeling responsible for preventing every missed task',
          'Continuing support after capacity or circumstances have changed',
        ],
        commonTriggers: [
          'A task that could be completed more quickly by the helper',
          'Different skill levels, organization styles, or communication needs',
          'Disability, illness, caregiving, language, transportation, or access barriers',
          'A history of unreliable follow-through',
          'No available backup or poorly designed systems',
          'Shared work with unclear ownership',
        ],
        protectivePurpose:
          'Overfunctioning can keep households, work, care, and essential systems operating. It may compensate for genuine inequality in capacity or access. The reflective issue is whether the arrangement is necessary, agreed, and periodically reviewed.',
        currentCost:
          'The helper may carry more responsibility than was intended or sustainable. The other person\u2019s actual capacity may remain unclear because opportunities for participation are limited. Frustration may grow on both sides when responsibility and authority are not openly defined.',
        whatItIsNot: [
          'It is not disability support, caregiving, parenting, translation, mentoring, or training',
          'It is not proof that both people have equal capacity',
          'It is not The Competence Trap, which centers on others assigning more work to a capable person',
          'It is not wrong to divide labor according to skill or availability',
          'It is not evidence that every task should be shared equally',
        ],
        reflectionPrompts: [
          'What portion of this task can the other person realistically perform?',
          'What support, access, teaching, or accommodation would be needed?',
          'Was this division of responsibility explicitly agreed?',
          'Am I filling a real capacity gap or automatically taking over?',
        ],
        relatedResponseIds: [
          'self-erasure',
          'critical-evaluation',
          'protective-derailment',
        ],
        safetyNote:
          'Do not withdraw essential disability, medication, mobility, communication, caregiving, or child support merely to create independence. Capacity and safety should guide changes.',
      },

      {
        id: 'rescuer-advice-giver',
        name: 'The Advice Giver',
        summary:
          'Offers interpretations, instructions, recommendations, or strategies before consent, expertise, authority, or the desired form of help is clear. The advice may be accurate and valuable. The pattern appears when having a possible answer begins to feel like authority over another person\u2019s decision.',
        coreMechanism:
          'Advice can reduce risk, transfer knowledge, and make options visible. It is necessary in teaching, supervision, medicine, law, safety, and professional practice. The concern is whether the helper distinguishes offering information from directing implementation.',
        commonSigns: [
          'Offering recommendations before asking whether advice is wanted',
          'Repeating advice after it has been declined',
          'Treating disagreement as failure to understand',
          'Assuming relevant experience applies directly to another person\u2019s situation',
          'Feeling responsible when another person chooses differently',
          'Giving instructions outside the helper\u2019s expertise or role',
          'Turning a conversation into a plan without agreement',
          'Expecting updates about whether advice was followed',
        ],
        commonTriggers: [
          'Someone describing confusion, conflict, or a difficult choice',
          'A situation where the helper has strong experience or expertise',
          'Visible risk or dangerous misinformation',
          'A supervisory, professional, teaching, or caregiving role',
          'Concern that another person may choose poorly',
          'Past situations where advice prevented harm',
        ],
        protectivePurpose:
          'Advice can provide options, warnings, and specialized knowledge. It may prevent serious error or danger. The reflective issue is whether the person receiving it can evaluate and decline the recommendation without punishment or continuing pressure.',
        currentCost:
          'The recipient may receive direction that does not fit their resources, values, or constraints. The helper may become invested in an outcome they do not control. Repeated unsolicited advice can also make ordinary disclosure feel like a request for supervision.',
        whatItIsNot: [
          'It is not requested advice, teaching, mentoring, supervision, or professional guidance',
          'It is not wrong to correct dangerous misinformation',
          'It is not proof that expertise is irrelevant',
          'It is not evidence that all advice is controlling',
          'It is not authority over implementation unless the role actually provides that authority',
        ],
        reflectionPrompts: [
          'Was advice requested or is another form of help wanted?',
          'What expertise and authority do I actually have?',
          'Can the person decline this recommendation without relational consequences?',
          'Am I offering an option or managing the outcome?',
        ],
        relatedResponseIds: [
          'critical-evaluation',
          'defensive-response',
          'over-explaining',
        ],
        safetyNote:
          'Medical, legal, financial, and safety advice may require qualified professionals. Immediate warnings may be appropriate where delay creates danger.',
      },

      {
        id: 'rescuer-consequence-blocker',
        name: 'The Consequence Blocker',
        summary:
          'Pays, explains, covers, lies, repairs, replaces, negotiates, or intervenes so another person does not experience a manageable and proportionate consequence of repeated choices. Some consequences are catastrophic, discriminatory, unsafe, or harmful to dependents and should be prevented. The pattern concerns repeated intervention where the rescuer absorbs the cost while the underlying responsibility remains unchanged.',
        coreMechanism:
          'Blocking consequences can protect housing, employment, health, children, animals, and legal rights. It may be compassionate and necessary. The concern is whether intervention reduces disproportionate harm or repeatedly conceals information and transfers manageable responsibility onto the helper.',
        commonSigns: [
          'Paying repeated fees, debts, damages, or losses for another adult',
          'Lying to employers, family, courts, or service providers to conceal conduct',
          'Repairing recurring damage without requiring any shared plan',
          'Negotiating forgiveness after the same agreement is broken',
          'Preventing natural information about cost from reaching the person responsible',
          'Absorbing consequences that do not threaten basic safety',
          'Protecting reputation at significant personal risk',
          'Intervening automatically before the affected person has considered options',
        ],
        commonTriggers: [
          'Another person facing eviction, debt, discipline, arrest, relationship loss, or embarrassment',
          'Repeated substance-related, financial, employment, or legal problems',
          'Children, animals, or vulnerable people being affected',
          'Fear that consequences will be excessive or irreversible',
          'A first mistake or genuine emergency',
          'Systems that punish poverty, disability, addiction, or lack of access disproportionately',
        ],
        protectivePurpose:
          'Intervention can prevent homelessness, hunger, incarceration, overdose, exploitation, and harm to dependents. It may correct an unjust or disproportionate consequence. The reflective issue is whether the action protects safety while still preserving accurate responsibility and future planning.',
        currentCost:
          'The helper may assume money, legal exposure, damaged trust, or repeated emergency work. Relevant people may remain unaware of ongoing risk because information is concealed. The same conduct may continue without a workable change in responsibility or support.',
        whatItIsNot: [
          'It is not proof that suffering is necessary for learning',
          'It is not wrong to prevent catastrophic or disproportionate harm',
          'It is not child protection, animal protection, harm reduction, legal advocacy, or emergency aid',
          'It is not appropriately summarized by the blanket label enabling',
          'It is not necessary to allow homelessness, overdose, incarceration, or danger',
        ],
        reflectionPrompts: [
          'What consequence am I preventing?',
          'Is it manageable, proportionate, lawful, and connected to the person\u2019s choice?',
          'Who else could be harmed if I do not intervene?',
          'Can safety be protected without concealing responsibility or absorbing the entire cost?',
        ],
        relatedResponseIds: [
          'protective-derailment',
          'self-erasure',
          'over-explaining',
        ],
        safetyNote:
          'Do not allow preventable overdose, child danger, animal harm, violence, eviction, medical crisis, or catastrophic legal harm merely to impose consequences. Professional, legal, financial, or treatment support may be needed.',
      },

      {
        id: 'rescuer-indispensable-one',
        name: 'The Indispensable One',
        summary:
          'Occupies a role in which other people or systems appear unable to function without the helper\u2019s knowledge, availability, access, care, or decisions. This may reflect genuine expertise or absence of backup. The pattern becomes limiting when available opportunities for documentation, teaching, shared authority, or redundancy remain unused.',
        coreMechanism:
          'Being difficult to replace can provide stability and protect essential work. It may be unavoidable in caregiving, rural settings, specialized employment, or underfunded systems. The concern is whether dependency is structurally necessary or preserved after reasonable backup becomes possible.',
        commonSigns: [
          'Holding unique knowledge that is not documented or shared',
          'Being the only person with passwords, contacts, procedures, or authority',
          'Remaining constantly available because no backup exists',
          'Taking leave only when the system is already failing',
          'Being called for decisions that others could make with access or training',
          'Continuing sole responsibility after additional help becomes available',
          'Feeling that absence would endanger people or operations',
          'Having relationships or employment organized around constant availability',
        ],
        commonTriggers: [
          'Specialized knowledge, caregiving, family business, or professional responsibility',
          'Understaffing, rural isolation, poverty, or lack of services',
          'A dependent person with substantial support needs',
          'Systems that do not document or cross-train',
          'Past failures when responsibility was transferred',
          'Concern that backup will be less competent or reliable',
        ],
        protectivePurpose:
          'Indispensability can preserve continuity and ensure competent care or work. It may be the realistic result of structural scarcity. The reflective issue is whether the system can become safer through shared knowledge and authority without abandoning necessary responsibility.',
        currentCost:
          'The helper may have little ability to rest, travel, become ill, or change roles. The system remains vulnerable because one person\u2019s absence can cause failure. Other capable people may also lack the information or authority required to contribute.',
        whatItIsNot: [
          'It is not proof that the person created the dependency',
          'It is not wrong to possess rare expertise or be the only available caregiver',
          'It is not evidence of a hidden need to be needed',
          'It is not necessary to transfer responsibility to unqualified people',
          'It is not sustainable merely because it has worked so far',
        ],
        reflectionPrompts: [
          'Which responsibilities genuinely require my unique role?',
          'What knowledge or access could be documented safely?',
          'What backup is realistically available?',
          'Would shared authority reduce risk or create new risk?',
        ],
        relatedResponseIds: [
          'self-erasure',
          'protective-derailment',
        ],
        safetyNote:
          'Essential caregiving, medical, disability, or safety responsibility should not be transferred without competent backup and a clear handoff.',
      },

      {
        id: 'rescuer-white-knight',
        name: 'The White Knight',
        summary:
          'Moves toward someone perceived as vulnerable, mistreated, endangered, chaotic, or misunderstood and assumes a protective or advocacy role. Intervention may be courageous and necessary. The pattern appears when role, consent, facts, existing support, and possible consequences remain insufficiently understood.',
        coreMechanism:
          'Bystander action and advocacy can interrupt violence, discrimination, exploitation, or institutional neglect. Emergency intervention does not always permit prior consent. The concern is whether the intervention strengthens safety and the affected person\u2019s agency or replaces them with the rescuer\u2019s assumptions.',
        commonSigns: [
          'Entering conflicts after identifying one person as the vulnerable party',
          'Taking public or private action before hearing enough context',
          'Offering housing, money, transport, legal help, or protection rapidly',
          'Speaking for the affected person without checking their wishes',
          'Assuming continued responsibility after immediate danger ends',
          'Opposing existing supports without understanding their role',
          'Interpreting refusal of help as inability to recognize danger',
          'Accepting personal risk without a clear safety plan',
        ],
        commonTriggers: [
          'Witnessed violence, discrimination, exploitation, humiliation, or power imbalance',
          'A child, disabled person, stranded person, or vulnerable adult needing help',
          'A person describing mistreatment or danger',
          'Institutional failure or lack of advocacy',
          'A situation resembling one in which the helper previously wished someone had intervened',
          'Public conflict with incomplete information',
        ],
        protectivePurpose:
          'White Knight behavior can stop harm, provide advocacy, and make resources available when others remain passive. It may be morally and legally appropriate. The reflective issue is whether the intervention is informed, proportionate, and responsive to the affected person\u2019s safety and wishes.',
        currentCost:
          'The helper may enter legal, physical, financial, or relational danger without enough information. The affected person may lose privacy or decision-making authority. Existing safety plans may also be disrupted by well-intended but poorly coordinated intervention.',
        whatItIsNot: [
          'It is not witnessing abuse, lawful defense of others, bystander intervention, or reporting danger',
          'It is not wrong to intervene before consent where immediate harm is occurring',
          'It is not proof that a vulnerable person is weak or manipulative',
          'It is not public advocacy, whistleblowing, legal action, or safeguarding by itself',
          'It is not evidence that every protective intervention is appropriate',
        ],
        reflectionPrompts: [
          'What immediate harm or injustice is occurring?',
          'What facts and authority are available?',
          'What does the affected person want where it is safe to ask?',
          'Will this intervention increase safety and agency or replace them?',
        ],
        relatedResponseIds: [
          'protective-derailment',
          'emotional-escalation',
        ],
        safetyNote:
          'Immediate violence, child endangerment, weapons, trafficking, or medical danger may require emergency intervention. Avoid direct confrontation where it would increase risk.',
      },

      {
        id: 'rescuer-emotional-paramedic',
        name: 'The Emotional Paramedic',
        summary:
          'Treats another person\u2019s distress as an urgent problem to calm, solve, explain, distract from, or remove. The distress may genuinely require crisis support. The pattern appears when ordinary painful emotion is repeatedly approached as an emergency that the helper must end.',
        coreMechanism:
          'Rapid emotional support can protect someone during suicidal danger, panic, grief, crisis, or child distress. De-escalation may be part of a legitimate professional or caregiving role. Unlike the Over-Responsible Emotional Caretaker, this subtype centers on urgent rescue responses rather than ongoing responsibility for emotional comfort.',
        commonSigns: [
          'Moving immediately into reassurance or solutions when someone becomes distressed',
          'Trying to explain why the person should feel differently',
          'Using distraction before establishing whether it is wanted',
          'Treating tears, anger, grief, or fear as evidence that intervention failed',
          'Taking over communication during another person\u2019s emotional moment',
          'Continuing attempts to calm after the person asks for space',
          'Assuming distress must be reduced before any decision can occur',
          'Feeling assigned to remain until the emotion changes',
        ],
        commonTriggers: [
          'Visible sadness, fear, anger, grief, shame, or panic',
          'A child, patient, client, or dependent in distress',
          'Suicidal risk, medical crisis, violence, or acute danger',
          'A person whose distress has previously escalated',
          'A role requiring de-escalation or emotional support',
          'Uncertainty about whether the person wants comfort, solutions, or space',
        ],
        protectivePurpose:
          'Immediate emotional assistance can reduce danger and help a person regain practical options. It may be essential in crisis work and caregiving. The reflective issue is whether the emotion itself is dangerous or whether the helper is treating discomfort as an emergency.',
        currentCost:
          'The person in distress may feel pressured to calm down for the helper. Important grief, anger, or disagreement may be redirected before its meaning is understood. The helper may also assume continuing responsibility for an emotional process they cannot control.',
        whatItIsNot: [
          'It is not The Emotional Caretaker, which centers on ongoing emotional responsibility',
          'It is not suicide response, grief support, comforting children, or professional de-escalation',
          'It is not proof that distress should be ignored',
          'It is not evidence that one person regulates another person\u2019s nervous system',
          'It is not necessary to force emotional disclosure or prolonged feeling',
        ],
        reflectionPrompts: [
          'Is there immediate danger or ordinary emotional pain?',
          'What form of support is wanted right now?',
          'Does the situation require comfort, practical help, space, or professional intervention?',
          'Am I supporting the person or trying to make the emotion disappear?',
        ],
        relatedResponseIds: [
          'protective-derailment',
          'reassurance-seeking',
          'emotional-numbing',
        ],
        safetyNote:
          'Suicidal intent, inability to remain safe, violence, overdose, severe confusion, or medical danger requires immediate qualified or emergency support.',
      },

      {
        id: 'rescuer-financial-rescuer',
        name: 'The Financial Rescuer',
        summary:
          'Repeatedly pays bills, lends money, covers debt, replaces losses, funds emergencies, or assumes financial risk beyond sustainable or agreed limits. Support may be necessary because of poverty, disability, children, illness, abuse, or shared legal obligations. The pattern concerns repeated personal absorption of cost without adequate agreement, capacity, or protection.',
        coreMechanism:
          'Financial help can prevent hunger, eviction, medical harm, transportation loss, and family separation. It may reflect marriage, caregiving, community obligation, or mutual aid. The concern is whether support is transparent and sustainable or whether the helper\u2019s own housing, credit, and basic needs are being endangered.',
        commonSigns: [
          'Paying recurring expenses without a clear agreement',
          'Lending money that the helper cannot afford to lose',
          'Taking loans, credit cards, leases, or guarantees for another adult',
          'Covering repeated substance-related, legal, or gambling losses',
          'Replacing money after hidden spending or debt',
          'Concealing financial support from a spouse, partner, creditor, or household',
          'Funding emergencies that recur without a broader plan',
          'Feeling unable to refuse because the consequences appear catastrophic',
        ],
        commonTriggers: [
          'Eviction, utility shutoff, hunger, medical costs, transport, or legal crisis',
          'Children, disability, elder care, unemployment, immigration, or disaster',
          'A person escaping abuse or exploitation',
          'Shared debt, marriage, property, business, or joint liability',
          'Repeated requests following financial loss or substance use',
          'Pressure, guilt, threats, or promises connected to money',
        ],
        protectivePurpose:
          'Financial rescue can preserve life, safety, housing, and access to care. It may be a freely chosen expression of family or community responsibility. The reflective issue is whether the help is affordable, informed, and structured to avoid creating additional harm.',
        currentCost:
          'The helper may lose savings, credit, housing, transportation, or legal protection. Hidden or informal arrangements can create confusion over ownership and repayment. The recipient may also become vulnerable to control if money is later used as leverage.',
        whatItIsNot: [
          'It is not supporting children, shared finances, disability care, elder care, or legal obligations',
          'It is not proof that poverty or repeated need reflects irresponsibility',
          'It is not wrong to provide mutual aid, emergency housing, or temporary loans',
          'It is not evidence that every unpaid loan is exploitation',
          'It is not always safe or possible to stop support abruptly',
        ],
        reflectionPrompts: [
          'What immediate harm does this support prevent?',
          'Can I afford the amount without endangering my own basic needs?',
          'Is this a gift, loan, shared obligation, guarantee, or emergency payment?',
          'What legal or financial exposure am I accepting?',
        ],
        relatedResponseIds: [
          'self-erasure',
          'protective-derailment',
        ],
        safetyNote:
          'Joint debt, guarantees, leases, hidden accounts, financial coercion, child support, or business liability may require legal or financial advice. Do not end support in a way that creates immediate child, disability, medical, or housing danger without alternatives.',
      },

      {
        id: 'rescuer-protective-parent',
        name: 'The Protective Parent',
        summary:
          'Provides necessary care and safety while sometimes taking over a child or dependent\u2019s manageable task, decision, recovery, or problem before they can participate. The appropriate level of help depends on age, development, disability, risk, and context. This subtype concerns replacing usable participation rather than monitoring for threat.',
        coreMechanism:
          'Stepping in can prevent harm and reduce unnecessary distress. Children and vulnerable dependents do not have adult responsibility or capacity. Unlike Hypervigilant One\u2019s Protective Parent, this subtype focuses on taking over manageable learning and recovery opportunities rather than sustained safety surveillance.',
        commonSigns: [
          'Completing a task before the child has enough time to attempt it',
          'Speaking for a child who can participate with support',
          'Solving peer, school, or practical problems before gathering the child\u2019s perspective',
          'Preventing every manageable frustration or disappointment',
          'Taking over recovery after ordinary mistakes',
          'Choosing activities and solutions without developmentally appropriate input',
          'Continuing the same level of assistance after skills increase',
          'Treating slower performance as inability',
        ],
        commonTriggers: [
          'A child becoming frustrated, embarrassed, disappointed, or uncertain',
          'School, peer, activity, medical, or developmental challenges',
          'Disability, illness, learning differences, or communication needs',
          'Known bullying, abuse, exploitation, or dangerous environments',
          'A prior incident where insufficient help caused harm',
          'Pressure from schools, relatives, courts, or other caregivers',
        ],
        protectivePurpose:
          'Parental rescue can prevent harm and provide essential assistance while skills develop. Advocacy may be necessary where systems fail or discriminate. The reflective issue is whether the child can participate safely and meaningfully rather than whether they should handle the problem alone.',
        currentCost:
          'The caregiver may carry tasks that no longer require full takeover. The child\u2019s actual skills and support needs may remain unclear. Conflict can increase when assistance does not adapt as capacity and preference change.',
        whatItIsNot: [
          'It is not Hypervigilant One\u2019s Protective Parent, which centers on safety monitoring',
          'It is not age-appropriate supervision, disability support, medical care, or advocacy',
          'It is not wrong to protect children from abuse, danger, or adult responsibilities',
          'It is not proof that frustration or failure is always beneficial',
          'It is not appropriate to expose a child to preventable harm for the sake of independence',
        ],
        reflectionPrompts: [
          'What part of this situation is genuinely unsafe?',
          'What part can the child participate in with support?',
          'What does age, development, disability, and past history require?',
          'Am I taking over because help is needed or because the process is slower than I prefer?',
        ],
        relatedResponseIds: [
          'protective-derailment',
          'critical-evaluation',
        ],
        safetyNote:
          'Active abuse, bullying, exploitation, medical danger, unsafe caregivers, weapons, online predation, or custody violations may require direct adult intervention and professional or legal support.',
      },

      {
        id: 'rescuer-professional-helper',
        name: 'The Professional Helper',
        summary:
          'Works in caregiving, advocacy, emergency, health, education, legal, ministry, social-service, public-safety, or support roles and extends responsibility into personal time, money, access, or relationships. Dedication may be necessary in under-resourced systems. The pattern appears when scope, confidentiality, supervision, and private capacity become unclear.',
        coreMechanism:
          'Professional helpers often operate where unmet need is severe and formal resources are insufficient. Going beyond the minimum may protect life and dignity. The concern is whether extra involvement remains lawful, ethical, documented, supervised, and sustainable.',
        commonSigns: [
          'Remaining personally available outside assigned hours without a clear requirement',
          'Using personal money, transportation, housing, or accounts for professional support',
          'Continuing responsibility after formal handoff',
          'Communicating through private channels outside policy',
          'Bypassing supervision because systems are slow or inadequate',
          'Working beyond scope or credentials',
          'Entering dual relationships with clients, patients, students, or service users',
          'Carrying confidential details into personal relationships',
        ],
        commonTriggers: [
          'Clients, patients, students, animals, or families with complex unmet needs',
          'Understaffing, funding gaps, waitlists, or failed referrals',
          'Emergencies where formal policy is insufficient',
          'A professional culture that rewards unlimited availability',
          'Personal identification with someone being served',
          'Concern that nobody else will follow through',
        ],
        protectivePurpose:
          'Professional overextension can fill dangerous service gaps and provide continuity where systems fail. It may reflect strong ethics and care. The reflective issue is whether help can continue without violating scope, confidentiality, supervision, or the helper\u2019s ability to remain effective.',
        currentCost:
          'Legal, ethical, financial, and confidentiality risks may increase. The person receiving help may become dependent on access that cannot be maintained. The professional may also remain responsible after authority and resources have formally ended.',
        whatItIsNot: [
          'It is not dedication, expertise, compassion, emergency work, or professional advocacy',
          'It is not a diagnosis of burnout or compassion fatigue',
          'It is not proof that professionals should become emotionally detached',
          'It is not wrong to exceed routine duties during a genuine emergency',
          'It is not safe merely because the intention is compassionate',
        ],
        reflectionPrompts: [
          'What does my professional role, policy, license, and scope require?',
          'What responsibility continues after handoff?',
          'What supervision or documentation is needed?',
          'Am I using personal resources because the system lacks an appropriate service?',
        ],
        relatedResponseIds: [
          'self-erasure',
          'protective-derailment',
          'over-explaining',
        ],
        safetyNote:
          'Scope, confidentiality, mandated reporting, dual relationships, emergency duty, and professional ethics should be reviewed with supervision, licensing rules, or professional bodies.',
      },

      {
        id: 'rescuer-recovery-manager',
        name: 'The Recovery Manager',
        summary:
          'Attempts to organize or direct another adult\u2019s sobriety, treatment, appointments, medication, meetings, communication, relapse prevention, or recovery decisions. Some assistance may be requested, legally authorized, or medically necessary. The pattern appears when the helper assumes responsibility for outcomes they cannot control.',
        coreMechanism:
          'Recovery support can provide transportation, medication assistance, overdose response, appointment coordination, and practical stability. Guardianship, medical authority, court orders, or disability may create genuine responsibility. The concern is whether assistance respects consent and authority while preserving accurate responsibility for treatment decisions.',
        commonSigns: [
          'Scheduling or tracking treatment without a clear agreement',
          'Monitoring meetings, medication, contacts, or sobriety continuously',
          'Taking responsibility for preventing relapse',
          'Managing communication between the person and treatment providers',
          'Covering repeated consequences while directing recovery choices',
          'Treating disagreement with the helper as evidence of failed recovery',
          'Remaining solely responsible for overdose prevention',
          'Secretly checking or controlling access to medication or substances',
        ],
        commonTriggers: [
          'Prior overdose, relapse, dangerous withdrawal, or treatment dropout',
          'Children, animals, vehicles, weapons, or vulnerable people being affected',
          'Court, probation, treatment, guardianship, or medical requirements',
          'Limited treatment access or transportation',
          'A person requesting structured support',
          'Alcohol or substances accompanying aggression, neglect, or dangerous driving',
        ],
        protectivePurpose:
          'Recovery assistance can prevent immediate harm and improve access to treatment. It may be essential where capacity, disability, or legal authority requires it. The reflective issue is what the helper can support versus what remains the other adult\u2019s decision and responsibility.',
        currentCost:
          'The helper may become the only informal treatment system. Relapse or refusal may be interpreted as the helper\u2019s failure. Coercive monitoring can also damage consent and create medical risk if medication or withdrawal is managed without qualified guidance.',
        whatItIsNot: [
          'It is not consensual recovery support, transportation, harm reduction, or overdose response',
          'It is not guardianship, medical authority, court supervision, or caregiving',
          'It is not proof that monitoring can cause, cure, or prevent addiction',
          'It is not evidence that the helper caused a relapse',
          'It is not permission to alter medication secretly or excuse violence and neglect',
        ],
        reflectionPrompts: [
          'What support has the person actually agreed to?',
          'What legal or medical authority exists?',
          'What immediate safety responsibility belongs to me?',
          'Which recovery outcomes remain outside my control?',
        ],
        relatedResponseIds: [
          'protective-derailment',
          'reassurance-seeking',
          'critical-evaluation',
        ],
        safetyNote:
          'Overdose, severe withdrawal, impaired driving, violence, weapon access, child danger, or inability to wake a person may require emergency services. Do not secretly stop, alter, or withhold prescribed medication.',
      },

      {
        id: 'rescuer-hidden-contract-helper',
        name: 'The Hidden-Contract Helper',
        summary:
          'Provides help while holding expectations of gratitude, loyalty, closeness, recognition, access, improvement, obedience, repayment, or future reciprocity that were not clearly communicated and agreed. Hoping for appreciation is ordinary. The pattern appears when unstated expectations later function as obligations.',
        coreMechanism:
          'Helping without naming expectations may avoid the vulnerability of making a direct request or hearing no. Cultural norms may also make reciprocity implicit but still meaningful. The concern is whether the recipient had a fair opportunity to understand and decline the conditions attached to the help.',
        commonSigns: [
          'Feeling owed access, loyalty, affection, or priority after helping',
          'Expecting repayment that was never discussed',
          'Treating gratitude as proof that the relationship should become closer',
          'Becoming resentful when help does not produce behavioral change',
          'Referring to prior help during unrelated disagreements',
          'Giving more than requested while expecting recognition',
          'Withholding the expectation until disappointment occurs',
          'Treating refusal of a later request as betrayal',
        ],
        commonTriggers: [
          'Providing substantial time, money, housing, care, advocacy, or emotional support',
          'The recipient choosing differently from the helper\u2019s advice',
          'Lack of visible gratitude or public recognition',
          'Cultural or family expectations of reciprocity',
          'Romantic or sexual interest',
          'A relationship where roles and obligations remain undefined',
        ],
        protectivePurpose:
          'Unspoken expectations can preserve the appearance of freely offered help and avoid direct negotiation. They may also reflect genuine cultural assumptions. The reflective issue is whether the recipient knowingly agreed to the expected exchange.',
        currentCost:
          'Resentment and obligation may emerge after the help has already been accepted. The recipient may discover conditions they could not evaluate beforehand. The relationship can become coercive when essential support is treated as creating debt, access, or consent.',
        whatItIsNot: [
          'It is not ordinary hope for appreciation',
          'It is not explicit loans, contracts, employment, shared duties, or cultural reciprocity',
          'It is not proof that every disappointed helper had a hidden contract',
          'It is not evidence that help creates sexual, romantic, emotional, or physical consent',
          'It is not wrong to request recognition or reciprocity directly',
        ],
        reflectionPrompts: [
          'What outcome am I expecting from this help?',
          'Was that expectation clearly communicated and freely agreed?',
          'Could the person decline the expectation and still receive essential help?',
          'Would I still choose to help if no additional closeness or repayment occurred?',
        ],
        relatedResponseIds: [
          'self-erasure',
          'reassurance-seeking',
          'approval-seeking',
        ],
        safetyNote:
          'Help never creates consent to sex, affection, access, passwords, obedience, exclusivity, or continued contact. Threatening to withdraw essential support to obtain these things may be coercive.',
      },

      {
        id: 'rescuer-to-control',
        name: 'The Rescue-to-Control Pattern',
        summary:
          'Uses help, expertise, money, housing, transportation, protection, access, or crisis management to gain or preserve authority over another person\u2019s choices. Some authority may be lawful and necessary. The pattern appears when control exceeds role, consent, law, capacity, or proportionate safety needs.',
        coreMechanism:
          'Providing essential resources creates real power. Guardianship, parenting, fiduciary duty, medical authority, and emergency roles may justify restrictions. The concern is when support becomes leverage for obedience, access, isolation, or control unrelated to the legitimate purpose of the help.',
        commonSigns: [
          'Using financial support to dictate unrelated personal choices',
          'Controlling transportation, housing, communication, or social contact',
          'Demanding passwords, location access, or constant updates',
          'Threatening to withdraw essential care after disagreement',
          'Interfering with other sources of support',
          'Making medical or recovery decisions without authority',
          'Using debt or prior rescue as leverage',
          'Presenting obedience as the price of safety or protection',
        ],
        commonTriggers: [
          'Providing housing, money, transportation, treatment access, or legal help',
          'A person disagreeing with the helper\u2019s advice',
          'Fear that the recipient will make a risky decision',
          'Guardianship, parenting, disability support, or medical responsibility',
          'A crisis that temporarily increased the helper\u2019s authority',
          'Concern about losing influence after the emergency ends',
        ],
        protectivePurpose:
          'Limited authority can protect children, incapacitated adults, patients, finances, and immediate safety. The issue is whether the restriction is lawful, necessary, proportionate, reviewable, and connected to the actual risk. Help does not create unlimited authority.',
        currentCost:
          'The recipient may lose meaningful autonomy, privacy, movement, communication, or access to alternatives. Consent becomes unreliable where refusal threatens housing, money, care, or safety. Coercive control may continue even after the original crisis ends.',
        whatItIsNot: [
          'It is not lawful guardianship, parenting, fiduciary duty, or professional authority',
          'It is not emergency decision-making for someone who lacks current capacity',
          'It is not a proportionate safety restriction with review and oversight',
          'It is not justified merely because the helper provided resources',
          'It is not loving protection when fear and deprivation are used to obtain compliance',
        ],
        reflectionPrompts: [
          'What authority do I legally and ethically hold?',
          'How is this restriction connected to a specific safety need?',
          'Can the person disagree or seek other support without punishment?',
          'When and how will the restriction be reviewed?',
        ],
        relatedResponseIds: [
          'defensive-response',
          'protective-derailment',
          'emotional-escalation',
        ],
        safetyNote:
          'Threatening housing, food, medication, mobility, finances, children, immigration status, or essential care to obtain obedience may be coercive control. Safety and legal support may be necessary.',
      },

      {
        id: 'rescuer-to-martyr',
        name: 'The Rescue-to-Martyr Pattern',
        summary:
          'Begins with rescue behavior that exceeds capacity, agreement, or available support and later shifts into resentment, scorekeeping, guilt, blame, withdrawal, or moral leverage. The original help may have been necessary and freely given. The pattern concerns how unmanageable cost is later communicated or used.',
        coreMechanism:
          'Emergency and caregiving roles can expand gradually before limits become visible. The helper may lack safe alternatives, money, respite, or cooperation. Unlike the broader standalone Martyr, this subtype specifically begins with rescuing and later turns the accumulated cost into relational leverage or conflict.',
        commonSigns: [
          'Taking on more rescue work without clarifying limits',
          'Continuing necessary help after personal capacity is exceeded',
          'Keeping an internal account of time, money, or sacrifice',
          'Referring to prior rescue during unrelated conflict',
          'Expecting gratitude or compliance after prolonged overextension',
          'Becoming withdrawn, hostile, or accusatory after helping',
          'Refusing available support and later blaming others for the full burden',
          'Using exhaustion as evidence of greater moral standing',
        ],
        commonTriggers: [
          'Another request after capacity has already been exceeded',
          'Lack of appreciation, reciprocity, respite, or practical support',
          'Single parenting, medical caregiving, poverty, disability, or crisis',
          'A person failing to meet an explicit agreement',
          'The helper\u2019s limits being dismissed or punished',
          'Structural systems leaving one person responsible',
        ],
        protectivePurpose:
          'Rescue may preserve safety, care, housing, and basic functioning when alternatives are absent. Resentment can communicate that the arrangement has become unsustainable. The concern is whether the cost is addressed directly or converted into guilt and indefinite obligation.',
        currentCost:
          'The recipient may be blamed for burdens created partly by structural conditions or unspoken limits. The helper may remain in the same role while conflict increases. Genuine need for respite, money, fairness, or changed responsibility can become obscured by scorekeeping.',
        whatItIsNot: [
          'It is not the standalone Martyr pattern, which is broader than rescue',
          'It is not proof that resentment is manipulative',
          'It is not caregiver strain, poverty, single parenting, or structural lack of support',
          'It is not wrong to expect compliance with explicit agreements',
          'It is not evidence that essential care can safely stop immediately',
        ],
        reflectionPrompts: [
          'Which part of the help was necessary, chosen, assigned, or assumed?',
          'What limit or support need was not clearly addressed?',
          'What explicit agreement was made and was it broken?',
          'How can the real cost be addressed without converting it into unlimited debt?',
        ],
        relatedResponseIds: [
          'self-erasure',
          'defensive-response',
          'emotional-escalation',
        ],
        safetyNote:
          'Essential care for children, disabled people, patients, animals, or vulnerable adults should not stop without safe alternatives. Respite, benefits, staffing, legal support, or formal services may be necessary.',
      },
    ],
whereItOftenStarts: [
      'Growing up where usefulness, maturity, emotional management, or caretaking earned approval or reduced conflict.',
      'Becoming responsible for siblings, adults, household stability, finances, or emotional crises before having appropriate support.',
      'Living with illness, disability, addiction, violence, neglect, poverty, instability, or unpredictable caregiving.',
      'Learning that love was expressed mainly through service, sacrifice, problem-solving, or protection.',
      'Receiving praise for being strong, capable, mature, selfless, helpful, or the person who never caused trouble.',
      'Watching adults ignore problems until someone intervened.',
      'Experiencing a crisis in which quick action genuinely prevented harm.',
      'Being blamed for failing to notice, prevent, or fix another person\u2019s choices.',
      'Learning that personal needs created conflict while helping others created belonging.',
      'Discovering that chaotic or vulnerable people offered a clear role and immediate purpose.',
    ],
    howItProtectsYou: 'Rescuing can create structure, usefulness, closeness, competence, and a clear role during uncertainty. It may reduce helplessness and support real safety. In emergencies, caregiving, parenting, advocacy, or crisis response, decisive intervention may be necessary and lifesaving.',
    howItHurtsYouNow: 'When rescuing becomes automatic, help may override consent, preserve dependency, block manageable consequences, hide personal needs, create financial or emotional strain, and turn relationships into projects. The helper may become resentful while the person receiving help loses opportunities to choose, learn, repair, or discover their own capacity.',
    seriousProfile: [
      'The Rescuer / White Knight organizes attention around another person\u2019s distress, instability, risk, or unmet need.',
      'The central issue is not kindness. It is the transfer of responsibility from the person facing the problem to the person compelled to fix it.',
      'Some help is necessary, requested, professional, mutual, or lifesaving. Other help becomes controlling, unwanted, unsustainable, or consequence-blocking.',
      'The pattern may be driven by love, fear, duty, identity, guilt, loneliness, control, avoidance, or several motives at once.',
      'This is not a diagnosis or permanent identity. It is a recurring strategy involving intervention, responsibility, usefulness, and connection.',
    ],
    wittyProfile: {
      mainMetaphor: 'The Twenty-Four-Hour Emotional Roadside Assistance Service',
      narrativeAnalogy: 'Someone mentions a difficult week and you arrive mentally wearing a reflective vest, carrying jumper cables, a budget spreadsheet, three phone numbers, and a twelve-step recovery plan they did not request.',
      paragraphs: [
        'The person has not finished describing the problem, but your internal committee has already assigned tasks and scheduled a follow-up meeting.',
        'You can turn a minor inconvenience into a coordinated rescue operation with transportation, financing, emotional support, and snacks.',
        'You ask, "How can I help?" but occasionally mean, "Which part of your life shall I quietly become responsible for?"',
      ],
    },
    brutalProfile: [
      'Being needed is not the same as being loved.',
      'Help without consent may become control even when the intention is generous.',
      'Preventing every manageable consequence can preserve the behavior that created the problem.',
      'Resentment often reveals an agreement that was never spoken aloud.',
      'Advice is not support when the other person asked only to be heard.',
      'Another competent adult\u2019s life is not a project assigned to you.',
      'Crisis can provide identity, urgency, closeness, and relief from facing your own life.',
      'Someone declining help is not necessarily rejecting your care or your worth.',
      'Making yourself indispensable may protect the bond while preventing mutuality.',
      'Rescue can make one person appear helpless and the other morally or practically superior.',
      'Stepping back can be respectful when help is unwanted, ineffective, or preserving dependency.',
      'Leaving danger may be wiser than managing it more efficiently.',
      'The goal is not indifference. It is care that preserves consent, responsibility, capacity, and dignity.',
    ],
    resetProtocol: {
      steps: [
        'Name the exact person, problem, consequence, emotion, or crisis creating the urge to intervene.',
        'Identify whose legal, practical, emotional, financial, or relational responsibility it is.',
        'Assess immediate danger. If credible danger exists, prioritize emergency action, dependents, medical care, safety planning, or leaving.',
        'Ask whether help was requested and what form of help was requested.',
        'Identify what the person can reasonably do, decide, or learn themselves.',
        'Separate support from takeover.',
        'Ask whether the proposed help would prevent manageable consequences or preserve harmful behavior.',
        'Check capacity: time, money, safety, energy, role, and limits.',
        'Offer one clear option rather than taking control of the entire problem.',
        'Allow refusal without repeated persuasion.',
        'Do not require gratitude, loyalty, agreement, closeness, or change.',
        'Document threats, safety concerns, financial agreements, or professional responsibilities when appropriate.',
        'Seek qualified help when the issue involves abuse, stalking, child safety, severe intoxication, medical danger, legal risk, housing, suicidality, or ongoing substance-related harm.',
        'Step back when help is unwanted, outside your role, or repeatedly ineffective.',
        'Address one personal need, value, responsibility, or goal after the rescue impulse passes.',
      ],
    },
    boundaryPractice: {
      items: [
        'Support: asking what the person wants and offering specific help within capacity.',
        'Takeover: solving, directing, paying, contacting, deciding, or managing without meaningful consent.',
        'Emergency response: immediate action when credible danger, child endangerment, severe intoxication, violence, medical crisis, stalking, or inability to remain safe is present.',
        'Caregiving: necessary assistance for children, disabled people, ill people, older adults, or dependents based on actual need and consent where possible.',
        'Enabling: repeatedly protecting someone from manageable consequences in ways that allow harmful behavior to continue.',
        'Ask: "Do you want listening, advice, practical help, or space?"',
        'State limits clearly: "I can help with this part, but I cannot take responsibility for the entire situation."',
        'A declined offer does not require persuasion.',
        'A limit may disappoint someone without constituting abandonment.',
        'Allowing consequences does not mean allowing serious preventable harm.',
        'Do not use money, housing, transportation, care, or protection to demand access, obedience, affection, or reconciliation.',
      ],
    },
    journalPrompts: [
      '"What problem am I treating as mine to solve?"',
      '"Was help requested, and what help was actually requested?"',
      '"What emotion appears in me when I do not intervene?"',
      '"What do I expect in return for helping?"',
      '"Where have I confused being needed with being loved?"',
      '"What consequence do I repeatedly prevent?"',
      '"Does my help increase the other person\u2019s capacity or replace it?"',
      '"What personal need, grief, conflict, or goal becomes easier to avoid while I focus on them?"',
      '"What responsibility belongs to me, and what belongs to another competent adult?"',
      '"What would support without takeover look like?"',
      '"What limit have I avoided because another person may be disappointed?"',
      '"Who am I when no one needs immediate rescuing?"',
    ],
    quizAnswerPhrases: [
      'I often offer solutions before asking what kind of help someone wants.',
      'I feel responsible when people I care about struggle.',
      'I take over tasks or decisions that another person could handle.',
      'I repeatedly protect others from the consequences of their choices.',
      'I feel useful and connected during crises.',
      'I become resentful when my help is ignored or unappreciated.',
      'I find it difficult to step back when someone declines my advice.',
      'I have spent money, time, or energy beyond my capacity to solve another person\u2019s problem.',
      'I feel uneasy when no one needs me.',
      'I sometimes choose relationships in which I can be the protector or fixer.',
      'I struggle to receive help without repaying it immediately.',
      'I sometimes focus on another person\u2019s crisis instead of my own needs or decisions.',
    ],
    patternPairings: [
      { pairedPatternId: 'martyr', pairsWith: 'The Martyr', looksLike: 'These patterns often overlap but emphasize different moments. The Martyr is more focused on cumulative sacrifice, depletion, duty, and what has been carried over time. The Rescuer is more focused on the immediate crisis and the urge to fix, protect, prevent, or take over.\n\nA person may recognize both. The distinction is useful only if it helps reveal what is happening in the moment; it is not a diagnosis or a claim about why somebody helps.' },
      { pairedPatternId: 'controller', pairsWith: 'The Controller', looksLike: 'The Controller manages variables, methods, people, and outcomes. The Rescuer / White Knight may control through help, expertise, money, protection, or intervention.' },
      { pairedPatternId: 'overloaded-one', pairsWith: 'The Overloaded One', looksLike: 'The Overloaded One carries excessive responsibility broadly. The Rescuer / White Knight specifically takes responsibility for another person\u2019s problem, crisis, or development.' },
      { pairedPatternId: 'entangled-one', pairsWith: 'The Entangled One', looksLike: 'The Entangled One preserves emotional stability through the bond. The Rescuer / White Knight may preserve the bond by becoming indispensable.' },
      { pairedPatternId: 'unheld-one', pairsWith: 'The Unheld One', looksLike: 'The Unheld One expects support to disappear. The Rescuer / White Knight may avoid needing support by becoming the person who always provides it.' },
      { pairedPatternId: 'shame-bearer', pairsWith: 'The Shame-Bearer', looksLike: 'The Shame-Bearer may rescue to compensate for believed defectiveness or earn belonging. The Rescuer / White Knight centers identity on fixing or protecting another person.' },
      { pairedPatternId: 'hypervigilant-one', pairsWith: 'The Hypervigilant One', looksLike: 'The Hypervigilant One scans for danger. The Rescuer / White Knight moves from noticing risk into intervention, management, or prevention.' },
      { pairedPatternId: 'avoidant-one', pairsWith: 'The Avoidant One', looksLike: 'The Avoidant One reduces contact with personal discomfort. The Rescuer / White Knight may become absorbed in other people\u2019s crises to avoid personal grief, conflict, decisions, or needs.' },
      { pairedPatternId: 'perfectionist', pairsWith: 'The Perfectionist', looksLike: 'The Perfectionist may take over because another person might perform poorly. The Rescuer / White Knight may intervene even when quality is not the central concern.' },
      { pairedPatternId: 'silenced-one', pairsWith: 'The Silenced One', looksLike: 'The Silenced One suppresses expression because speaking feels unsafe. The Rescuer / White Knight may express care through action while leaving personal needs unspoken.' },
      { pairedPatternId: 'anger-shield', pairsWith: 'The Anger Shield', looksLike: 'The Anger Shield uses force or defensiveness when threatened. The Rescuer / White Knight may become angry when protection, advice, or intervention is refused.' },
      { pairedPatternId: 'invisible-one', pairsWith: 'The Invisible One', looksLike: 'The Invisible One avoids visibility. The Rescuer / White Knight may remain personally unknown while becoming highly visible through usefulness.' },
    ],
    safetyGuardrail: 'This is a self-reflection tool, not a diagnosis. Helping can be healthy, necessary, loving, professional, mutual, or lifesaving. The pattern does not mean all support is controlling. Children, disabled people, ill people, older adults, and dependents may require real caregiving. Consent and autonomy should be respected where possible without withholding necessary protection. Immediate danger requires emergency support. Abuse, stalking, violence, weapons, intoxicated driving, child endangerment, severe medical symptoms, suicidal behavior, or inability to remain safe require concrete action. Another adult\u2019s choices, recovery, sobriety, or conduct cannot be controlled through rescuing. Intoxication, trauma, illness, or distress do not excuse harmful behavior. Children should not become rescuers, messengers, monitors, or emotional caretakers. Stepping back does not require abandoning dependents. Allowing consequences does not mean allowing serious preventable harm. Professional help may be appropriate when rescuing severely affects safety, finances, housing, parenting, work, relationships, health decisions, or daily functioning. Safety, consent, accurate responsibility, appropriate care, and proportionate action take priority over preserving the rescuer role.',
    patternLoop: [
      { stage: 'origin', label: 'Origin', value: 'A person learns that usefulness, intervention, protection, or emotional management creates safety, approval, closeness, or identity.' },
      { stage: 'belief', label: 'Core Belief', value: 'If I can fix, save, guide, protect, or carry this person, I may prevent harm, preserve the relationship, remain needed, or avoid facing my own needs and limits.' },
      { stage: 'trigger', label: 'Trigger', value: 'Another person\u2019s distress, crisis, uncertainty, mistake, risk, unmet need, repeated consequence, or refusal of help.' },
      { stage: 'thought', label: 'Automatic Thought', value: 'I need to intervene. If I do not help, something bad may happen or they may not need me.' },
      { stage: 'behavior', label: 'Behavior', value: 'Advising, paying, calling, arranging, covering, deciding, speaking for, monitoring, managing, protecting, persuading, or taking over.' },
      { stage: 'reward', label: 'Short-Term Reward', value: 'Relief from helplessness, a sense of competence, immediate purpose, closeness, authority, or confirmation of usefulness.' },
      { stage: 'cost', label: 'Long-Term Cost', value: 'Resentment, dependency, financial strain, reduced autonomy, hidden contracts, neglected personal needs, and relationships organized around crisis.' },
      { stage: 'reinforce', label: 'Reinforced Belief', value: 'When intervention produces relief or temporary improvement, taking responsibility for future problems appears increasingly necessary.' },
    ],
    strengths: [
      'Genuine compassion and responsiveness to suffering.',
      'Practical problem-solving ability.',
      'Reliability during real emergencies.',
      'Capacity to organize complex situations.',
      'Loyalty and willingness to provide sustained support.',
      'Ability to advocate for people who are overlooked or vulnerable.',
      'Awareness of resources, systems, logistics, and possible solutions.',
      'Potential to transform rescuing into consent-based support, appropriate advocacy, mentorship, caregiving, and mutual aid.',
    ],
    whatItIsNot: [
      'It is not kindness, generosity, empathy, advocacy, caregiving, mentorship, parenting, emergency response, or mutual aid.',
      'It is not proof that the helper is manipulative, controlling, narcissistic, or seeking attention.',
      'It is not proof that the person receiving help is helpless, irresponsible, or exploiting anyone.',
      'It is not codependency, a savior complex, a personality disorder, or any other diagnosis.',
      'It is not all financial help, advice, protection, professional service, or crisis intervention.',
      'It is not resolved by abandoning children, dependents, ill people, disabled people, or people in immediate danger.',
      'It is not a permanent identity or evidence that care itself is unhealthy.',
    ],
    dayInTheLife: [
      { timeLabel: '6:45 AM', title: 'Morning', narrative: 'A late-night message describes a problem. Before asking what the person wants, the Rescuer / White Knight drafts advice, identifies resources, and considers making calls on their behalf. The day begins inside someone else\u2019s emergency.' },
      { timeLabel: '10:00 AM', title: 'Work', narrative: 'A coworker mentions difficulty with a task. The person offers help, then takes over enough of the work that the original owner has little left to do. Competence is demonstrated, but responsibilities quietly shift.' },
      { timeLabel: '1:00 PM', title: 'Midday', narrative: 'A partner shares frustration. Solutions arrive immediately. The partner wanted listening and becomes quieter. The declined advice feels like rejection rather than information about what support was wanted.' },
      { timeLabel: '6:30 PM', title: 'Relationships', narrative: 'A familiar crisis appears. Plans are canceled, money is offered, transportation is arranged, and consequences are delayed. Relief follows because the emergency has been managed again.' },
      { timeLabel: '11:30 PM', title: 'Night', narrative: 'The person reviews everyone who still needs help and notices resentment toward those who did not follow the plan. Personal needs remain difficult to name because usefulness occupied the available attention.' },
    ],
    innerMonologue: [
      'I should help.',
      'I know what they need.',
      'If I do not step in, this may get worse.',
      'They cannot manage this alone.',
      'Why will they not take my advice?',
      'I can fix it faster.',
      'They need someone dependable.',
      'If I stop helping, what happens to them?',
      'After everything I have done, why has nothing changed?',
      'Did they ask for help, or did I assign myself?',
      'What part is actually mine?',
      'Can I care without taking over?',
    ],
    patternVoice: [
      'I am the one who arrives with a plan.',
      'I am the one who moves toward the crisis.',
      'I am the one who becomes useful before becoming known.',
      'I am the one who confuses responsibility with love.',
      'I am the one who prevents consequences and later resents the repetition.',
      'I am the one who protects and sometimes overrides.',
      'I am the one learning that support can preserve another person\u2019s agency.',
    ],
    relationshipLenses: [
      { context: 'dating', title: 'Dating', description: 'The person may be drawn to partners who are struggling, misunderstood, financially unstable, untreated, or newly out of something. The relationship can accelerate through protection and problem-solving before mutual knowledge or compatibility has developed. The other person may feel chosen for their difficulties rather than for themselves, and may also come to depend on being managed. The need underneath is closeness and usefulness, which are not the same thing. The direct alternative is noticing when the attraction is mostly about the other person\'s need, and slowing down anyway. Repair: \'I moved in to fix things before I knew you. That was as much about me as about you.\'' },
      { context: 'partnership', title: 'Long-Term Partnership', description: 'One partner may manage finances, health, transportation, appointments, recovery, household tasks, and emotional stability. The arrangement may begin as necessary support and then become unequal, because one person cannot step back and the other is no longer expected to participate. The person being helped may end up with less agency than they started with, which is rarely what either of them intended. The underlying need is to be needed and to be close. A direct alternative is defining what support is genuinely required and what the other adult can carry. Repair: \'I took over more than you asked for. Here is what I am handing back.\'' },
      { context: 'friendships', title: 'Friendships', description: 'The person may become the permanent crisis contact, loan source, mediator, advocate, driver, planner, and advice provider. Friendship organizes itself around problems rather than shared interest, mutual care, and ordinary company. Friends may notice that time together only happens when one of them has a crisis, and may feel used, or may quietly rely on it. Underneath, the need is companionship rather than a caseload. The more direct alternative is spending time with someone without solving anything. Repair: \'I only know how to be useful to you. I would like to just be your friend sometimes.\'' },
      { context: 'parenting', title: 'Parenting', description: 'Parents must provide protection, structure, care, and developmentally appropriate help. Over-rescuing appears when manageable frustration, learning, responsibility, or age-appropriate independence gets repeatedly removed. A child may then struggle to initiate, tolerate difficulty, or repair their own mistakes, and may learn to expect an adult at every difficult moment. The need underneath is to protect a child without preventing them from growing. The direct alternative is allowing a child to sit with a problem they can survive. Children should not become responsible for adult emotions, substance use, safety, or conflict. Repair: \'I stepped in before you needed me to. I will wait longer next time.\'' },
      { context: 'work', title: 'Work', description: 'The person may fix coworkers\' errors, accept extra work, take over projects, refuse delegation, and become the only one who knows how critical systems work. Organizations often reward this right up until the person leaves or burns out. Colleagues may be spared consequences they needed to experience, which keeps the same failures recurring. In helping professions, clear scope, supervision, workload, consent, and role boundaries protect both the professional and the people served. The underlying need is usefulness that is recognized. A direct alternative is documenting and escalating rather than absorbing. Repair: \'I took that over from you. I should have told you what I saw and let you handle it.\'' },
      { context: 'conflict', title: 'Conflict', description: 'The person may mediate without consent, take blame to stop tension, cover harmful behavior, rescue both parties, or pressure a reconciliation that one person does not want. The result is often a surface peace that protects whoever did the harm. Abuse, threats, weapons, blocked exits, intoxication, stalking, or violence require safety action rather than mediation. Underneath, the need is a relationship that feels intact. The more direct alternative is refusing to broker a peace that is not real. Repair: \'I tried to fix that because the tension was unbearable for me. That was mine to manage, not yours.\'' },
      { context: 'receiving', title: 'Receiving Care', description: 'Receiving can feel strangely inactive to someone accustomed to fixing things. Help may be minimized, redirected, repaid immediately, or refused before the person has time to notice whether they actually wanted it.\n\nBeing cared for can also challenge an identity built around competence and usefulness. Accepting help may stir discomfort about owing someone, losing control, or being seen as less capable. Those reactions do not mean receiving is wrong; they are information about what the helper role has come to mean.\n\nA useful practice is intentionally small: accept one concrete act of help and resist immediately turning around to rescue, repay, organize, or improve something for the other person. Repair might sound like: "You offered help and I redirected it back to you. I\'d like to try actually receiving it."' },
      { context: 'substance', title: 'Alcohol, Substances, and Rescue', description: 'Substance-related crises give the Rescuer plenty to do: drive someone home, find money, clean damage, make calls, arrange treatment, cover work, manage appointments, monitor sobriety, or repeatedly prevent consequences. Some intervention is absolutely appropriate when immediate safety is at stake.\n\nThe Rescuer pattern becomes relevant when urgency itself starts deciding every move. Stepping in can relieve the helper\'s anxiety and create a powerful sense of being needed, even when the intervention does little to change another adult\'s substance use. This does not make the help selfish or fake. It means the crisis can reinforce the role.\n\nSupport does not have to mean taking ownership of recovery. Treatment support, harm reduction, limits on what you will cover, outside family support, legal help, or safety planning can support someone without making one person the entire emergency department.\n\nWhere children, impaired driving, violence, overdose risk, or medical danger are involved, immediate protection comes first. Detox and withdrawal decisions belong with medical professionals.' },
    ],
    nervousSystemProfile: {
      defaultResponse: 'A common response may involve attention shifting rapidly toward another person’s distress, risk, unmet need, or possible consequence. Before any deliberate decision, the person may already be forming a plan, reaching for the phone, or arranging a solution no one requested. From the inside this can feel like care or responsibility, or like the only way to prevent a bad outcome that seems to be gathering. From the outside it may look like generosity, or like help that arrives before it was asked for. The response tends to guard against helplessness and the discomfort of watching someone struggle, and it often starts before consent has been checked.',
      threatScan: 'Some people notice themselves looking for problems to solve, responsibilities to assume, consequences to prevent, resources to arrange, or ways to become useful. What counts as danger is often another person’s struggle, hesitation, or failure, along with the helpless feeling of standing by while something goes wrong. Ambiguous cues can read as crisis: a pause looks like paralysis, a difficulty looks like a need for rescue, and a competent adult’s choice looks like a mistake to correct. The scan can miss the other person’s capacity, and their actual preference about being helped. Under stress it generalizes until every need in the room feels like an assignment.',
      activationSigns: [
        'Rapid generation of advice, plans, contacts, and solutions.',
        'An urge to call, drive, pay, organize, persuade, protect, or intervene.',
        'Difficulty waiting for consent or additional information.',
        'Increased focus on another person\u2019s problem while personal priorities recede.',
      ],
      shutdownSigns: [
        'Withdrawal or resentment after help is declined or ignored.',
        'Reduced interest when no crisis or problem is available.',
        'Difficulty identifying personal needs after extended helping.',
        'Emotional distance when the helper role is no longer required.',
      ],
      bodyHoldingPatterns: [
        'Hands\u2014reaching for phones, keys, money, documents, tools, supplies, or tasks may accompany intervention.',
        'Speech\u2014advice, instructions, reassurance, persuasion, or explanations may increase rapidly.',
        'Movement\u2014leaving, driving, arranging, cleaning, organizing, or taking over may follow another person\u2019s distress.',
        'Attention\u2014focus may remain on the other person\u2019s situation even after the immediate issue has passed.',
      ],
      regulationNeeds: [
        'Clear distinction between emergency, urgency, discomfort, and ordinary struggle.',
        'Consent-based offers of help.',
        'Accurate assignment of responsibility.',
        'Capacity limits involving money, time, safety, housing, work, and emotional availability.',
        'Professional support where risk exceeds the helper\u2019s role or competence.',
        'Permission to allow competent adults to choose differently.',
        'Mutual relationships in which the person can receive, need, rest, and be known beyond usefulness.',
      ],
    },
    wisdomPerspectives: [
      { id: 'buddhism', label: 'Buddhism', question: 'What attachment may be shaping the help being offered?', content: 'A Buddhist lens may examine attachment to being needed, controlling outcomes, preventing suffering, or preserving a particular identity as the helper. Compassion is not the problem; the tradition prizes it. Suffering may increase when care requires ownership of another person’s path, or when the helper’s sense of worth depends on the other person remaining in difficulty. Craving for usefulness and aversion to helplessness both feed the reaching. The practice is to let compassion remain active while releasing the outcome, so help can be offered fully without another person’s recovery being treated as the helper’s achievement or failure.', reflection: 'Can care remain present without controlling the outcome? What expectation is attached to the help?' },
      { id: 'stoicism', label: 'Stoicism', question: 'What responsibility belongs within your control?', content: 'The Rescuer / White Knight may attempt to control another person’s decisions, recovery, safety, gratitude, or future through intervention. A Stoic perspective returns attention to one’s own offer, limit, conduct, emergency duty, and decision to remain or leave. What belongs to us is what we offer, how carefully, and within what capacity. What does not belong to us is whether another competent adult accepts it, changes, or feels grateful. The reserve clause allows help to be given with full effort and an open hand. The practice is to offer without requiring the result, and to stop where responsibility for the outcome would no longer be ours.', reflection: 'What support belongs to you? What choice, consequence, or response belongs to the other person?' },
      { id: 'somatic', label: 'Somatic Perspective', question: 'What changes as the urge to intervene appears?', content: 'Some people notice shifts in attention, speech, posture, movement, or planning when another person is distressed—a leaning forward, a quickening, a body already mobilizing before any thought about consent. These observations do not establish one cause or a history, and the urge itself is not a fault. They may help create a moment to assess consent, safety, responsibility, and capacity before acting, which is usually the difference between support and takeover. The aim is not to suppress the impulse to help but to give it a brief gate, so a choice can be made about whether help is wanted and in what form.', reflection: 'What changes first when you feel compelled to help? Does the situation require emergency action, an offer, listening, or no intervention?' },
      { id: 'chakra', label: 'Chakra and Yogic Tradition', question: 'How might agency, care, expression, and grounding be explored symbolically?', content: 'In the chakra traditions, read symbolically, the heart center is associated with compassion and connection, the solar plexus with agency, the throat with the clear expression of limits, and the root with grounding. For the Rescuer, the imagery can ask whether care keeps both people’s agency intact, whether limits are spoken before they are silently absorbed, and whether helping is grounded in consent rather than urgency. The map is meaning-making, not physiology, and it is offered here in that spirit.', reflection: 'What would care look like if both people\u2019s agency remained intact? What limit or offer needs clear expression?' },
      { id: 'symbolic', label: 'Symbolic Perspective', question: 'When does the armor protect, and when does it prevent mutuality?', content: 'The White Knight wears armor and rides toward danger. The armor can protect during genuine emergencies, and it can also become an identity that leaves no room for uncertainty, receiving, vulnerability, or another person’s competence. The task is not destroying the armor, which would leave real emergencies unanswerable. It is knowing when protection is required and when the helmet can be lifted. The image holds the dignity of the role and its trap: a knight who must always be needed cannot rest, cannot be helped, and slowly stops being a person and becomes only a function.', reflection: 'What danger requires protection? What relationship requires presence rather than rescue?' },
      { id: 'mythology', label: 'Mythology', question: 'What happens when a gift also binds the giver?', content: 'Prometheus gives fire to humanity and suffers severe consequences for the act. The story can be read as an image of generosity, defiance, sacrifice, and the cost of assuming responsibility for what others receive. It does not prove that helping is wrong; the gift was real, and so was its value. It asks whether the gift, the cost, and the responsibility have been chosen clearly. A second figure is the wounded healer, Chiron, whose own wound never healed and who could not cure himself. Both images ask who remains responsible for how the gift is used, and what the giver has quietly agreed to carry.', reflection: 'What are you giving, what does it cost, and who remains responsible for how the gift is used?' },
    ],
    recoveryRoadmap: [
      { stage: 1, title: 'Name the Rescue Impulse', goal: 'Identify the person, problem, consequence, emotion, or crisis creating the urge to intervene.',        description: 'The impulse becomes easier to evaluate when the exact problem and desired outcome are named. A vague urge to help cannot be examined, and it is precisely where genuine emergencies and ordinary struggles get blurred together. A worked example: \'I want to intervene because my friend seems overwhelmed. I fear that if I do not, they will make a choice I would not make\', which separates a real risk from a difference in preference.', practice: 'Complete: "I want to intervene because ____. I fear that if I do not, ____."' },
      { stage: 2, title: 'Clarify Responsibility and Consent', goal: 'Determine who owns the decision, whether help was requested, and what responsibilities cannot be transferred.',        description: 'Responsibility may be shared, professional, parental, legal, emergency-based, or primarily another competent adult’s. Consent and actual dependency matter, and sorting the categories keeps genuine duties from being abandoned along with the ones that were never ours. A worked example: a child’s safety is parental responsibility, a landlord’s repair is theirs, and a friend’s decision about their job is theirs to make even when a better option seems obvious.', practice: 'Write: "My responsibility," "Their responsibility," "Shared responsibility," and "Emergency responsibility."' },
      { stage: 3, title: 'Offer Support Without Takeover', goal: 'Provide limited, specific, consent-based help that preserves the other person\u2019s agency.',        description: 'Support asks what is wanted, states what is available, and leaves decisions with the appropriate person whenever safety permits. This is what preserves agency while still allowing help to be real. A worked example: asking \'do you want listening, advice, practical help, or space?\' and then actually offering only what is requested, even when a fuller solution is visible and tempting.', practice: 'Ask: "Do you want listening, advice, practical help, or space?" Offer only what is requested and within capacity.' },
      { stage: 4, title: 'Allow Safe Consequences and Limits', goal: 'Stop repeatedly blocking manageable consequences when doing so preserves harmful behavior, while continuing to protect dependents and respond to emergencies.',        description: 'A consequence may support reality and responsibility, while serious preventable injury, abuse, child harm, medical danger, or death should never be treated as a lesson someone must endure. The distinction between a manageable consequence and a real danger is the whole skill. A worked example: letting an adult friend face the outcome of a missed deadline is different from ignoring a credible risk of overdose, violence, or a child left in danger, where safety comes first.', practice: 'Identify one consequence you repeatedly prevent and ask whether stepping back would be safe, lawful, and appropriate.' },
      { stage: 5, title: 'Build Identity Beyond Usefulness', goal: 'Develop mutual relationships, receive help, tolerate being unnecessary, and return attention to personal needs, values, work, rest, and life.',        description: 'The purpose is not to stop caring. It is to become capable of connection that does not depend on crisis, dependency, or constant usefulness. Relationships in which the person can also receive, need, and rest are the ones that make the pattern less necessary. A worked example: accepting help without repaying it, and spending an afternoon on a personal goal unrelated to solving anyone’s problem. Recurrence under stress is expected; the practice is to check consent and capacity a little sooner each time.', practice: 'Receive one form of help without immediate repayment and spend time on one personal goal unrelated to solving another person\u2019s problem.' },
    ],
    originalQuotes: [
      'Support preserves agency. Rescue quietly transfers it.',
      'Being useful can create closeness without creating mutuality.',
      'A hidden contract is still a contract the other person never agreed to.',
      'Help becomes control when refusal is not allowed.',
      'Preventing every consequence can preserve the very pattern you are trying to solve.',
      'Another adult\u2019s recovery cannot become your full-time identity.',
      'Care may require action, limits, distance, or emergency help. It does not always require takeover.',
      'The White Knight must learn the difference between danger, distress, and a life that belongs to someone else.',
      'You can remain compassionate without becoming indispensable.',
      'The goal is not to stop helping. It is to help without disappearing into the role.',
    ],
    mindMapConfig: {
      branchLabels: {
        stressAndBody: 'Body Awareness',
        symbolicBodyMap: 'Symbolic Body Map',
        subPatterns: 'Sub-Patterns',
        patternPairings: 'Pattern Pairings',
      },
      branchOrder: [
        'coreBeliefs',
        'protectiveStrategies',
        'emotionalSignature',
        'relationshipPattern',
        'bodyThemes',
        'stressAndBody',
        'symbolicBodyMap',
        'subPatterns',
        'whereItOftenStarts',
        'patternPairings',
        'resetProtocol',
      ],
    },
  color: '#DAA520',
  glowColor: 'rgba(218, 165, 32, 0.15)',
  audioOverviews: [
    {
      src: '/audio/patterns/Why-Saving-Everyone-Is-Breaking.mp3',
      durationSeconds: 316,
      title: 'Why Saving Everyone Is Breaking',
    },
    {
      src: '/audio/patterns/Being-needed-is-not-being-loved.mp3',
      durationSeconds: 322,
      title: 'Being Needed Is Not Being Loved',
    },
  ],
};
