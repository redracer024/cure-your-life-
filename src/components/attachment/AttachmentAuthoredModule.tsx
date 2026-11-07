import React from 'react';
import { FileText, NotebookPen } from 'lucide-react';
import {
  ATTACHMENT_DEVELOPMENT_NOTICE,
  ATTACHMENT_PRODUCTION_STATUSES,
  getAttachmentAuthoredModulesForSection,
  getAttachmentSection,
} from '../../data/attachment';
import type { AttachmentContentModule, AttachmentSectionId } from '../../types/attachment';
import { AttachmentReflectionPrompt } from './AttachmentReflectionPrompt';

/**
 * Shared prose renderer for authored attachment copy.
 *
 * The authored modules store paragraphs only, but the copy encodes two
 * structures inside plain paragraph runs:
 *
 * - List runs: a lead-in paragraph ending in ":" followed by short fragment
 *   paragraphs ending in "," (with an optional final "and …" paragraph).
 *   These render as a semantic <ul> with real bullets, indentation, and
 *   spacing instead of a stack of look-alike paragraphs.
 * - Labelled callouts: a lone "WATCH FOR:" / "REFLECTION:" paragraph heads
 *   the paragraphs that follow it (up to the next label or the end). These
 *   render as an <aside> with the label preserved, so the same fix carries
 *   across every authored module without editing the copy itself.
 */

const CALLOUT_LABEL_RE = /^[A-Z][A-Z /&-]{2,}:$/;

function isListItem(paragraph: string): boolean {
  return paragraph.trimEnd().endsWith(',');
}

function isListLead(paragraph: string): boolean {
  return paragraph.trimEnd().endsWith(':');
}

function isListTail(paragraph: string): boolean {
  const text = paragraph.trim();
  return text.toLowerCase().startsWith('and ') && text.length < 160;
}

type ProseBlock =
  | { kind: 'paragraph'; text: string; key: string }
  | { kind: 'list'; intro: string | null; items: string[]; key: string }
  | { kind: 'callout'; label: string; paragraphs: string[]; key: string };

function groupProseBlocks(paragraphs: readonly string[], keyPrefix: string): ProseBlock[] {
  const blocks: ProseBlock[] = [];
  let index = 0;
  while (index < paragraphs.length) {
    const current = paragraphs[index]!.trim();
    // Labelled callout: label paragraph + everything up to the next label.
    if (CALLOUT_LABEL_RE.test(current)) {
      const label = current;
      const body: string[] = [];
      index += 1;
      while (index < paragraphs.length && !CALLOUT_LABEL_RE.test(paragraphs[index]!.trim())) {
        body.push(paragraphs[index]!.trim());
        index += 1;
      }
      blocks.push({ kind: 'callout', label, paragraphs: body, key: `${keyPrefix}-callout-${blocks.length}` });
      continue;
    }
    // List run: optional ":" lead + comma fragments + optional "and …" tail.
    const next = paragraphs[index + 1]?.trim() ?? '';
    const startsListRun =
      (isListLead(current) && (isListItem(next) || isListTail(next))) ||
      (isListItem(current) && (isListItem(next) || isListTail(next)));
    if (startsListRun) {
      const intro = isListLead(current) ? current : null;
      if (intro) index += 1;
      const items: string[] = [];
      while (index < paragraphs.length) {
        const item = paragraphs[index]!.trim();
        if (isListItem(item)) {
          items.push(item.replace(/,$/, ''));
          index += 1;
          continue;
        }
        if (isListTail(item)) {
          items.push(item);
          index += 1;
        }
        break;
      }
      if (items.length > 0) {
        blocks.push({ kind: 'list', intro, items, key: `${keyPrefix}-list-${blocks.length}` });
        continue;
      }
      // Fell through (e.g. a lone lead with no items): render the lead plainly.
      if (intro) {
        blocks.push({ kind: 'paragraph', text: intro, key: `${keyPrefix}-p-${blocks.length}` });
        continue;
      }
    }
    blocks.push({ kind: 'paragraph', text: current, key: `${keyPrefix}-p-${blocks.length}` });
    index += 1;
  }
  return blocks;
}

export const AttachmentProse: React.FC<{ paragraphs: readonly string[]; keyPrefix: string }> = ({
  paragraphs,
  keyPrefix,
}) => {
  const blocks = groupProseBlocks(paragraphs, keyPrefix);
  return (
    <>
      {blocks.map((block) => {
        if (block.kind === 'list') {
          return (
            <div key={block.key} className="space-y-2">
              {block.intro && (
                <p className="max-w-3xl text-[15px] leading-7 text-slate-200">{block.intro}</p>
              )}
              <ul className="max-w-3xl list-disc space-y-1.5 pl-6 marker:text-cyan-300/70">
                {block.items.map((item, itemIndex) => (
                  <li key={`${block.key}-item-${itemIndex}`} className="pl-1 text-[15px] leading-7 text-slate-200">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          );
        }
        if (block.kind === 'callout') {
          return (
            <aside
              key={block.key}
              className="space-y-2 rounded-2xl border border-amber-300/20 bg-amber-300/[0.04] p-4"
            >
              <p className="text-[11px] font-mono font-bold uppercase tracking-[0.22em] text-amber-200">
                {block.label.replace(/:$/, '')}
              </p>
              {block.paragraphs.map((text, paragraphIndex) => (
                <p
                  key={`${block.key}-p-${paragraphIndex}`}
                  className="max-w-3xl text-[15px] leading-7 text-slate-200"
                >
                  {text}
                </p>
              ))}
            </aside>
          );
        }
        return (
          <p key={block.key} className="max-w-3xl text-[15px] leading-7 text-slate-200">
            {block.text}
          </p>
        );
      })}
    </>
  );
};

interface AttachmentAuthoredModuleProps {
  module: AttachmentContentModule;
}

/**
 * Reusable renderer for an authored `AttachmentContentModule`.
 *
 * It displays exactly the pieces the content contract supports — title, opening
 * paragraphs, titled subsections, and the reflection block — and nothing else,
 * so no copy is generated at render time. Production modules carry no
 * development notice; anything still in review keeps the explicit scaffold
 * notice. Body copy renders at a readable size and contrast; only labels and
 * badges stay small.
 */
export const AttachmentAuthoredModule: React.FC<AttachmentAuthoredModuleProps> = ({ module }) => {
  const isProduction = ATTACHMENT_PRODUCTION_STATUSES.includes(module.status);

  return (
    <article className="space-y-5 rounded-3xl border border-white/10 bg-black/40 p-5 backdrop-blur-xl md:p-7">
      <div className="flex flex-wrap items-center gap-2 text-cyan-300">
        <FileText size={16} />
        <span className="text-[10px] font-mono uppercase tracking-[0.22em]">
          {isProduction ? 'Reviewed content' : 'Draft content'}
        </span>
      </div>

      <h2 className="max-w-3xl font-display text-2xl font-black tracking-tight text-slate-100 md:text-3xl">{module.title}</h2>

      {module.body && module.body.length > 0 && (
        <div className="space-y-3.5">
          <AttachmentProse paragraphs={module.body} keyPrefix={`${module.id}-body`} />
        </div>
      )}

      {module.subsections?.map((subsection) => (
        <section key={subsection.title} className="space-y-3.5 pt-2">
          <h3 className="max-w-3xl text-lg font-bold tracking-tight text-slate-100">{subsection.title}</h3>
          <div className="space-y-3.5">
            <AttachmentProse paragraphs={subsection.paragraphs} keyPrefix={`${module.id}-${subsection.title}`} />
          </div>
        </section>
      ))}

      {module.reflectionPrompts && module.reflectionPrompts.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.06] p-4">
          <div className="flex items-center gap-2 text-cyan-200">
            <NotebookPen size={14} />
            <span className="text-[10px] font-mono uppercase tracking-[0.22em]">Reflection</span>
          </div>
          <ul className="space-y-2.5">
            {module.reflectionPrompts.map((prompt, index) => (
              <li key={`prompt-${index}`}>
                <AttachmentReflectionPrompt
                  sectionId={module.sectionId}
                  sectionTitle={getAttachmentSection(module.sectionId)?.label ?? module.title}
                  moduleId={module.id}
                  moduleTitle={module.title}
                  promptIndex={index}
                  prompt={prompt}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      {!isProduction && (
        <p className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4 text-xs leading-relaxed text-amber-200/90">
          {ATTACHMENT_DEVELOPMENT_NOTICE}
        </p>
      )}
    </article>
  );
};

interface AttachmentAuthoredSectionProps {
  sectionId: AttachmentSectionId;
}

/**
 * Renders every authored module attached to a section, in the authored
 * sequence. Returns null when the section still has no authored copy.
 */
export const AttachmentAuthoredSection: React.FC<AttachmentAuthoredSectionProps> = ({ sectionId }) => {
  const modules = getAttachmentAuthoredModulesForSection(sectionId);
  if (modules.length === 0) return null;

  return (
    <div className="space-y-5">
      {modules.map((module) => (
        <AttachmentAuthoredModule key={module.id} module={module} />
      ))}
    </div>
  );
};
