// THIS MODULE IS THE ONLY PLACE that imports handbook source text with Vite's
// ?raw suffix, and it must never be imported STATICALLY by app code.
//
// Why this module exists:
//   Every registered manuscript is READABLE in development and production —
//   approval is a status, not a visibility gate. The prose still must not
//   inflate the initial payload, so the registry reaches this module through a
//   DYNAMIC import:
//
//     const { RAW_HANDBOOK_SOURCES } = await import('./draftSources');
//     ...
//
//   Vite emits the raw markdown as its own lazy chunk, fetched the first time
//   a library room, pattern page, or handbook reader asks for a manuscript.
//   The entry bundle never carries the library.
//
// Adding a handbook: append one entry here. Nothing else registers sources.
// The Martyr satire has TWO registered candidates on disk. The editorial
// ledger records `the-complete-morons-handbook-to-behavioral-martyrdom.md` (the
// approved second edition) as the source for `brutal-martyr-ledger`; the
// earlier `look-what-i-did-for-you.md` is superseded. Resolution is declared in
// ./handbookEditions and enforced in ./draftRegistry, so the app serves the
// approved edition and never "whichever file happens to be listed first".
import rawMartyrHandbook from '../../../content-import/pattern-handbooks/the-complete-morons-handbook-to-behavioral-martyrdom.md?raw';
import rawPeoplePleaserBrutal from '../../../content-import/pattern-handbooks/sure-whatever-you-want.md?raw';
import rawPeoplePleaserRecovery from '../../../content-import/pattern-handbooks/waffles-guide-to-having-a-damn-preference.md?raw';
import rawChronicLiarBrutal from '../../../content-import/pattern-handbooks/the-version-you-told-last-time.md?raw';
import rawChronicLiarRecovery from '../../../content-import/pattern-handbooks/echos-guide-to-having-only-one-version.md?raw';
import rawInvisibleOneBrutal from '../../../content-import/pattern-handbooks/sorry-did-you-say-something.md?raw';
import rawInvisibleOneRecovery from '../../../content-import/pattern-handbooks/claudes-guide-to-taking-up-a-little-space.md?raw';

import rawAvoiderBrutal from '../../../content-import/pattern-handbooks/the-phantom-exit.md?raw';
import rawAvoiderRecovery from '../../../content-import/pattern-handbooks/the-door-you-can-choose.md?raw';

// Distance/Withdrawal batch (6 definitive editorial packages, 12 manuscripts).
import rawSelfSilencerBrutal from '../../../content-import/pattern-handbooks/the-art-of-the-void.md?raw';
import rawSelfSilencerRecovery from '../../../content-import/pattern-handbooks/a-voice-with-choices.md?raw';
import rawWithdrawnOneBrutal from '../../../content-import/pattern-handbooks/the-human-ghost.md?raw';
import rawWithdrawnOneRecovery from '../../../content-import/pattern-handbooks/a-way-back-that-fits.md?raw';
import rawConflictAvoidantBrutal from '../../../content-import/pattern-handbooks/the-hard-conversation-that-never-happens.md?raw';
import rawConflictAvoidantRecovery from '../../../content-import/pattern-handbooks/peace-with-room-for-disagreement.md?raw';
import rawStonewallerBrutal from '../../../content-import/pattern-handbooks/the-house-with-no-door.md?raw';
import rawStonewallerRecovery from '../../../content-import/pattern-handbooks/a-door-a-pause-a-way-back.md?raw';
import rawChronicWithholderBrutal from '../../../content-import/pattern-handbooks/the-door-that-never-opens.md?raw';
import rawChronicWithholderRecovery from '../../../content-import/pattern-handbooks/make-your-participation-real.md?raw';
import rawUndersharerBrutal from '../../../content-import/pattern-handbooks/the-vault-with-no-visitor-policy.md?raw';
import rawUndersharerRecovery from '../../../content-import/pattern-handbooks/choose-what-they-need-to-know.md?raw';

// Genre 1 final batch (4 definitive editorial packages, 8 manuscripts) —
// includes the authorized Commitment-Phobe canonical promotion.
import rawDeflectorBrutal from '../../../content-import/pattern-handbooks/every-question-except-the-one-asked.md?raw';
import rawDeflectorRecovery from '../../../content-import/pattern-handbooks/answer-decline-or-name-what-you-dont-know.md?raw';
import rawCommitmentPhobeBrutal from '../../../content-import/pattern-handbooks/the-next-clearing.md?raw';
import rawCommitmentPhobeRecovery from '../../../content-import/pattern-handbooks/choose-it-negotiate-it-or-end-it.md?raw';
import rawChronicEscapistBrutal from '../../../content-import/pattern-handbooks/how-to-leave-every-room-youre-standing-in.md?raw';
import rawChronicEscapistRecovery from '../../../content-import/pattern-handbooks/finish-the-decision-before-you-change-the-scenery.md?raw';
import rawPendulumBrutal from '../../../content-import/pattern-handbooks/forever-until-the-flicker.md?raw';
import rawPendulumRecovery from '../../../content-import/pattern-handbooks/stop-promising-from-the-top-of-the-swing.md?raw';

// Genre 2 batch (Caretaking / Approval / Losing Yourself): 12 definitive
// packages — martyr recovery only (satirical already approved) + 11 full
// pairs incl. four authorized canonical promotions (ORO, Overloaded One,
// Approval Seeker, Serial Fixer).
import rawMartyrRecovery from '../../../content-import/pattern-handbooks/ledgers-guide-to-giving-without-a-receipt.md?raw';
import rawOroBrutal from '../../../content-import/pattern-handbooks/the-human-safety-net.md?raw';
import rawOroRecovery from '../../../content-import/pattern-handbooks/carry-your-part.md?raw';
import rawCaretakerBrutal from '../../../content-import/pattern-handbooks/i-swear-im-not-your-mother.md?raw';
import rawCaretakerRecovery from '../../../content-import/pattern-handbooks/help-without-taking-over.md?raw';
import rawEnablerBrutal from '../../../content-import/pattern-handbooks/the-co-pilot-of-the-crash.md?raw';
import rawEnablerRecovery from '../../../content-import/pattern-handbooks/stop-covering-for-the-damage.md?raw';
import rawWhiteKnightBrutal from '../../../content-import/pattern-handbooks/i-can-fix-them.md?raw';
import rawWhiteKnightRecovery from '../../../content-import/pattern-handbooks/put-down-the-cape.md?raw';
import rawBoundaryLessBrutal from '../../../content-import/pattern-handbooks/the-house-with-no-doors.md?raw';
import rawBoundaryLessRecovery from '../../../content-import/pattern-handbooks/put-a-door-on-it.md?raw';
import rawOverloadedBrutal from '../../../content-import/pattern-handbooks/atlas-accepted-another-meeting.md?raw';
import rawOverloadedRecovery from '../../../content-import/pattern-handbooks/make-the-load-fit.md?raw';
import rawSelfAbandonerBrutal from '../../../content-import/pattern-handbooks/the-house-with-someone-elses-furniture.md?raw';
import rawSelfAbandonerRecovery from '../../../content-import/pattern-handbooks/put-yourself-back-in-the-decision.md?raw';
import rawApprovalSeekerBrutal from '../../../content-import/pattern-handbooks/clapping-for-your-own-captivity.md?raw';
import rawApprovalSeekerRecovery from '../../../content-import/pattern-handbooks/a-life-that-does-not-need-a-standing-ovation.md?raw';
import rawChronicApologizerBrutal from '../../../content-import/pattern-handbooks/sorry-about-the-apology.md?raw';
import rawChronicApologizerRecovery from '../../../content-import/pattern-handbooks/apologize-for-the-actual-thing.md?raw';
import rawSerialFixerBrutal from '../../../content-import/pattern-handbooks/in-love-with-the-blueprint.md?raw';
import rawSerialFixerRecovery from '../../../content-import/pattern-handbooks/their-life-is-not-your-draft.md?raw';
import rawRescuerOfStraysBrutal from '../../../content-import/pattern-handbooks/no-one-left-behind-except-the-care-plan.md?raw';
import rawRescuerOfStraysRecovery from '../../../content-import/pattern-handbooks/make-the-rescue-real.md?raw';

// Genre 2 FINAL closeout (generic Chronic Rescuer): the 13th definitive
// package completes all 14 intended patterns. Canonical promoted from
// raw #111; distinct from the-chronic-rescuer-of-strays (raw #72).
import rawChronicRescuerBrutal from '../../../content-import/pattern-handbooks/dispatch-is-on-his-way.md?raw';
import rawChronicRescuerRecovery from '../../../content-import/pattern-handbooks/check-the-scene-before-you-launch.md?raw';

// Genre 6 batch (Escape / Regulation): 9 definitive editorial packages, 18
// manuscripts — 7 existing canonicals plus two authorized promotions
// (Chronic Binger from raw #32, Self-Saboteur from raw #93).
import rawWorkaholicBrutal from '../../../content-import/pattern-handbooks/one-more-thing-until-there-is-nothing-else.md?raw';
import rawWorkaholicRecovery from '../../../content-import/pattern-handbooks/give-work-an-ending.md?raw';
import rawProcrastinatorBrutal from '../../../content-import/pattern-handbooks/tomorrow-has-an-excellent-business-plan.md?raw';
import rawProcrastinatorRecovery from '../../../content-import/pattern-handbooks/name-the-next-action-do-that-part.md?raw';
import rawBingerBrutal from '../../../content-import/pattern-handbooks/one-more-with-tomorrow-paying.md?raw';
import rawBingerRecovery from '../../../content-import/pattern-handbooks/name-the-behavior-use-the-right-help.md?raw';
import rawDoomBrutal from '../../../content-import/pattern-handbooks/the-sequel-has-not-happened.md?raw';
import rawDoomRecovery from '../../../content-import/pattern-handbooks/answer-the-fact-not-the-whole-disaster-film.md?raw';
import rawRestrictorBrutal from '../../../content-import/pattern-handbooks/permission-has-been-denied-again.md?raw';
import rawRestrictorRecovery from '../../../content-import/pattern-handbooks/review-the-rule-meet-the-need.md?raw';
import rawOverExerciserBrutal from '../../../content-import/pattern-handbooks/the-rest-day-has-been-rescheduled-again.md?raw';
import rawOverExerciserRecovery from '../../../content-import/pattern-handbooks/train-for-a-purpose-stop-paying-with-yourself.md?raw';
import rawSaboteurBrutal from '../../../content-import/pattern-handbooks/the-fire-was-not-in-the-original-plan.md?raw';
import rawSaboteurRecovery from '../../../content-import/pattern-handbooks/stop-the-damage-make-the-actual-decision.md?raw';
import rawSelfSaboteurBrutal from '../../../content-import/pattern-handbooks/the-obstacle-has-a-very-good-explanation.md?raw';
import rawSelfSaboteurRecovery from '../../../content-import/pattern-handbooks/find-the-point-you-can-change.md?raw';
import rawInsomniacBrutal from '../../../content-import/pattern-handbooks/the-bedside-performance-review.md?raw';
import rawInsomniacRecovery from '../../../content-import/pattern-handbooks/stop-prosecuting-your-sleep-get-the-right-help.md?raw';

// Identity/Visibility batch (Genre 7) — The Naive One and The Fantasy-Prone
// One definitive pairs (the latter from its companion-format editorial
// package, same marked-body contract).
import rawNaiveOneBrutal from '../../../content-import/pattern-handbooks/the-visitor-has-approved-their-own-access.md?raw';
import rawNaiveOneRecovery from '../../../content-import/pattern-handbooks/keep-the-kindness-check-the-terms.md?raw';
import rawFantasyProneBrutal from '../../../content-import/pattern-handbooks/nobody-else-received-the-script.md?raw';
import rawFantasyProneRecovery from '../../../content-import/pattern-handbooks/let-the-real-person-answer.md?raw';

// Meta/Intellectualization batch (Genre 8) — 4 definitive editorial packages,
// 8 manuscripts (The Intellectualizer, The Handbook Collector, The Handbook
// Writer, The Spiritual Bypasser). The Handbook Writer pair carries no
// animalId: its package sets animal_name: null (unnamed keyboard cat).
import rawIntellectualizerBrutal from '../../../content-import/pattern-handbooks/the-feeling-has-been-referred-to-committee.md?raw';
import rawIntellectualizerRecovery from '../../../content-import/pattern-handbooks/answer-the-question-your-theory-is-avoiding.md?raw';
import rawHandbookCollectorBrutal from '../../../content-import/pattern-handbooks/read-the-manual-never-build-the-shelf.md?raw';
import rawHandbookCollectorRecovery from '../../../content-import/pattern-handbooks/use-one-lesson-before-collecting-the-next.md?raw';
import rawHandbookWriterBrutal from '../../../content-import/pattern-handbooks/everyone-else-is-in-the-book.md?raw';
import rawHandbookWriterRecovery from '../../../content-import/pattern-handbooks/write-the-page-make-the-move.md?raw';
import rawSpiritualBypasserBrutal from '../../../content-import/pattern-handbooks/the-complaint-has-been-raised-to-a-higher-vibration.md?raw';
import rawSpiritualBypasserRecovery from '../../../content-import/pattern-handbooks/keep-the-practice-answer-the-problem.md?raw';

// Dating/Commitment batch (Genre 9) — 3 definitive editorial packages, 6
// manuscripts (The Chronic Dater, The Serial Monogamist, The Chaotic One).
// Each pair carries its package mascot animalId (Buzz, the unnamed Hermit
// Crab, Bandit).
import rawChronicDaterBrutal from '../../../content-import/pattern-handbooks/someone-is-always-next.md?raw';
import rawChronicDaterRecovery from '../../../content-import/pattern-handbooks/choose-the-person-not-just-the-occupied-evening.md?raw';
import rawSerialMonogamistBrutal from '../../../content-import/pattern-handbooks/a-new-life-before-the-old-decision-is-finished.md?raw';
import rawSerialMonogamistRecovery from '../../../content-import/pattern-handbooks/build-an-agreement-not-a-replacement-life.md?raw';
import rawChaoticOneBrutal from '../../../content-import/pattern-handbooks/nothing-was-wrong-until-the-committee-arrived.md?raw';
import rawChaoticOneRecovery from '../../../content-import/pattern-handbooks/stop-adding-to-the-fire.md?raw';

// Genre 11 retained-title batch (sensitive-title taxonomy, corrected): 4
// definitive packages → 8 manuscripts. Recognizable user-facing titles
// retained (Hypochondriac, The Emotional Manipulator, Energy Vampire, The
// User); internal teaching centers live in canonical metadata only.
import rawHypochondriacBrutal from '../../../content-import/pattern-handbooks/one-more-check-and-then-ill-relax.md?raw';
import rawHypochondriacRecovery from '../../../content-import/pattern-handbooks/get-a-care-plan-stop-asking-for-forever.md?raw';
import rawEmotionalManipulatorBrutal from '../../../content-import/pattern-handbooks/your-complaint-has-been-returned-as-an-apology.md?raw';
import rawEmotionalManipulatorRecovery from '../../../content-import/pattern-handbooks/answer-without-rewriting-the-other-person.md?raw';
import rawEnergyVampireBrutal from '../../../content-import/pattern-handbooks/your-friend-has-been-promoted-to-infrastructure.md?raw';
import rawEnergyVampireRecovery from '../../../content-import/pattern-handbooks/ask-for-support-without-taking-over-the-person.md?raw';
import rawTheUserBrutal from '../../../content-import/pattern-handbooks/paid-in-compliments.md?raw';
import rawTheUserRecovery from '../../../content-import/pattern-handbooks/state-the-terms-meet-the-obligation.md?raw';

// Fight / envy / anxiety / mask closeout (Genre 12 batch): 25 definitive
// editorial pairs — 50 manuscripts — that were already imported and recorded
// in the editorial ledger but were missing from this registration list, so
// their pattern pages reported the handbooks as "still being written". One
// pair per canonical pattern, brutal first. Registration only: no manuscript
// text changes.
import rawBrutalAnxiousClingerDoYouHateMeNow from '../../../content-import/pattern-handbooks/do-you-hate-me-now.md?raw';
import rawRecoveryAnxiousClingerLetTheAnswerCount from '../../../content-import/pattern-handbooks/let-the-answer-count.md?raw';
import rawBrutalChronicComparerKeepingScore from '../../../content-import/pattern-handbooks/keeping-score-in-a-game-nobody-else-is-playing.md?raw';
import rawRecoveryChronicComparerYourLifeYourMeasures from '../../../content-import/pattern-handbooks/your-life-your-measures.md?raw';
import rawBrutalControllerMyWay from '../../../content-import/pattern-handbooks/my-way-or-the-lonely-way.md?raw';
import rawRecoveryControllerNotAPermit from '../../../content-import/pattern-handbooks/your-preference-is-not-a-permit.md?raw';
import rawBrutalCynicMustBeACatch from '../../../content-import/pattern-handbooks/there-must-be-a-catch-even-if-i-have-to-supply-it.md?raw';
import rawRecoveryCynicCheckEvidence from '../../../content-import/pattern-handbooks/check-the-evidence-stop-rigging-the-verdict.md?raw';
import rawBrutalEmotionalFlooderHouseWithNoDrain from '../../../content-import/pattern-handbooks/the-house-with-no-drain.md?raw';
import rawRecoveryEmotionalFlooderStopAddingWater from '../../../content-import/pattern-handbooks/stop-adding-water.md?raw';
import rawBrutalFearfulAvoidantDoorNoAnswer from '../../../content-import/pattern-handbooks/the-door-that-never-gives-an-answer.md?raw';
import rawRecoveryFearfulAvoidantChoiceBothSurvive from '../../../content-import/pattern-handbooks/make-a-choice-both-signals-can-survive.md?raw';
import rawBrutalGuiltTripperEveryoneOwes from '../../../content-import/pattern-handbooks/the-house-where-everyone-owes-you.md?raw';
import rawRecoveryGuiltTripperAsk from '../../../content-import/pattern-handbooks/ask-without-putting-their-character-on-trial.md?raw';
import rawBrutalHypervigRadar from '../../../content-import/pattern-handbooks/the-radar-that-reports-everything.md?raw';
import rawRecoveryHypervigAlarmInformation from '../../../content-import/pattern-handbooks/an-alarm-is-information-not-a-verdict.md?raw';
import rawBrutalImNotAngryThermostat from '../../../content-import/pattern-handbooks/the-thermostat-says-fine.md?raw';
import rawRecoveryImNotAngryAdmit from '../../../content-import/pattern-handbooks/admit-the-feeling-choose-the-response.md?raw';
import rawBrutalNegativeNellyForecast from '../../../content-import/pattern-handbooks/the-forecast-is-terrible-regardless-of-the-weather.md?raw';
import rawRecoveryNegativeNellyWholeTruth from '../../../content-import/pattern-handbooks/tell-the-whole-truth-including-what-is-going-right.md?raw';
import rawBrutalPerfectionistMeasureTwiceCutNever from '../../../content-import/pattern-handbooks/measure-twice-cut-never.md?raw';
import rawRecoveryPerfectionistSetTheStandard from '../../../content-import/pattern-handbooks/set-the-standard-finish-the-work.md?raw';
import rawBrutalPersecutorOnTrial from '../../../content-import/pattern-handbooks/everyone-else-is-on-trial.md?raw';
import rawRecoveryPersecutorAddressTheAct from '../../../content-import/pattern-handbooks/address-the-act-stop-prosecuting-the-person.md?raw';
import rawBrutalSelfRighteousAboveReview from '../../../content-import/pattern-handbooks/correct-certified-and-above-review.md?raw';
import rawRecoverySelfRighteousLoseExemption from '../../../content-import/pattern-handbooks/keep-your-principles-lose-the-exemption.md?raw';
import rawBrutalShameBearerIApologizeForMyOwnReflection from '../../../content-import/pattern-handbooks/i-apologize-for-my-own-reflection.md?raw';
import rawRecoveryShameBearerNameTheAct from '../../../content-import/pattern-handbooks/name-the-act-drop-the-life-sentence.md?raw';
import rawBrutalAngryOneHumanHandGrenade from '../../../content-import/pattern-handbooks/the-human-hand-grenade.md?raw';
import rawRecoveryAngryOneKeepTheAnger from '../../../content-import/pattern-handbooks/keep-the-anger-stop-the-damage.md?raw';
import rawBrutalChronicInterrupterSentenceEnds from '../../../content-import/pattern-handbooks/i-know-how-your-sentence-ends.md?raw';
import rawRecoveryChronicInterrupterGiveTheFloor from '../../../content-import/pattern-handbooks/give-the-floor-back.md?raw';
import rawBrutalDefensiveDrawbridge from '../../../content-import/pattern-handbooks/the-drawbridge-goes-up-before-the-sentence-ends.md?raw';
import rawRecoveryDefensiveHearThePoint from '../../../content-import/pattern-handbooks/hear-the-point-before-you-fight-it.md?raw';
import rawBrutalEnviousNextNest from '../../../content-import/pattern-handbooks/the-next-nest.md?raw';
import rawRecoveryEnviousWantSomethingYouActuallyWant from '../../../content-import/pattern-handbooks/want-something-you-actually-want.md?raw';
import rawBrutalJealousSearchWarrant from '../../../content-import/pattern-handbooks/love-with-a-search-warrant.md?raw';
import rawRecoveryJealousYourFearIsNotAWarrant from '../../../content-import/pattern-handbooks/your-fear-is-not-a-warrant.md?raw';
import rawBrutalMaskFineIsTheCostume from '../../../content-import/pattern-handbooks/fine-is-the-costume.md?raw';
import rawRecoveryMaskLetTheRelevantTruthIn from '../../../content-import/pattern-handbooks/let-the-relevant-truth-into-the-room.md?raw';
import rawBrutalOverExplainerAppendix from '../../../content-import/pattern-handbooks/the-statement-is-somewhere-in-the-appendix.md?raw';
import rawRecoveryOverExplainerMakeThePoint from '../../../content-import/pattern-handbooks/make-the-point-let-them-answer.md?raw';
import rawBrutalPasaggSmilingStandoff from '../../../content-import/pattern-handbooks/the-smiling-standoff.md?raw';
import rawRecoveryPasaggSayTheNo from '../../../content-import/pattern-handbooks/say-the-no-drop-the-penalty.md?raw';
import rawBrutalPerformerTheShowIsExcellent from '../../../content-import/pattern-handbooks/the-show-is-excellent-the-answer-is-missing.md?raw';
import rawRecoveryPerformerGiveAnAccurateAnswer from '../../../content-import/pattern-handbooks/give-an-accurate-answer-even-if-it-does-not-land.md?raw';
import rawBrutalResentfulMuseumOfEveryWrong from '../../../content-import/pattern-handbooks/the-museum-of-every-wrong.md?raw';
import rawRecoveryResentfulStopLivingInTheEvidenceRoom from '../../../content-import/pattern-handbooks/stop-living-in-the-evidence-room.md?raw';
import rawBrutalUnheldFortressOfSolitude from '../../../content-import/pattern-handbooks/the-fortress-of-solitude.md?raw';
import rawRecoveryUnheldLetUsefulHelpThrough from '../../../content-import/pattern-handbooks/let-useful-help-through.md?raw';

export const RAW_HANDBOOK_SOURCES: { fileName: string; raw: string }[] = [
  { fileName: 'the-complete-morons-handbook-to-behavioral-martyrdom.md', raw: rawMartyrHandbook },
  { fileName: 'sure-whatever-you-want.md', raw: rawPeoplePleaserBrutal },
  { fileName: 'waffles-guide-to-having-a-damn-preference.md', raw: rawPeoplePleaserRecovery },
  { fileName: 'the-version-you-told-last-time.md', raw: rawChronicLiarBrutal },
  { fileName: 'echos-guide-to-having-only-one-version.md', raw: rawChronicLiarRecovery },
  { fileName: 'sorry-did-you-say-something.md', raw: rawInvisibleOneBrutal },
  { fileName: 'claudes-guide-to-taking-up-a-little-space.md', raw: rawInvisibleOneRecovery },
  { fileName: 'the-phantom-exit.md', raw: rawAvoiderBrutal },
  { fileName: 'the-door-you-can-choose.md', raw: rawAvoiderRecovery },
  { fileName: 'the-art-of-the-void.md', raw: rawSelfSilencerBrutal },
  { fileName: 'a-voice-with-choices.md', raw: rawSelfSilencerRecovery },
  { fileName: 'the-human-ghost.md', raw: rawWithdrawnOneBrutal },
  { fileName: 'a-way-back-that-fits.md', raw: rawWithdrawnOneRecovery },
  { fileName: 'the-hard-conversation-that-never-happens.md', raw: rawConflictAvoidantBrutal },
  { fileName: 'peace-with-room-for-disagreement.md', raw: rawConflictAvoidantRecovery },
  { fileName: 'the-house-with-no-door.md', raw: rawStonewallerBrutal },
  { fileName: 'a-door-a-pause-a-way-back.md', raw: rawStonewallerRecovery },
  { fileName: 'the-door-that-never-opens.md', raw: rawChronicWithholderBrutal },
  { fileName: 'make-your-participation-real.md', raw: rawChronicWithholderRecovery },
  { fileName: 'the-vault-with-no-visitor-policy.md', raw: rawUndersharerBrutal },
  { fileName: 'choose-what-they-need-to-know.md', raw: rawUndersharerRecovery },
  { fileName: 'every-question-except-the-one-asked.md', raw: rawDeflectorBrutal },
  { fileName: 'answer-decline-or-name-what-you-dont-know.md', raw: rawDeflectorRecovery },
  { fileName: 'the-next-clearing.md', raw: rawCommitmentPhobeBrutal },
  { fileName: 'choose-it-negotiate-it-or-end-it.md', raw: rawCommitmentPhobeRecovery },
  { fileName: 'how-to-leave-every-room-youre-standing-in.md', raw: rawChronicEscapistBrutal },
  { fileName: 'finish-the-decision-before-you-change-the-scenery.md', raw: rawChronicEscapistRecovery },
  { fileName: 'forever-until-the-flicker.md', raw: rawPendulumBrutal },
  { fileName: 'stop-promising-from-the-top-of-the-swing.md', raw: rawPendulumRecovery },
  { fileName: 'ledgers-guide-to-giving-without-a-receipt.md', raw: rawMartyrRecovery },
  { fileName: 'the-human-safety-net.md', raw: rawOroBrutal },
  { fileName: 'carry-your-part.md', raw: rawOroRecovery },
  { fileName: 'i-swear-im-not-your-mother.md', raw: rawCaretakerBrutal },
  { fileName: 'help-without-taking-over.md', raw: rawCaretakerRecovery },
  { fileName: 'the-co-pilot-of-the-crash.md', raw: rawEnablerBrutal },
  { fileName: 'stop-covering-for-the-damage.md', raw: rawEnablerRecovery },
  { fileName: 'i-can-fix-them.md', raw: rawWhiteKnightBrutal },
  { fileName: 'put-down-the-cape.md', raw: rawWhiteKnightRecovery },
  { fileName: 'the-house-with-no-doors.md', raw: rawBoundaryLessBrutal },
  { fileName: 'put-a-door-on-it.md', raw: rawBoundaryLessRecovery },
  { fileName: 'atlas-accepted-another-meeting.md', raw: rawOverloadedBrutal },
  { fileName: 'make-the-load-fit.md', raw: rawOverloadedRecovery },
  { fileName: 'the-house-with-someone-elses-furniture.md', raw: rawSelfAbandonerBrutal },
  { fileName: 'put-yourself-back-in-the-decision.md', raw: rawSelfAbandonerRecovery },
  { fileName: 'clapping-for-your-own-captivity.md', raw: rawApprovalSeekerBrutal },
  { fileName: 'a-life-that-does-not-need-a-standing-ovation.md', raw: rawApprovalSeekerRecovery },
  { fileName: 'sorry-about-the-apology.md', raw: rawChronicApologizerBrutal },
  { fileName: 'apologize-for-the-actual-thing.md', raw: rawChronicApologizerRecovery },
  { fileName: 'in-love-with-the-blueprint.md', raw: rawSerialFixerBrutal },
  { fileName: 'their-life-is-not-your-draft.md', raw: rawSerialFixerRecovery },
  { fileName: 'no-one-left-behind-except-the-care-plan.md', raw: rawRescuerOfStraysBrutal },
  { fileName: 'make-the-rescue-real.md', raw: rawRescuerOfStraysRecovery },
  { fileName: 'dispatch-is-on-his-way.md', raw: rawChronicRescuerBrutal },
  { fileName: 'check-the-scene-before-you-launch.md', raw: rawChronicRescuerRecovery },
  { fileName: 'one-more-thing-until-there-is-nothing-else.md', raw: rawWorkaholicBrutal },
  { fileName: 'give-work-an-ending.md', raw: rawWorkaholicRecovery },
  { fileName: 'tomorrow-has-an-excellent-business-plan.md', raw: rawProcrastinatorBrutal },
  { fileName: 'name-the-next-action-do-that-part.md', raw: rawProcrastinatorRecovery },
  { fileName: 'one-more-with-tomorrow-paying.md', raw: rawBingerBrutal },
  { fileName: 'name-the-behavior-use-the-right-help.md', raw: rawBingerRecovery },
  { fileName: 'the-sequel-has-not-happened.md', raw: rawDoomBrutal },
  { fileName: 'answer-the-fact-not-the-whole-disaster-film.md', raw: rawDoomRecovery },
  { fileName: 'permission-has-been-denied-again.md', raw: rawRestrictorBrutal },
  { fileName: 'review-the-rule-meet-the-need.md', raw: rawRestrictorRecovery },
  { fileName: 'the-rest-day-has-been-rescheduled-again.md', raw: rawOverExerciserBrutal },
  { fileName: 'train-for-a-purpose-stop-paying-with-yourself.md', raw: rawOverExerciserRecovery },
  { fileName: 'the-fire-was-not-in-the-original-plan.md', raw: rawSaboteurBrutal },
  { fileName: 'stop-the-damage-make-the-actual-decision.md', raw: rawSaboteurRecovery },
  { fileName: 'the-obstacle-has-a-very-good-explanation.md', raw: rawSelfSaboteurBrutal },
  { fileName: 'find-the-point-you-can-change.md', raw: rawSelfSaboteurRecovery },
  { fileName: 'the-bedside-performance-review.md', raw: rawInsomniacBrutal },
  { fileName: 'stop-prosecuting-your-sleep-get-the-right-help.md', raw: rawInsomniacRecovery },
  { fileName: 'the-visitor-has-approved-their-own-access.md', raw: rawNaiveOneBrutal },
  { fileName: 'keep-the-kindness-check-the-terms.md', raw: rawNaiveOneRecovery },
  { fileName: 'nobody-else-received-the-script.md', raw: rawFantasyProneBrutal },
  { fileName: 'let-the-real-person-answer.md', raw: rawFantasyProneRecovery },
  { fileName: 'the-feeling-has-been-referred-to-committee.md', raw: rawIntellectualizerBrutal },
  { fileName: 'answer-the-question-your-theory-is-avoiding.md', raw: rawIntellectualizerRecovery },
  { fileName: 'read-the-manual-never-build-the-shelf.md', raw: rawHandbookCollectorBrutal },
  { fileName: 'use-one-lesson-before-collecting-the-next.md', raw: rawHandbookCollectorRecovery },
  { fileName: 'everyone-else-is-in-the-book.md', raw: rawHandbookWriterBrutal },
  { fileName: 'write-the-page-make-the-move.md', raw: rawHandbookWriterRecovery },
  { fileName: 'the-complaint-has-been-raised-to-a-higher-vibration.md', raw: rawSpiritualBypasserBrutal },
  { fileName: 'keep-the-practice-answer-the-problem.md', raw: rawSpiritualBypasserRecovery },
  { fileName: 'someone-is-always-next.md', raw: rawChronicDaterBrutal },
  { fileName: 'choose-the-person-not-just-the-occupied-evening.md', raw: rawChronicDaterRecovery },
  { fileName: 'a-new-life-before-the-old-decision-is-finished.md', raw: rawSerialMonogamistBrutal },
  { fileName: 'build-an-agreement-not-a-replacement-life.md', raw: rawSerialMonogamistRecovery },
  { fileName: 'nothing-was-wrong-until-the-committee-arrived.md', raw: rawChaoticOneBrutal },
  { fileName: 'stop-adding-to-the-fire.md', raw: rawChaoticOneRecovery },
  { fileName: 'one-more-check-and-then-ill-relax.md', raw: rawHypochondriacBrutal },
  { fileName: 'get-a-care-plan-stop-asking-for-forever.md', raw: rawHypochondriacRecovery },
  { fileName: 'your-complaint-has-been-returned-as-an-apology.md', raw: rawEmotionalManipulatorBrutal },
  { fileName: 'answer-without-rewriting-the-other-person.md', raw: rawEmotionalManipulatorRecovery },
  { fileName: 'your-friend-has-been-promoted-to-infrastructure.md', raw: rawEnergyVampireBrutal },
  { fileName: 'ask-for-support-without-taking-over-the-person.md', raw: rawEnergyVampireRecovery },
  { fileName: 'paid-in-compliments.md', raw: rawTheUserBrutal },
  { fileName: 'state-the-terms-meet-the-obligation.md', raw: rawTheUserRecovery },
  { fileName: 'do-you-hate-me-now.md', raw: rawBrutalAnxiousClingerDoYouHateMeNow },
  { fileName: 'let-the-answer-count.md', raw: rawRecoveryAnxiousClingerLetTheAnswerCount },
  { fileName: 'keeping-score-in-a-game-nobody-else-is-playing.md', raw: rawBrutalChronicComparerKeepingScore },
  { fileName: 'your-life-your-measures.md', raw: rawRecoveryChronicComparerYourLifeYourMeasures },
  { fileName: 'my-way-or-the-lonely-way.md', raw: rawBrutalControllerMyWay },
  { fileName: 'your-preference-is-not-a-permit.md', raw: rawRecoveryControllerNotAPermit },
  { fileName: 'there-must-be-a-catch-even-if-i-have-to-supply-it.md', raw: rawBrutalCynicMustBeACatch },
  { fileName: 'check-the-evidence-stop-rigging-the-verdict.md', raw: rawRecoveryCynicCheckEvidence },
  { fileName: 'the-house-with-no-drain.md', raw: rawBrutalEmotionalFlooderHouseWithNoDrain },
  { fileName: 'stop-adding-water.md', raw: rawRecoveryEmotionalFlooderStopAddingWater },
  { fileName: 'the-door-that-never-gives-an-answer.md', raw: rawBrutalFearfulAvoidantDoorNoAnswer },
  { fileName: 'make-a-choice-both-signals-can-survive.md', raw: rawRecoveryFearfulAvoidantChoiceBothSurvive },
  { fileName: 'the-house-where-everyone-owes-you.md', raw: rawBrutalGuiltTripperEveryoneOwes },
  { fileName: 'ask-without-putting-their-character-on-trial.md', raw: rawRecoveryGuiltTripperAsk },
  { fileName: 'the-radar-that-reports-everything.md', raw: rawBrutalHypervigRadar },
  { fileName: 'an-alarm-is-information-not-a-verdict.md', raw: rawRecoveryHypervigAlarmInformation },
  { fileName: 'the-thermostat-says-fine.md', raw: rawBrutalImNotAngryThermostat },
  { fileName: 'admit-the-feeling-choose-the-response.md', raw: rawRecoveryImNotAngryAdmit },
  { fileName: 'the-forecast-is-terrible-regardless-of-the-weather.md', raw: rawBrutalNegativeNellyForecast },
  { fileName: 'tell-the-whole-truth-including-what-is-going-right.md', raw: rawRecoveryNegativeNellyWholeTruth },
  { fileName: 'measure-twice-cut-never.md', raw: rawBrutalPerfectionistMeasureTwiceCutNever },
  { fileName: 'set-the-standard-finish-the-work.md', raw: rawRecoveryPerfectionistSetTheStandard },
  { fileName: 'everyone-else-is-on-trial.md', raw: rawBrutalPersecutorOnTrial },
  { fileName: 'address-the-act-stop-prosecuting-the-person.md', raw: rawRecoveryPersecutorAddressTheAct },
  { fileName: 'correct-certified-and-above-review.md', raw: rawBrutalSelfRighteousAboveReview },
  { fileName: 'keep-your-principles-lose-the-exemption.md', raw: rawRecoverySelfRighteousLoseExemption },
  { fileName: 'i-apologize-for-my-own-reflection.md', raw: rawBrutalShameBearerIApologizeForMyOwnReflection },
  { fileName: 'name-the-act-drop-the-life-sentence.md', raw: rawRecoveryShameBearerNameTheAct },
  { fileName: 'the-human-hand-grenade.md', raw: rawBrutalAngryOneHumanHandGrenade },
  { fileName: 'keep-the-anger-stop-the-damage.md', raw: rawRecoveryAngryOneKeepTheAnger },
  { fileName: 'i-know-how-your-sentence-ends.md', raw: rawBrutalChronicInterrupterSentenceEnds },
  { fileName: 'give-the-floor-back.md', raw: rawRecoveryChronicInterrupterGiveTheFloor },
  { fileName: 'the-drawbridge-goes-up-before-the-sentence-ends.md', raw: rawBrutalDefensiveDrawbridge },
  { fileName: 'hear-the-point-before-you-fight-it.md', raw: rawRecoveryDefensiveHearThePoint },
  { fileName: 'the-next-nest.md', raw: rawBrutalEnviousNextNest },
  { fileName: 'want-something-you-actually-want.md', raw: rawRecoveryEnviousWantSomethingYouActuallyWant },
  { fileName: 'love-with-a-search-warrant.md', raw: rawBrutalJealousSearchWarrant },
  { fileName: 'your-fear-is-not-a-warrant.md', raw: rawRecoveryJealousYourFearIsNotAWarrant },
  { fileName: 'fine-is-the-costume.md', raw: rawBrutalMaskFineIsTheCostume },
  { fileName: 'let-the-relevant-truth-into-the-room.md', raw: rawRecoveryMaskLetTheRelevantTruthIn },
  { fileName: 'the-statement-is-somewhere-in-the-appendix.md', raw: rawBrutalOverExplainerAppendix },
  { fileName: 'make-the-point-let-them-answer.md', raw: rawRecoveryOverExplainerMakeThePoint },
  { fileName: 'the-smiling-standoff.md', raw: rawBrutalPasaggSmilingStandoff },
  { fileName: 'say-the-no-drop-the-penalty.md', raw: rawRecoveryPasaggSayTheNo },
  { fileName: 'the-show-is-excellent-the-answer-is-missing.md', raw: rawBrutalPerformerTheShowIsExcellent },
  { fileName: 'give-an-accurate-answer-even-if-it-does-not-land.md', raw: rawRecoveryPerformerGiveAnAccurateAnswer },
  { fileName: 'the-museum-of-every-wrong.md', raw: rawBrutalResentfulMuseumOfEveryWrong },
  { fileName: 'stop-living-in-the-evidence-room.md', raw: rawRecoveryResentfulStopLivingInTheEvidenceRoom },
  { fileName: 'the-fortress-of-solitude.md', raw: rawBrutalUnheldFortressOfSolitude },
  { fileName: 'let-useful-help-through.md', raw: rawRecoveryUnheldLetUsefulHelpThrough },
];
