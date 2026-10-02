import React from 'react';
import { FileText, NotebookPen } from 'lucide-react';
import {
  ATTACHMENT_DEVELOPMENT_NOTICE,
  ATTACHMENT_PRODUCTION_STATUSES,
  getAttachmentAuthoredModulesForSection,
} from '../../data/attachment';
import type { AttachmentContentModule, AttachmentSectionId } from '../../types/attachment';

/**
 * Reusable renderer for an authored `AttachmentContentModule`.
 *
 * It displays exactly the pieces the content contract supports — title, opening
 * paragraphs, titled subsections, and the reflection block — and nothing else,
 * so no copy is generated at render time. Production modules carry no
 * development notice; anything still in review keeps the explicit scaffold
 * notice.
 */

interface AttachmentAuthoredModuleProps {
  module: AttachmentContentModule;
}

export const AttachmentAuthoredModule: React.FC<AttachmentAuthoredModuleProps> = ({ module }) => {
  const isProduction = ATTACHMENT_PRODUCTION_STATUSES.includes(module.status);

  return (
    <article className="space-y-5 rounded-[2rem] border border-white/10 bg-black/40 p-6 backdrop-blur-xl md:p-8">
      <div className="flex flex-wrap items-center gap-2 text-cyan-300">
        <FileText size={16} />
        <span className="text-[10px] font-mono uppercase tracking-[0.22em]">
          {isProduction ? 'Reviewed content' : 'Draft content'}
        </span>
      </div>

      <h2 className="max-w-3xl font-display text-2xl font-black tracking-tight text-slate-100 md:text-3xl">{module.title}</h2>

      {module.body && module.body.length > 0 && (
        <div className="space-y-3">
          {module.body.map((paragraph, index) => (
            <p key={`body-${index}`} className="max-w-3xl text-sm font-light leading-relaxed text-slate-300/80">
              {paragraph}
            </p>
          ))}
        </div>
      )}

      {module.subsections?.map((subsection) => (
        <section key={subsection.title} className="space-y-3 pt-2">
          <h3 className="max-w-3xl text-lg font-bold tracking-tight text-slate-100">{subsection.title}</h3>
          <div className="space-y-3">
            {subsection.paragraphs.map((paragraph, index) => (
              <p key={`${subsection.title}-${index}`} className="max-w-3xl text-sm font-light leading-relaxed text-slate-300/80">
                {paragraph}
              </p>
            ))}
          </div>
        </section>
      ))}

      {module.reflectionPrompts && module.reflectionPrompts.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.06] p-4">
          <div className="flex items-center gap-2 text-cyan-200">
            <NotebookPen size={14} />
            <span className="text-[10px] font-mono uppercase tracking-[0.22em]">Reflection</span>
          </div>
          <ul className="space-y-1.5">
            {module.reflectionPrompts.map((prompt, index) => (
              <li key={`prompt-${index}`} className="max-w-3xl text-sm leading-relaxed text-slate-200/90">
                {prompt}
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
    <div className="space-y-6">
      {modules.map((module) => (
        <AttachmentAuthoredModule key={module.id} module={module} />
      ))}
    </div>
  );
};
