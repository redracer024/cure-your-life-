import { getCoreAilments } from '../../data';
import { PATTERNS_DATA } from '../../data/patterns';
import { ATTACHMENT_AUTHORED_MODULES, ATTACHMENT_SECTIONS } from '../../data/attachment';
import { PRACTICE_LIBRARY } from '../practices/library/index';
import { buildPatternDynamicsSearchIndex } from '../patterns/catalog';
import { draftStageLabelFor, ensureDraftHandbookRecords, listDraftHandbookRecords } from '../patterns/draftRegistry';
import { buildRelationshipDynamicSearchIndex } from '../relationshipDynamics/search';
import { buildSafetyConstructSearchIndex } from '../safetyConstructs/search';
import type { TabType } from '../../hooks/useDictionaryNavigation';

export type UnifiedSearchType = 'medical' | 'pattern' | 'attachment' | 'relationship-tool' | 'regulation-tool' | 'reflection-tool' | 'practice' | 'profile' | 'feedback' | 'pattern-dynamics' | 'relationship-dynamic' | 'safety-construct';
export interface UnifiedSearchResult {
  id: string;
  type: UnifiedSearchType;
  title: string;
  subtitle?: string;
  keywords: string[];
  destination: { tab: TabType; id?: string };
  priority?: number;
}

const tools: UnifiedSearchResult[] = [
  { id: 'message-lab', type: 'relationship-tool', title: 'Message Lab', subtitle: 'Check an outgoing or incoming message', keywords: ['message', 'text', 'communication', 'reply', 'conflict'], destination: { tab: 'messageLab' }, priority: 20 },
  { id: 'relationship-timeline', type: 'relationship-tool', title: 'Relationship Timeline', subtitle: 'See what has been happening over time', keywords: ['timeline', 'history', 'over time', 'relationship', 'events', 'patterns', 'story'], destination: { tab: 'relationshipTimeline' }, priority: 19 },
  { id: 'safe-scripts', type: 'relationship-tool', title: 'Safe Scripts', subtitle: 'Find words for a difficult conversation', keywords: ['script', 'boundary', 'apologize', 'repair', 'say no'], destination: { tab: 'safeScripts' }, priority: 18 },
  { id: 'pause-no-contact', type: 'relationship-tool', title: 'Pause / No Contact', subtitle: 'Create a flexible, local pause plan', keywords: ['pause', 'no contact', 'cool down', 'space'], destination: { tab: 'pause' }, priority: 16 },
  { id: 'speak-to-void', type: 'reflection-tool', title: 'Speak to the Void', subtitle: 'Write an unsent message privately', keywords: ['unsent', 'write', 'journal', 'release'], destination: { tab: 'speakToVoid' }, priority: 16 },
  { id: 'guided-practices', type: 'regulation-tool', title: 'Guided Practices', subtitle: 'Short practices you can read or be walked through', keywords: ['calm', 'regulate', 'grounding', 'overwhelmed', 'triggered', 'breathing', 'panic', 'practice', 'guided', 'reset'], destination: { tab: 'guidedPractices' }, priority: 22 },
  { id: 'calm-my-body', type: 'regulation-tool', title: 'Calm my body', subtitle: 'Breathing, grounding, and a pause before replying', keywords: ['calm', 'regulate', 'grounding', 'overwhelmed', 'triggered', 'breathing', 'panic'], destination: { tab: 'regulation' }, priority: 20 },
  { id: 'somatic-journal', type: 'reflection-tool', title: 'Somatic Journal', subtitle: 'Write and save a private reflection', keywords: ['journal', 'reflection', 'write', 'what happened'], destination: { tab: 'journal' }, priority: 12 },
  { id: 'attachment-event-reflection', type: 'reflection-tool', title: 'Attachment Event Reflection', subtitle: 'Slow one relationship event down', keywords: ['event', 'reflection', 'attachment', 'relationship'], destination: { tab: 'eventReflection', id: 'attachment-event-reflection' }, priority: 12 },
  { id: 'about-me-profile', type: 'profile', title: 'About me — what BodySignal knows', subtitle: 'Your name, goals, focus, permissions, and assessment snapshots', keywords: ['profile', 'about me', 'about you', 'name', 'goals', 'focus', 'personalization', 'permissions', 'privacy', 'what bodysignal knows', 'edit profile'], destination: { tab: 'profile' }, priority: 14 },
  { id: 'personalize-onboarding', type: 'profile', title: 'Personalize BodySignal', subtitle: 'Five optional questions: name, goals, focus, where to start', keywords: ['onboarding', 'setup', 'get started', 'personalize', 'preferences', 'welcome'], destination: { tab: 'onboarding' }, priority: 13 },
  { id: 'feedback-ideas', type: 'feedback', title: 'Feedback & Ideas', subtitle: 'Report a problem, confusion, or an idea for BodySignal', keywords: ['feedback', 'idea', 'ideas', 'feature request', 'bug', 'report a problem', 'suggestion', 'something isn’t working', 'privacy concern', 'contact'], destination: { tab: 'feedback' }, priority: 14 },
];

function words(value: string): string[] { return value.toLowerCase().trim().split(/\s+/).filter(Boolean); }
function buildIndex(): UnifiedSearchResult[] {
  const medical = getCoreAilments().map((item) => ({ id: `medical:${item.id}`, type: 'medical' as const, title: item.name, subtitle: item.category, keywords: [item.id, item.category, ...(item.tags ?? []), item.physiologicalDescription ?? '', item.emotionalRoot ?? ''], destination: { tab: 'dictionary' as const, id: item.id }, priority: 0 }));
  const patterns = PATTERNS_DATA.map((item) => ({ id: `pattern:${item.id}`, type: 'pattern' as const, title: item.name, subtitle: item.shortDescription, keywords: [item.id, item.coreBelief, item.relationshipPattern, ...item.emotionalSignature], destination: { tab: 'patterns' as const, id: item.id }, priority: 0 }));
  const attachment = ATTACHMENT_AUTHORED_MODULES.map((item) => ({ id: `attachment:${item.id}`, type: 'attachment' as const, title: item.title, subtitle: item.body[0], keywords: [item.id, item.title, item.summary, ...item.body, ...item.subsections.map((section) => section.title)], destination: { tab: 'attachment' as const, id: item.sectionId }, priority: 0 }));
  const sections = ATTACHMENT_SECTIONS.filter((item) => !ATTACHMENT_AUTHORED_MODULES.some((module) => module.sectionId === item.id)).map((item) => ({ id: `attachment-section:${item.id}`, type: 'attachment' as const, title: item.label, subtitle: item.blurb, keywords: [item.id, item.group, item.blurb], destination: { tab: 'attachment' as const, id: item.id }, priority: 0 }));
  // Pattern Dynamics: every canonical pattern (published or draft — the result
  // opens the same page, which states the status) plus published guide titles.
  // Draft MANUSCRIPTS join at search time once their lazy chunk has loaded.
  const dynamics = buildPatternDynamicsSearchIndex();
  // Relationship Dynamics (Genre 10): PUBLISHED-ONLY by construction — the
  // builder reads the published registry (empty until the first record is
  // approved), so no draft dynamic, module prose, or editorial metadata is
  // ever indexed. These results carry their own content-class type so the UI
  // badges them "Relationship Dynamic" instead of "Pattern".
  const relationshipDynamics = buildRelationshipDynamicSearchIndex();
  // Safety Constructs (Genre 11): PUBLISHED-ONLY by construction — the builder
  // reads the published registry (empty until the first construct passes human
  // safety review), so no draft construct, manuscript prose, or editorial
  // metadata is ever indexed. Results carry their own content-class type so the
  // UI badges them "Safety Construct", never "Pattern" or "Diagnosis".
  const safetyConstructs = buildSafetyConstructSearchIndex();
  // Published practices only. Unpublished development fixtures must never be searchable.
  const practices = PRACTICE_LIBRARY.filter((practice) => practice.published).map((practice) => ({ id: `practice:${practice.id}`, type: 'practice' as const, title: practice.title, subtitle: practice.description, keywords: [practice.id, practice.slug, practice.shortTitle ?? '', practice.category, ...practice.situations, ...practice.keywords], destination: { tab: 'guidedPractices' as const, id: practice.slug }, priority: 6 }));
  return [...medical, ...patterns, ...attachment, ...sections, ...dynamics, ...relationshipDynamics, ...safetyConstructs, ...practices, ...tools];
}
const INDEX = buildIndex();

/** Fired once the lazy manuscript chunk has parsed, so a mounted search
 * re-runs its query instead of waiting for the next keystroke. */
export const DRAFT_HANDBOOKS_READY_EVENT = 'bodysignal:draft-handbooks-ready';

export function subscribeDraftHandbookReadiness(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(DRAFT_HANDBOOKS_READY_EVENT, listener);
  return () => window.removeEventListener(DRAFT_HANDBOOKS_READY_EVENT, listener);
}

let draftLoadKicked = false;
/**
 * Readable draft handbooks as results. The prose chunk loads on first search
 * (fire-and-forget); once parsed, titles are searchable like any other
 * handbook. Results carry the real stage in their subtitle so a draft never
 * masquerades as published.
 */
function draftGuideResults(): UnifiedSearchResult[] {
  if (!draftLoadKicked) {
    draftLoadKicked = true;
    void ensureDraftHandbookRecords().then(() => {
      if (typeof window !== 'undefined') window.dispatchEvent(new Event(DRAFT_HANDBOOKS_READY_EVENT));
    });
  }
  return listDraftHandbookRecords().map((record) => {
    const guide = record.guide as { id: string; slug: string; title: string; patternIds: string[]; contentStatus: string };
    const kindLabel = record.contentType === 'brutal-guide' ? 'Satirical Guide' : 'Recovery Guide';
    // The ledger stage is the honest label; the import default is only a
    // fallback for runtimes without a ledger projection.
    const stageLabel = draftStageLabelFor(guide.id) ?? (guide.contentStatus === 'draft' ? 'Draft' : 'Needs review');
    return {
      id: `${record.contentType}:${guide.slug}`,
      type: 'pattern-dynamics' as const,
      title: `${guide.title} (${kindLabel} · ${stageLabel})`,
      subtitle: 'Unpublished manuscript — readable now',
      keywords: [guide.slug, guide.id, kindLabel.toLowerCase(), 'draft', 'unpublished', ...guide.patternIds],
      destination: { tab: 'patternDynamics' as const, id: `guide:${guide.slug}` },
      priority: 5,
    };
  });
}

export function searchBodySignal(query: string, limit = 8): UnifiedSearchResult[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  const terms = words(normalized);
  return [...INDEX, ...draftGuideResults()].map((result) => {
    const title = result.title.toLowerCase();
    const subtitle = (result.subtitle ?? '').toLowerCase();
    const all = `${title} ${subtitle} ${result.keywords.join(' ').toLowerCase()}`;
    if (!terms.every((term) => all.includes(term))) return null;
    const titleScore = terms.reduce((score, term) => score + (title === term ? 140 : title.startsWith(term) ? 100 : title.includes(term) ? 70 : 0), 0);
    const subtitleScore = terms.reduce((score, term) => score + (subtitle.includes(term) ? 12 : 0), 0);
    const keywordScore = terms.reduce((score, term) => score + (result.keywords.some((keyword) => keyword.toLowerCase().includes(term)) ? 4 : 0), 0);
    return { result, score: titleScore + subtitleScore + keywordScore + (result.priority ?? 0) };
  }).filter((item): item is { result: UnifiedSearchResult; score: number } => item !== null)
    .sort((a, b) => b.score - a.score || a.result.title.localeCompare(b.result.title))
    .slice(0, Math.max(0, Math.min(limit, 12))).map((item) => item.result);
}
