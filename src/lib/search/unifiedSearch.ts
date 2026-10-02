import { getCoreAilments } from '../../data';
import { PATTERNS_DATA } from '../../data/patterns';
import { ATTACHMENT_AUTHORED_MODULES, ATTACHMENT_SECTIONS } from '../../data/attachment';
import type { TabType } from '../../hooks/useDictionaryNavigation';

export type UnifiedSearchType = 'medical' | 'pattern' | 'attachment' | 'relationship-tool' | 'regulation-tool' | 'reflection-tool';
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
  { id: 'safe-scripts', type: 'relationship-tool', title: 'Safe Scripts', subtitle: 'Find words for a difficult conversation', keywords: ['script', 'boundary', 'apologize', 'repair', 'say no'], destination: { tab: 'safeScripts' }, priority: 18 },
  { id: 'pause-no-contact', type: 'relationship-tool', title: 'Pause / No Contact', subtitle: 'Create a flexible, local pause plan', keywords: ['pause', 'no contact', 'cool down', 'space'], destination: { tab: 'pause' }, priority: 16 },
  { id: 'speak-to-void', type: 'reflection-tool', title: 'Speak to the Void', subtitle: 'Write an unsent message privately', keywords: ['unsent', 'write', 'journal', 'release'], destination: { tab: 'speakToVoid' }, priority: 16 },
  { id: 'calm-my-body', type: 'regulation-tool', title: 'Calm my body', subtitle: 'Breathing, grounding, and a pause before replying', keywords: ['calm', 'regulate', 'grounding', 'overwhelmed', 'triggered', 'breathing', 'panic'], destination: { tab: 'regulation' }, priority: 20 },
  { id: 'somatic-journal', type: 'reflection-tool', title: 'Somatic Journal', subtitle: 'Write and save a private reflection', keywords: ['journal', 'reflection', 'write', 'what happened'], destination: { tab: 'journal' }, priority: 12 },
  { id: 'attachment-event-reflection', type: 'reflection-tool', title: 'Attachment Event Reflection', subtitle: 'Slow one relationship event down', keywords: ['event', 'reflection', 'attachment', 'relationship'], destination: { tab: 'eventReflection', id: 'attachment-event-reflection' }, priority: 12 },
];

function words(value: string): string[] { return value.toLowerCase().trim().split(/\s+/).filter(Boolean); }
function buildIndex(): UnifiedSearchResult[] {
  const medical = getCoreAilments().map((item) => ({ id: `medical:${item.id}`, type: 'medical' as const, title: item.name, subtitle: item.category, keywords: [item.id, item.category, ...(item.tags ?? []), item.physiologicalDescription ?? '', item.emotionalRoot ?? ''], destination: { tab: 'dictionary' as const, id: item.id }, priority: 0 }));
  const patterns = PATTERNS_DATA.map((item) => ({ id: `pattern:${item.id}`, type: 'pattern' as const, title: item.name, subtitle: item.shortDescription, keywords: [item.id, item.coreBelief, item.relationshipPattern, ...item.emotionalSignature], destination: { tab: 'patterns' as const, id: item.id }, priority: 0 }));
  const attachment = ATTACHMENT_AUTHORED_MODULES.map((item) => ({ id: `attachment:${item.id}`, type: 'attachment' as const, title: item.title, subtitle: item.body[0], keywords: [item.id, item.title, item.summary, ...item.body, ...item.subsections.map((section) => section.title)], destination: { tab: 'attachment' as const, id: item.sectionId }, priority: 0 }));
  const sections = ATTACHMENT_SECTIONS.filter((item) => !ATTACHMENT_AUTHORED_MODULES.some((module) => module.sectionId === item.id)).map((item) => ({ id: `attachment-section:${item.id}`, type: 'attachment' as const, title: item.label, subtitle: item.blurb, keywords: [item.id, item.group, item.blurb], destination: { tab: 'attachment' as const, id: item.id }, priority: 0 }));
  return [...medical, ...patterns, ...attachment, ...sections, ...tools];
}
const INDEX = buildIndex();

export function searchBodySignal(query: string, limit = 8): UnifiedSearchResult[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  const terms = words(normalized);
  return INDEX.map((result) => {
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
