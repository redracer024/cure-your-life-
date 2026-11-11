// Shared pattern page — the resolved content model.
//
// One pure function turns the EXISTING sources (canonical record, Classic
// entry, handbooks, media, journal prompts, page config) into one shape the
// shared renderer draws. Nothing here rewrites copy and nothing here invents
// content: every field is either read from a source or empty.
//
// This is what makes rollout a config entry instead of eighty rebuilds:
//   - carried over automatically: canonical definition, family/tags, Classic
//     overview fields, loop stages, relationship lens prose, strengths,
//     lookalikes, journal prompts, handbook + media resolution.
//   - data mapping: hero line, context/educational note, the triggers vs
//     developmental-origins split, per-lens example/impact/repair, and section
//     omissions — all in src/data/patterns/pageConfig.ts.
//   - new writing: only the strings in that same config file.
//
// Gates preserved: a section renders only when it has substantive content.
// Complete-structure visibility: all four tabs render in every build — an
// empty tab names exactly what is missing instead of hiding the plan.

import type { PatternDefinition, BrutalGuide, RecoveryGuide } from './canonicalPattern';
import type { PatternEntry, PatternProfile } from '../../types/patterns';
import { getPatternById } from './catalog';
import { getPatternPageConfig, type PatternPageConfig, type SharedSectionId } from '../../data/patterns/pageConfig';
import { getHeroTagline } from '../../data/patterns/heroTaglines';

export type SharedTabId = 'understand' | 'satire' | 'recovery' | 'media';
export type SharedUnderstandSectionId =
  | 'overview'
  | 'loop'
  | 'origins'
  | 'forms'
  | 'relationships'
  | 'journal'
  | 'pairings';

export interface SharedToneContent {
  serious: string[];
  witty: PatternProfile | null;
  brutal: string[];
}

export interface SharedLens {
  context: string;
  title: string;
  description: string;
  example: string | null;
  impact: string | null;
  repair: string | null;
}

export interface SharedPairing {
  id: string;
  title: string;
  summary: string;
}

export interface SharedUnderstandSection {
  id: SharedUnderstandSectionId;
  title: string;
}

export interface SharedPageModel {
  patternId: string;
  title: string;
  definition: string | null;
  meta: { familyLabels: string[]; genreTitles: string[]; animalLine: string | null };
  heroLine: string | null;
  contextNote: string | null;
  educationalNote: string | null;
  /** Top-level tabs in fixed order — always all four; an empty tab names what is missing. */
  tabs: SharedTabId[];
  tones: SharedToneContent;
  overview: {
    coreBelief: string | null;
    protectiveStrategy: string | null;
    emotionalSignature: string[];
    behavioralObservations: string[];
    strengths: string[];
    lookalikes: string[];
  };
  loopStages: { label: string; value: string }[];
  triggers: string[];
  developmentalOrigins: string[];
  forms: { name: string; summary: string }[];
  lenses: SharedLens[];
  pairings: SharedPairing[];
  /** Pairing target ids that do not resolve in the catalog: real names the page cannot open yet. */
  unresolvedPairings: string[];
  journalPrompts: string[];
  sections: SharedUnderstandSection[];
  hiddenSections: SharedSectionId[];
}

const SECTION_TITLES: Record<SharedUnderstandSectionId, string> = {
  overview: 'Overview',
  loop: 'The loop',
  origins: 'Origins & triggers',
  forms: 'Common Forms',
  relationships: 'Relationships',
  journal: 'Journal prompts',
  pairings: 'Pairings',
};

/** True when a string carries usable editorial substance. */
const filled = (value: string | null | undefined): value is string =>
  typeof value === 'string' && value.trim().length > 0;

/**
 * The Classic body chapter is an honest non-claim for some records ("the source
 * deliberately asserts no body-symptom claims"). That renders as an empty
 * panel, so the renderer omits it. A record with real body material keeps it.
 */
export function hasSubstantiveBodyPanel(bodyThemes: string | null | undefined): boolean {
  if (!filled(bodyThemes)) return false;
  return !/deliberately asserts no body-symptom claims|no nervous-system explanation and no bodily signatures/i.test(
    bodyThemes,
  );
}

export interface BuildSharedPageInput {
  pattern: PatternDefinition;
  classic: PatternEntry | null;
  satire: BrutalGuide | null;
  recovery: RecoveryGuide | null;
  /** Titles of other patterns a shared fixture guide is also published under. */
  satireSharedWith?: boolean;
  recoverySharedWith?: boolean;
  /** DEV/editorial-preview voice drafts, already gated by the caller. */
  devVoice?: { witty: PatternProfile | null; brutal: string[] } | null;
  /** Genre titles resolved by the caller (existing genre registry). */
  genreTitles?: string[];
  /** Family labels resolved by the caller (existing taxonomy registry). */
  familyLabels?: string[];
  /** Display name for the source animal (existing registry), if any. */
  animalDisplayName?: string | null;
  config?: PatternPageConfig;
}

export function buildSharedPageModel(input: BuildSharedPageInput): SharedPageModel {
  const { pattern, classic, satire, recovery } = input;
  const config = input.config ?? getPatternPageConfig(pattern.id);

  // ── tones: Classic copy wins; a registered-but-empty profile falls through
  const classicWitty = classic?.wittyProfile ?? null;
  const hasClassicWitty = Boolean(
    classicWitty &&
      (classicWitty.mainMetaphor || classicWitty.narrativeAnalogy || (classicWitty.paragraphs?.length ?? 0) > 0),
  );
  const witty = hasClassicWitty ? classicWitty : (input.devVoice?.witty ?? null);
  const brutal = (classic?.brutalProfile?.length ?? 0) > 0 ? (classic?.brutalProfile ?? []) : (input.devVoice?.brutal ?? []);
  const hasWitty = Boolean(
    witty && (witty.mainMetaphor || witty.narrativeAnalogy || (witty.paragraphs?.length ?? 0) > 0),
  );

  // ── sections with real content only
  const forms = (classic?.subPatterns ?? [])
    .filter((sub) => filled(sub.name))
    .map((sub) => ({ name: sub.name, summary: (sub.summary ?? sub.description ?? '').trim() }));
  const triggers = (config.triggers ?? []).filter(filled);
  const developmentalOrigins = (config.developmentalOrigins ?? (classic?.whereItOftenStarts ?? [])).filter(filled);
  // Per-pattern stage-label overrides (pageConfig.loopStageLabels) rename how
  // a step is called for this pattern only. The Classic record is untouched
  // and every other pattern renders its own labels.
  const stageLabelOverrides = config.loopStageLabels ?? {};
  const loopStages = (classic?.patternLoop ?? [])
    .filter((stage) => filled(stage.label) && filled(stage.value))
    .map((stage) => {
      const override = typeof stage.stage === 'string' ? stageLabelOverrides[stage.stage] : undefined;
      return typeof override === 'string' && override.trim().length > 0 ? { ...stage, label: override.trim() } : stage;
    });
  const lenses: SharedLens[] = (classic?.relationshipLenses ?? [])
    .filter((lens) => filled(lens.title) && filled(lens.description))
    .map((lens) => {
      const detail = config.lensDetails?.[lens.context as keyof NonNullable<PatternPageConfig['lensDetails']>];
      return {
        context: lens.context,
        title: lens.title,
        description: lens.description,
        example: detail?.example ?? null,
        impact: detail?.impact ?? null,
        repair: detail?.repair ?? null,
      };
    });
  // Cross-links only where the catalog actually resolves the target. Never a
  // dead chip, never a guessed title. Targets that do not resolve are
  // reported separately ("Link needs fixing") instead of silently dropped.
  const unresolvedPairings: string[] = [];
  const pairings: SharedPairing[] = (classic?.patternPairings ?? [])
    .map((pairing) => {
      const target = getPatternById(pairing.pairedPatternId);
      if (!target) {
        if (!unresolvedPairings.includes(pairing.pairedPatternId)) unresolvedPairings.push(pairing.pairedPatternId);
        return null;
      }
      if (target.id === pattern.id) return null;
      return { id: target.id, title: target.title, summary: pairing.looksLike };
    })
    .filter((pairing): pairing is SharedPairing => pairing !== null);
  const journalPrompts = (classic?.journalPrompts ?? []).filter(filled).map(stripOuterQuotes);

  const hidden = new Set<SharedSectionId>(config.hiddenSections ?? []);
  if (!hasSubstantiveBodyPanel(classic?.bodyThemes)) hidden.add('body');
  // A pattern with no authored clinical overlap gets the concise educational
  // note instead of the generic panel.
  if ((pattern.clinicalOverlapIds ?? []).length === 0) hidden.add('clinical');

  // Complete-structure visibility: every planned tab renders in every build
  // (fixed order). A tab with nothing behind it names exactly what is
  // missing — Understand (definition-only when that is all there is), Satire,
  // Recovery, then Media, the shared shelf with honest empty lines per
  // category.
  const tabs: SharedTabId[] = ['understand', 'satire', 'recovery', 'media'];

  const sections: SharedUnderstandSection[] = [];
  const push = (id: SharedUnderstandSectionId, present: boolean) => {
    if (present) sections.push({ id, title: SECTION_TITLES[id] });
  };
  push('overview', Boolean(filled(classic?.coreBelief) || filled(classic?.protectiveStrategy) || (classic?.emotionalSignature?.length ?? 0) > 0));
  push('loop', loopStages.length > 0);
  push('origins', triggers.length > 0 || developmentalOrigins.length > 0);
  push('forms', forms.length > 0);
  push('relationships', lenses.length > 0);
  push('journal', journalPrompts.length > 0);
  push('pairings', pairings.length > 0);

  return {
    patternId: pattern.id,
    title: pattern.title,
    definition: filled(pattern.description) ? pattern.description.trim() : null,
    meta: {
      familyLabels: input.familyLabels ?? [],
      genreTitles: input.genreTitles ?? [],
      animalLine: filled(input.animalDisplayName ?? '') ? `${input.animalDisplayName} (fictional metaphor)` : null,
    },
    // Hero line: an explicit pageConfig entry wins (the three pilot entries
    // predate the tagline map and stay verbatim); otherwise the canonical
    // hero-tagline map supplies the line so it is ready the moment a pattern
    // moves onto the shared page. Neither source changes rollout gating.
    heroLine: filled(config.heroLine) ? config.heroLine.trim() : (getHeroTagline(pattern.id) ?? null),
    contextNote: filled(config.contextNote) ? config.contextNote.trim() : null,
    educationalNote: filled(config.educationalNote) ? config.educationalNote.trim() : null,
    tabs: dedupeTabs(tabs),
    tones: { serious: (classic?.seriousProfile ?? []).filter(filled), witty: hasWitty ? witty : null, brutal },
    overview: {
      coreBelief: filled(classic?.coreBelief) ? classic.coreBelief.trim() : null,
      protectiveStrategy: filled(classic?.protectiveStrategy) ? classic.protectiveStrategy.trim() : null,
      emotionalSignature: (classic?.emotionalSignature ?? []).filter(filled),
      behavioralObservations: (pattern.observed?.looksLike ?? []).filter(filled),
      strengths: (classic?.strengths ?? []).filter(filled),
      lookalikes: (classic?.whatItIsNot ?? []).filter(filled),
    },
    loopStages,
    triggers,
    developmentalOrigins,
    forms,
    lenses,
    pairings,
    unresolvedPairings,
    journalPrompts,
    sections,
    hiddenSections: [...hidden],
  };
}

function dedupeTabs(tabs: SharedTabId[]): SharedTabId[] {
  return tabs.filter((tab, index) => tabs.indexOf(tab) === index);
}

/** Journal prompts are displayed without their display quotes. */
function stripOuterQuotes(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length < 2) return trimmed;
  const first = trimmed[0];
  const last = trimmed[trimmed.length - 1];
  const pairs: Record<string, string> = { '"': '"', '“': '”', "'": "'", '‘': '’' };
  if (pairs[first] === last) return trimmed.slice(1, -1).trim();
  return trimmed;
}
