// Verbatim module-body renderer for Relationship Dynamic drafts.
//
// The bodies are UNPUBLISHED editorial prose rendered verbatim — this
// component only maps markdown structure (headings, paragraphs, lists, bold
// spans) onto semantic elements. It never rewrites, trims, or reorders text.

import React from 'react';

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={index} className="font-bold text-white">{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

interface Block {
  kind: 'heading' | 'paragraph' | 'ul' | 'ol';
  level?: number;
  text?: string;
  items?: string[];
}

/** Parse a module body into ordered blocks. Structure only; text untouched. */
export function parseModuleBody(body: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length > 0) {
      blocks.push({ kind: 'paragraph', text: paragraph.join(' ') });
      paragraph = [];
    }
  };
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim();
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flush();
      blocks.push({ kind: 'heading', level: heading[1].length, text: heading[2] });
      continue;
    }
    if (!line) {
      flush();
      continue;
    }
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    if (bullet) {
      flush();
      const last = blocks[blocks.length - 1];
      if (last?.kind === 'ul') last.items!.push(bullet[1]);
      else blocks.push({ kind: 'ul', items: [bullet[1]] });
      continue;
    }
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (numbered) {
      flush();
      const last = blocks[blocks.length - 1];
      if (last?.kind === 'ol') last.items!.push(numbered[1]);
      else blocks.push({ kind: 'ol', items: [numbered[1]] });
      continue;
    }
    paragraph.push(line);
  }
  flush();
  return blocks;
}

export function ModuleBody({ body, label }: { body: string; label: string }) {
  const blocks = parseModuleBody(body);
  return (
    <div aria-label={label} className="space-y-3">
      {blocks.map((block, index) => {
        if (block.kind === 'heading') {
          const className = block.level <= 1 ? 'text-lg font-black text-white' : block.level === 2 ? 'pt-2 text-base font-bold text-white' : 'pt-1 text-sm font-bold text-slate-200';
          return <p key={index} className={className}>{renderInline(block.text ?? '')}</p>;
        }
        if (block.kind === 'ul') {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-300">
              {block.items!.map((item, itemIndex) => <li key={itemIndex}>{renderInline(item)}</li>)}
            </ul>
          );
        }
        if (block.kind === 'ol') {
          return (
            <ol key={index} className="list-decimal space-y-1 pl-5 text-sm leading-relaxed text-slate-300">
              {block.items!.map((item, itemIndex) => <li key={itemIndex}>{renderInline(item)}</li>)}
            </ol>
          );
        }
        return <p key={index} className="text-sm leading-relaxed text-slate-300">{renderInline(block.text ?? '')}</p>;
      })}
    </div>
  );
}
